interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm Delete',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
    >
      <div className="w-full max-w-md bg-[var(--rr-surface)] border border-[var(--rr-border-strong)] p-6">
        <h3 id="confirm-title" className="font-serif text-xl font-bold">
          {title}
        </h3>
        <p className="text-sm text-[var(--rr-text-muted)] mt-2">{message}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-[var(--rr-border)] text-xs font-brand uppercase"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 bg-crimson text-white text-xs font-brand uppercase font-semibold hover:bg-crimson-dark"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
