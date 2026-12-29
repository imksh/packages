export { RichTextEditor, RichTextEditor as default } from './RichTextEditor';
export { LIGHT_THEME, DARK_THEME, resolveTheme } from './theme';
export { normalizeYouTubeEmbedsForBridge } from './utils/normalizeYouTube';
export { buildEditorHtml } from './htmlTemplate';
export type { BuildEditorHtmlOptions } from './htmlTemplate';
export type {
  RichTextEditorProps,
  RichTextEditorRef,
  EditorTheme,
  EditorFeatures,
  SelectionRect,
  SelectionContext,
  VideoInsertPayload,
} from './types';
