import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import {
  RichTextEditor,
  INSERT_IMAGE_COMMAND,
  INSERT_VIDEO_COMMAND,
  INSERT_MATH_COMMAND,
} from '@imksh/editor';
import type {
  RichTextEditorRef,
  RichTextEditorFeatures,
} from '@imksh/editor';
import {
  $createNodeSelection,
  $getNearestNodeFromDOMNode,
  $setSelection,
} from 'lexical';

declare global {
  interface Window {
    __INITIAL_HTML__?: string;
    __INITIAL_READONLY__?: boolean;
    __INITIAL_SHOW_TOOLBAR__?: boolean;
    __INITIAL_PLACEHOLDER__?: string;
    __INITIAL_MIN_HEIGHT__?: number | string;
    __INITIAL_AUTOFOCUS__?: boolean;
    __INITIAL_AUTO_HEIGHT__?: boolean;
    __INITIAL_FEATURES__?: RichTextEditorFeatures;
    __insertImageCb?: ((url: string) => void) | null;
    __insertVideoCb?: ((payload: string | { src: string; autoplay?: boolean; loop?: boolean; muted?: boolean; controls?: boolean }) => void) | null;
    ReactNativeWebView?: {
      postMessage: (msg: string) => void;
    };
  }
}

function postToNative(msg: Record<string, unknown>): void {
  try {
    window.ReactNativeWebView?.postMessage(JSON.stringify(msg));
  } catch (err) {
    console.error('postToNative error:', err);
  }
}

function applyThemeToDocument(theme: Record<string, string>, isDark?: boolean): void {
  const root = document.documentElement;
  if (typeof isDark === 'boolean') {
    root.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }
  const map: Record<string, string> = {
    background: '--color-base-100',
    surface: '--color-base-200',
    border: '--color-base-300',
    text: '--color-base-content',
    primary: '--color-primary',
    primaryText: '--color-primary-content',
    secondary: '--color-secondary',
    accent: '--color-accent',
    error: '--color-error',
    success: '--color-success',
    warning: '--color-warning',
  };
  Object.entries(map).forEach(([key, cssVar]) => {
    if (theme[key]) {
      root.style.setProperty(cssVar, theme[key]);
    }
  });
}

function EditorApp(): React.ReactElement {
  const [readOnly, setReadOnly] = useState<boolean>(
    Boolean(window.__INITIAL_READONLY__),
  );
  const [showToolbar, setShowToolbar] = useState<boolean>(
    window.__INITIAL_SHOW_TOOLBAR__ !== false,
  );
  const [placeholder, setPlaceholder] = useState<string>(
    window.__INITIAL_PLACEHOLDER__ || 'Start writing notes...',
  );
  const [features, setFeatures] = useState<RichTextEditorFeatures>(
    window.__INITIAL_FEATURES__ || {},
  );

  const editorRef = useRef<RichTextEditorRef>(null);
  const currentHtmlRef = useRef<string>(window.__INITIAL_HTML__ || '');
  const currentMarkdownRef = useRef<string>('');
  const readOnlyRef = useRef(readOnly);
  readOnlyRef.current = readOnly;

  const focusEditor = useCallback(() => {
    try {
      if (readOnlyRef.current) return;

      const lexEditor = editorRef.current?.getEditor();
      if (lexEditor && !lexEditor.isEditable()) {
        lexEditor.setEditable(true);
      }

      const el = document.querySelector<HTMLElement>('.rte-root, [contenteditable]');
      if (!el) return;

      if (el.getAttribute('contenteditable') !== 'true') {
        el.setAttribute('contenteditable', 'true');
      }

      const sel = window.getSelection();
      if (sel && (sel.rangeCount === 0 || !el.contains(sel.anchorNode))) {
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      }

      editorRef.current?.focus();
      el.focus({ preventScroll: true });
    } catch (err) {
      console.warn('focusEditor error:', err);
    }
  }, []);

  const applyReadOnly = useCallback((newReadOnly: boolean) => {
    readOnlyRef.current = newReadOnly;
    setReadOnly(newReadOnly);

    try {
      const lexEditor = editorRef.current?.getEditor();
      if (lexEditor) {
        lexEditor.setEditable(!newReadOnly);
      }
      const el = document.querySelector<HTMLElement>('.rte-root, [contenteditable]');
      if (el) {
        el.setAttribute('contenteditable', newReadOnly ? 'false' : 'true');
      }
    } catch (err) {
      console.warn('applyReadOnly error:', err);
    }
  }, []);

  // Auto-height measurement for RN ScrollView embedding
  useEffect(() => {
    if (!window.__INITIAL_AUTO_HEIGHT__) return;

    let rafId = 0;
    let lastHeight = 0;
    const reportHeight = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const wrapper = document.querySelector<HTMLElement>('.rte-wrapper');
        if (!wrapper) return;
        const nextHeight = Math.ceil(wrapper.getBoundingClientRect().height);
        if (nextHeight > 0 && Math.abs(nextHeight - lastHeight) > 1) {
          lastHeight = nextHeight;
          postToNative({ type: 'CONTENT_HEIGHT', height: nextHeight });
        }
      });
    };

    const observer = new ResizeObserver(reportHeight);
    const wrapper = document.querySelector('.rte-wrapper');
    if (wrapper) observer.observe(wrapper);
    reportHeight();

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [readOnly, showToolbar]);

  // Intercept anchor link taps so WebView doesn't navigate away
  useEffect(() => {
    const handleLinkClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest<HTMLAnchorElement>('a[href]');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href) return;
      // Ignore clicks inside floating link editor controls
      if (anchor.closest('.rte-floating-link')) {
        e.preventDefault();
        postToNative({ type: 'LINK_PRESS', url: href });
        return;
      }
      if (readOnlyRef.current || !anchor.isContentEditable) {
        e.preventDefault();
        postToNative({ type: 'LINK_PRESS', url: href });
      }
    };

    document.addEventListener('click', handleLinkClick);
    return () => document.removeEventListener('click', handleLinkClick);
  }, []);

  // Tap empty space below last paragraph to place caret at end and open soft keyboard
  useEffect(() => {
    const handleEditAreaClick = (e: MouseEvent) => {
      if (readOnlyRef.current) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;

      if (
        target.closest(
          '.rte-toolbar, .rte-image-resize-handle, .rte-video-resize-handle, .rte-table-resize-handle, .rte-table-cell-resizer, .rte-table-selection-border, .rte-image-caption-input, .rte-dropdown, .rte-popover, .rte-math-popover, .rte-dialog, .rte-image-container, .rte-video-container, .rte-table, table, img, video, iframe, button, select, input, textarea',
        )
      ) {
        return;
      }

      const rootEl = document.querySelector<HTMLElement>('.rte-root, [contenteditable]');
      if (!rootEl) return;

      const lastChild = rootEl.lastElementChild;
      if (lastChild) {
        const rect = lastChild.getBoundingClientRect();
        if (e.clientY > rect.bottom + 15) {
          const sel = window.getSelection();
          if (sel) {
            const range = document.createRange();
            range.selectNodeContents(rootEl);
            range.collapse(false);
            sel.removeAllRanges();
            sel.addRange(range);
          }
          rootEl.focus({ preventScroll: true });
        }
      }
    };

    document.addEventListener('click', handleEditAreaClick);
    return () => document.removeEventListener('click', handleEditAreaClick);
  }, []);

  // Tap image/video/table on touch screens to select and show resize handles
  useEffect(() => {
    const handleMediaAndTableTap = (e: TouchEvent) => {
      if (readOnlyRef.current) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.closest(
          '.rte-image-resize-handle, .rte-video-resize-handle, .rte-table-resize-handle, .rte-table-cell-resizer, .rte-math-popover, .rte-dialog',
        )
      ) {
        return;
      }

      const img = target.closest<HTMLElement>('img.rte-image-element');
      if (img) {
        const lexEditor = editorRef.current?.getEditor();
        lexEditor?.update(() => {
          const wrapper = img.closest<HTMLElement>('.rte-image-wrapper');
          const node = $getNearestNodeFromDOMNode(wrapper || img);
          if (node) {
            const sel = $createNodeSelection();
            sel.add(node.getKey());
            $setSelection(sel);
          }
        });
        return;
      }

      const table = target.closest<HTMLTableElement>('table.rte-table, table');
      if (table) {
        const touch = e.changedTouches?.[0];
        const clickEv = new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          clientX: touch ? touch.clientX : 0,
          clientY: touch ? touch.clientY : 0,
          view: window,
        });
        target.dispatchEvent(clickEv);
      }
    };

    document.addEventListener('touchend', handleMediaAndTableTap);
    return () => document.removeEventListener('touchend', handleMediaAndTableTap);
  }, []);

  // Clean redundant toolbar dividers using ResizeObserver + rAF (no polling timer)
  useEffect(() => {
    if (readOnly || !showToolbar) return;

    let rafId = 0;
    const getDividerEl = (el: HTMLElement): HTMLElement | null => {
      if (el.classList.contains('rte-toolbar-divider')) return el;
      if (
        el.children.length === 1 &&
        el.firstElementChild?.classList.contains('rte-toolbar-divider')
      ) {
        return el;
      }
      return null;
    };

    const isElementVisible = (el: HTMLElement): boolean => {
      if (el.style.display === 'none') return false;
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };

    const cleanToolbarDividers = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const toolbar = document.querySelector<HTMLElement>('.rte-toolbar');
        if (!toolbar) return;
        const children = Array.from(toolbar.children) as HTMLElement[];

        for (const child of children) {
          if (child.dataset.rteAutoHidden === 'true') {
            child.style.removeProperty('display');
            delete child.dataset.rteAutoHidden;
          }
        }

        let hasVisibleContentBefore = false;
        for (const child of children) {
          const dividerEl = getDividerEl(child);
          if (dividerEl) {
            if (!isElementVisible(dividerEl)) continue;
            if (!hasVisibleContentBefore) {
              dividerEl.style.setProperty('display', 'none', 'important');
              dividerEl.dataset.rteAutoHidden = 'true';
            } else {
              hasVisibleContentBefore = false;
            }
          } else if (isElementVisible(child)) {
            hasVisibleContentBefore = true;
          }
        }

        for (let i = children.length - 1; i >= 0; i--) {
          const child = children[i];
          const dividerEl = getDividerEl(child);
          if (dividerEl) {
            if (isElementVisible(dividerEl)) {
              dividerEl.style.setProperty('display', 'none', 'important');
              dividerEl.dataset.rteAutoHidden = 'true';
            }
          } else if (isElementVisible(child)) {
            break;
          }
        }
      });
    };

    const toolbar = document.querySelector('.rte-toolbar');
    const ro = toolbar ? new ResizeObserver(cleanToolbarDividers) : null;
    if (ro && toolbar) ro.observe(toolbar);

    const mo = toolbar
      ? new MutationObserver(cleanToolbarDividers)
      : null;
    if (mo && toolbar) {
      mo.observe(toolbar, { childList: true });
    }

    cleanToolbarDividers();
    window.addEventListener('resize', cleanToolbarDividers);

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      mo?.disconnect();
      window.removeEventListener('resize', cleanToolbarDividers);
    };
  }, [readOnly, showToolbar, features]);

  // Prevent toolbar taps from blurring contenteditable & losing active selection
  useEffect(() => {
    const preventBlur = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA') {
        return;
      }
      if (
        target.closest(
          '.rte-toolbar, .rte-font-size-selector, .rte-font-size-dropdown, .rte-color-dropdown, .rte-dropdown, .rte-popover',
        )
      ) {
        e.preventDefault();
      }
    };

    document.addEventListener('pointerdown', preventBlur, { passive: false, capture: true });
    document.addEventListener('mousedown', preventBlur, { passive: false, capture: true });
    return () => {
      document.removeEventListener('pointerdown', preventBlur, true);
      document.removeEventListener('mousedown', preventBlur, true);
    };
  }, []);

  // Touch drag resizing for images, videos, and tables
  useEffect(() => {
    interface ActiveResize {
      type: 'media' | 'table';
      handle: HTMLElement;
      mediaEl?: HTMLElement;
      tableEl?: HTMLTableElement;
      multiplier: number;
      startTouchX: number;
      startClientWidth: number;
      containerWidth: number;
      currentValue: number;
    }

    let activeResize: ActiveResize | null = null;

    const onTouchStart = (e: TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || e.touches.length !== 1) return;

      const tableHandle = target.closest<HTMLElement>('.rte-table-resize-handle');
      if (tableHandle) {
        const tables = Array.from(document.querySelectorAll<HTMLTableElement>('table.rte-table, table'));
        if (tables.length === 0) return;

        const handleRect = tableHandle.getBoundingClientRect();
        let targetTable = tables[0];
        for (const tbl of tables) {
          const r = tbl.getBoundingClientRect();
          if (Math.abs(r.right - handleRect.right) < 40 && Math.abs(r.bottom - handleRect.bottom) < 40) {
            targetTable = tbl;
            break;
          }
        }

        const containerWidth = targetTable.parentElement?.clientWidth || window.innerWidth;
        const startTableWidth = targetTable.getBoundingClientRect().width;
        activeResize = {
          type: 'table',
          handle: tableHandle,
          tableEl: targetTable,
          multiplier: 1,
          startTouchX: e.touches[0].clientX,
          startClientWidth: startTableWidth,
          containerWidth,
          currentValue: Math.round((startTableWidth / containerWidth) * 100),
        };
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      const mediaHandle = target.closest<HTMLElement>(
        '.rte-image-resize-handle, .rte-video-resize-handle',
      );
      if (mediaHandle) {
        const container = mediaHandle.closest<HTMLElement>(
          '.rte-image-inner, .rte-video-inner, .rte-image-container, .rte-video-container',
        );
        if (!container) return;
        const mediaEl =
          container.querySelector<HTMLElement>('img.rte-image-element, img, video, iframe') || container;
        const classList = mediaHandle.className;
        const multiplier = classList.includes('nw') || classList.includes('sw') ? -1 : 1;
        const rect = mediaEl.getBoundingClientRect();
        const startClientWidth = rect.width || mediaEl.clientWidth || 300;
        const containerWidth =
          document.querySelector<HTMLElement>('.rte-root')?.clientWidth || window.innerWidth;

        activeResize = {
          type: 'media',
          handle: mediaHandle,
          mediaEl,
          multiplier,
          startTouchX: e.touches[0].clientX,
          startClientWidth,
          containerWidth,
          currentValue: Math.round(startClientWidth),
        };
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!activeResize || e.touches.length !== 1) return;
      const diff = (e.touches[0].clientX - activeResize.startTouchX) * activeResize.multiplier;

      if (activeResize.type === 'table' && activeResize.tableEl) {
        const newPx = Math.max(
          80,
          Math.min(activeResize.containerWidth, Math.round(activeResize.startClientWidth + diff)),
        );
        const newPct = Math.min(100, Math.max(15, Math.round((newPx / activeResize.containerWidth) * 100)));
        activeResize.currentValue = newPct;
        activeResize.tableEl.style.width = `${newPct}%`;

        const r = activeResize.tableEl.getBoundingClientRect();
        const borderEl = document.querySelector<HTMLElement>('.rte-table-selection-border');
        if (borderEl) {
          borderEl.style.width = `${r.width}px`;
          borderEl.style.height = `${r.height}px`;
          borderEl.style.top = `${r.top}px`;
          borderEl.style.left = `${r.left}px`;
        }
        activeResize.handle.style.top = `${r.bottom - 6}px`;
        activeResize.handle.style.left = `${r.right - 6}px`;

        e.preventDefault();
        e.stopPropagation();
        return;
      }

      if (activeResize.type === 'media' && activeResize.mediaEl) {
        const maxAllowed = Math.max(80, activeResize.containerWidth - 20);
        const newWidth = Math.max(50, Math.min(maxAllowed, Math.round(activeResize.startClientWidth + diff)));
        activeResize.currentValue = newWidth;
        activeResize.mediaEl.style.width = `${newWidth}px`;
        const inner = activeResize.mediaEl.closest<HTMLElement>('.rte-image-inner, .rte-video-inner');
        if (inner) inner.style.width = `${newWidth}px`;

        e.preventDefault();
        e.stopPropagation();
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (!activeResize) return;
      const lexEditor = editorRef.current?.getEditor();

      if (activeResize.type === 'table' && activeResize.tableEl) {
        const finalPct = `${activeResize.currentValue}%`;
        const tableEl = activeResize.tableEl;
        activeResize = null;
        lexEditor?.update(() => {
          const tableNode = $getNearestNodeFromDOMNode(tableEl);
          if (tableNode) {
            const writable = tableNode.getWritable() as unknown as { __width?: string };
            writable.__width = finalPct;
          }
        });
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      if (activeResize.type === 'media' && activeResize.mediaEl) {
        const finalWidth = activeResize.currentValue;
        const mediaEl = activeResize.mediaEl;
        activeResize = null;
        lexEditor?.update(() => {
          const wrapper = mediaEl.closest<HTMLElement>('.rte-image-wrapper, .rte-video-wrapper');
          const node = $getNearestNodeFromDOMNode(wrapper || mediaEl);
          if (node && typeof (node as unknown as { setWidth?: (w: number) => void }).setWidth === 'function') {
            (node as unknown as { setWidth: (w: number) => void }).setWidth(finalWidth);
          }
        });
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener('touchstart', onTouchStart, { passive: false, capture: true });
    document.addEventListener('touchmove', onTouchMove, { passive: false, capture: true });
    document.addEventListener('touchend', onTouchEnd, { passive: false, capture: true });
    document.addEventListener('touchcancel', onTouchEnd, { passive: false, capture: true });
    return () => {
      document.removeEventListener('touchstart', onTouchStart, true);
      document.removeEventListener('touchmove', onTouchMove, true);
      document.removeEventListener('touchend', onTouchEnd, true);
      document.removeEventListener('touchcancel', onTouchEnd, true);
    };
  }, []);

  // Native <-> WebView bridge listener
  useEffect(() => {
    postToNative({ type: 'READY' });

    const handleMessage = (event: MessageEvent) => {
      try {
        const raw = event.data;
        const msg = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!msg || !msg.type) return;

        switch (msg.type) {
          case 'SET_READ_ONLY': {
            const nextReadOnly = Boolean(msg.readOnly);
            applyReadOnly(nextReadOnly);
            if (!nextReadOnly) {
              setTimeout(focusEditor, 60);
              setTimeout(focusEditor, 200);
            }
            break;
          }
          case 'SET_CONTENT':
            currentHtmlRef.current = msg.html || '';
            editorRef.current?.setContent(msg.html || '');
            break;
          case 'SET_THEME':
            if (msg.theme && typeof msg.theme === 'object') {
              applyThemeToDocument(msg.theme as Record<string, string>, msg.isDark);
            }
            break;
          case 'SET_SHOW_TOOLBAR':
            setShowToolbar(Boolean(msg.showToolbar));
            break;
          case 'SET_PLACEHOLDER':
            if (typeof msg.placeholder === 'string') {
              setPlaceholder(msg.placeholder);
            }
            break;
          case 'SET_FEATURES':
            if (msg.features && typeof msg.features === 'object') {
              setFeatures(msg.features as RichTextEditorFeatures);
            }
            break;
          case 'FOCUS':
            if (readOnlyRef.current) applyReadOnly(false);
            focusEditor();
            break;
          case 'CLEAR':
            currentHtmlRef.current = '';
            editorRef.current?.clear();
            break;
          case 'INSERT_IMAGE':
            if (window.__insertImageCb) {
              window.__insertImageCb(msg.url);
              window.__insertImageCb = null;
            } else {
              editorRef.current?.getEditor()?.dispatchCommand(INSERT_IMAGE_COMMAND, {
                src: msg.url,
                altText: msg.alt,
              });
            }
            break;
          case 'INSERT_VIDEO': {
            const videoPayload =
              typeof msg.payload === 'object' && msg.payload
                ? (msg.payload as { src: string; autoplay?: boolean; loop?: boolean; muted?: boolean; controls?: boolean })
                : String(msg.url || '');
            if (window.__insertVideoCb) {
              window.__insertVideoCb(videoPayload);
              window.__insertVideoCb = null;
            } else {
              const normalizedPayload =
                typeof videoPayload === 'string'
                  ? { src: videoPayload, controls: true }
                  : { controls: true, ...videoPayload };
              editorRef.current?.getEditor()?.dispatchCommand(INSERT_VIDEO_COMMAND, normalizedPayload);
            }
            break;
          }
          case 'INSERT_MATH':
            editorRef.current?.getEditor()?.dispatchCommand(INSERT_MATH_COMMAND, {
              equation: msg.equation || '',
              inline: msg.inline !== false,
            });
            break;
          case 'GET_CONTENT': {
            const html = editorRef.current?.getContent() ?? currentHtmlRef.current ?? '';
            postToNative({ type: 'GET_CONTENT_RESULT', requestId: msg.requestId, html });
            break;
          }
          case 'GET_MARKDOWN':
            postToNative({
              type: 'GET_MARKDOWN_RESULT',
              requestId: msg.requestId,
              markdown: currentMarkdownRef.current,
            });
            break;
          case 'TRIGGER_SAVE': {
            const currentHtml = editorRef.current?.getContent() ?? currentHtmlRef.current ?? '';
            postToNative({ type: 'SAVE', html: currentHtml });
            break;
          }
          case 'CLEAR_SELECTION':
            try {
              window.getSelection()?.removeAllRanges();
            } catch {
              // ignore
            }
            break;
          default:
            break;
        }
      } catch (err) {
        console.error('Native message handling error:', err);
      }
    };

    window.addEventListener('message', handleMessage as EventListener);
    document.addEventListener('message', handleMessage as EventListener);
    return () => {
      window.removeEventListener('message', handleMessage as EventListener);
      document.removeEventListener('message', handleMessage as EventListener);
    };
  }, [applyReadOnly, focusEditor]);

  return (
    <RichTextEditor
      ref={editorRef}
      value={currentHtmlRef.current}
      readOnly={readOnly}
      showToolbar={showToolbar}
      autoFocus={Boolean(window.__INITIAL_AUTOFOCUS__) && !readOnly}
      placeholder={placeholder}
      minHeight={window.__INITIAL_MIN_HEIGHT__ || 350}
      {...features}
      onChange={(newHtml) => {
        currentHtmlRef.current = newHtml;
        postToNative({ type: 'CHANGE', html: newHtml });
      }}
      onMarkdownChange={(markdown) => {
        currentMarkdownRef.current = markdown;
        postToNative({ type: 'MARKDOWN_CHANGE', markdown });
      }}
      onJsonChange={(json) => {
        postToNative({ type: 'JSON_CHANGE', json });
      }}
      onOpenImageDrawer={(insertCallback) => {
        window.__insertImageCb = insertCallback;
        postToNative({ type: 'REQUEST_IMAGE_PICKER' });
      }}
      onOpenVideoDrawer={(insertCallback) => {
        window.__insertVideoCb = insertCallback;
        postToNative({ type: 'REQUEST_VIDEO_PICKER' });
      }}
    />
  );
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(<EditorApp />);
}
