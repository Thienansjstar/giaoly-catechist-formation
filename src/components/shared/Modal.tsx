import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Tracks which dialogs are open so Escape only closes the topmost one.
 *
 * The original handled this with a hard-coded if-chain that checked each
 * overlay in a fixed order. A stack gets the same result without naming the
 * dialogs, and stays correct when one is added.
 */
const stack: symbol[] = [];

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), ' +
  'textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

interface Props {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  /** `modal-box-wide` for the roster-sized dialogs. */
  wide?: boolean;
  /** Stacks above another dialog, as the Add form does over the directory. */
  top?: boolean;
  label: string;
}

export function Modal({ open, onClose, children, wide, top, label }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const restoreTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const id = Symbol('dialog');
    stack.push(id);

    // Remember what had focus so it can be given back on close. Neither this
    // nor the trap below existed before: focus stayed on the page behind,
    // so a screen-reader or keyboard user was left outside the dialog.
    restoreTo.current = document.activeElement as HTMLElement | null;
    const first = boxRef.current?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? boxRef.current)?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== id) return; // not the topmost dialog
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !boxRef.current) return;

      const items = [...boxRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => el.offsetParent !== null,
      );
      if (!items.length) return;
      const firstItem = items[0]!;
      const lastItem = items[items.length - 1]!;
      if (e.shiftKey && document.activeElement === firstItem) {
        e.preventDefault();
        lastItem.focus();
      } else if (!e.shiftKey && document.activeElement === lastItem) {
        e.preventDefault();
        firstItem.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      stack.splice(stack.indexOf(id), 1);
      restoreTo.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={'modal-overlay open' + (top ? ' modal-overlay-top' : '')}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={boxRef}
        className={'modal-box' + (wide ? ' modal-box-wide' : '')}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
      >
        <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
          ×
        </button>
        {children}
      </div>
    </div>
  );
}
