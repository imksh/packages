import { useEffect } from 'react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $generateHtmlFromNodes, $generateNodesFromDOM } from '@lexical/html';
import { $convertFromMarkdownString } from '@lexical/markdown';
import { $isCodeNode } from '@lexical/code';
import { $findMatchingParent } from '@lexical/utils';
import {
  $createParagraphNode,
  $getSelection,
  $insertNodes,
  $isDecoratorNode,
  $isElementNode,
  $isParagraphNode,
  $isRangeSelection,
  $isTextNode,
  COMMAND_PRIORITY_HIGH,
  createEditor,
  PASTE_COMMAND,
  type Klass,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import { EDITOR_TRANSFORMERS } from '../utils/markdownTransformers';
import {
  looksLikeMarkdown,
  normalizeAIMarkdown,
  normalizePastedHTML,
} from '../utils/aiPasteNormalizer';

const BUILTIN_NODE_TYPES = new Set(['root', 'text', 'linebreak', 'tab']);

function isTrivialHTMLWrapper(html: string): boolean {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const semanticTags = doc.body.querySelector(
    'h1, h2, h3, h4, h5, h6, strong, b, em, i, u, s, sup, sub, code, pre, ul, ol, li, table, blockquote, a, img, video, math, .katex, [data-lexical-math]',
  );
  return semanticTags === null;
}

function getEditorCustomNodes(editor: LexicalEditor): Array<Klass<LexicalNode>> {
  const nodesMap = (editor as unknown as { _nodes?: Map<string, { klass: Klass<LexicalNode> }> })._nodes;
  if (!nodesMap) return [];
  const list: Array<Klass<LexicalNode>> = [];
  nodesMap.forEach((entry, type) => {
    if (!BUILTIN_NODE_TYPES.has(type) && entry?.klass) {
      list.push(entry.klass);
    }
  });
  return list;
}

function parseMarkdownToNodes(editor: LexicalEditor, markdown: string): LexicalNode[] {
  const tempEditor = createEditor({
    namespace: 'RichTextEditorPasteParser',
    nodes: getEditorCustomNodes(editor),
    onError: (err) => {
      console.error('[PastePlugin]', err);
    },
  });

  let html = '';
  tempEditor.update(
    () => {
      $convertFromMarkdownString(markdown, EDITOR_TRANSFORMERS, undefined, false, false);
    },
    { discrete: true },
  );

  tempEditor.getEditorState().read(() => {
    html = $generateHtmlFromNodes(tempEditor);
  });

  if (!html.trim()) return [];
  const parser = new DOMParser();
  const dom = parser.parseFromString(html, 'text/html');
  return $generateNodesFromDOM(editor, dom);
}

/**
 * Intercepts paste events to cleanly handle:
 * 1. Rich HTML copied from AI chats (Gemini, ChatGPT, Claude) — collapsing KaTeX/MathML,
 *    cleaning code block headers, stripping dark/light theme styles, and preserving tables/powers.
 * 2. Plain-text Markdown copied via AI "Copy" buttons — parsing headings, lists, code blocks,
 *    tables, and inline/block LaTeX math into Lexical nodes without overwriting existing content.
 */
export default function PastePlugin(): null {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    return editor.registerCommand<ClipboardEvent>(
      PASTE_COMMAND,
      (event) => {
        if (!editor.isEditable()) return false;
        const clipboardData = event.clipboardData;
        if (!clipboardData) return false;

        // Let ImagePlugin / default handler process pure file pastes
        if (clipboardData.files && clipboardData.files.length > 0 && !clipboardData.getData('text/plain')) {
          return false;
        }

        const html = clipboardData.getData('text/html');
        const plainText = clipboardData.getData('text/plain');

        if (!html && !plainText) return false;

        // Inside a CodeNode, always paste raw plain text cleanly
        let isInsideCodeBlock = false;
        editor.getEditorState().read(() => {
          const sel = $getSelection();
          if ($isRangeSelection(sel)) {
            const anchor = sel.anchor.getNode();
            isInsideCodeBlock = $findMatchingParent(anchor, $isCodeNode) !== null;
          }
        });
        if (isInsideCodeBlock && plainText) {
          event.preventDefault();
          editor.update(() => {
            const sel = $getSelection();
            if ($isRangeSelection(sel)) {
              sel.insertRawText(plainText);
            }
          });
          return true;
        }

        // Branch 1: Rich HTML (with semantic tags / math / code / tables)
        if (html && html.trim() && !(plainText && isTrivialHTMLWrapper(html) && looksLikeMarkdown(plainText))) {
          const normalizedHtml = normalizePastedHTML(html);
          if (!normalizedHtml.trim()) return false;

          event.preventDefault();
          editor.update(() => {
            const selection = $getSelection();
            if (!$isRangeSelection(selection)) return;

            const parser = new DOMParser();
            const dom = parser.parseFromString(normalizedHtml, 'text/html');
            const nodes = $generateNodesFromDOM(editor, dom);
            if (nodes.length === 0) return;

            insertParsedNodesAtSelection(selection, nodes);
          });
          return true;
        }

        // Branch 2: Plain-text Markdown (e.g. Gemini "Copy" button)
        if (plainText && looksLikeMarkdown(plainText)) {
          event.preventDefault();
          const normalizedMd = normalizeAIMarkdown(plainText);

          editor.update(() => {
            const selection = $getSelection();
            if (!$isRangeSelection(selection)) return;

            const nodes = parseMarkdownToNodes(editor, normalizedMd);
            if (nodes.length === 0) return;

            insertParsedNodesAtSelection(selection, nodes);
          });
          return true;
        }

        return false;
      },
      COMMAND_PRIORITY_HIGH,
    );
  }, [editor]);

  return null;
}

function insertParsedNodesAtSelection(
  selection: ReturnType<typeof $getSelection>,
  nodes: LexicalNode[],
): void {
  if (!$isRangeSelection(selection) || nodes.length === 0) return;

  // If pasting a single paragraph into a non-empty paragraph, unwrap its inline children
  // so inline snippets like "$x^2 + 1$" or "**bold**" stay inline on the same line.
  if (nodes.length === 1 && $isParagraphNode(nodes[0])) {
    const anchorTop = selection.anchor.getNode().getTopLevelElement();
    if ($isParagraphNode(anchorTop) && anchorTop.getTextContent().trim() !== '') {
      const children = nodes[0].getChildren();
      if (children.length > 0) {
        selection.insertNodes(children);
        return;
      }
    }
  }

  const allInline = nodes.every(
    (n) => $isTextNode(n) || ($isDecoratorNode(n) && n.isInline()),
  );
  if (allInline) {
    selection.insertNodes(nodes);
    return;
  }

  const sanitizedNodes: LexicalNode[] = [];
  for (const node of nodes) {
    if ($isParagraphNode(node) && node.getChildrenSize() === 0 && nodes.length > 1) {
      continue;
    }
    if ($isElementNode(node) || ($isDecoratorNode(node) && !node.isInline())) {
      sanitizedNodes.push(node);
    } else {
      const p = $createParagraphNode();
      p.append(node);
      sanitizedNodes.push(p);
    }
  }

  if (sanitizedNodes.length > 0) {
    $insertNodes(sanitizedNodes);
  }
}
