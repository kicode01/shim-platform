"use client";

import React, { useRef } from "react";
import { X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { HoldToConfirmButton } from "@/components/ui/HoldToConfirmButton";
import { AnimatedAlertIcon } from "@/components/ui/AnimatedIcons";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "primary";
  /** Require press-and-hold on confirmation. Defaults to true for danger dialogs. */
  holdToConfirm?: boolean;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  holdToConfirm,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const useHold = holdToConfirm ?? variant === "danger";
  const resolvedHoldLabel = /^hold\b/i.test(confirmLabel)
    ? confirmLabel
    : `Hold to ${confirmLabel}`;

  return (
    <Modal
      open={open}
      onClose={onCancel}
      locked={loading}
      ariaLabelledBy="confirm-dialog-title"
      ariaDescribedBy="confirm-dialog-desc"
      zIndexClass="z-[115]"
      backdropClassName="bg-espresso-950/55 backdrop-blur-[6px]"
      panelClassName="w-full max-w-md rounded-[24px] bg-white border border-espresso-900/12 shim-overlay-panel overflow-hidden"
      initialFocusRef={cancelBtnRef}
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            {variant === "danger" && (
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200/80 flex items-center justify-center shrink-0 text-red-600 shadow-sm">
                <AnimatedAlertIcon size={22} />
              </div>
            )}
            <div>
              <h2
                id="confirm-dialog-title"
                className="text-base font-bold text-ink-900 leading-snug"
              >
                {title}
              </h2>
              <p
                id="confirm-dialog-desc"
                className="mt-1.5 text-sm text-ink-600 leading-relaxed"
              >
                {description}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-compact
            onClick={onCancel}
            disabled={loading}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-ink-400 hover:text-ink-900 hover:bg-parchment-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-600/40 disabled:opacity-50"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="px-6 py-3.5 bg-parchment-50/90 border-t border-espresso-900/10 flex flex-wrap items-center justify-between gap-3">
        {useHold ? (
          <span className="text-[11px] font-medium text-ink-500">
            Press &amp; hold to confirm
          </span>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-2.5 ml-auto">
          <Button
            ref={cancelBtnRef}
            variant="secondary"
            size="md"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelLabel}
          </Button>
          {useHold ? (
            <HoldToConfirmButton
              variant={variant === "danger" ? "danger" : "copper"}
              size="md"
              label={resolvedHoldLabel}
              holdingLabel="Keep holding…"
              loading={loading}
              onConfirm={onConfirm}
            />
          ) : (
            <Button
              variant={variant === "danger" ? "danger" : "primary"}
              size="md"
              loading={loading}
              onClick={onConfirm}
            >
              {confirmLabel}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
