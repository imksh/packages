# @imksh/editor

A modern, reusable Lexical-based rich text editor component for React. Production-ready with comprehensive formatting, **KaTeX mathematical expressions**, **superscript/subscript**, **AI-note copy & paste normalization** (Gemini, ChatGPT, Claude), embedded media/YouTube support, resizable tables, custom toolbar buttons, and an intuitive responsive toolbar.

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![npm version](https://img.shields.io/npm/v/@imksh/editor)
![TypeScript](https://img.shields.io/badge/Built%20with-TypeScript-blue)

> Building for **React Native / Expo**? Use [`@imksh/editor-react-native`](../editor-react-native/README.md) — an offline-ready WebView bridge with touch resizing, inlined KaTeX `.woff2` fonts, and zero `react-dom` config.

## Screenshots

### Light Theme

![Light Theme](docs/images/editor-light.png)

### Dark Theme

![Dark Theme](docs/images/editor-dark.png)

## Features

- ✨ **Rich Text Formatting**: Bold, italic, underline, strikethrough, **superscript** (`x²`), **subscript** (`x₂`), inline code
- ∑ **Mathematical Expressions (LaTeX / KaTeX)**: Inline (`$...$`) and display/block (`$$...$$`) equations with live preview dialog, quick-insert math snippets, click-to-edit popover, and full HTML/Markdown/JSON round-tripping
- 🤖 **AI Notes Copy & Paste (Gemini / ChatGPT / Claude)**:
  - **Rich HTML paste**: Collapses rendered `.katex` / `<math>` / MathML DOM into editable `MathNode`s without duplicate text, strips code-block header chrome (`"Python"` / `"Copy code"`), removes inherited dark/light inline theme colors, converts `vertical-align: super/sub` spans, and unwraps AI wrapper tags
  - **Markdown Copy-Button paste**: Detects Markdown copied via AI "Copy" buttons (headings, lists, code fences, tables, `\(..\)` / `\[..\]` / `$..$` / `$$..$$`) and inserts structured Lexical nodes cleanly at the cursor
- 📝 **Block Elements**: Headings (H1–H3), paragraphs, blockquotes, syntax-highlighted code blocks with copy button in exported HTML
- 📋 **Lists**: Bullet, numbered, and check lists
- 🔗 **Links**: Link insertion with automatic `target="_blank"` handling and floating link editor
- 📸 **Media & YouTube**: Image and video insertion with resize + alignment. Paste a YouTube URL to automatically embed a responsive YouTube iframe with playback options (`autoplay`, `loop`, `muted`, `controls`)
- 📊 **Tables**: Full table support — add/remove rows & columns, toggle borders, resize columns proportionally (`%` preserved across save/reload), and Markdown table import/export (`| a | b |`)
- 🎨 **Styling**: Font size, text colour, background highlight, alignment
- ⌨️ **Keyboard & Markdown Shortcuts**: Full keyboard shortcuts + Markdown typing triggers (`#`, `-`, `1.`, `^2^`, `~2~`, `$x^2$`, `$$`, `---`)
- 🎯 **Responsive Toolbar**: Collapses formatting groups into dropdowns via CSS Container Queries; dialogs dismiss cleanly on outside click and `Escape`
- 🪟 **Fullscreen Mode**: Built-in toggle to expand the editor full-screen
- 🔌 **Custom Toolbar Buttons**: Inject your own icon buttons into the toolbar via `customToolbarButtons`
- 🔄 **HTML / Markdown / JSON Round-trip**: Lossless serialization for images, videos, math expressions, table alignments, borderless tables, and proportional column widths

---

## Installation

```bash
npm install @imksh/editor
```

> `katex` is included as a direct dependency, and its stylesheet is imported automatically through `@imksh/editor/style.css`.

### Peer Dependencies

```bash
npm install react react-dom lexical @lexical/react @lexical/rich-text @lexical/list \
  @lexical/link @lexical/code @lexical/table @lexical/html @lexical/selection \
  @lexical/utils @lexical/markdown prismjs
```

---

## Quick Start

### Basic Usage

```tsx
import { RichTextEditor } from "@imksh/editor";
import "@imksh/editor/style.css"; // Required for toolbar layout, KaTeX math & responsiveness
import { useState } from "react";

export default function MyComponent() {
  const [html, setHtml] = useState("<p>Hello world: $E = mc^2$ and x<sup>2</sup></p>");

  return (
    <RichTextEditor
      value={html}
      onChange={setHtml}
      placeholder="Start typing..."
      minHeight={400}
    />
  );
}
```

### With Feature Flags

```tsx
<RichTextEditor
  value={html}
  onChange={setHtml}
  // Disable specific features
  math={false}
  superscript={false}
  subscript={false}
  table={false}
  image={false}
  codeBlock={false}
  // Sizing
  minHeight={300}
  maxHeight={600}   // Enables internal scroll with sticky toolbar
  className="my-editor"
/>
```

### HTML, Markdown & JSON Outputs

```tsx
<RichTextEditor
  value={html}
  onChange={setHtml}               // HTML output (debounced 300ms)
  onMarkdownChange={setMarkdown}   // Markdown output (includes $...$, $$...$$, ^sup^, ~sub~, tables)
  onJsonChange={setJson}           // Raw Lexical EditorState JSON
/>
```

### Mathematical Expressions & Powers

- **Powers & Indices (`superscript` / `subscript`)**:
  - Toolbar buttons `x²` / `x₂` (or in the collapsed Text Styles dropdown)
  - Shortcuts: `Ctrl/Cmd + .` (superscript) and `Ctrl/Cmd + ,` (subscript)
  - Markdown typing shortcuts: `x^2^` and `H~2~O`
- **LaTeX / KaTeX Equations (`math`)**:
  - Click the **Σ** button in the toolbar to open the Math Expression dialog with live preview, Inline (`$...$`) vs Block (`$$...$$`) toggle, and quick-insert snippets (`x^{n}`, `x_{i}`, `\frac{a}{b}`, `\sqrt{x}`, `\sum`, `\int`, `\lim`, Greek symbols)
  - Type inline `$E = mc^2$` or block `$$` in the editor for instant conversion (currency values like `$5 and $10` are safely ignored)
  - Click any rendered equation to edit its LaTeX, toggle Inline/Block, or delete it
  - Exported HTML renders static KaTeX markup with `data-lexical-math="true"` and `data-equation="..."` so equations render cleanly in read-only previews and reload back into editable `MathNode`s

### Copying Notes from Gemini & Other AI Assistants

- **Selection copy (HTML)**: Pasting copied notes from Gemini, ChatGPT, or Claude automatically extracts TeX from `.katex` / `<math>` / MathML elements without duplicate visual fragments, cleans code-block headers (`"Python"` / `"Copy code"`), strips inherited dark/light theme colors, and converts `\(..\)` / `\[..\]` delimiters.
- **"Copy" button (raw Markdown)**: Pasting raw Markdown from an AI assistant's Copy button converts headings, bold/italic, lists, fenced code blocks, Markdown tables, and `\(..\)` / `\[..\]` / `$..$` / `$$..$$` equations into structured editor nodes at the cursor without overwriting existing document content.

### Image & Video Upload

```tsx
<RichTextEditor
  value={html}
  onChange={setHtml}
  onImageUpload={async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: formData });
    return (await res.json()).url;
  }}
  onVideoUpload={async (file) => {
    return "https://my-domain.com/uploaded-video.mp4";
  }}
/>
```

### Deletion Callbacks

```tsx
<RichTextEditor
  onImageDelete={(src) => {
    console.log("Image removed:", src);
  }}
  onVideoDelete={(src) => {
    console.log("Video removed:", src);
  }}
/>
```

### External Media Gallery / Drawer

```tsx
<RichTextEditor
  value={html}
  onChange={setHtml}
  onOpenImageDrawer={(insertImage) => {
    setMyDrawerOpen(true);
    saveCallback(insertImage);
  }}
  onOpenVideoDrawer={(insertVideo) => {
    openVideoPicker((url) => {
      insertVideo({
        src: url,
        autoplay: true,
        loop: true,
        muted: true,
        controls: false,
      });
    });
  }}
/>
```

### Custom Toolbar Buttons

Inject your own icon buttons into the toolbar to the left of the fullscreen toggle. On narrow screens they automatically collapse into the Actions dropdown.

```tsx
import type { CustomToolbarButton } from "@imksh/editor";

const customButtons: CustomToolbarButton[] = [
  {
    key: "ai-improve",
    icon: <SparkleIcon />,
    label: "Improve with AI",
    onClick: () => handleAI(),
    active: isAIProcessing,
  },
];

<RichTextEditor
  value={html}
  onChange={setHtml}
  customToolbarButtons={customButtons}
/>
```

---

## Media & Table Editing

- **Images & Videos**: Selecting reveals a floating toolbar (align left/center/right/inline, rounded corners toggle for images, replace, delete) and resize handles. Pasting a YouTube URL automatically embeds a responsive YouTube `iframe`.
- **Tables**:
  - Insert via toolbar grid picker or manual row/column input.
  - Drag column borders or the bottom-right corner handle to resize. Column widths are exported as proportional percentages (`%`) and restored cleanly on `importHTML` reload.
  - Floating toolbar supports alignment, row/column insertion & deletion, borderless toggle (`data-no-borders`), and table deletion.

---

## API Reference

### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | `''` | Initial HTML content |
| `onChange` | `(html: string) => void` | — | Fires when content changes (debounced 300ms) |
| `onMarkdownChange` | `(md: string) => void` | — | Fires with Markdown string on change |
| `onJsonChange` | `(json: string) => void` | — | Fires with raw Lexical JSON on change |
| `placeholder` | `string` | `'Start writing...'` | Placeholder text when empty |
| `readOnly` | `boolean` | `false` | Read-only mode (dynamically synced via `editor.setEditable`, hides toolbar) |
| `autoFocus` | `boolean` | `false` | Auto-focus the editor on mount |
| `minHeight` | `number \| string` | `200` | Minimum editor content height |
| `maxHeight` | `number \| string` | — | Maximum height (enables internal scroll) |
| `height` | `number \| string` | — | Fixed height (enables internal scroll) |
| `disabled` | `boolean` | `false` | Grayed-out non-interactive state |
| `showToolbar` | `boolean` | `true` | Show/hide the toolbar |
| `className` | `string` | `''` | Extra CSS class on wrapper element |
| `onImageUpload` | `(file: File) => Promise<string>` | — | Image upload handler, must return hosted URL |
| `onVideoUpload` | `(file: File) => Promise<string>` | — | Video upload handler, must return hosted URL |
| `onImageDelete` | `(src: string) => void` | — | Called when an image node is deleted |
| `onVideoDelete` | `(src: string) => void` | — | Called when a video node is deleted |
| `onOpenImageDrawer` | `(cb: (url: string) => void) => void` | — | Override image insert with external picker |
| `onOpenVideoDrawer` | `(cb: (payload: string \| { src: string; autoplay?: boolean; loop?: boolean; muted?: boolean; controls?: boolean }) => void) => void` | — | Override video insert with external picker |
| `customToolbarButtons` | `CustomToolbarButton[]` | — | Custom buttons rendered in the toolbar |

### Feature Flags

All features are **enabled by default**. Set any to `false` to disable it.

| Flag | Default |
| --- | --- |
| `bold` | `true` |
| `italic` | `true` |
| `underline` | `true` |
| `strikethrough` | `true` |
| `superscript` | `true` |
| `subscript` | `true` |
| `inlineCode` | `true` |
| `codeBlock` | `true` |
| `headings` | `true` |
| `fontSize` | `true` |
| `textColor` | `true` |
| `highlight` | `true` |
| `alignment` | `true` |
| `bulletList` | `true` |
| `numberedList` | `true` |
| `checkList` | `true` |
| `blockquote` | `true` |
| `link` | `true` |
| `image` | `true` |
| `video` | `true` |
| `table` | `true` |
| `horizontalRule` | `true` |
| `math` | `true` |
| `undoRedo` | `true` |

### Ref API (`RichTextEditorRef`)

| Method | Signature | Description |
| --- | --- | --- |
| `setContent` | `(html: string) => void` | Replace editor content with an HTML string |
| `getContent` | `() => string` | Return the current HTML string |
| `focus` | `() => void` | Focus the editor |
| `clear` | `() => void` | Clear all content |
| `getEditor` | `() => LexicalEditor \| null` | Return the underlying `LexicalEditor` instance |

### Exported Nodes, Commands & Utilities

```ts
import {
  exportHTML,
  importHTML,
  isHTMLEmpty,
  isEditorEmpty,
  EDITOR_TRANSFORMERS,
  normalizePastedHTML,
  normalizeAIMarkdown,
  looksLikeMarkdown,
  ImageNode,
  $createImageNode,
  $isImageNode,
  INSERT_IMAGE_COMMAND,
  VideoNode,
  $createVideoNode,
  $isVideoNode,
  INSERT_VIDEO_COMMAND,
  MathNode,
  $createMathNode,
  $isMathNode,
  INSERT_MATH_COMMAND,
} from "@imksh/editor";
```

---

## Keyboard & Markdown Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl/Cmd + B` | Bold |
| `Ctrl/Cmd + I` | Italic |
| `Ctrl/Cmd + U` | Underline |
| `Ctrl/Cmd + .` | Superscript |
| `Ctrl/Cmd + ,` | Subscript |
| `Ctrl/Cmd + Shift + X` | Strikethrough |
| `Ctrl/Cmd + E` / `L` / `R` / `J` | Center / Left / Right / Justify alignment |
| `Ctrl/Cmd + Z` / `Ctrl/Cmd + Shift + Z` | Undo / Redo |
| `Tab` / `Shift + Tab` | Indent / Outdent |
| `Escape` | Close active dialog or exit fullscreen |

Markdown shortcuts: `#`, `##`, `###`, `>`, `-`, `1.`, `` ` ``, `---`, `^superscript^`, `~subscript~`, `$inline math$`, `$$block math$$`.

---

## Styling & Dark Mode

Import the stylesheet (required for toolbar layout, KaTeX math styles, and responsiveness):

```tsx
import "@imksh/editor/style.css";
```

Customize via CSS variables (automatically compatible with **FlyonUI / DaisyUI**):

```css
:root {
  --color-base-100: #ffffff;     /* Editor background */
  --color-base-200: #f8fafc;     /* Toolbar background */
  --color-base-300: #e5e7eb;     /* Borders */
  --color-base-content: #111827; /* Text colour */
  --color-primary: #2563eb;      /* Accent / active states */
  --color-primary-content: #fff; /* Active button text */
  --color-error: #ef4444;        /* Danger actions */
}
```

---

## Browser Support

- Chrome, Firefox, Safari, and Edge (latest versions)

## License

MIT © Karan Kumar ([GitHub](https://github.com/imksh))
