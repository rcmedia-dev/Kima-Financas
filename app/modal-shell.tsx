"use client";

import { useEffect, useId, useRef, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";

export type ModalSize = "sm" | "md" | "lg" | "xl" | "wizard";

type ModalShellProps = {
  open?: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  subtitle?: string;
  icon?: ReactNode;
  size?: ModalSize;
  mobileMode?: "sheet" | "fullscreen";
  className?: string;
  backdropClassName?: string;
  headerExtra?: ReactNode;
  footer?: ReactNode;
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  closeDisabled?: boolean;
  children: ReactNode;
};

export function ModalShell({
  open = true,
  onClose,
  title,
  eyebrow,
  subtitle,
  icon,
  size = "md",
  mobileMode = "sheet",
  className = "",
  backdropClassName = "",
  headerExtra,
  footer,
  onSubmit,
  closeDisabled = false,
  children,
}: ModalShellProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = "hidden";

    const focusTimer = window.requestAnimationFrame(() => {
      const dialogEl = dialogRef.current;
      if (!dialogEl) return;
      if (!dialogEl.contains(document.activeElement)) {
        const autoFocused = dialogEl.querySelector<HTMLElement>("[autofocus], input:not([readonly]):not([type='hidden']), select, textarea");
        if (autoFocused) {
          autoFocused.focus({ preventScroll: true });
        } else {
          dialogEl.focus({ preventScroll: true });
        }
      }
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !closeDisabled) {
        event.stopPropagation();
        onCloseRef.current();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus && typeof previousFocus.focus === "function") {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [open, closeDisabled]);

  if (!open || typeof document === "undefined") return null;

  const content = (
    <>
      <div className="kima-modal-body">{children}</div>
      {footer && <div className="modal-actions kima-modal-footer">{footer}</div>}
    </>
  );

  return createPortal(
    <div
      className={`modal-backdrop kima-modal-backdrop dashboard-aurora ${mobileMode === "fullscreen" ? "kima-modal-backdrop-fullscreen" : ""} ${backdropClassName}`.trim()}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !closeDisabled) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className={`modal kima-modal kima-modal-${size} kima-modal-mobile-${mobileMode} ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="kima-modal-grabber" aria-hidden="true" />
        <div className="modal-header kima-modal-header">
          <div className="kima-modal-heading">
            {icon && <span className="kima-modal-mark">{icon}</span>}
            <div className="kima-modal-title-group">
              {eyebrow && <span className="eyebrow">{eyebrow}</span>}
              <h2 id={titleId}>{title}</h2>
              {subtitle && <p className="kima-modal-subtitle">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            className="icon-button kima-modal-close"
            onClick={() => !closeDisabled && onClose()}
            disabled={closeDisabled}
            aria-label="Fechar"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        {headerExtra}
        {onSubmit ? (
          <form className="kima-modal-form" onSubmit={onSubmit} noValidate={false}>
            {content}
          </form>
        ) : (
          <div className="kima-modal-content-wrap">{content}</div>
        )}
      </div>
    </div>,
    document.body,
  );
}

type ConfirmDialogProps = {
  open?: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  eyebrow?: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "default" | "danger" | "warning";
  error?: string;
  pending?: boolean;
};

export function ConfirmDialog({
  open = true,
  onClose,
  onConfirm,
  title,
  eyebrow,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  variant = "default",
  error,
  pending = false,
}: ConfirmDialogProps) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={title}
      eyebrow={eyebrow}
      size="sm"
      mobileMode="sheet"
      className={`kima-confirm-dialog kima-confirm-${variant}`}
      closeDisabled={pending}
      footer={
        <>
          <button type="button" className="button button-outline" onClick={onClose} disabled={pending}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`button ${variant === "danger" ? "button-danger" : "button-primary"}`}
            onClick={onConfirm}
            disabled={pending}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="kima-confirm-body">{description}</div>
      {error && (
        <div className="form-error" role="alert">
          {error}
        </div>
      )}
    </ModalShell>
  );
}
