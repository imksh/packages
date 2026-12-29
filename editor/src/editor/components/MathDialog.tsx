import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { MATH_SNIPPETS, renderKatexHTML } from '../nodes/MathNode';
import { useDialogDismiss } from '../hooks/useDialogDismiss';

interface MathDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (equation: string, inline: boolean) => void;
  initialEquation?: string;
  initialInline?: boolean;
}

/**
 * Modal dialog for inserting a LaTeX / KaTeX mathematical expression.
 */
const MathDialog: React.FC<MathDialogProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialEquation = '',
  initialInline = true,
}) => {
  const [equation, setEquation] = useState(initialEquation);
  const [inline, setInline] = useState(initialInline);
  const [error, setError] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useDialogDismiss(isOpen, dialogRef, onClose);

  useEffect(() => {
    if (isOpen) {
      setEquation(initialEquation);
      setInline(initialInline);
      setError('');
      setTimeout(() => textareaRef.current?.focus(), 50);
    }
  }, [isOpen, initialEquation, initialInline]);

  const preview = useMemo(() => renderKatexHTML(equation, !inline), [equation, inline]);

  const insertSnippet = useCallback(
    (latex: string) => {
      const textarea = textareaRef.current;
      if (!textarea) {
        setEquation((prev) => (prev ? `${prev} ${latex}` : latex));
        return;
      }
      const start = textarea.selectionStart ?? equation.length;
      const end = textarea.selectionEnd ?? equation.length;
      const next = equation.slice(0, start) + latex + equation.slice(end);
      setEquation(next);
      setError('');
      requestAnimationFrame(() => {
        textarea.focus();
        const cursor = start + latex.length;
        textarea.setSelectionRange(cursor, cursor);
      });
    },
    [equation],
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = equation.trim();
      if (!trimmed) {
        setError('Please enter a LaTeX expression');
        return;
      }
      onSubmit(trimmed, inline);
      onClose();
    },
    [equation, inline, onSubmit, onClose],
  );

  if (!isOpen) return null;

  return (
    <div className="rte-dialog-overlay">
      <div
        ref={dialogRef}
        className="rte-dialog"
        role="dialog"
        aria-label="Insert math expression"
        aria-modal="true"
      >
        <div className="rte-dialog-header">
          <h3 className="rte-dialog-title">Insert Math Expression</h3>
          <button
            type="button"
            className="rte-dialog-close"
            onClick={onClose}
            aria-label="Close"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="rte-dialog-body">
          <div className="rte-dialog-field">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <label htmlFor="rte-math-input" className="rte-dialog-label" style={{ marginBottom: 0 }}>
                LaTeX Equation
              </label>
              <div className="rte-math-mode-toggle">
                <button
                  type="button"
                  className={`rte-math-mode-btn ${inline ? 'rte-math-mode-btn--active' : ''}`}
                  onClick={() => setInline(true)}
                >
                  Inline ($...$)
                </button>
                <button
                  type="button"
                  className={`rte-math-mode-btn ${!inline ? 'rte-math-mode-btn--active' : ''}`}
                  onClick={() => setInline(false)}
                >
                  Block ($$...$$)
                </button>
              </div>
            </div>

            <textarea
              ref={textareaRef}
              id="rte-math-input"
              value={equation}
              onChange={(e) => {
                setEquation(e.target.value);
                if (error) setError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  handleSubmit(e);
                }
              }}
              placeholder="e.g. E = mc^2 or \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}"
              className={`rte-math-textarea ${error ? 'rte-dialog-input--error' : ''}`}
            />
            {error && <span className="rte-dialog-error">{error}</span>}
          </div>

          <div className="rte-dialog-field">
            <span className="rte-dialog-label">Quick Insert</span>
            <div className="rte-math-snippets">
              {MATH_SNIPPETS.map((snippet) => (
                <button
                  key={snippet.label}
                  type="button"
                  className="rte-math-snippet-btn"
                  title={snippet.title}
                  onClick={() => insertSnippet(snippet.latex)}
                >
                  {snippet.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rte-dialog-field">
            <span className="rte-dialog-label">Preview</span>
            <div
              className="rte-math-preview"
              dangerouslySetInnerHTML={{
                __html: equation.trim()
                  ? preview.html
                  : '<span style="opacity:0.45;font-size:13px">Rendered equation preview</span>',
              }}
            />
          </div>

          <div className="rte-dialog-actions">
            <div className="rte-dialog-actions-right" style={{ marginLeft: 'auto' }}>
              <button type="button" className="rte-dialog-btn rte-dialog-btn--secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="rte-dialog-btn rte-dialog-btn--primary">
                Insert
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default React.memo(MathDialog);
