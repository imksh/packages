import { EDITOR_CSS, EDITOR_BUNDLE_JS } from './generated/editorSource';
import type { EditorFeatures, EditorTheme } from './types';
import { normalizeYouTubeEmbedsForBridge } from './utils/normalizeYouTube';

export interface BuildEditorHtmlOptions {
  initialHtml: string;
  theme: EditorTheme;
  isDark: boolean;
  placeholder: string;
  readOnly: boolean;
  minHeight: number | string;
  autoHeight: boolean;
  autoFocus: boolean;
  showToolbar: boolean;
  features?: EditorFeatures;
  disableCopy: boolean;
  allowTextSelection: boolean;
  enableSelectionTracking: boolean;
  fontFamily?: string;
  customCss?: string;
}

const DEFAULT_FONT_STACK =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

export function buildEditorHtml(options: BuildEditorHtmlOptions): string {
  const {
    initialHtml,
    theme,
    isDark,
    placeholder,
    readOnly,
    minHeight,
    autoHeight,
    autoFocus,
    showToolbar,
    features,
    disableCopy,
    allowTextSelection,
    enableSelectionTracking,
    fontFamily,
    customCss,
  } = options;

  const safeInitialHtml = JSON.stringify(
    normalizeYouTubeEmbedsForBridge(initialHtml || ''),
  );
  const safePlaceholder = JSON.stringify(placeholder || 'Start writing notes...');
  const safeFeatures = JSON.stringify(features || {});
  const minHeightCss =
    typeof minHeight === 'number' ? `${minHeight}px` : minHeight || '350px';
  const canSelectText = !disableCopy || allowTextSelection;
  const resolvedFont = fontFamily ? `${fontFamily}, ${DEFAULT_FONT_STACK}` : DEFAULT_FONT_STACK;

  const safeEditorCss = EDITOR_CSS.replace(/<\/style/gi, '<\\/style');
  const safeCustomCss = (customCss || '').replace(/<\/style/gi, '<\\/style');
  const safeBundleJs = EDITOR_BUNDLE_JS.replace(/<\/script/gi, '<\\/script');

  return `<!DOCTYPE html>
<html lang="en" data-theme="${isDark ? 'dark' : 'light'}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, interactive-widget=resizes-content">
  <title>@imksh/editor</title>
  <style>
    :root {
      --color-base-100: ${theme.background};
      --color-base-200: ${theme.surface};
      --color-base-300: ${theme.border};
      --color-base-content: ${theme.text};
      --color-primary: ${theme.primary};
      --color-primary-content: ${theme.primaryText};
      --color-secondary: ${theme.secondary};
      --color-accent: ${theme.accent};
      --color-error: ${theme.error};
      --color-success: ${theme.success};
      --color-warning: ${theme.warning};
    }

    * {
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }

    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      ${autoHeight ? 'height: auto; overflow-x: hidden; overflow-y: visible;' : 'height: 100%; overflow: hidden;'}
      max-width: 100vw;
      background-color: var(--color-base-100);
      color: var(--color-base-content);
      font-family: ${resolvedFont};
      font-synthesis: style !important;
      -webkit-font-smoothing: antialiased;
    }

    #root {
      width: 100%;
      ${autoHeight ? 'height: auto; overflow: visible;' : 'height: 100%; overflow: hidden;'}
      max-width: 100vw;
      display: flex;
      flex-direction: column;
    }

    /* Official @imksh/editor stylesheet (with inlined KaTeX CSS + woff2 fonts) */
    ${safeEditorCss}

    /* Mobile WebView Overrides */
    .rte-wrapper {
      border: none !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      background: transparent !important;
      width: 100% !important;
      max-width: 100% !important;
      ${autoHeight ? 'height: auto !important;' : 'height: 100% !important; max-height: 100% !important; flex: 1;'}
      display: flex;
      flex-direction: column;
      overflow: ${autoHeight ? 'visible' : 'hidden'};
      font-family: ${resolvedFont} !important;
    }

    .rte-toolbar {
      border-radius: 0 !important;
      background: var(--color-base-200) !important;
      border-bottom: 1px solid var(--color-base-300) !important;
      position: sticky;
      top: 0;
      z-index: 1000 !important;
      padding: 6px 8px !important;
      flex-shrink: 0;
      display: flex !important;
      flex-wrap: wrap !important;
      overflow: visible !important;
      width: 100% !important;
      max-width: 100% !important;
    }

    .rte-toolbar-btn, .rte-toolbar button {
      touch-action: manipulation !important;
      -webkit-tap-highlight-color: transparent !important;
      cursor: pointer !important;
    }

    /* Clean up collapsed & consecutive toolbar dividers on narrow mobile widths */
    @container (max-width: 600px) {
      .rte-style-collapsed + .rte-toolbar-divider,
      .rte-align-collapsed + .rte-toolbar-divider,
      .rte-list-collapsed + .rte-toolbar-divider {
        display: none !important;
      }
    }
    @media (max-width: 600px) {
      .rte-style-collapsed + .rte-toolbar-divider,
      .rte-align-collapsed + .rte-toolbar-divider,
      .rte-list-collapsed + .rte-toolbar-divider {
        display: none !important;
      }
    }
    .rte-toolbar-divider + .rte-toolbar-divider {
      display: none !important;
    }
    .rte-toolbar > .rte-toolbar-divider:first-child,
    .rte-toolbar > .rte-toolbar-divider:last-child {
      display: none !important;
    }

    /* Keep dropdowns, popovers, and dialogs usable inside narrow mobile WebViews */
    .rte-font-size-dropdown,
    .rte-color-dropdown,
    .rte-dropdown,
    .rte-popover,
    .rte-floating-link,
    .rte-floating-toolbar {
      z-index: 9999 !important;
      max-width: calc(100vw - 24px) !important;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.25) !important;
    }

    .rte-dialog-overlay {
      position: fixed !important;
      inset: 0 !important;
      pointer-events: auto !important;
      background: rgba(0, 0, 0, 0.28) !important;
      padding: 16px !important;
      align-items: center !important;
      z-index: 10050 !important;
    }

    .rte-dialog {
      width: 100% !important;
      max-width: min(440px, calc(100vw - 24px)) !important;
      max-height: calc(100vh - 32px) !important;
      overflow-y: auto !important;
    }

    .rte-math-popover {
      max-width: calc(100vw - 24px) !important;
      max-height: calc(100vh - 32px) !important;
      overflow-y: auto !important;
      z-index: 10040 !important;
    }

    .rte-content-wrapper {
      flex: 1;
      width: 100% !important;
      max-width: 100% !important;
      ${autoHeight ? 'height: auto; overflow: visible;' : 'height: 100%; min-height: 0; overflow-y: auto !important; overflow-x: hidden !important;'}
      display: flex;
      flex-direction: column;
      -webkit-overflow-scrolling: touch;
      cursor: text;
      position: relative;
      z-index: 1;
    }

    .rte-root {
      flex: 1;
      width: 100% !important;
      max-width: 100% !important;
      box-sizing: border-box !important;
      overflow-wrap: break-word !important;
      word-break: break-word !important;
      min-height: ${autoHeight ? minHeightCss : '100%'} !important;
      background: var(--color-base-100) !important;
      color: var(--color-base-content) !important;
      font-family: ${resolvedFont} !important;
      padding: 16px !important;
      font-size: 15.5px !important;
      line-height: 1.7 !important;
      padding-bottom: ${autoHeight ? '32px' : '120px'} !important;
      outline: none !important;
      caret-color: var(--color-primary) !important;
      user-select: text !important;
      -webkit-user-select: text !important;
    }

    strong, b, .rte-bold, [style*="font-weight: 700"], [style*="font-weight: bold"], [style*="font-weight:bold"] {
      font-weight: 700 !important;
    }
    em, i, .rte-italic, [style*="font-style: italic"], [style*="font-style:italic"] {
      font-style: italic !important;
    }
    u, .rte-underline {
      text-decoration: underline !important;
      text-underline-offset: 2px !important;
    }
    s, strike, del, .rte-strikethrough {
      text-decoration: line-through !important;
    }

    /* Read-only mode */
    .rte-wrapper--readonly {
      border: none !important;
      box-shadow: none !important;
    }
    .rte-wrapper--readonly .rte-toolbar {
      display: none !important;
    }
    .rte-wrapper--readonly .rte-root {
      cursor: default !important;
      user-select: ${canSelectText ? 'text' : 'none'} !important;
      -webkit-user-select: ${canSelectText ? 'text' : 'none'} !important;
      ${disableCopy ? '-webkit-touch-callout: none !important;' : ''}
      outline: none !important;
      padding-bottom: 48px !important;
    }
    ${
      canSelectText
        ? `.rte-wrapper--readonly .rte-root * {
      user-select: text !important;
      -webkit-user-select: text !important;
    }
    .rte-root ::selection {
      background: rgba(59, 130, 246, 0.28) !important;
    }`
        : ''
    }

    /* Constrain media, math, tables, and code blocks to viewport */
    iframe, video {
      max-width: 100% !important;
      border-radius: 10px;
    }
    img {
      max-width: 100% !important;
      height: auto;
      border-radius: 8px;
    }
    .rte-table, table {
      max-width: 100% !important;
      border-collapse: collapse;
      table-layout: fixed;
    }
    .rte-math--block {
      max-width: 100% !important;
      overflow-x: auto !important;
      -webkit-overflow-scrolling: touch;
    }
    pre, .rte-code-wrapper, code {
      max-width: 100% !important;
      overflow-x: auto !important;
      -webkit-overflow-scrolling: touch;
      white-space: pre-wrap !important;
      word-break: break-word !important;
    }

    /* Touch-optimized resize handles */
    .rte-table-resize-handle {
      width: 24px !important;
      height: 24px !important;
      touch-action: none !important;
      z-index: 100 !important;
      cursor: nwse-resize !important;
      background: var(--color-primary) !important;
      border: 2px solid var(--color-primary-content) !important;
      border-radius: 4px !important;
    }
    .rte-table-resize-handle::after {
      content: "";
      position: absolute;
      inset: -12px;
    }
    .rte-image-resize-handle,
    .rte-video-resize-handle {
      width: 22px !important;
      height: 22px !important;
      touch-action: none !important;
      z-index: 20 !important;
      cursor: nwse-resize !important;
    }
    .rte-image-resize-handle::after,
    .rte-video-resize-handle::after {
      content: "";
      position: absolute;
      inset: -14px;
    }
    .rte-image-resize-nw, .rte-video-resize-nw { top: -10px !important; left: -10px !important; }
    .rte-image-resize-ne, .rte-video-resize-ne { top: -10px !important; right: -10px !important; }
    .rte-image-resize-sw, .rte-video-resize-sw { bottom: -10px !important; left: -10px !important; }
    .rte-image-resize-se, .rte-video-resize-se { bottom: -10px !important; right: -10px !important; }

    ${safeCustomCss}
  </style>
</head>
<body>
  <div id="root"></div>

  <script>
    window.__INITIAL_HTML__ = ${safeInitialHtml};
    window.__INITIAL_READONLY__ = ${readOnly ? 'true' : 'false'};
    window.__INITIAL_SHOW_TOOLBAR__ = ${showToolbar ? 'true' : 'false'};
    window.__INITIAL_PLACEHOLDER__ = ${safePlaceholder};
    window.__INITIAL_MIN_HEIGHT__ = ${JSON.stringify(minHeightCss)};
    window.__INITIAL_AUTOFOCUS__ = ${autoFocus ? 'true' : 'false'};
    window.__INITIAL_AUTO_HEIGHT__ = ${autoHeight ? 'true' : 'false'};
    window.__INITIAL_FEATURES__ = ${safeFeatures};
    window.__DISABLE_COPY__ = ${disableCopy ? 'true' : 'false'};
    window.__ALLOW_TEXT_SELECTION__ = ${allowTextSelection ? 'true' : 'false'};
    window.__ENABLE_SELECTION_TRACKING__ = ${enableSelectionTracking ? 'true' : 'false'};

    if (window.__DISABLE_COPY__) {
      var blockedEvents = window.__ALLOW_TEXT_SELECTION__
        ? ['copy', 'cut']
        : ['copy', 'cut', 'contextmenu', 'selectstart'];
      blockedEvents.forEach(function(evtName) {
        document.addEventListener(evtName, function(e) {
          e.preventDefault();
        }, true);
      });
    }

    if (window.__ENABLE_SELECTION_TRACKING__) {
      (function() {
        var selTimer = null;
        function postSelection() {
          try {
            var sel = window.getSelection();
            if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
              window.ReactNativeWebView && window.ReactNativeWebView.postMessage(
                JSON.stringify({ type: 'SELECTION_CHANGE', text: '' })
              );
              return;
            }
            var text = (sel.toString() || '').replace(/[\\r\\n\\t ]+/g, ' ').trim();
            if (!text) {
              window.ReactNativeWebView && window.ReactNativeWebView.postMessage(
                JSON.stringify({ type: 'SELECTION_CHANGE', text: '' })
              );
              return;
            }
            var range = sel.getRangeAt(0);
            var rect = range.getBoundingClientRect();
            if ((!rect || (rect.width === 0 && rect.height === 0)) && range.getClientRects) {
              var rects = range.getClientRects();
              if (rects && rects.length > 0) rect = rects[0];
            }
            window.ReactNativeWebView && window.ReactNativeWebView.postMessage(
              JSON.stringify({
                type: 'SELECTION_CHANGE',
                text: text.slice(0, 500),
                rect: rect ? {
                  top: rect.top,
                  left: rect.left,
                  bottom: rect.bottom,
                  right: rect.right
                } : null
              })
            );
          } catch (e) {}
        }
        function scheduleSelectionPost() {
          if (selTimer) clearTimeout(selTimer);
          selTimer = setTimeout(postSelection, 90);
        }
        document.addEventListener('selectionchange', scheduleSelectionPost);
        document.addEventListener('touchend', scheduleSelectionPost, { passive: true });
        document.addEventListener('scroll', function() {
          if (selTimer) clearTimeout(selTimer);
          selTimer = setTimeout(postSelection, 60);
        }, true);
      })();
    }
  </script>

  <script>
    ${safeBundleJs}
  </script>
</body>
</html>`;
}
