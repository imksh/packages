import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import type { WebViewProps } from 'react-native-webview';

export interface EditorTheme {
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

export interface EditorFeatures {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  superscript?: boolean;
  subscript?: boolean;
  inlineCode?: boolean;
  codeBlock?: boolean;
  headings?: boolean;
  fontSize?: boolean;
  textColor?: boolean;
  highlight?: boolean;
  alignment?: boolean;
  bulletList?: boolean;
  numberedList?: boolean;
  checkList?: boolean;
  blockquote?: boolean;
  link?: boolean;
  image?: boolean;
  video?: boolean;
  table?: boolean;
  horizontalRule?: boolean;
  math?: boolean;
  undoRedo?: boolean;
}

export interface SelectionRect {
  top: number;
  left: number;
  bottom: number;
  right: number;
}

export interface SelectionContext {
  text: string;
  rect: SelectionRect | null;
  clearSelection: () => void;
}

export interface VideoInsertPayload {
  src: string;
  autoplay?: boolean;
  loop?: boolean;
  muted?: boolean;
  controls?: boolean;
}

export interface RichTextEditorRef {
  /** Programmatically replace editor HTML content */
  setContent: (html: string) => void;
  /** Read the current HTML string from the WebView editor */
  getContent: () => Promise<string>;
  /** Read the current Markdown string from the WebView editor */
  getMarkdown: () => Promise<string>;
  /** Focus the editor and raise the soft keyboard */
  focus: () => void;
  /** Clear all editor content */
  clear: () => void;
  /** Trigger an explicit save event (`onSave`) with the latest HTML */
  save: () => void;
  /** Insert an image URL (either responding to `onImageUploadRequest` or directly at caret) */
  insertImage: (url: string, alt?: string) => void;
  /** Insert a video URL or payload (either responding to `onVideoUploadRequest` or directly at caret) */
  insertVideo: (payload: string | VideoInsertPayload) => void;
  /** Insert a LaTeX / KaTeX math expression */
  insertMath: (equation: string, inline?: boolean) => void;
  /** Clear any active text selection inside the WebView */
  clearSelection: () => void;
}

export interface RichTextEditorProps {
  /** Initial / controlled HTML string */
  value?: string;
  /** Debounced HTML change callback */
  onChange?: (html: string) => void;
  /** Debounced Markdown change callback */
  onMarkdownChange?: (markdown: string) => void;
  /** Debounced Lexical JSON change callback */
  onJsonChange?: (json: string) => void;
  /** Fired when `ref.save()` is called */
  onSave?: (html: string) => void;
  /** Fired when the user taps the toolbar Image button */
  onImageUploadRequest?: () => void;
  /** Fired when the user taps the toolbar Video button */
  onVideoUploadRequest?: () => void;
  /** Fired when a link inside the editor is tapped (defaults to `Linking.openURL`) */
  onLinkPress?: (url: string) => void;
  /** Fired when the rendered document height changes (useful with `autoHeight`) */
  onContentHeightChange?: (height: number) => void;
  /** Placeholder text when editor is empty */
  placeholder?: string;
  /** Toggles read-only preview mode dynamically without reloading the WebView */
  readOnly?: boolean;
  /** Minimum height of the editor content area */
  minHeight?: number | string;
  /** Automatically grow the WebView container height to fit content (for ScrollView embedding) */
  autoHeight?: boolean;
  /** Focus the editor as soon as it becomes ready (when not readOnly) */
  autoFocus?: boolean;
  /** Show or hide the formatting toolbar */
  showToolbar?: boolean;
  /** Optional feature flags forwarded to `@imksh/editor` */
  features?: EditorFeatures;
  /** Block copy/cut/context menu in protected read-only views */
  disableCopy?: boolean;
  /** Allow text selection highlighting even when `disableCopy` is true */
  allowTextSelection?: boolean;
  /** Notifies host when text selection changes inside the WebView */
  onSelectionChange?: (selection: { text: string; rect: SelectionRect | null } | null) => void;
  /** Render a custom native floating menu above/below selected text */
  renderSelectionMenu?: (ctx: SelectionContext) => ReactNode;
  /** Partial theme override merged over the light/dark preset */
  theme?: Partial<EditorTheme>;
  /** Explicit dark mode override; defaults to `useColorScheme() === 'dark'` */
  darkMode?: boolean;
  /** Custom CSS font-family stack inside the WebView */
  fontFamily?: string;
  /** Extra CSS injected inside the WebView (e.g. `@font-face` rules) */
  customCss?: string;
  /** Custom loading indicator rendered before WebView reports `READY` */
  loadingComponent?: ReactNode;
  /** Container View style */
  style?: StyleProp<ViewStyle>;
  /** Additional props forwarded to underlying `react-native-webview` */
  webViewProps?: Partial<Omit<WebViewProps, 'ref' | 'source' | 'onMessage'>>;
}
