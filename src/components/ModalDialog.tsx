import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  ariaLabelledBy?: string;
  ariaLabel?: string;
  variant?: 'default' | 'lg' | 'sheet';
  lightDismiss?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export function ModalDialog({
  open,
  onClose,
  ariaLabelledBy,
  ariaLabel,
  variant = 'default',
  lightDismiss = true,
  className = '',
  style,
  children,
}: ModalDialogProps) {
  const ref = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open) {
      document.body.style.overflow = 'hidden';
      if (!dialog.open) {
        try {
          dialog.showModal();
        } catch {
          dialog.setAttribute('open', '');
        }
      }
    } else {
      document.body.style.overflow = '';
      if (dialog.open) {
        dialog.close();
      }
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    const handleCancel = (e: Event) => {
      if (!lightDismiss) {
        e.preventDefault();
        return;
      }
      // Allow native Esc dismiss and let close event sync React state
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('cancel', handleCancel);

    // Fallback light-dismiss when HTMLDialogElement.prototype.closedBy is unsupported
    const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!lightDismiss || supportsClosedBy) return;
      pressedOutsideRef.current = isOutside(e);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (!lightDismiss || supportsClosedBy) return;
      if (pressedOutsideRef.current && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutsideRef.current = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [lightDismiss, onClose]);

  const cls = [
    'app-dialog',
    'no-print',
    variant === 'lg' ? 'dialog-lg' : '',
    variant === 'sheet' ? 'dialog-sheet' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const closedByProp = { closedby: lightDismiss ? 'any' : 'none' } as Record<string, string>;

  return (
    <dialog
      ref={ref}
      className={cls}
      style={style}
      aria-labelledby={ariaLabelledBy}
      aria-label={!ariaLabelledBy ? ariaLabel : undefined}
      {...closedByProp}
    >
      <div className="dialog-body">{children}</div>
    </dialog>
  );
}
