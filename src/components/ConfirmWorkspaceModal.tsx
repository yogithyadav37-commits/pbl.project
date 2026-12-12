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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#13221A]/45 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#D5E0D7] bg-white p-6 shadow-2xl shadow-[#13221A]/15">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#D97706]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 id="workspace-confirm-title" className="text-base font-bold text-[#13221A]">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isBusy}
            aria-label="Close confirmation dialog"
            className="rounded-md p-1.5 text-[#4A5D52] hover:bg-[#EAF0EB] hover:text-[#13221A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#4A5D52]">{description}</p>

        {details.length > 0 && (
          <ul className="mt-4 space-y-1.5 rounded-lg border border-[#D5E0D7] bg-[#F2F5F2] p-3.5 text-xs text-[#13221A]">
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
            className="rounded-lg border border-[#CBD7CE] bg-[#E3EAE4] px-4 py-2 text-sm font-medium text-[#13221A] hover:bg-[#EAF0EB] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isBusy}
            className="rounded-lg bg-[#15803D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-50"
          >
            {isBusy ? 'Processing…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
