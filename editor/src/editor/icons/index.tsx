import React from "react";

export interface IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  strokeWidth?: number | string;
  color?: string;
}

type SvgNode =
  | ["path", { d: string }]
  | ["rect", { x: number; y: number; width: number; height: number; rx?: number; ry?: number }]
  | ["circle", { cx: number; cy: number; r: number }]
  | ["line", { x1: number; y1: number; x2: number; y2: number }]
  | ["polyline", { points: string }]
  | ["polygon", { points: string }];

function createIcon(displayName: string, nodes: SvgNode[]) {
  const IconComponent = React.forwardRef<SVGSVGElement, IconProps>(
    (
      {
        size = 24,
        color = "currentColor",
        strokeWidth = 2,
        className,
        children,
        ...rest
      },
      ref,
    ) => (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
        {...rest}
      >
        {nodes.map(([tag, attrs], index) =>
          React.createElement(tag, { key: index, ...attrs }),
        )}
        {children}
      </svg>
    ),
  );
  IconComponent.displayName = displayName;
  return IconComponent;
}

// Typography & Formatting
export const Type = createIcon("Type", [
  ["polyline", { points: "4 7 4 4 20 4 20 7" }],
  ["line", { x1: 9, y1: 20, x2: 15, y2: 20 }],
  ["line", { x1: 12, y1: 4, x2: 12, y2: 20 }],
]);

export const Heading1 = createIcon("Heading1", [
  ["path", { d: "M4 12h8" }],
  ["path", { d: "M4 18V6" }],
  ["path", { d: "M12 18V6" }],
  ["path", { d: "m17 12 3-2v8" }],
]);

export const Heading2 = createIcon("Heading2", [
  ["path", { d: "M4 12h8" }],
  ["path", { d: "M4 18V6" }],
  ["path", { d: "M12 18V6" }],
  ["path", { d: "M21 18h-4c0-4 4-3 4-6 0-1.5-2-2.5-4-1" }],
]);

export const Heading3 = createIcon("Heading3", [
  ["path", { d: "M4 12h8" }],
  ["path", { d: "M4 18V6" }],
  ["path", { d: "M12 18V6" }],
  ["path", { d: "M17.5 10.5c1.7-1 3.5 0 3.5 1.5a2 2 0 0 1-2 2" }],
  ["path", { d: "M17 17.5c2 1.5 4 .3 4-1.5a2 2 0 0 0-2-2" }],
]);

export const Bold = createIcon("Bold", [
  ["path", { d: "M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8" }],
]);

export const Italic = createIcon("Italic", [
  ["line", { x1: 19, y1: 4, x2: 10, y2: 4 }],
  ["line", { x1: 14, y1: 20, x2: 5, y2: 20 }],
  ["line", { x1: 15, y1: 4, x2: 9, y2: 20 }],
]);

export const Underline = createIcon("Underline", [
  ["path", { d: "M6 4v6a6 6 0 0 0 12 0V4" }],
  ["line", { x1: 4, y1: 20, x2: 20, y2: 20 }],
]);

export const Strikethrough = createIcon("Strikethrough", [
  ["path", { d: "M16 4H9a3 3 0 0 0-2.83 4" }],
  ["path", { d: "M14 12a4 4 0 0 1 0 8H6" }],
  ["line", { x1: 4, y1: 12, x2: 20, y2: 12 }],
]);

export const Code = createIcon("Code", [
  ["polyline", { points: "16 18 22 12 16 6" }],
  ["polyline", { points: "8 6 2 12 8 18" }],
]);

export const CodeXml = createIcon("CodeXml", [
  ["path", { d: "m18 16 4-4-4-4" }],
  ["path", { d: "m6 8-4 4 4 4" }],
  ["path", { d: "m14.5 4-5 16" }],
]);

export const TextQuote = createIcon("TextQuote", [
  ["path", { d: "M17 6H3" }],
  ["path", { d: "M21 12H8" }],
  ["path", { d: "M21 18H8" }],
  ["path", { d: "M3 12v6" }],
]);

// Alignment
export const AlignLeft = createIcon("AlignLeft", [
  ["path", { d: "M15 12H3" }],
  ["path", { d: "M17 18H3" }],
  ["path", { d: "M21 6H3" }],
]);

export const AlignCenter = createIcon("AlignCenter", [
  ["path", { d: "M17 12H7" }],
  ["path", { d: "M19 18H5" }],
  ["path", { d: "M21 6H3" }],
]);

export const AlignRight = createIcon("AlignRight", [
  ["path", { d: "M21 12H9" }],
  ["path", { d: "M21 18H7" }],
  ["path", { d: "M21 6H3" }],
]);

export const AlignJustify = createIcon("AlignJustify", [
  ["path", { d: "M3 12h18" }],
  ["path", { d: "M3 18h18" }],
  ["path", { d: "M3 6h18" }],
]);

// Lists
export const List = createIcon("List", [
  ["path", { d: "M3 12h.01" }],
  ["path", { d: "M3 18h.01" }],
  ["path", { d: "M3 6h.01" }],
  ["path", { d: "M8 12h13" }],
  ["path", { d: "M8 18h13" }],
  ["path", { d: "M8 6h13" }],
]);

export const ListOrdered = createIcon("ListOrdered", [
  ["path", { d: "M10 12h11" }],
  ["path", { d: "M10 18h11" }],
  ["path", { d: "M10 6h11" }],
  ["path", { d: "M4 10h2" }],
  ["path", { d: "M4 6h1v4" }],
  ["path", { d: "M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" }],
]);

export const ListChecks = createIcon("ListChecks", [
  ["path", { d: "m3 17 2 2 4-4" }],
  ["path", { d: "m3 7 2 2 4-4" }],
  ["path", { d: "M13 6h8" }],
  ["path", { d: "M13 12h8" }],
  ["path", { d: "M13 18h8" }],
]);

// Insert & Media
export const Plus = createIcon("Plus", [
  ["path", { d: "M5 12h14" }],
  ["path", { d: "M12 5v14" }],
]);

export const Link = createIcon("Link", [
  ["path", { d: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" }],
  ["path", { d: "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" }],
]);

export const Link2 = createIcon("Link2", [
  ["path", { d: "M9 17H7A5 5 0 0 1 7 7h2" }],
  ["path", { d: "M15 7h2a5 5 0 1 1 0 10h-2" }],
  ["line", { x1: 8, y1: 12, x2: 16, y2: 12 }],
]);

export const Unlink = createIcon("Unlink", [
  ["path", { d: "m18.84 12.25 1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.006 5.006 0 0 0-6.95 0l-1.72 1.71" }],
  ["path", { d: "m5.17 11.75-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.006 5.006 0 0 0 6.95 0l1.71-1.71" }],
  ["line", { x1: 8, y1: 2, x2: 8, y2: 5 }],
  ["line", { x1: 2, y1: 8, x2: 5, y2: 8 }],
  ["line", { x1: 16, y1: 19, x2: 16, y2: 22 }],
  ["line", { x1: 19, y1: 16, x2: 22, y2: 16 }],
]);

export const Image = createIcon("Image", [
  ["rect", { width: 18, height: 18, x: 3, y: 3, rx: 2, ry: 2 }],
  ["circle", { cx: 9, cy: 9, r: 2 }],
  ["path", { d: "m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" }],
]);

export const Video = createIcon("Video", [
  ["path", { d: "m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5" }],
  ["rect", { x: 2, y: 6, width: 14, height: 12, rx: 2 }],
]);

export const Table = createIcon("Table", [
  ["path", { d: "M12 3v18" }],
  ["rect", { width: 18, height: 18, x: 3, y: 3, rx: 2 }],
  ["path", { d: "M3 9h18" }],
  ["path", { d: "M3 15h18" }],
]);

export const Minus = createIcon("Minus", [
  ["path", { d: "M5 12h14" }],
]);

// History, Viewport & Toolbar Actions
export const Undo2 = createIcon("Undo2", [
  ["path", { d: "M9 14 4 9l5-5" }],
  ["path", { d: "M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11" }],
]);

export const Redo2 = createIcon("Redo2", [
  ["path", { d: "m15 14 5-5-5-5" }],
  ["path", { d: "M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13" }],
]);

export const Maximize = createIcon("Maximize", [
  ["path", { d: "M8 3H5a2 2 0 0 0-2 2v3" }],
  ["path", { d: "M21 8V5a2 2 0 0 0-2-2h-3" }],
  ["path", { d: "M3 16v3a2 2 0 0 0 2 2h3" }],
  ["path", { d: "M16 21h3a2 2 0 0 0 2-2v-3" }],
]);

export const Minimize = createIcon("Minimize", [
  ["path", { d: "M8 3v3a2 2 0 0 1-2 2H3" }],
  ["path", { d: "M21 8h-3a2 2 0 0 1-2-2V3" }],
  ["path", { d: "M3 16h3a2 2 0 0 1 2 2v3" }],
  ["path", { d: "M16 21v-3a2 2 0 0 1 2-2h3" }],
]);

export const Settings2 = createIcon("Settings2", [
  ["path", { d: "M20 7h-9" }],
  ["path", { d: "M14 17H5" }],
  ["circle", { cx: 17, cy: 17, r: 3 }],
  ["circle", { cx: 7, cy: 7, r: 3 }],
]);

export const MoreHorizontal = createIcon("MoreHorizontal", [
  ["circle", { cx: 12, cy: 12, r: 1 }],
  ["circle", { cx: 19, cy: 12, r: 1 }],
  ["circle", { cx: 5, cy: 12, r: 1 }],
]);

export const Check = createIcon("Check", [
  ["path", { d: "M20 6 9 17l-5-5" }],
]);

export const Copy = createIcon("Copy", [
  ["rect", { width: 14, height: 14, x: 8, y: 8, rx: 2, ry: 2 }],
  ["path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" }],
]);

export const Trash2 = createIcon("Trash2", [
  ["path", { d: "M3 6h18" }],
  ["path", { d: "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" }],
  ["path", { d: "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" }],
  ["line", { x1: 10, y1: 11, x2: 10, y2: 17 }],
  ["line", { x1: 14, y1: 11, x2: 14, y2: 17 }],
]);

export const Loader2 = createIcon("Loader2", [
  ["path", { d: "M21 12a9 9 0 1 1-6.219-8.56" }],
]);

// Table & Borders
export const Square = createIcon("Square", [
  ["rect", { width: 18, height: 18, x: 3, y: 3, rx: 2 }],
]);

export const SquareDashed = createIcon("SquareDashed", [
  ["path", { d: "M5 3a2 2 0 0 0-2 2" }],
  ["path", { d: "M19 3a2 2 0 0 1 2 2" }],
  ["path", { d: "M21 19a2 2 0 0 1-2 2" }],
  ["path", { d: "M5 21a2 2 0 0 1-2-2" }],
  ["path", { d: "M9 3h1" }],
  ["path", { d: "M9 21h1" }],
  ["path", { d: "M14 3h1" }],
  ["path", { d: "M14 21h1" }],
  ["path", { d: "M3 9v1" }],
  ["path", { d: "M21 9v1" }],
  ["path", { d: "M3 14v1" }],
  ["path", { d: "M21 14v1" }],
]);

export const ArrowUpToLine = createIcon("ArrowUpToLine", [
  ["path", { d: "M5 3h14" }],
  ["path", { d: "m18 13-6-6-6 6" }],
  ["path", { d: "M12 7v14" }],
]);

export const ArrowDownToLine = createIcon("ArrowDownToLine", [
  ["path", { d: "M12 17V3" }],
  ["path", { d: "m6 11 6 6 6-6" }],
  ["path", { d: "M19 21H5" }],
]);

export const ArrowLeftToLine = createIcon("ArrowLeftToLine", [
  ["path", { d: "M3 19V5" }],
  ["path", { d: "m13 6-6 6 6 6" }],
  ["path", { d: "M7 12h14" }],
]);

export const ArrowRightToLine = createIcon("ArrowRightToLine", [
  ["path", { d: "M17 12H3" }],
  ["path", { d: "m11 18 6-6-6-6" }],
  ["path", { d: "M21 5v14" }],
]);

// Math & Scripts
export const Superscript = createIcon("Superscript", [
  ["path", { d: "m4 19 8-8" }],
  ["path", { d: "m12 19-8-8" }],
  ["path", { d: "M20 12h-4c0-1.5.442-2 1.5-2.5S20 8.334 20 7.002c0-.472-.17-.93-.484-1.29a2.105 2.105 0 0 0-2.617-.436c-.42.239-.738.614-.899 1.06" }],
]);

export const Subscript = createIcon("Subscript", [
  ["path", { d: "m4 5 8 8" }],
  ["path", { d: "m12 5-8 8" }],
  ["path", { d: "M20 19h-4c0-1.5.44-2 1.5-2.5S20 15.33 20 14c0-.47-.17-.93-.48-1.29a2.11 2.11 0 0 0-2.62-.44c-.42.24-.74.62-.9 1.07" }],
]);

export const Sigma = createIcon("Sigma", [
  ["path", { d: "M18 7V5a1 1 0 0 0-1-1H6.5a.5.5 0 0 0-.4.8l4.5 6a2 2 0 0 1 0 2.4l-4.5 6a.5.5 0 0 0 .4.8H17a1 1 0 0 0 1-1v-2" }],
]);
