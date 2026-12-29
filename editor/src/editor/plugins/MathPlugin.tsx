import { useEffect } from 'react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  $createParagraphNode,
  $createTextNode,
  $getSelection,
  $insertNodes,
  $isRangeSelection,
  $isRootOrShadowRoot,
  COMMAND_PRIORITY_EDITOR,
} from 'lexical';
import { $wrapNodeInElement } from '@lexical/utils';
import { $createMathNode, INSERT_MATH_COMMAND, type MathPayload } from '../nodes/MathNode';

/**
 * Handles INSERT_MATH_COMMAND to insert inline or block KaTeX MathNodes.
 */
export default function MathPlugin(): null {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    return editor.registerCommand<MathPayload>(
      INSERT_MATH_COMMAND,
      (payload) => {
        const equation = (payload.equation || '').trim();
        if (!equation) return false;
        const inline = payload.inline !== false;

        editor.update(() => {
          const selection = $getSelection();
          const mathNode = $createMathNode(equation, inline);

          if ($isRangeSelection(selection)) {
            if (inline) {
              $insertNodes([mathNode, $createTextNode(' ')]);
            } else {
              $insertNodes([mathNode]);
              if ($isRootOrShadowRoot(mathNode.getParent())) {
                $wrapNodeInElement(mathNode, $createParagraphNode).selectEnd();
              } else {
                const paragraph = $createParagraphNode();
                mathNode.getTopLevelElementOrThrow().insertAfter(paragraph);
                paragraph.selectEnd();
              }
            }
          } else {
            $insertNodes([mathNode]);
          }
        });

        return true;
      },
      COMMAND_PRIORITY_EDITOR,
    );
  }, [editor]);

  return null;
}
