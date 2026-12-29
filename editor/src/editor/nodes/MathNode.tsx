import {
  $applyNodeReplacement,
  $getNodeByKey,
  $getSelection,
  $isNodeSelection,
  CLICK_COMMAND,
  COMMAND_PRIORITY_LOW,
  createCommand,
  DecoratorNode,
  KEY_BACKSPACE_COMMAND,
  KEY_DELETE_COMMAND,
  type DOMConversionMap,
  type DOMConversionOutput,
  type DOMExportOutput,
  type EditorConfig,
  type LexicalCommand,
  type LexicalNode,
  type NodeKey,
  type SerializedLexicalNode,
  type Spread,
} from 'lexical';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalNodeSelection } from '@lexical/react/useLexicalNodeSelection';
import { mergeRegister } from '@lexical/utils';
import katex from 'katex';

// ─── Types ───────────────────────────────────────────────────────
export interface MathPayload {
  equation: string;
  inline?: boolean;
  key?: NodeKey;
}

export type SerializedMathNode = Spread<
  {
    equation: string;
    inline: boolean;
  },
  SerializedLexicalNode
>;

export interface MathSnippet {
  label: string;
  latex: string;
  title: string;
}

export const MATH_SNIPPETS: MathSnippet[] = [
  { label: 'xⁿ', latex: 'x^{n}', title: 'Power / Exponent' },
  { label: 'xᵢ', latex: 'x_{i}', title: 'Subscript / Index' },
  { label: 'a/b', latex: '\\frac{a}{b}', title: 'Fraction' },
  { label: '√x', latex: '\\sqrt{x}', title: 'Square root' },
  { label: '∑', latex: '\\sum_{i=1}^{n}', title: 'Summation' },
  { label: '∫', latex: '\\int_{a}^{b}', title: 'Integral' },
  { label: 'lim', latex: '\\lim_{x \\to \\infty}', title: 'Limit' },
  { label: '±', latex: '\\pm', title: 'Plus-minus' },
  { label: '≠', latex: '\\neq', title: 'Not equal' },
  { label: '≤', latex: '\\leq', title: 'Less than or equal' },
  { label: '≥', latex: '\\geq', title: 'Greater than or equal' },
  { label: 'α', latex: '\\alpha', title: 'Alpha' },
  { label: 'θ', latex: '\\theta', title: 'Theta' },
  { label: 'π', latex: '\\pi', title: 'Pi' },
];

// ─── Commands ────────────────────────────────────────────────────
export const INSERT_MATH_COMMAND: LexicalCommand<MathPayload> =
  createCommand('INSERT_MATH_COMMAND');

// ─── KaTeX Render Helper ─────────────────────────────────────────
export function renderKatexHTML(equation: string, displayMode: boolean): { html: string; isError: boolean } {
  const trimmed = equation.trim();
  if (!trimmed) {
    return { html: '<span class="rte-math--error">Empty formula</span>', isError: true };
  }
  try {
    const html = katex.renderToString(trimmed, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    });
    return { html, isError: false };
  } catch {
    return { html: trimmed, isError: true };
  }
}

// ─── DOM Extraction Helpers ──────────────────────────────────────
function extractTexFromMathElement(el: HTMLElement): { equation: string; inline: boolean } | null {
  const explicitEq = el.getAttribute('data-equation');
  if (explicitEq !== null) {
    const inlineAttr = el.getAttribute('data-inline');
    const isBlock =
      inlineAttr === 'false' ||
      el.tagName.toLowerCase() === 'div' ||
      el.classList.contains('rte-math--block') ||
      el.classList.contains('katex-display');
    return { equation: explicitEq, inline: !isBlock };
  }

  // KaTeX / MathML annotation (used by Gemini, ChatGPT, KaTeX, Wikipedia, etc.)
  const annotation = el.querySelector('annotation[encoding="application/x-tex"], annotation');
  if (annotation?.textContent) {
    const isBlock =
      el.classList.contains('katex-display') ||
      el.getAttribute('display') === 'block' ||
      el.closest('.katex-display, .math-block, .math-display') !== null;
    return { equation: annotation.textContent.trim(), inline: !isBlock };
  }

  // MathML alttext attribute
  const alttext = el.getAttribute('alttext') || el.getAttribute('data-math');
  if (alttext) {
    const isBlock = el.getAttribute('display') === 'block' || el.tagName.toLowerCase() === 'div';
    return { equation: alttext.trim(), inline: !isBlock };
  }

  return null;
}

function $convertMathElement(domNode: HTMLElement): DOMConversionOutput | null {
  const extracted = extractTexFromMathElement(domNode);
  if (!extracted || !extracted.equation) return null;
  const node = $createMathNode(extracted.equation, extracted.inline);
  return { node };
}

// ─── Math Component ──────────────────────────────────────────────
interface MathComponentProps {
  equation: string;
  inline: boolean;
  nodeKey: NodeKey;
}

function MathComponent({ equation, inline, nodeKey }: MathComponentProps): React.ReactElement {
  const [editor] = useLexicalComposerContext();
  const [isSelected, setSelected, clearSelection] = useLexicalNodeSelection(nodeKey);
  const [isEditing, setIsEditing] = useState(false);
  const [draftEquation, setDraftEquation] = useState(equation);
  const [draftInline, setDraftInline] = useState(inline);
  const [popoverPos, setPopoverPos] = useState<{ top: number; left: number } | null>(null);

  const containerRef = useRef<HTMLSpanElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setDraftEquation(equation);
    setDraftInline(inline);
  }, [equation, inline]);

  const { html } = useMemo(() => renderKatexHTML(equation, !inline), [equation, inline]);
  const preview = useMemo(() => renderKatexHTML(draftEquation, !draftInline), [draftEquation, draftInline]);

  const updatePopoverPosition = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popoverWidth = Math.min(420, window.innerWidth - 24);
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - popoverWidth - 12));
    const spaceBelow = window.innerHeight - rect.bottom;
    const top = spaceBelow > 290 ? rect.bottom + 8 : Math.max(12, rect.top - 290);
    setPopoverPos({ top, left });
  }, []);

  const openEditor = useCallback(() => {
    if (!editor.isEditable()) return;
    setDraftEquation(equation);
    setDraftInline(inline);
    updatePopoverPosition();
    setIsEditing(true);
    setTimeout(() => {
      textareaRef.current?.focus();
      textareaRef.current?.select();
    }, 30);
  }, [editor, equation, inline, updatePopoverPosition]);

  const commitEdit = useCallback(() => {
    const trimmed = draftEquation.trim();
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if ($isMathNode(node)) {
        if (!trimmed) {
          node.remove();
        } else {
          node.setEquation(trimmed);
          node.setInline(draftInline);
        }
      }
    });
    setIsEditing(false);
    editor.focus();
  }, [draftEquation, draftInline, editor, nodeKey]);

  const deleteNode = useCallback(() => {
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if ($isMathNode(node)) {
        node.remove();
      }
    });
    setIsEditing(false);
    editor.focus();
  }, [editor, nodeKey]);

  const insertSnippet = useCallback((latex: string) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      setDraftEquation((prev) => (prev ? `${prev} ${latex}` : latex));
      return;
    }
    const start = textarea.selectionStart ?? draftEquation.length;
    const end = textarea.selectionEnd ?? draftEquation.length;
    const next = draftEquation.slice(0, start) + latex + draftEquation.slice(end);
    setDraftEquation(next);
    requestAnimationFrame(() => {
      textarea.focus();
      const cursor = start + latex.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  }, [draftEquation]);

  // Selection & keyboard deletion
  const onDelete = useCallback(
    (event: KeyboardEvent) => {
      if (isEditing) return false;
      if (isSelected && $isNodeSelection($getSelection())) {
        event.preventDefault();
        const node = $getNodeByKey(nodeKey);
        if ($isMathNode(node)) {
          node.remove();
          return true;
        }
      }
      return false;
    },
    [isEditing, isSelected, nodeKey],
  );

  useEffect(() => {
    return mergeRegister(
      editor.registerCommand<MouseEvent>(
        CLICK_COMMAND,
        (event) => {
          const target = event.target as Node | null;
          if (containerRef.current && target && containerRef.current.contains(target)) {
            if (!event.shiftKey) {
              clearSelection();
            }
            setSelected(true);
            openEditor();
            return true;
          }
          return false;
        },
        COMMAND_PRIORITY_LOW,
      ),
      editor.registerCommand(KEY_DELETE_COMMAND, onDelete, COMMAND_PRIORITY_LOW),
      editor.registerCommand(KEY_BACKSPACE_COMMAND, onDelete, COMMAND_PRIORITY_LOW),
    );
  }, [editor, clearSelection, setSelected, openEditor, onDelete]);

  // Close popover on outside click
  useEffect(() => {
    if (!isEditing) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        containerRef.current &&
        !containerRef.current.contains(target)
      ) {
        commitEdit();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('resize', updatePopoverPosition);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('resize', updatePopoverPosition);
    };
  }, [isEditing, commitEdit, updatePopoverPosition]);

  return (
    <>
      <span
        ref={containerRef}
        className={isSelected ? 'rte-math--selected' : undefined}
        title={editor.isEditable() ? 'Click to edit equation' : equation}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {isEditing &&
        popoverPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            className="rte-math-popover"
            style={{ top: popoverPos.top, left: popoverPos.left }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="rte-math-popover-header">
              <span>Edit LaTeX Expression</span>
              <div className="rte-math-mode-toggle">
                <button
                  type="button"
                  className={`rte-math-mode-btn ${draftInline ? 'rte-math-mode-btn--active' : ''}`}
                  onClick={() => setDraftInline(true)}
                >
                  Inline
                </button>
                <button
                  type="button"
                  className={`rte-math-mode-btn ${!draftInline ? 'rte-math-mode-btn--active' : ''}`}
                  onClick={() => setDraftInline(false)}
                >
                  Block
                </button>
              </div>
            </div>

            <textarea
              ref={textareaRef}
              className="rte-math-textarea"
              value={draftEquation}
              onChange={(e) => setDraftEquation(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setIsEditing(false);
                  editor.focus();
                } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey || draftInline)) {
                  e.preventDefault();
                  commitEdit();
                }
              }}
              placeholder="e.g. x^2 + y^2 = z^2"
            />

            <div className="rte-math-snippets">
              {MATH_SNIPPETS.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  className="rte-math-snippet-btn"
                  title={s.title}
                  onClick={() => insertSnippet(s.latex)}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div
              className="rte-math-preview"
              dangerouslySetInnerHTML={{ __html: preview.html }}
            />

            <div className="rte-math-popover-actions">
              <button
                type="button"
                className="rte-dialog-btn rte-dialog-btn--danger"
                onClick={deleteNode}
              >
                Delete
              </button>
              <div className="rte-dialog-actions-right">
                <button
                  type="button"
                  className="rte-dialog-btn rte-dialog-btn--secondary"
                  onClick={() => {
                    setIsEditing(false);
                    editor.focus();
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="rte-dialog-btn rte-dialog-btn--primary"
                  onClick={commitEdit}
                >
                  Done
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

// ─── MathNode ────────────────────────────────────────────────────
export class MathNode extends DecoratorNode<React.ReactElement> {
  __equation: string;
  __inline: boolean;

  static getType(): string {
    return 'math';
  }

  static clone(node: MathNode): MathNode {
    return new MathNode(node.__equation, node.__inline, node.__key);
  }

  static importJSON(serializedNode: SerializedMathNode): MathNode {
    return $createMathNode(serializedNode.equation, serializedNode.inline);
  }

  static importDOM(): DOMConversionMap | null {
    return {
      span: (node: Node) => {
        const el = node as HTMLElement;
        if (
          el.getAttribute('data-lexical-math') === 'true' ||
          el.classList.contains('katex') ||
          el.classList.contains('rte-math')
        ) {
          return {
            conversion: $convertMathElement,
            priority: 2,
          };
        }
        return null;
      },
      div: (node: Node) => {
        const el = node as HTMLElement;
        if (
          el.getAttribute('data-lexical-math') === 'true' ||
          el.classList.contains('katex-display') ||
          el.classList.contains('rte-math--block')
        ) {
          return {
            conversion: $convertMathElement,
            priority: 2,
          };
        }
        return null;
      },
      math: () => ({
        conversion: $convertMathElement,
        priority: 2,
      }),
    };
  }

  constructor(equation = '', inline = true, key?: NodeKey) {
    super(key);
    this.__equation = equation;
    this.__inline = inline;
  }

  exportJSON(): SerializedMathNode {
    return {
      equation: this.__equation,
      inline: this.__inline,
      type: 'math',
      version: 1,
    };
  }

  createDOM(_config: EditorConfig): HTMLElement {
    const el = document.createElement(this.__inline ? 'span' : 'div');
    el.className = `rte-math ${this.__inline ? 'rte-math--inline' : 'rte-math--block'}`;
    return el;
  }

  updateDOM(prevNode: MathNode): boolean {
    return prevNode.__inline !== this.__inline;
  }

  exportDOM(): DOMExportOutput {
    const element = document.createElement(this.__inline ? 'span' : 'div');
    element.className = `rte-math ${this.__inline ? 'rte-math--inline' : 'rte-math--block'}`;
    element.setAttribute('data-lexical-math', 'true');
    element.setAttribute('data-equation', this.__equation);
    element.setAttribute('data-inline', String(this.__inline));
    const { html } = renderKatexHTML(this.__equation, !this.__inline);
    element.innerHTML = html;
    return { element };
  }

  getEquation(): string {
    return this.__equation;
  }

  setEquation(equation: string): void {
    const writable = this.getWritable();
    writable.__equation = equation;
  }

  getInline(): boolean {
    return this.__inline;
  }

  setInline(inline: boolean): void {
    const writable = this.getWritable();
    writable.__inline = inline;
  }

  isInline(): boolean {
    return this.__inline;
  }

  getTextContent(): string {
    return this.__inline ? `$${this.__equation}$` : `$$${this.__equation}$$`;
  }

  decorate(): React.ReactElement {
    return (
      <MathComponent
        equation={this.__equation}
        inline={this.__inline}
        nodeKey={this.getKey()}
      />
    );
  }
}

export function $createMathNode(equation = '', inline = true): MathNode {
  return $applyNodeReplacement(new MathNode(equation, inline));
}

export function $isMathNode(node: LexicalNode | null | undefined): node is MathNode {
  return node instanceof MathNode;
}
