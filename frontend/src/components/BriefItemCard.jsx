import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Pencil,
  Check,
  X,
  Trash2,
  Quote,
  Ban,
  Clock,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

const STATUS_CONFIG = {
  confirmed: {
    label: 'Confirmed',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    borderClass: 'border-l-emerald-500',
    icon: CheckCircle2,
  },
  unclear: {
    label: 'Unclear',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    borderClass: 'border-l-amber-500',
    icon: HelpCircle,
  },
  missing: {
    label: 'Missing',
    badgeClass: 'bg-crimson-light text-rose-800 border-crimson-border',
    borderClass: 'border-l-crimson',
    icon: AlertTriangle,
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
  const Icon = cfg.icon;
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
      className={`group rounded-lg border border-l-4 bg-white p-3.5 transition cursor-pointer ${
        cfg.borderClass
      } ${
        isActive
          ? 'border-obsidian ring-2 ring-crimson/25 shadow-sm'
          : 'border-editorial-border hover:border-stone-400'
      }`}
    >
      {/* Top Row: Badges + Inline Edit Actions */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${cfg.badgeClass}`}
          >
            <Icon className="h-3 w-3" />
            {item.needs_verification && item.classification === 'missing'
              ? 'Missing / Needs Verification'
              : cfg.label}
          </span>

          {isExcluded && (
            <span className="inline-flex items-center gap-1 rounded-full border border-crimson-border bg-white px-2 py-0.5 text-[10px] font-semibold text-crimson">
              <Ban className="h-2.5 w-2.5" />
              Excluded / Negated
            </span>
          )}

          {item.is_tentative && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
              <Clock className="h-2.5 w-2.5" />
              Tentative (Not v1 Required)
            </span>
          )}

          {item.evidence_history && item.evidence_history.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
              Client Replied
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!editing && (
            <>
              <button
                type="button"
                onClick={startEdit}
                className="rounded p-1 text-stone-400 hover:bg-editorial-muted hover:text-obsidian transition"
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
                className="rounded p-1 text-stone-400 hover:bg-crimson-light hover:text-crimson transition"
                title="Delete item"
                aria-label={`Delete ${item.field}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Content / Inline Editor */}
      {editing ? (
        <div
          className="mt-2.5 flex flex-col gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={draft.field}
              onChange={(e) => setDraft({ ...draft, field: e.target.value })}
              placeholder="Field name"
              className="sm:col-span-2 rounded-md border border-editorial-border bg-editorial-bg px-2.5 py-1.5 text-xs font-semibold text-obsidian focus:border-obsidian focus:bg-white focus:outline-none"
            />
            <select
              value={draft.classification}
              onChange={(e) =>
                setDraft({ ...draft, classification: e.target.value })
              }
              className="rounded-md border border-editorial-border bg-editorial-bg px-2 py-1.5 text-xs font-medium text-obsidian focus:border-obsidian focus:outline-none"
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
            className="w-full rounded-md border border-editorial-border bg-editorial-bg px-2.5 py-1.5 text-sm text-obsidian focus:border-obsidian focus:bg-white focus:outline-none"
          />
          <input
            type="text"
            value={draft.notes}
            onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
            placeholder="Optional reviewer note"
            className="rounded-md border border-editorial-border bg-editorial-bg px-2.5 py-1.5 text-xs text-stone-700 focus:border-obsidian focus:bg-white focus:outline-none"
          />
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="inline-flex items-center gap-1 rounded-md border border-editorial-border px-2.5 py-1 text-xs font-medium text-stone-600 hover:bg-editorial-muted"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
            <button
              type="button"
              onClick={saveEdit}
              className="inline-flex items-center gap-1 rounded-md bg-obsidian px-2.5 py-1 text-xs font-semibold text-white hover:bg-crimson transition"
            >
              <Check className="h-3.5 w-3.5" />
              Save
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
            {item.field}
          </div>
          <p className="mt-0.5 text-sm font-medium leading-snug text-obsidian">
            {item.label}
          </p>
          {item.notes && (
            <p className="mt-1 text-xs italic text-stone-500">Note: {item.notes}</p>
          )}
        </div>
      )}

      {/* Exact Supporting Quote (Click syncs to Left Pane) */}
      {item.quote && (
        <div className="mt-2.5 flex items-start gap-1.5 rounded-md border border-editorial-border bg-editorial-bg px-2.5 py-1.5 text-xs text-stone-700">
          <Quote className="mt-0.5 h-3 w-3 shrink-0 text-stone-400" />
          <span>
            <span className="font-mono text-[11px] text-obsidian">&ldquo;{item.quote}&rdquo;</span>
          </span>
        </div>
      )}

      {/* Automated Verification Warning */}
      {item.verification_warning && (
        <div className="mt-2 flex items-start gap-1.5 rounded-md border border-crimson-border bg-crimson-light px-2.5 py-1.5 text-[11px] text-rose-800">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-crimson" />
          <span>{item.verification_warning}</span>
        </div>
      )}

      {/* Full Structured Evidence History from Client Reply Loop */}
      {item.evidence_history && item.evidence_history.length > 0 && (
        <div
          className="mt-2.5 rounded-md border border-emerald-200 bg-emerald-50/70"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setShowEvidence((prev) => !prev)}
            className="flex w-full items-center justify-between px-2.5 py-1.5 text-[11px] font-semibold text-emerald-900"
          >
            <span>Structured Client Evidence ({item.evidence_history.length})</span>
            {showEvidence ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
          {showEvidence && (
            <div className="space-y-1.5 border-t border-emerald-200 px-2.5 py-2 text-[11px] text-emerald-950">
              {item.evidence_history.map((ev, idx) => (
                <div key={idx} className="space-y-0.5">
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
