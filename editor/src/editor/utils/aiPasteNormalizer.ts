import { isValidInlineMathContent } from './markdownTransformers';

const CUSTOM_AI_WRAPPER_TAGS = new Set([
  'response-element',
  'message-content',
  'model-response',
  'ucs-markdown',
  'ms-cmark-node',
  'code-block',
  'table-block',
  'markdown-renderer',
]);

/**
 * Extract raw LaTeX equation from a KaTeX, MathML, or MathJax DOM element.
 */
function extractLatexFromElement(el: Element): { equation: string; inline: boolean } | null {
  const explicit = el.getAttribute('data-equation') || el.getAttribute('data-math');
  if (explicit) {
    const isBlock =
      el.getAttribute('data-inline') === 'false' ||
      el.classList.contains('katex-display') ||
      el.classList.contains('math-block') ||
      el.classList.contains('math-display') ||
      el.getAttribute('display') === 'block';
    return { equation: explicit.trim(), inline: !isBlock };
  }

  const annotation = el.querySelector('annotation[encoding="application/x-tex"], annotation');
  if (annotation?.textContent) {
    const isBlock =
      el.classList.contains('katex-display') ||
      el.classList.contains('math-block') ||
      el.classList.contains('math-display') ||
      el.getAttribute('display') === 'block' ||
      el.closest('.katex-display, .math-block, .math-display') !== null;
    return { equation: annotation.textContent.trim(), inline: !isBlock };
  }

  const alttext = el.getAttribute('alttext');
  if (alttext) {
    const isBlock = el.getAttribute('display') === 'block';
    return { equation: alttext.trim(), inline: !isBlock };
  }

  // Fallback for MathJax or script[type="math/tex"]
  const scriptTex = el.querySelector('script[type^="math/tex"]');
  if (scriptTex?.textContent) {
    const isBlock = scriptTex.getAttribute('type')?.includes('mode=display') ?? false;
    return { equation: scriptTex.textContent.trim(), inline: !isBlock };
  }

  return null;
}

function createNormalizedMathElement(doc: Document, equation: string, inline: boolean): HTMLElement {
  const el = doc.createElement(inline ? 'span' : 'div');
  el.setAttribute('data-lexical-math', 'true');
  el.setAttribute('data-equation', equation);
  el.setAttribute('data-inline', String(inline));
  return el;
}

/**
 * Unwrap an element by moving its child nodes before it and removing the element.
 */
function unwrapElement(el: Element): void {
  const parent = el.parentNode;
  if (!parent) return;
  while (el.firstChild) {
    parent.insertBefore(el.firstChild, el);
  }
  parent.removeChild(el);
}

/**
 * Replace inline/block LaTeX delimiters inside plain HTML text nodes
 * (e.g. `\( ... \)`, `\[ ... \]`, `$$ ... $$`, `$ ... $`).
 */
function convertLatexDelimitersInTextNodes(doc: Document, root: Element): void {
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  let current = walker.nextNode();
  while (current) {
    const parentEl = current.parentElement;
    if (
      parentEl &&
      !parentEl.closest('pre, code, script, style, [data-lexical-math="true"]')
    ) {
      textNodes.push(current as Text);
    }
    current = walker.nextNode();
  }

  // Order matters: \[...\] and $$...$$ before \(...\) and $...$
  const latexRegex =
    /(\\\[[\s\S]+?\\\]|\$\$[\s\S]+?\$\$|\\\([^\n]+?\\\)|(?<!\\)\$([^\s$](?:[^$\n]*?[^\s$])?)(?<!\\)\$)/g;

  for (const textNode of textNodes) {
    const value = textNode.nodeValue;
    if (!value || (!value.includes('$') && !value.includes('\\(') && !value.includes('\\['))) {
      continue;
    }

    latexRegex.lastIndex = 0;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    const fragment = doc.createDocumentFragment();
    let replacedAny = false;

    while ((match = latexRegex.exec(value)) !== null) {
      const full = match[0];
      let equation = '';
      let inline = true;

      if (full.startsWith('\\[')) {
        equation = full.slice(2, -2).trim();
        inline = false;
      } else if (full.startsWith('$$')) {
        equation = full.slice(2, -2).trim();
        inline = false;
      } else if (full.startsWith('\\(')) {
        equation = full.slice(2, -2).trim();
        inline = true;
      } else if (full.startsWith('$')) {
        const inner = match[2] ?? full.slice(1, -1);
        if (!isValidInlineMathContent(inner)) {
          continue;
        }
        equation = inner.trim();
        inline = true;
      }

      if (!equation) continue;

      if (match.index > lastIndex) {
        fragment.appendChild(doc.createTextNode(value.slice(lastIndex, match.index)));
      }
      fragment.appendChild(createNormalizedMathElement(doc, equation, inline));
      lastIndex = match.index + full.length;
      replacedAny = true;
    }

    if (replacedAny) {
      if (lastIndex < value.length) {
        fragment.appendChild(doc.createTextNode(value.slice(lastIndex)));
      }
      textNode.parentNode?.replaceChild(fragment, textNode);
    }
  }
}

/**
 * Sanitize and normalize rich HTML copied from AI assistants (Gemini, ChatGPT,
 * Claude, Perplexity) so Lexical imports math, code blocks, lists, tables,
 * powers/subscripts, and prose cleanly without UI chrome or broken styles.
 */
export function normalizePastedHTML(html: string): string {
  if (!html || !html.trim()) return html;

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const body = doc.body;

  // 1. Remove scripts/styles and non-code UI buttons (keep .code-block-decoration until Step 3 extracts language)
  body
    .querySelectorAll(
      'script, style, noscript, button, [role="button"], mat-icon, .copy-button, .feedback-buttons, .source-footnotes, .citation-chip',
    )
    .forEach((el) => el.remove());

  // 2. Collapse KaTeX / MathML / MathJax containers into clean [data-lexical-math] nodes
  // Process outermost math wrappers first so nested <math> inside .katex isn't visited twice.
  const mathContainers = Array.from(
    body.querySelectorAll('.katex-display, .katex, .math-block, .math-inline, [data-math], mjx-container, math'),
  );
  for (const container of mathContainers) {
    if (!container.isConnected) continue;
    // Skip if inside an already-processed math element
    if (container.closest('[data-lexical-math="true"]')) continue;

    const extracted = extractLatexFromElement(container);
    if (extracted && extracted.equation) {
      const replacement = createNormalizedMathElement(doc, extracted.equation, extracted.inline);
      container.parentNode?.replaceChild(replacement, container);
    }
  }

  // Remove any orphaned KaTeX visual/mathml fragments
  body.querySelectorAll('.katex-html, .katex-mathml').forEach((el) => el.remove());

  // 3. Clean up AI code blocks (strip language header bars like "Python" + "Copy code", keep language)
  body.querySelectorAll('pre').forEach((pre) => {
    const codeEl = pre.querySelector('code');
    let language = '';

    // Check class="language-..." on code or pre
    const langMatch = `${codeEl?.className || ''} ${pre.className || ''}`.match(
      /language-([a-z0-9_+-]+)/i,
    );
    if (langMatch) {
      language = langMatch[1].toLowerCase();
    }

    // Check parent code-block wrapper for a language header label (Gemini/ChatGPT pattern)
    const wrapper = pre.closest('code-block, .code-block, [class*="code-block"], [class*="CodeBlock"]');
    if (wrapper) {
      const headerCandidates = Array.from(wrapper.children).filter(
        (child) => child !== pre && !child.contains(pre),
      );
      for (const header of headerCandidates) {
        if (!language) {
          const headerText = (header.textContent || '')
            .replace(/copy code/gi, '')
            .trim()
            .toLowerCase();
          if (headerText && /^[a-z0-9_+#.-]{1,20}$/i.test(headerText)) {
            language = headerText === 'c++' ? 'cpp' : headerText === 'c#' ? 'csharp' : headerText;
          }
        }
        header.remove();
      }
    }

    // Normalize <pre><code> contents so hljs spans/inline theme colors don't leak into CodeNode
    const rawCode = (codeEl?.textContent ?? pre.textContent ?? '').replace(/\u00a0/g, ' ');
    pre.removeAttribute('style');
    pre.removeAttribute('class');
    pre.innerHTML = '';
    const cleanCode = doc.createElement('code');
    if (language) {
      cleanCode.className = `language-${language}`;
    }
    cleanCode.textContent = rawCode;
    pre.appendChild(cleanCode);
  });

  // Remove any remaining orphaned code-block decoration elements
  body.querySelectorAll('.code-block-decoration').forEach((el) => el.remove());

  // 4. Convert styled spans (superscript, subscript, bold, italic) & strip AI theme colors
  body.querySelectorAll('span').forEach((span) => {
    if (span.getAttribute('data-lexical-math') === 'true') return;
    if (span.closest('pre, code')) return;

    const style = span.style;
    const vAlign = style.verticalAlign;
    const fontWeight = style.fontWeight;
    const fontStyle = style.fontStyle;

    if (vAlign === 'super') {
      const sup = doc.createElement('sup');
      while (span.firstChild) sup.appendChild(span.firstChild);
      span.parentNode?.replaceChild(sup, span);
      return;
    }
    if (vAlign === 'sub') {
      const sub = doc.createElement('sub');
      while (span.firstChild) sub.appendChild(span.firstChild);
      span.parentNode?.replaceChild(sub, span);
      return;
    }

    // Strip dark/light theme colors and font overrides from AI copy
    style.removeProperty('color');
    style.removeProperty('background-color');
    style.removeProperty('background');
    style.removeProperty('font-family');
    style.removeProperty('font-size');

    if ((fontWeight === 'bold' || parseInt(fontWeight, 10) >= 600) && !span.closest('strong, b')) {
      const strong = doc.createElement('strong');
      while (span.firstChild) strong.appendChild(span.firstChild);
      span.parentNode?.replaceChild(strong, span);
      return;
    }
    if (fontStyle === 'italic' && !span.closest('em, i')) {
      const em = doc.createElement('em');
      while (span.firstChild) em.appendChild(span.firstChild);
      span.parentNode?.replaceChild(em, span);
      return;
    }

    if (!span.getAttribute('style')) {
      span.removeAttribute('style');
    }
  });

  // Strip theme inline colors & font-family from block/inline elements
  body
    .querySelectorAll('p, div, li, ul, ol, h1, h2, h3, h4, h5, h6, blockquote, table, thead, tbody, tr, td, th, strong, em, a')
    .forEach((el) => {
      if (el.getAttribute('data-lexical-math') === 'true') return;
      const htmlEl = el as HTMLElement;
      htmlEl.style.removeProperty('color');
      htmlEl.style.removeProperty('background-color');
      htmlEl.style.removeProperty('background');
      htmlEl.style.removeProperty('font-family');
      if (!htmlEl.getAttribute('style')) {
        htmlEl.removeAttribute('style');
      }
    });

  // 5. Unwrap custom AI web components & redundant wrapper divs inside li/td/th
  Array.from(body.querySelectorAll('*')).forEach((el) => {
    const tag = el.tagName.toLowerCase();
    if (CUSTOM_AI_WRAPPER_TAGS.has(tag) || tag.includes('-')) {
      unwrapElement(el);
    }
  });

  // Flatten single <p> or <div> wrappers inside <td>, <th>, and <li> to avoid Lexical nesting glitches
  body.querySelectorAll('li > p:only-child, li > div:only-child, td > div:only-child, th > div:only-child').forEach((child) => {
    unwrapElement(child);
  });

  // 6. Convert any raw LaTeX delimiters inside HTML text nodes
  convertLatexDelimitersInTextNodes(doc, body);

  return body.innerHTML;
}

/**
 * Normalize AI-copied Markdown (e.g. Gemini's "Copy" button) by converting
 * `\(...\)` and `\[...\]` into `$...$` and `$$...$$` outside fenced code blocks.
 */
export function normalizeAIMarkdown(text: string): string {
  const normalized = text.replace(/\r\n/g, '\n');

  // Split by fenced code blocks so we never touch code examples
  const segments = normalized.split(/(```[\s\S]*?```)/g);
  return segments
    .map((segment, index) => {
      if (index % 2 === 1) return segment; // Inside fenced code block

      // Convert \[ ... \] to block $$ ... $$
      let out = segment.replace(/\\\[([\s\S]+?)\\\]/g, (_, inner: string) => {
        const eq = inner.trim();
        return `\n$$\n${eq}\n$$\n`;
      });

      // Convert \( ... \) to inline $...$
      out = out.replace(/\\\(([^\n]+?)\\\)/g, (_, inner: string) => {
        return `$${inner.trim()}$`;
      });

      return out;
    })
    .join('');
}

/**
 * Heuristic check to decide if plain text copied from the clipboard is Markdown / AI notes
 * (as opposed to normal unformatted prose).
 */
export function looksLikeMarkdown(text: string): boolean {
  if (!text || !text.trim()) return false;

  const patterns: RegExp[] = [
    /^#{1,6}\s+\S/m, // Headings
    /```[\s\S]*?```/, // Fenced code blocks
    /\*\*[^*\n]+\*\*/, // Bold
    /^\s*[-*+]\s+\S/m, // Unordered list
    /^\s*\d+\.\s+\S/m, // Ordered list
    /^\s*>\s+\S/m, // Blockquote
    /\[[^\]]+\]\([^)]+\)/, // Markdown link
    /^\|.+\|\s*\n\|[\s:|-]+\|/m, // Markdown table
    /^(?:---|\*\*\*|___)\s*$/m, // Horizontal rule
    /\$\$[\s\S]+?\$\$/, // Display math $$...$$
    /\\\[[\s\S]+?\\\]/, // Display math \[...\]
    /\\\([^\n]+?\\\)/, // Inline math \(...\)
    /(?<!\\)\$([^\s$](?:[^$\n]*?[^\s$])?)(?<!\\)\$/, // Inline math $...$
  ];

  // For single inline $...$ match, double-check it isn't bare currency
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      if (pattern.source.includes('\\$') && !pattern.source.includes('\\$\\$') && match[1]) {
        if (!isValidInlineMathContent(match[1])) continue;
      }
      return true;
    }
  }

  return false;
}
