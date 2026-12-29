import {
  $convertFromMarkdownString,
  TRANSFORMERS,
  type ElementTransformer,
  type MultilineElementTransformer,
  type TextFormatTransformer,
  type TextMatchTransformer,
  type Transformer,
  isTableRowDivider,
} from '@lexical/markdown';
import {
  $createHorizontalRuleNode,
  $isHorizontalRuleNode,
  HorizontalRuleNode,
} from '@lexical/react/LexicalHorizontalRuleNode';
import {
  $createTableCellNode,
  $createTableNode,
  $createTableRowNode,
  $isTableCellNode,
  $isTableNode,
  $isTableRowNode,
  TableCellHeaderStates,
  TableCellNode,
  TableNode,
  TableRowNode,
} from '@lexical/table';
import {
  $createParagraphNode,
  $createTextNode,
  type ElementNode,
  type LexicalNode,
  type TextNode,
} from 'lexical';
import { $createMathNode, $isMathNode, MathNode } from '../nodes/MathNode';

/**
 * Checks whether the inner content of `$...$` looks like math rather than
 * accidental currency (e.g. "$5 and $10").
 */
export function isValidInlineMathContent(inner: string): boolean {
  if (!inner || inner.trim().length === 0) return false;
  if (inner.startsWith(' ') || inner.endsWith(' ')) return false;
  // Reject bare currency-like amounts without operators/letters (e.g., "100", "12.50")
  if (/^\d[\d,.\s]*$/.test(inner)) return false;
  return true;
}

// ─── Superscript & Subscript Transformers ────────────────────────
export const SUPERSCRIPT_TRANSFORMER: TextFormatTransformer = {
  format: ['superscript'],
  intraword: true,
  tag: '^',
  type: 'text-format',
};

export const SUBSCRIPT_TRANSFORMER: TextFormatTransformer = {
  format: ['subscript'],
  intraword: true,
  tag: '~',
  type: 'text-format',
};

// ─── Horizontal Rule Transformer ─────────────────────────────────
export const HR_TRANSFORMER: ElementTransformer = {
  dependencies: [HorizontalRuleNode],
  export: (node: LexicalNode) => {
    return $isHorizontalRuleNode(node) ? '---' : null;
  },
  regExp: /^(---|\*\*\*|___)\s?$/,
  replace: (parentNode, _1, _2, isImport) => {
    const line = $createHorizontalRuleNode();
    if (isImport || parentNode.getNextSibling() != null) {
      parentNode.replace(line);
    } else {
      parentNode.insertBefore(line);
    }
    line.selectNext();
  },
  type: 'element',
};

// ─── Inline Math ($...$) Transformer ─────────────────────────────
export const EQUATION_INLINE_TRANSFORMER: TextMatchTransformer = {
  dependencies: [MathNode],
  export: (node: LexicalNode) => {
    if (!$isMathNode(node)) return null;
    if (node.getInline()) {
      return `$${node.getEquation()}$`;
    }
    return `$$\n${node.getEquation()}\n$$`;
  },
  importRegExp: /(?<!\$)\$([^\s$](?:[^$\n]*?[^\s$])?)\$(?!\$)/,
  regExp: /\$([^\s$](?:[^$\n]*?[^\s$])?)\$$/,
  replace: (textNode: TextNode, match: RegExpMatchArray) => {
    const equation = match[1];
    if (!isValidInlineMathContent(equation)) return;
    const mathNode = $createMathNode(equation, true);
    textNode.replace(mathNode);
  },
  trigger: '$',
  type: 'text-match',
};

// ─── Block Math ($$...$$) Transformer ────────────────────────────
export const EQUATION_BLOCK_TRANSFORMER: MultilineElementTransformer = {
  dependencies: [MathNode],
  export: (node: LexicalNode) => {
    if (!$isMathNode(node)) return null;
    if (!node.getInline()) {
      return `$$\n${node.getEquation()}\n$$`;
    }
    return null;
  },
  regExpStart: /^\s*\$\$(.*)$/,
  regExpEnd: /^(.*)\$\$\s*$/,
  handleImportAfterStartMatch: ({ lines, rootNode, startLineIndex, startMatch }) => {
    const afterStart = startMatch[1] ?? '';
    // Single-line $$ equation $$
    const sameLineEnd = afterStart.match(/^(.*)\$\$\s*$/);
    if (sameLineEnd && afterStart.trim() !== '') {
      const equation = sameLineEnd[1].trim();
      if (equation) {
        const mathNode = $createMathNode(equation, false);
        rootNode.append(mathNode);
        return [true, startLineIndex];
      }
    }

    // Multi-line $$\n...\n$$
    const collected: string[] = [];
    if (afterStart.trim()) {
      collected.push(afterStart);
    }
    for (let i = startLineIndex + 1; i < lines.length; i++) {
      const line = lines[i];
      const endMatch = line.match(/^(.*)\$\$\s*$/);
      if (endMatch) {
        if (endMatch[1].trim()) {
          collected.push(endMatch[1]);
        }
        const equation = collected.join('\n').trim();
        if (equation) {
          rootNode.append($createMathNode(equation, false));
          return [true, i];
        }
        return [false, startLineIndex];
      }
      collected.push(line);
    }
    return null;
  },
  replace: (rootNode, _children, _startMatch, _endMatch, linesInBetween) => {
    const equation = (linesInBetween || []).join('\n').trim();
    if (!equation) return false;
    rootNode.append($createMathNode(equation, false));
    return true;
  },
  type: 'multiline-element',
};

// ─── Markdown Table Transformer ──────────────────────────────────
function parseTableCellsFromLine(line: string): string[] {
  const trimmed = line.trim();
  const stripped = trimmed.replace(/^\|/, '').replace(/\|$/, '');
  return stripped.split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, '|'));
}

function createTableRowFromCells(cells: string[], isHeader: boolean): TableRowNode {
  const row = $createTableRowNode();
  const headerState = isHeader ? TableCellHeaderStates.ROW : TableCellHeaderStates.NO_STATUS;
  cells.forEach((cellText) => {
    const cell = $createTableCellNode(headerState);
    const p = $createParagraphNode();
    if (cellText) {
      $convertFromMarkdownString(cellText, INLINE_MARKDOWN_TRANSFORMERS, p, true);
      if (p.getChildrenSize() === 0) {
        p.append($createTextNode(cellText));
      }
    }
    cell.append(p);
    row.append(cell);
  });
  return row;
}

export const TABLE_TRANSFORMER: MultilineElementTransformer = {
  dependencies: [TableNode, TableRowNode, TableCellNode],
  export: (node: LexicalNode, traverseChildren: (node: ElementNode) => string) => {
    if (!$isTableNode(node)) return null;
    const rows = node.getChildren().filter($isTableRowNode);
    if (rows.length === 0) return null;

    const mdRows: string[] = [];
    let colCount = 0;

    rows.forEach((row, rowIdx) => {
      const cells = row.getChildren().filter($isTableCellNode);
      if (rowIdx === 0) colCount = cells.length;
      const cellTexts = cells.map((cell) => {
        const text = traverseChildren(cell).replace(/\n+/g, ' ').replace(/\|/g, '\\|').trim();
        return text || ' ';
      });
      mdRows.push(`| ${cellTexts.join(' | ')} |`);
      if (rowIdx === 0) {
        mdRows.push(`| ${Array(Math.max(1, colCount)).fill('---').join(' | ')} |`);
      }
    });

    return mdRows.join('\n');
  },
  regExpStart: /^\s*\|(.+)\|\s*$/,
  regExpEnd: { optional: true, regExp: /^$/ },
  handleImportAfterStartMatch: ({ lines, rootNode, startLineIndex }) => {
    if (startLineIndex + 1 >= lines.length) return null;
    const dividerLine = lines[startLineIndex + 1];
    if (!isTableRowDivider(dividerLine)) return null;

    const headerCells = parseTableCellsFromLine(lines[startLineIndex]);
    if (headerCells.length === 0) return null;

    const table = $createTableNode();
    table.append(createTableRowFromCells(headerCells, true));

    let lastLineIndex = startLineIndex + 1;
    for (let i = startLineIndex + 2; i < lines.length; i++) {
      const line = lines[i];
      if (!/^\s*\|(.+)\|\s*$/.test(line) || isTableRowDivider(line)) {
        break;
      }
      const rowCells = parseTableCellsFromLine(line);
      // Normalize column count to header width
      while (rowCells.length < headerCells.length) rowCells.push('');
      if (rowCells.length > headerCells.length) rowCells.length = headerCells.length;
      table.append(createTableRowFromCells(rowCells, false));
      lastLineIndex = i;
    }

    rootNode.append(table);
    return [true, lastLineIndex];
  },
  replace: () => false,
  type: 'multiline-element',
};

// Inline-only transformers for cell contents (avoids infinite recursion with TABLE_TRANSFORMER)
export const INLINE_MARKDOWN_TRANSFORMERS: Transformer[] = [
  EQUATION_INLINE_TRANSFORMER,
  SUPERSCRIPT_TRANSFORMER,
  SUBSCRIPT_TRANSFORMER,
  ...TRANSFORMERS.filter((t) => t.type === 'text-format' || t.type === 'text-match'),
];

export const EDITOR_TRANSFORMERS: Transformer[] = [
  EQUATION_BLOCK_TRANSFORMER,
  EQUATION_INLINE_TRANSFORMER,
  HR_TRANSFORMER,
  TABLE_TRANSFORMER,
  SUPERSCRIPT_TRANSFORMER,
  SUBSCRIPT_TRANSFORMER,
  ...TRANSFORMERS,
];
