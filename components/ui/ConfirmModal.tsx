'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, HelpCircle, Loader2, Trash2, X } from 'lucide-react';

export interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary';
  isLoading?: boolean;
  icon?: React.ReactNode;
}

const VARIANT_STYLES: Record<
  NonNullable<ConfirmModalProps['variant']>,
  {
    iconBg: string;
    iconColor: string;
    confirmBtn: string;
    defaultIcon: React.ReactNode;
  }
> = {
  danger: {
    iconBg: 'bg-red-50 dark:bg-red-950/50 border-red-100 dark:border-red-900/60',
    iconColor: 'text-red-600 dark:text-red-400',
    confirmBtn:
      'bg-red-600 hover:bg-red-700 focus:ring-red-500 text-white shadow-sm shadow-red-600/20',
    defaultIcon: <Trash2 className="w-6 h-6" />,
  },
  warning: {
    iconBg: 'bg-amber-50 dark:bg-amber-950/50 border-amber-100 dark:border-amber-900/60',
    iconColor: 'text-amber-600 dark:text-amber-400',
    confirmBtn:
      'bg-amber-600 hover:bg-amber-700 focus:ring-amber-500 text-white shadow-sm shadow-amber-600/20',
    defaultIcon: <AlertTriangle className="w-6 h-6" />,
  },
  primary: {
    iconBg: 'bg-blue-50 dark:bg-blue-950/50 border-blue-100 dark:border-blue-900/60',
    iconColor: 'text-blue-600 dark:text-blue-400',
    confirmBtn:
      'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500 text-white shadow-sm shadow-blue-600/20',
    defaultIcon: <HelpCircle className="w-6 h-6" />,
  },
};

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  variant = 'danger',
  isLoading = false,
  icon,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;

  const styles = VARIANT_STYLES[variant];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={() => {
        if (!isLoading) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div
        className="relative w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          disabled={isLoading}
          aria-label="Tutup"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:text-slate-300 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div
            className={`mb-4 flex h-12 w-12 items-center justify-center rounded-full border ${styles.iconBg} ${styles.iconColor}`}
          >
            {icon ?? styles.defaultIcon}
          </div>

          <h3
            id="confirm-modal-title"
            className="text-lg font-bold text-slate-900 dark:text-white"
          >
            {title}
          </h3>

          <div className="mt-2.5 w-full text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {description}
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse sm:grid sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-slate-900 disabled:opacity-60 disabled:cursor-not-allowed ${styles.confirmBtn}`}
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmModal;
