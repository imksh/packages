# `@imksh/editor-react-native`

Offline-ready React Native WebView extension for [`@imksh/editor`](../editor/README.md) with Lexical rich-text editing, **KaTeX mathematical expressions**, **superscript/subscript**, **AI-note copy & paste normalization**, **touch media/table resizing**, **auto-height mode**, and **dynamic dark/light theming**.

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![TypeScript](https://img.shields.io/badge/Built%20with-TypeScript-blue)

---

## Why This Architecture?

`@imksh/editor` relies on React DOM, Lexical DOM selection, and CSS container queries. `@imksh/editor-react-native` compiles `@imksh/editor`, `react-dom`, `lexical`, `prismjs`, and `katex` (including KaTeX `.woff2` fonts) into a **self-contained offline HTML/CSS/JS payload** rendered inside `react-native-webview`.

- **Zero Metro / Expo config**: Everything is pre-serialized into `dist/`—no custom Metro asset loaders or HTML/CSS bundling rules needed.
- **Zero `react-dom` / `lexical` dependencies in your RN app**: Your app only installs `react`, `react-native`, and `react-native-webview`.
- **100% offline**: Works without network access, including syntax highlighting and KaTeX math rendering.

---

## Installation

```bash
npm install @imksh/editor-react-native react-native-webview
```

> Make sure `react` (`>=18.0.0`) and `react-native` (`>=0.72.0`) are installed in your project.

### Android Keyboard Configuration (Important)

To prevent the Android soft keyboard from covering the editor or hiding the bottom content, configure `adjustResize`:

- **Expo (`app.json` / `app.config.ts`)**:
  ```json
  {
    "expo": {
      "android": {
        "softwareKeyboardLayoutMode": "resize"
      }
    }
  }
  ```
- **Bare React Native (`android/app/src/main/AndroidManifest.xml`)**:
  ```xml
  <activity
    android:name=".MainActivity"
    android:windowSoftInputMode="adjustResize" />
  ```

---

## Quick Start

### 1. Full Rich-Text Authoring Screen

```tsx
import React, { useRef, useState } from 'react';
import { Button, SafeAreaView, View } from 'react-native';
import {
  RichTextEditor,
  type RichTextEditorRef,
} from '@imksh/editor-react-native';

export default function NotesEditorScreen() {
  const editorRef = useRef<RichTextEditorRef>(null);
  const [html, setHtml] = useState('<p>Quadratic formula: $x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$</p>');

  const handlePickImage = async () => {
    // 1. Open expo-image-picker / camera / gallery
    // 2. Upload image to your server / Cloudinary / S3
    const uploadedUrl = 'https://example.com/photo.png';
    editorRef.current?.insertImage(uploadedUrl, 'Diagram');
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', gap: 8, padding: 8 }}>
        <Button title="Insert Math" onPress={() => editorRef.current?.insertMath('E = mc^2', true)} />
        <Button title="Save" onPress={() => editorRef.current?.save()} />
      </View>

      <RichTextEditor
        ref={editorRef}
        value={html}
        onChange={setHtml}
        onSave={(latestHtml) => {
          console.log('Saved HTML:', latestHtml);
        }}
        onImageUploadRequest={handlePickImage}
        onVideoUploadRequest={() => {
          // Open video picker or prompt for YouTube URL, then:
          // editorRef.current?.insertVideo('https://www.youtube.com/watch?v=...');
        }}
        placeholder="Start writing notes..."
      />
    </SafeAreaView>
  );
}
```

### 2. Protected Read-Only Viewer + Custom Floating Selection Menu

```tsx
import React, { useState } from 'react';
import { SafeAreaView, Text, TouchableOpacity, View } from 'react-native';
import { RichTextEditor } from '@imksh/editor-react-native';

export default function ProtectedReaderScreen({ contentHtml }: { contentHtml: string }) {
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <RichTextEditor
        value={contentHtml}
        readOnly
        disableCopy
        allowTextSelection
        onLinkPress={(url) => {
          console.log('User tapped link:', url);
        }}
        renderSelectionMenu={({ text, clearSelection }) => (
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: '#111827',
              borderRadius: 10,
              paddingHorizontal: 10,
              paddingVertical: 6,
              gap: 12,
            }}
          >
            <TouchableOpacity
              onPress={() => {
                console.log('Ask AI about:', text);
                clearSelection();
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '600' }}>Ask AI</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </SafeAreaView>
  );
}
```

### 3. Embedding Inside a React Native `ScrollView` (`autoHeight`)

By default, `RichTextEditor` fills its container (`flex: 1`) and handles scrolling internally so the formatting toolbar remains pinned at the top. If you want the editor to grow to its full content height inside an outer `ScrollView`:

```tsx
import { ScrollView } from 'react-native';
import { RichTextEditor } from '@imksh/editor-react-native';

export default function ScrollableNotes({ html }: { html: string }) {
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      <RichTextEditor
        value={html}
        readOnly
        autoHeight
        minHeight={200}
      />
    </ScrollView>
  );
}
```

### 4. Custom Theming & Fonts

`darkMode` defaults to React Native's `useColorScheme() === 'dark'`. You can override any token or inject `@font-face` CSS rules dynamically without reloading the WebView:

```tsx
<RichTextEditor
  value={html}
  darkMode={isDark}
  theme={{
    background: isDark ? '#0b1120' : '#ffffff',
    surface: isDark ? '#162033' : '#f8fafc',
    border: isDark ? '#263248' : '#e2e8f0',
    text: isDark ? '#f8fafc' : '#0f172a',
    primary: '#6366f1',
    primaryText: '#ffffff',
  }}
  fontFamily='"Plus Jakarta Sans"'
  customCss={`
    .rte-root { font-size: 16px !important; }
  `}
/>
```

---

## Complete API Reference

### Props (`RichTextEditorProps`)

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` | `string` | `''` | Initial / controlled HTML string. External updates are synced via `SET_CONTENT` without reloading the WebView. |
| `onChange` | `(html: string) => void` | — | Debounced HTML change callback. |
| `onMarkdownChange` | `(markdown: string) => void` | — | Debounced Markdown change callback (includes math, superscript, subscript, tables). |
| `onJsonChange` | `(json: string) => void` | — | Debounced raw Lexical EditorState JSON callback. |
| `onSave` | `(html: string) => void` | — | Fired when `ref.current?.save()` is called. |
| `onImageUploadRequest` | `() => void` | — | Fired when the user taps the toolbar Image button. Call `ref.current?.insertImage(url)` afterward. |
| `onVideoUploadRequest` | `() => void` | — | Fired when the user taps the toolbar Video button. Call `ref.current?.insertVideo(url)` afterward. |
| `onLinkPress` | `(url: string) => void` | `Linking.openURL` | Intercepts link taps inside the editor so the WebView never navigates away. |
| `onContentHeightChange` | `(height: number) => void` | — | Fired when document height changes (active when `autoHeight` is `true`). |
| `placeholder` | `string` | `'Start writing notes...'` | Placeholder text when empty. |
| `readOnly` | `boolean` | `false` | Toggles preview/edit mode dynamically without losing undo/redo history or scroll position. |
| `minHeight` | `number \| string` | `350` | Minimum height of the editor content area. |
| `autoHeight` | `boolean` | `false` | Automatically resizes the WebView container to match rendered document height. |
| `autoFocus` | `boolean` | `false` | Focuses the editor once ready (when `readOnly` is `false`). |
| `showToolbar` | `boolean` | `true` | Dynamically shows or hides the formatting toolbar. |
| `features` | `EditorFeatures` | All enabled | Toggle individual toolbar/editor capabilities (`bold`, `math`, `superscript`, `subscript`, `table`, etc.). |
| `disableCopy` | `boolean` | `false` | Blocks copy, cut, context menu, and native iOS/Android selection menus. |
| `allowTextSelection` | `boolean` | `false` | Allows text highlighting even when `disableCopy` is `true`. |
| `onSelectionChange` | `(selection: { text: string; rect: SelectionRect \| null } \| null) => void` | — | Notifies host app when text selection changes inside the WebView. |
| `renderSelectionMenu` | `(ctx: SelectionContext) => ReactNode` | — | Renders a custom React Native floating toolbar positioned near selected text. |
| `theme` | `Partial<EditorTheme>` | Light/Dark preset | Overrides theme CSS variables dynamically (`background`, `surface`, `border`, `text`, `primary`, `primaryText`, `secondary`, `accent`, `error`, `success`, `warning`). |
| `darkMode` | `boolean` | `useColorScheme() === 'dark'` | Explicit dark/light mode override. |
| `fontFamily` | `string` | System sans-serif | Custom CSS `font-family` prefix inside the WebView. |
| `customCss` | `string` | — | Additional CSS injected into the WebView `<style>` tag (e.g., `@font-face`). |
| `loadingComponent` | `ReactNode` | `<ActivityIndicator />` | Custom loader displayed until the WebView reports `READY`. |
| `style` | `StyleProp<ViewStyle>` | — | Outer container `View` style. |
| `webViewProps` | `Partial<WebViewProps>` | — | Escape hatch to forward extra props to `react-native-webview`. |

### Ref Methods (`RichTextEditorRef`)

| Method | Signature | Description |
|---|---|---|
| `setContent` | `(html: string) => void` | Replace HTML content (normalizes YouTube `/embed/` and `/live/` URLs to `watch?v=` so they re-import cleanly). |
| `getContent` | `() => Promise<string>` | Read the current HTML directly from the WebView. |
| `getMarkdown` | `() => Promise<string>` | Read the latest Markdown directly from the WebView. |
| `focus` | `() => void` | Switch out of `readOnly` if needed, place caret, and raise the soft keyboard. |
| `clear` | `() => void` | Clear all editor content. |
| `save` | `() => void` | Request immediate serialization and invoke `onSave(html)`. |
| `insertImage` | `(url: string, alt?: string) => void` | Insert an image (works both as a reply to `onImageUploadRequest` and directly at the caret). |
| `insertVideo` | `(payload: string \| VideoInsertPayload) => void` | Insert a video URL or `{ src, autoplay, loop, muted, controls }` payload. |
| `insertMath` | `(equation: string, inline?: boolean) => void` | Insert a LaTeX/KaTeX expression (`inline` defaults to `true`). |
| `clearSelection` | `() => void` | Clear any active text selection inside the WebView. |

### `EditorTheme` & `EditorFeatures`

```ts
interface EditorTheme {
  background: string;
  surface: string;
  border: string;
  text: string;
  primary: string;
  primaryText: string;
  secondary: string;
  accent: string;
  error: string;
  success: string;
  warning: string;
}
```

`EditorFeatures` supports every flag from `@imksh/editor`: `bold`, `italic`, `underline`, `strikethrough`, `superscript`, `subscript`, `inlineCode`, `codeBlock`, `headings`, `fontSize`, `textColor`, `highlight`, `alignment`, `bulletList`, `numberedList`, `checkList`, `blockquote`, `link`, `image`, `video`, `table`, `horizontalRule`, `math`, and `undoRedo`.

---

## Mobile UX Details Built In

- **Pre-ready command queue**: Calls like `setContent`, `focus`, or `insertImage` made before the WebView mounts are queued and flushed automatically on `READY`.
- **Touch media & table resizing**: Tapping an image or table reveals enlarged touch resize handles (`touch-action: none` + expanded hit targets) and persists final widths into Lexical node state.
- **Blur-free toolbar taps**: Pointer/mouse events on toolbar buttons prevent `contenteditable` blur so active text selection stays intact when applying formatting.
- **Tap below content**: Tapping empty whitespace below the last paragraph places the caret at the end and opens the soft keyboard.
- **YouTube embed normalization**: Stored `<iframe src=".../embed/ID">` or `/live/ID` URLs are normalized back to `watch?v=ID` on load so `@imksh/editor` preserves interactive YouTube embeds across save/reload cycles.

---

## Development & Publishing (Monorepo Workflow)

1. Build `@imksh/editor` first if you made changes in `../editor`:
   ```bash
   cd ../editor && npm run build
   ```
2. Rebuild the WebView bundle + TypeScript outputs in `editor-react-native/`:
   ```bash
   cd ../editor-react-native
   npm run build        # runs build:bundle (esbuild JS + CSS + KaTeX woff2) then tsup
   npm run typecheck
   ```
3. **Before publishing to npm**: Update `"@imksh/editor"` in `package.json` from `"file:../editor"` to the published npm version (e.g. `"^1.0.20"`), then run `npm publish --access public`.

---

## License

MIT © Karan Kumar ([GitHub](https://github.com/imksh))
