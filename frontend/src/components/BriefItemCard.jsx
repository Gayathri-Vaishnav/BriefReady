import React, { useState } from 'react';
import {
  Pencil,
  Check,
  X,
  Trash2,
  Ban,
  Clock,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

const STATUS_CONFIG = {
  confirmed: {
    label: 'Confirmed',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    borderClass: 'border-l-emerald-500',
  },
  unclear: {
    label: 'Unclear',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    borderClass: 'border-l-amber-400',
  },
  missing: {
    label: 'Missing',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    borderClass: 'border-l-rose-400',
  },
};

export default function BriefItemCard({
  item,
  isActive,
  onSelect,
  onUpdate,
  onDelete,
}) {
  const [editing, setEditing] = useState(false);
  const [showEvidence, setShowEvidence] = useState(true);
  const [draft, setDraft] = useState({
    field: item.field,
    label: item.label,
    classification: item.classification,
    notes: item.notes || '',
  });

  const cfg = STATUS_CONFIG[item.classification] || STATUS_CONFIG.unclear;
  const isExcluded = item.is_negated || item.polarity === 'excluded';

  function startEdit(e) {
    e.stopPropagation();
    setDraft({
      field: item.field,
      label: item.label,
      classification: item.classification,
      notes: item.notes || '',
    });
    setEditing(true);
  }

  function saveEdit() {
    onUpdate({
      ...item,
      field: draft.field.trim() || item.field,
      label: draft.label.trim() || 'To be confirmed',
      classification: draft.classification,
      notes: draft.notes.trim() || null,
    });
    setEditing(false);
  }

  return (
    <article
      id={`brief-item-${item.id}`}
      onClick={() => onSelect(item.id, false)}
      className={`group rounded-xl border border-l-4 bg-white p-4 transition cursor-pointer ${
        cfg.borderClass
      } ${
        isActive
          ? 'border-brand ring-2 ring-brand/15 shadow-elevated'
          : 'border-surface-border shadow-sm hover:border-brand-border hover:shadow-card'
      }`}
    >
      {/* Badges + Actions */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${cfg.badgeClass}`}
          >
            {item.needs_verification && item.classification === 'missing'
              ? 'Needs Verification'
              : cfg.label}
          </span>

          {isExcluded && (
            <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-rose-700">
              <Ban className="h-3 w-3" />
              Excluded
            </span>
          )}

          {item.is_tentative && (
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
              <Clock className="h-3 w-3" />
              Tentative
            </span>
          )}

          {item.evidence_history && item.evidence_history.length > 0 && (
            <span className="inline-flex items-center rounded-md border border-brand-border bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">
              Client Verified
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 opacity-70 group-hover:opacity-100 transition">
          {!editing && (
            <>
              <button
                type="button"
                onClick={startEdit}
                className="rounded-md p-1.5 text-slate-400 hover:bg-brand-soft hover:text-brand transition"
                title="Edit item inline"
                aria-label={`Edit ${item.field}`}
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(item.id);
                }}
                className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                title="Delete item"
                aria-label={`Delete ${item.field}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Content / Editor */}
      {editing ? (
        <div className="mt-3 flex flex-col gap-2" onClick={(e) => e.stopPropagation()}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={draft.field}
              onChange={(e) => setDraft({ ...draft, field: e.target.value })}
              placeholder="Field name"
              className="sm:col-span-2 rounded-lg border border-surface-border bg-surface-bg px-3 py-1.5 text-xs font-semibold text-navy-dark focus:border-brand focus:bg-white focus:outline-none"
            />
            <select
              value={draft.classification}
              onChange={(e) => setDraft({ ...draft, classification: e.target.value })}
              className="rounded-lg border border-surface-border bg-surface-bg px-2.5 py-1.5 text-xs font-semibold text-navy-dark focus:border-brand focus:bg-white focus:outline-none"
            >
              <option value="confirmed">Confirmed</option>
              <option value="unclear">Unclear</option>
              <option value="missing">Missing</option>
            </select>
          </div>
          <textarea
            value={draft.label}
            onChange={(e) => setDraft({ ...draft, label: e.target.value })}
            rows={2}
            placeholder="Summary / agreed requirement"
            className="w-full rounded-lg border border-surface-border bg-surface-bg px-3 py-2 text-sm text-navy-dark focus:border-brand focus:bg-white focus:outline-none"
          />
          <input
            type="text"
            value={draft.notes}
            onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
            placeholder="Optional reviewer note"
            className="rounded-lg border border-surface-border bg-surface-bg px-3 py-1.5 text-xs text-slate-700 focus:border-brand focus:bg-white focus:outline-none"
          />
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="inline-flex items-center gap-1 rounded-lg border border-surface-border px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-surface-muted"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
            <button
              type="button"
              onClick={saveEdit}
              className="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover transition"
            >
              <Check className="h-3.5 w-3.5" />
              Save Changes
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-2.5">
          <div className="text-[11px] font-semibold text-slate-500">{item.field}</div>
          <p className="mt-0.5 text-[15px] font-semibold leading-snug text-navy-dark">
            {item.label}
          </p>
          {item.notes && (
            <p className="mt-1 text-xs italic text-slate-500">Note: {item.notes}</p>
          )}
        </div>
      )}

      {/* Verbatim Quote */}
      {item.quote && (
        <p className="mt-2 text-xs text-slate-500">
          Evidence:{' '}
          <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[11.5px] text-navy-dark">
            &ldquo;{item.quote}&rdquo;
          </span>
        </p>
      )}

      {/* Verification Warning */}
      {item.verification_warning && (
        <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-800">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
          <span>{item.verification_warning}</span>
        </div>
      )}

      {/* Structured Client Evidence History */}
      {item.evidence_history && item.evidence_history.length > 0 && (
        <div
          className="mt-3 overflow-hidden rounded-lg border border-emerald-200 bg-emerald-50/70"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setShowEvidence((prev) => !prev)}
            className="flex w-full items-center justify-between px-3 py-2 text-[11px] font-semibold text-emerald-900"
          >
            <span>Structured Client Evidence ({item.evidence_history.length})</span>
            {showEvidence ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
          {showEvidence && (
            <div className="space-y-2 border-t border-emerald-200 px-3 py-2.5 text-[11px] text-emerald-950">
              {item.evidence_history.map((ev, idx) => (
                <div key={idx} className="space-y-0.5 leading-relaxed">
                  <div>
                    <span className="font-semibold">Question:</span> {ev.original_question}
                  </div>
                  <div>
                    <span className="font-semibold">Chosen Option:</span>{' '}
                    {ev.chosen_option_label ? `[${ev.chosen_option_label}] ` : ''}
                    {ev.chosen_option_text}
                  </div>
                  <div>
                    <span className="font-semibold">Client Reply:</span>{' '}
                    <span className="font-mono">&ldquo;{ev.client_reply_snippet}&rdquo;</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
