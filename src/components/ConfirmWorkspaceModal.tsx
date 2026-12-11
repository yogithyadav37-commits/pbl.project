import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmWorkspaceModalProps {
  open: boolean;
  title: string;
  description: string;
  details: string[];
  confirmLabel: string;
  isBusy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Mandatory user confirmation dialog before executing any mutating Google Workspace API action
 * (creating/updating Google Sheets spreadsheets or sending emails via Gmail).
 */
export const ConfirmWorkspaceModal: React.FC<ConfirmWorkspaceModalProps> = ({
  open,
  title,
  description,
  details,
  confirmLabel,
  isBusy = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="workspace-confirm-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#2B3F7D] bg-[#101936] p-6 shadow-2xl shadow-black/60">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F59E0B]/15 text-[#FBBF24]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 id="workspace-confirm-title" className="text-base font-bold text-white">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isBusy}
            aria-label="Close confirmation dialog"
            className="rounded-md p-1.5 text-slate-400 hover:bg-[#1A2752] hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-300">{description}</p>

        {details.length > 0 && (
          <ul className="mt-4 space-y-1.5 rounded-lg border border-[#22336B] bg-[#0B122B] p-3.5 text-xs text-slate-300">
            {details.map((line, i) => (
              <li key={i} className="leading-relaxed">
                {line}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isBusy}
            className="rounded-lg border border-[#2B3F7D] bg-[#0B122B] px-4 py-2 text-sm font-medium text-slate-200 hover:border-[#38BDF8] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isBusy}
            className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3B82F6] disabled:opacity-50"
          >
            {isBusy ? 'Processing…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
