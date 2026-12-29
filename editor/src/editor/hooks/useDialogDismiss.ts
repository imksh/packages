import { useEffect, type RefObject } from 'react';

/**
 * Closes an open dialog when clicking outside its container or pressing Escape.
 * Pass `disabled = true` (e.g. while uploading) to temporarily block dismissal.
 */
export function useDialogDismiss(
  isOpen: boolean,
  dialogRef: RefObject<HTMLElement | null>,
  onClose: () => void,
  disabled = false,
): void {
  useEffect(() => {
    if (!isOpen || disabled) return;

    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (dialogRef.current && target && !dialogRef.current.contains(target)) {
        onClose();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, dialogRef, onClose, disabled]);
}
