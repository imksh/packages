import { useEffect } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  COMMAND_PRIORITY_HIGH,
  FORMAT_TEXT_COMMAND,
  KEY_TAB_COMMAND,
  KEY_ENTER_COMMAND,
  INDENT_CONTENT_COMMAND,
  OUTDENT_CONTENT_COMMAND,
  $getSelection,
  $isRangeSelection,
} from "lexical";
import { mergeRegister } from "@lexical/utils";

/**
 * Registers keyboard shortcuts:
 * - Ctrl+B, Ctrl+I, Ctrl+U are handled natively by Lexical
 * - Ctrl+Z, Ctrl+Shift+Z are handled by HistoryPlugin
 * - Ctrl/Cmd+. for superscript, Ctrl/Cmd+, for subscript
 * - Tab / Shift+Tab for indent/outdent
 */
export default function KeyboardShortcutPlugin(): null {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
      if (event.key === ".") {
        event.preventDefault();
        editor.dispatchCommand(FORMAT_TEXT_COMMAND, "superscript");
      } else if (event.key === ",") {
        event.preventDefault();
        editor.dispatchCommand(FORMAT_TEXT_COMMAND, "subscript");
      }
    };

    const unregisterRoot = editor.registerRootListener((rootElement, prevRootElement) => {
      if (prevRootElement) {
        prevRootElement.removeEventListener("keydown", handleKeyDown);
      }
      if (rootElement) {
        rootElement.addEventListener("keydown", handleKeyDown);
      }
    });

    return mergeRegister(
      unregisterRoot,
      // Tab handling
      editor.registerCommand(
        KEY_TAB_COMMAND,
        (event: KeyboardEvent) => {
          event.preventDefault();
          if (event.shiftKey) {
            editor.dispatchCommand(OUTDENT_CONTENT_COMMAND, undefined);
          } else {
            editor.dispatchCommand(INDENT_CONTENT_COMMAND, undefined);
          }
          return true;
        },
        COMMAND_PRIORITY_HIGH,
      ),
      // Enter handling for escaping inline code format
      editor.registerCommand(
        KEY_ENTER_COMMAND,
        (event: KeyboardEvent | null) => {
          editor.update(() => {
            const selection = $getSelection();
            if (
              $isRangeSelection(selection) &&
              selection.isCollapsed() &&
              selection.hasFormat("code")
            ) {
              selection.toggleFormat("code");
            }
          });
          // Return false so default Enter behavior (new line) still occurs,
          // but now the inline code format is toggled off for the new line!
          return false;
        },
        COMMAND_PRIORITY_HIGH,
      ),
    );
  }, [editor]);

  return null;
}
