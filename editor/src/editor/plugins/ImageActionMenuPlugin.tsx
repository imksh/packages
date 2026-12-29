import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  $getSelection,
  $isNodeSelection,
  COMMAND_PRIORITY_LOW,
  SELECTION_CHANGE_COMMAND,
  $getNodeByKey,
} from 'lexical';
import { mergeRegister } from '@lexical/utils';
import { $isImageNode, type ImageAlignment, ON_IMAGE_DELETE_COMMAND } from '../nodes/ImageNode';
import { AlignLeft, AlignCenter, AlignRight, Trash2, Image as ImageIcon, Square } from '../icons';
import ImageDialog from '../components/ImageDialog';

interface ImageActionMenuPluginProps {
  onOpenImageDrawer?: (callback: (url: string) => void) => void;
  onImageUpload?: (file: File) => Promise<string>;
}

export default function ImageActionMenuPlugin({
  onOpenImageDrawer,
  onImageUpload,
}: ImageActionMenuPluginProps): React.ReactElement | null {
  const [editor] = useLexicalComposerContext();
  const [activeImageKey, setActiveImageKey] = useState<string | null>(null);
  const [alignment, setAlignment] = useState<ImageAlignment>('inline');
  const [rounded, setRounded] = useState<boolean>(true);
  const [position, setPosition] = useState({ top: -10000, left: -10000 });
  const [showReplaceDialog, setShowReplaceDialog] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    if (!activeImageKey) return;
    const domElement = editor.getElementByKey(activeImageKey);
    if (!domElement) return;

    const rootElement = editor.getRootElement();
    const scrollContainer = rootElement?.parentElement;
    const wrapperElement = rootElement?.closest('.rte-wrapper');
    if (!scrollContainer || !wrapperElement) return;

    const rect = domElement.getBoundingClientRect();
    const containerRect = scrollContainer.getBoundingClientRect();
    const wrapperRect = wrapperElement.getBoundingClientRect();

    // Hide if the image has scrolled out of view vertically or horizontally
    if (
      rect.bottom < containerRect.top ||
      rect.top > containerRect.bottom ||
      rect.right < containerRect.left ||
      rect.left > containerRect.right
    ) {
      setPosition({ top: -10000, left: -10000 });
      return;
    }

    setPosition({
      top: Math.max(rect.top - 40, containerRect.top + 4) - wrapperRect.top,
      left: Math.min(rect.right, containerRect.right) - wrapperRect.left,
    });
  }, [editor, activeImageKey]);

  useEffect(() => {
    return mergeRegister(
      editor.registerCommand(
        SELECTION_CHANGE_COMMAND,
        () => {
          editor.getEditorState().read(() => {
            const selection = $getSelection();
            if ($isNodeSelection(selection)) {
              const nodes = selection.getNodes();
              if (nodes.length === 1 && $isImageNode(nodes[0])) {
                setActiveImageKey(nodes[0].getKey());
                setAlignment(nodes[0].getAlignment());
                setRounded(nodes[0].getRounded());
                updatePosition();
                return;
              }
            }
            setActiveImageKey(null);
          });
          return false;
        },
        COMMAND_PRIORITY_LOW,
      ),
      editor.registerUpdateListener(({ editorState }) => {
        editorState.read(() => {
          if (activeImageKey) {
            const node = $getNodeByKey(activeImageKey);
            if ($isImageNode(node)) {
              setAlignment(node.getAlignment());
              setRounded(node.getRounded());
            } else {
              setActiveImageKey(null);
            }
            updatePosition();
          }
        });
      }),
    );
  }, [editor, activeImageKey, updatePosition]);

  // Handle scrolling to reposition
  useEffect(() => {
    if (activeImageKey) {
      window.addEventListener('scroll', updatePosition, true);
      window.addEventListener('resize', updatePosition);
      return () => {
        window.removeEventListener('scroll', updatePosition, true);
        window.removeEventListener('resize', updatePosition);
      };
    }
  }, [activeImageKey, updatePosition]);

  const handleAlignment = useCallback((align: ImageAlignment) => {
    editor.update(() => {
      if (!activeImageKey) return;
      const node = $getNodeByKey(activeImageKey);
      if ($isImageNode(node)) {
        // If clicking the same alignment, toggle back to inline
        node.setAlignment(node.getAlignment() === align ? 'inline' : align);
      }
    });
  }, [editor, activeImageKey]);

  const handleRounded = useCallback(() => {
    editor.update(() => {
      if (!activeImageKey) return;
      const node = $getNodeByKey(activeImageKey);
      if ($isImageNode(node)) {
        node.setRounded(!rounded);
      }
    });
  }, [editor, activeImageKey, rounded]);

  const handleDelete = useCallback(() => {
    editor.update(() => {
      if (!activeImageKey) return;
      const node = $getNodeByKey(activeImageKey);
      if ($isImageNode(node)) {
        editor.dispatchCommand(ON_IMAGE_DELETE_COMMAND, node.getSrc());
        node.remove();
      }
    });
  }, [editor, activeImageKey]);

  const handleReplaceSubmit = useCallback((url: string) => {
    if (url && activeImageKey) {
      editor.update(() => {
        const node = $getNodeByKey(activeImageKey);
        if ($isImageNode(node)) {
          node.setSrc(url);
        }
      });
    }
  }, [editor, activeImageKey]);

  const handleReplace = useCallback(() => {
    setShowReplaceDialog(true);
  }, []);

  if (!activeImageKey || !editor.isEditable()) return null;

  return (
    <>
      <div
        ref={toolbarRef}
        className="rte-floating-toolbar rte-image-floating-toolbar"
        style={{ top: position.top, left: position.left, transform: 'translateX(-100%)' }}
      >
        <button
          type="button"
          className={`rte-floating-toolbar-btn ${alignment === 'left' ? 'active' : ''}`}
          onClick={() => handleAlignment('left')}
          title="Float Left"
        >
          <AlignLeft size={16} />
        </button>
        <button
          type="button"
          className={`rte-floating-toolbar-btn ${alignment === 'center' ? 'active' : ''}`}
          onClick={() => handleAlignment('center')}
          title="Align Center"
        >
          <AlignCenter size={16} />
        </button>
        <button
          type="button"
          className={`rte-floating-toolbar-btn ${alignment === 'right' ? 'active' : ''}`}
          onClick={() => handleAlignment('right')}
          title="Float Right"
        >
          <AlignRight size={16} />
        </button>
        <div className="rte-toolbar-divider" style={{ height: '16px' }} />
        <button
          type="button"
          className={`rte-floating-toolbar-btn ${rounded ? 'active' : ''}`}
          onClick={handleRounded}
          title="Toggle Rounded Corners"
        >
          <Square size={16} rx={rounded ? 4 : 0} />
        </button>
        <div className="rte-toolbar-divider" style={{ height: '16px' }} />
        <button
          type="button"
          className="rte-floating-toolbar-btn"
          onClick={handleReplace}
          title="Replace Image"
        >
          <ImageIcon size={16} />
        </button>
        <button
          type="button"
          className="rte-floating-toolbar-btn rte-floating-toolbar-btn--danger"
          onClick={handleDelete}
          title="Delete Image"
        >
          <Trash2 size={16} />
        </button>
      </div>
      <ImageDialog
        isOpen={showReplaceDialog}
        onClose={() => setShowReplaceDialog(false)}
        onSubmit={handleReplaceSubmit}
        onOpenImageDrawer={onOpenImageDrawer}
        onImageUpload={onImageUpload}
      />
    </>
  );
}
