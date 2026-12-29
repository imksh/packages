import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Linking,
  StyleSheet,
  useColorScheme,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { buildEditorHtml } from './htmlTemplate';
import { resolveTheme } from './theme';
import type {
  RichTextEditorProps,
  RichTextEditorRef,
  SelectionRect,
  VideoInsertPayload,
} from './types';
import { normalizeYouTubeEmbedsForBridge } from './utils/normalizeYouTube';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const RNWebView = WebView as unknown as React.ComponentType<any>;

export const RichTextEditor = forwardRef<RichTextEditorRef, RichTextEditorProps>(
  function RichTextEditor(
    {
      value = '',
      onChange,
      onMarkdownChange,
      onJsonChange,
      onSave,
      onImageUploadRequest,
      onVideoUploadRequest,
      onLinkPress,
      onContentHeightChange,
      placeholder = 'Start writing notes...',
      readOnly = false,
      minHeight = 350,
      autoHeight = false,
      autoFocus = false,
      showToolbar = true,
      features,
      disableCopy = false,
      allowTextSelection = false,
      onSelectionChange,
      renderSelectionMenu,
      theme: themeOverrides,
      darkMode,
      fontFamily,
      customCss,
      loadingComponent,
      style,
      webViewProps,
    },
    ref,
  ) {
    const systemColorScheme = useColorScheme();
    const isDark = darkMode ?? systemColorScheme === 'dark';
    const resolvedTheme = useMemo(
      () => resolveTheme(isDark, themeOverrides),
      [isDark, themeOverrides],
    );

    const webViewRef = useRef<WebView | null>(null);
    const isReadyRef = useRef(false);
    const [isReady, setIsReady] = useState(false);
    const pendingMessagesRef = useRef<Array<Record<string, unknown>>>([]);
    const pendingRequestsRef = useRef<
      Map<string, { resolve: (value: string) => void; timer: ReturnType<typeof setTimeout> }>
    >(new Map());
    const requestCounterRef = useRef(0);

    const lastHtmlRef = useRef<string>(normalizeYouTubeEmbedsForBridge(value));
    const [containerLayout, setContainerLayout] = useState({ width: 0, height: 0 });
    const [autoMeasuredHeight, setAutoMeasuredHeight] = useState<number>(
      typeof minHeight === 'number' ? minHeight : parseInt(String(minHeight), 10) || 350,
    );
    const [selectionState, setSelectionState] = useState<{
      text: string;
      rect: SelectionRect | null;
    } | null>(null);

    const dispatchToWebView = useCallback((data: Record<string, unknown>) => {
      const payload = JSON.stringify(data);
      webViewRef.current?.injectJavaScript(`
        (function() {
          var event = new MessageEvent('message', { data: ${JSON.stringify(payload)} });
          window.dispatchEvent(event);
          document.dispatchEvent(event);
        })();
        true;
      `);
    }, []);

    const postMessageToWebView = useCallback(
      (data: Record<string, unknown>) => {
        if (!isReadyRef.current) {
          pendingMessagesRef.current.push(data);
          return;
        }
        dispatchToWebView(data);
      },
      [dispatchToWebView],
    );

    const flushPendingMessages = useCallback(() => {
      if (pendingMessagesRef.current.length === 0) return;
      const queued = pendingMessagesRef.current.splice(0, pendingMessagesRef.current.length);
      queued.forEach((msg) => dispatchToWebView(msg));
    }, [dispatchToWebView]);

    // Clean up any pending getContent/getMarkdown timers on unmount
    useEffect(() => {
      const requests = pendingRequestsRef.current;
      return () => {
        requests.forEach(({ timer, resolve }) => {
          clearTimeout(timer);
          resolve('');
        });
        requests.clear();
      };
    }, []);

    // Controlled `value` prop sync after mount
    useEffect(() => {
      const normalized = normalizeYouTubeEmbedsForBridge(value);
      if (normalized !== lastHtmlRef.current) {
        lastHtmlRef.current = normalized;
        postMessageToWebView({ type: 'SET_CONTENT', html: normalized });
      }
    }, [value, postMessageToWebView]);

    // Dynamic `readOnly` sync
    useEffect(() => {
      if (!isReady) return;
      postMessageToWebView({ type: 'SET_READ_ONLY', readOnly });
    }, [readOnly, isReady, postMessageToWebView]);

    // Dynamic `theme` / `darkMode` sync
    useEffect(() => {
      if (!isReady) return;
      postMessageToWebView({
        type: 'SET_THEME',
        theme: resolvedTheme,
        isDark,
      });
    }, [resolvedTheme, isDark, isReady, postMessageToWebView]);

    // Dynamic `showToolbar`, `placeholder`, and `features` sync
    useEffect(() => {
      if (!isReady) return;
      postMessageToWebView({ type: 'SET_SHOW_TOOLBAR', showToolbar });
    }, [showToolbar, isReady, postMessageToWebView]);

    useEffect(() => {
      if (!isReady) return;
      postMessageToWebView({ type: 'SET_PLACEHOLDER', placeholder });
    }, [placeholder, isReady, postMessageToWebView]);

    useEffect(() => {
      if (!isReady || !features) return;
      postMessageToWebView({ type: 'SET_FEATURES', features });
    }, [features, isReady, postMessageToWebView]);

    const clearSelection = useCallback(() => {
      setSelectionState(null);
      postMessageToWebView({ type: 'CLEAR_SELECTION' });
    }, [postMessageToWebView]);

    const sendWebViewRequest = useCallback(
      (type: 'GET_CONTENT' | 'GET_MARKDOWN', fallbackValue: string): Promise<string> => {
        if (!isReadyRef.current) {
          return Promise.resolve(fallbackValue);
        }
        const requestId = `req_${++requestCounterRef.current}`;
        return new Promise<string>((resolve) => {
          const timer = setTimeout(() => {
            pendingRequestsRef.current.delete(requestId);
            resolve(fallbackValue);
          }, 1500);
          pendingRequestsRef.current.set(requestId, { resolve, timer });
          dispatchToWebView({ type, requestId });
        });
      },
      [dispatchToWebView],
    );

    useImperativeHandle(
      ref,
      () => ({
        setContent: (html: string) => {
          const normalized = normalizeYouTubeEmbedsForBridge(html);
          lastHtmlRef.current = normalized;
          postMessageToWebView({ type: 'SET_CONTENT', html: normalized });
        },
        getContent: () => sendWebViewRequest('GET_CONTENT', lastHtmlRef.current),
        getMarkdown: () => sendWebViewRequest('GET_MARKDOWN', ''),
        focus: () => {
          postMessageToWebView({ type: 'FOCUS' });
        },
        clear: () => {
          lastHtmlRef.current = '';
          postMessageToWebView({ type: 'CLEAR' });
        },
        save: () => {
          postMessageToWebView({ type: 'TRIGGER_SAVE' });
        },
        insertImage: (url: string, alt?: string) => {
          postMessageToWebView({ type: 'INSERT_IMAGE', url, alt });
        },
        insertVideo: (payload: string | VideoInsertPayload) => {
          if (typeof payload === 'string') {
            postMessageToWebView({ type: 'INSERT_VIDEO', url: payload });
          } else {
            postMessageToWebView({ type: 'INSERT_VIDEO', url: payload.src, payload });
          }
        },
        insertMath: (equation: string, inline = true) => {
          postMessageToWebView({ type: 'INSERT_MATH', equation, inline });
        },
        clearSelection,
      }),
      [postMessageToWebView, sendWebViewRequest, clearSelection],
    );

    const handleMessage = useCallback(
      (event: WebViewMessageEvent) => {
        try {
          const raw = event.nativeEvent.data;
          const msg = typeof raw === 'string' ? JSON.parse(raw) : raw;
          if (!msg || !msg.type) return;

          switch (msg.type) {
            case 'READY':
              isReadyRef.current = true;
              setIsReady(true);
              dispatchToWebView({ type: 'SET_READ_ONLY', readOnly });
              flushPendingMessages();
              if (!readOnly && autoFocus) {
                setTimeout(() => dispatchToWebView({ type: 'FOCUS' }), 120);
              }
              break;
            case 'CHANGE':
              lastHtmlRef.current = msg.html ?? '';
              onChange?.(msg.html ?? '');
              break;
            case 'MARKDOWN_CHANGE':
              onMarkdownChange?.(msg.markdown ?? '');
              break;
            case 'JSON_CHANGE':
              onJsonChange?.(msg.json ?? '');
              break;
            case 'SAVE':
              onSave?.(msg.html ?? '');
              break;
            case 'REQUEST_IMAGE_PICKER':
              onImageUploadRequest?.();
              break;
            case 'REQUEST_VIDEO_PICKER':
              onVideoUploadRequest?.();
              break;
            case 'LINK_PRESS': {
              const url = typeof msg.url === 'string' ? msg.url : '';
              if (!url) break;
              if (onLinkPress) {
                onLinkPress(url);
              } else {
                void Linking.openURL(url).catch(() => {});
              }
              break;
            }
            case 'CONTENT_HEIGHT': {
              const h = Number(msg.height);
              if (Number.isFinite(h) && h > 0) {
                const minH =
                  typeof minHeight === 'number'
                    ? minHeight
                    : parseInt(String(minHeight), 10) || 0;
                const nextH = Math.max(minH, Math.ceil(h));
                setAutoMeasuredHeight(nextH);
                onContentHeightChange?.(nextH);
              }
              break;
            }
            case 'GET_CONTENT_RESULT':
            case 'GET_MARKDOWN_RESULT': {
              const pending = pendingRequestsRef.current.get(msg.requestId);
              if (pending) {
                clearTimeout(pending.timer);
                pendingRequestsRef.current.delete(msg.requestId);
                pending.resolve(
                  msg.type === 'GET_CONTENT_RESULT'
                    ? String(msg.html ?? '')
                    : String(msg.markdown ?? ''),
                );
              }
              break;
            }
            case 'SELECTION_CHANGE': {
              const text = typeof msg.text === 'string' ? msg.text.trim() : '';
              if (!text) {
                setSelectionState(null);
                onSelectionChange?.(null);
                break;
              }
              const rect = (msg.rect as SelectionRect | null) ?? null;
              const nextSel = { text, rect };
              setSelectionState(nextSel);
              onSelectionChange?.(nextSel);
              break;
            }
            default:
              break;
          }
        } catch (err) {
          console.error('WebView message parse error:', err);
        }
      },
      [
        autoFocus,
        dispatchToWebView,
        flushPendingMessages,
        minHeight,
        onChange,
        onContentHeightChange,
        onImageUploadRequest,
        onJsonChange,
        onLinkPress,
        onMarkdownChange,
        onSave,
        onSelectionChange,
        onVideoUploadRequest,
        readOnly,
      ],
    );

    const handleLayout = useCallback((e: LayoutChangeEvent) => {
      const { width, height } = e.nativeEvent.layout;
      setContainerLayout({ width, height });
    }, []);

    const trackSelection = Boolean(onSelectionChange || renderSelectionMenu);

    // Build HTML once on mount; subsequent updates use bridge messages so the WebView never reloads.
    const htmlSource = useRef(
      buildEditorHtml({
        initialHtml: value,
        theme: resolvedTheme,
        isDark,
        placeholder,
        readOnly,
        minHeight,
        autoHeight,
        autoFocus,
        showToolbar,
        features,
        disableCopy,
        allowTextSelection: Boolean(allowTextSelection || trackSelection),
        enableSelectionTracking: trackSelection,
        fontFamily,
        customCss,
      }),
    ).current;

    const popupPosition = useMemo(() => {
      if (!selectionState) return null;
      const rect = selectionState.rect;
      const margin = 10;
      const maxW = containerLayout.width || 360;
      const maxH = containerLayout.height || 520;
      const rawLeft = typeof rect?.left === 'number' ? rect.left : margin;
      const left = Math.max(margin, Math.min(rawLeft, Math.max(margin, maxW - 140)));
      const aboveTop = (typeof rect?.top === 'number' ? rect.top : 80) - 52;
      const belowTop = (typeof rect?.bottom === 'number' ? rect.bottom : 80) + 12;
      const top =
        aboveTop >= margin
          ? aboveTop
          : Math.min(belowTop, Math.max(margin, maxH - 52));
      return { top, left };
    }, [containerLayout.height, containerLayout.width, selectionState]);

    return (
      <View
        onLayout={handleLayout}
        style={[
          styles.container,
          autoHeight ? { height: autoMeasuredHeight } : styles.flexOne,
          { backgroundColor: resolvedTheme.background },
          style,
        ]}
      >
        <RNWebView
          ref={webViewRef}
          originWhitelist={['*']}
          javaScriptEnabled
          domStorageEnabled
          allowFileAccess
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          keyboardDisplayRequiresUserAction={false}
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          onMessage={handleMessage}
          suppressMenuItems={
            disableCopy
              ? ['cut', 'copy', 'paste', 'share', 'lookup', 'translate', 'selectAll']
              : undefined
          }
          menuItems={renderSelectionMenu ? [] : undefined}
          source={{ html: htmlSource }}
          style={[styles.flexOne, { backgroundColor: resolvedTheme.background }]}
          renderLoading={() =>
            loadingComponent ? (
              <View style={styles.loadingContainer}>{loadingComponent}</View>
            ) : (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={resolvedTheme.primary} />
              </View>
            )
          }
          startInLoadingState={!isReady}
          {...webViewProps}
        />

        {selectionState && renderSelectionMenu && popupPosition ? (
          <View
            style={[
              styles.selectionMenuWrapper,
              { top: popupPosition.top, left: popupPosition.left },
            ]}
          >
            {renderSelectionMenu({
              text: selectionState.text,
              rect: selectionState.rect,
              clearSelection,
            })}
          </View>
        ) : null}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
  },
  flexOne: {
    flex: 1,
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  selectionMenuWrapper: {
    position: 'absolute',
    zIndex: 50,
  },
});

export default RichTextEditor;
