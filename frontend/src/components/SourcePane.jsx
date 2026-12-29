import React, { useMemo, useState } from 'react';
import {
  FileText,
  Lock,
  Pencil,
  AlertTriangle,
  ShieldCheck,
  Loader2,
  Eye,
  Code2,
  RotateCcw,
} from 'lucide-react';
import { PROJECT_TYPES, SAMPLE_REQUESTS } from '../data/samples.js';

function buildHighlightedSegments(sourceText, items, activeItemId) {
  if (!sourceText || !items || items.length === 0) {
    return [{ text: sourceText, match: null }];
  }

  const lowerSource = sourceText.toLowerCase();
  const candidates = [];

  items.forEach((item) => {
    if (!item.quote) return;
    if (item.classification !== 'confirmed' && item.classification !== 'unclear') return;
    const idx = lowerSource.indexOf(item.quote.toLowerCase());
    if (idx === -1) return;
    candidates.push({
      start: idx,
      end: idx + item.quote.length,
      item,
      isActive: item.id === activeItemId,
    });
  });

  candidates.sort((a, b) => {
    if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
    if (a.start !== b.start) return a.start - b.start;
    return b.end - b.start - (a.end - a.start);
  });

  const accepted = [];
  for (const cand of candidates) {
    const overlaps = accepted.some((acc) => cand.start < acc.end && cand.end > acc.start);
    if (!overlaps) accepted.push(cand);
  }
  accepted.sort((a, b) => a.start - b.start);

  const segments = [];
  let cursor = 0;
  for (const acc of accepted) {
    if (acc.start > cursor) {
      segments.push({ text: sourceText.slice(cursor, acc.start), match: null });
    }
    segments.push({
      text: sourceText.slice(acc.start, acc.end),
      match: acc.item,
    });
    cursor = acc.end;
  }
  if (cursor < sourceText.length) {
    segments.push({ text: sourceText.slice(cursor), match: null });
  }
  return segments;
}

export default function SourcePane({
  draftText,
  onDraftTextChange,
  selectedProjectType,
  onSelectProjectType,
  brief,
  isLocked,
  onToggleLock,
  onAnalyze,
  onPickSample,
  onClear,
  isAnalyzing,
  activeItemId,
  onSelectItem,
  error,
}) {
  const [showRaw, setShowRaw] = useState(false);

  const segments = useMemo(() => {
    if (!brief) return [];
    return buildHighlightedSegments(brief.source_text, brief.items, activeItemId);
  }, [brief, activeItemId]);

  const totalCount = brief
    ? Math.max(
        brief.stats.confirmed_count +
          brief.stats.unclear_count +
          brief.stats.missing_count,
        1
      )
    : 1;
  const confirmedPct = brief
    ? Math.round((brief.stats.confirmed_count / totalCount) * 100)
    : 0;
  const unclearPct = brief
    ? Math.round((brief.stats.unclear_count / totalCount) * 100)
    : 0;
  const missingPct = brief ? Math.max(0, 100 - confirmedPct - unclearPct) : 0;

  return (
    <section
      id="analyzer"
      className={`flex flex-col gap-4 ${brief ? 'lg:sticky lg:top-6 lg:self-start' : ''}`}
    >
      <div className="rounded-2xl border border-surface-border bg-white shadow-card overflow-hidden">
        {/* Pane Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-surface-border">
          <div className="flex items-center gap-2.5">
            {isLocked ? (
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand border border-brand-border">
                <Lock className="h-4 w-4" />
              </span>
            ) : (
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand border border-brand-border">
                <FileText className="h-4 w-4" />
              </span>
            )}
            <div>
              <h2 className="text-lg font-bold tracking-tight text-navy-dark leading-tight">
                {isLocked ? 'Original Request (Locked Source)' : 'Client request analyzer'}
              </h2>
              <p className="text-xs text-slate-500">
                {isLocked
                  ? 'Click any highlighted quote to jump to its brief item.'
                  : 'Paste the raw message from your client. BriefReady preserves your original wording as evidence.'}
              </p>
            </div>
          </div>

          {!isLocked ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onPickSample(SAMPLE_REQUESTS[0])}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-dark hover:text-brand transition"
              >
                <FileText className="h-4 w-4 text-slate-500" />
                Use sample request
              </button>
              <button
                type="button"
                onClick={onClear}
                disabled={!draftText}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-slate-700 disabled:opacity-40 transition"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowRaw((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-surface-border bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-brand hover:text-brand transition"
              >
                {showRaw ? <Eye className="h-3.5 w-3.5" /> : <Code2 className="h-3.5 w-3.5" />}
                {showRaw ? 'Highlights' : 'Raw'}
              </button>
              <button
                type="button"
                onClick={onToggleLock}
                className="inline-flex items-center gap-1.5 rounded-lg border border-surface-border bg-white px-3 py-1.5 text-xs font-semibold text-navy-dark hover:border-brand hover:text-brand transition"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-6">
          {!isLocked ? (
            <div className="flex flex-col gap-4">
              {/* Quick Sample Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">Examples:</span>
                {SAMPLE_REQUESTS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => onPickSample(sample)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-surface-border bg-surface-bg px-3 py-1.5 text-xs font-semibold text-navy-dark hover:border-brand-border hover:bg-brand-soft hover:text-brand transition"
                  >
                    <span>{sample.shortLabel}</span>
                    <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-500 border border-surface-border">
                      {sample.tag}
                    </span>
                  </button>
                ))}
              </div>

              <label htmlFor="client-request-input" className="sr-only">
                Paste raw client project request
              </label>
              <textarea
                id="client-request-input"
                value={draftText}
                onChange={(e) => onDraftTextChange(e.target.value)}
                rows={6}
                placeholder='Paste a raw client email, chat message, or WhatsApp note here… e.g., "Build a modern website quickly, no login needed"'
                className="w-full resize-y rounded-xl border border-surface-border bg-white px-4 py-3.5 text-sm leading-relaxed text-navy-dark placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15 transition"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="project-type-pre"
                    className="text-xs font-semibold text-slate-500"
                  >
                    Project Type:
                  </label>
                  <select
                    id="project-type-pre"
                    value={selectedProjectType}
                    onChange={(e) => onSelectProjectType(e.target.value)}
                    className="rounded-lg border border-surface-border bg-white px-3 py-2 text-xs font-semibold text-navy-dark focus:border-brand focus:outline-none"
                  >
                    <option value="">Auto-detect</option>
                    {PROJECT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={onAnalyze}
                  disabled={isAnalyzing || draftText.trim().length < 3}
                  className="inline-flex items-center gap-2 rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-45 transition"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Analyzing…
                    </>
                  ) : (
                    'Analyze Request'
                  )}
                </button>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                  <span>{error}</span>
                </div>
              )}

              <p className="rounded-lg border border-surface-border bg-surface-bg px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-500">
                Pasted text is sent to a third-party LLM provider for extraction. BriefReady
                does not store it in a server database. Users should remove names, contact
                details, and confidential information before pasting.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3.5">
              {/* Highlight Sync View */}
              <div className="min-h-[150px] max-h-[380px] overflow-y-auto thin-scroll rounded-xl border border-surface-border bg-surface-muted/60 p-4 text-[15px] leading-[1.85] text-navy-dark whitespace-pre-wrap">
                {showRaw
                  ? brief.source_text
                  : segments.map((seg, idx) => {
                      if (!seg.match) {
                        return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
                      }
                      const isConfirmed = seg.match.classification === 'confirmed';
                      const isExcluded =
                        seg.match.is_negated || seg.match.polarity === 'excluded';
                      const isActive = seg.match.id === activeItemId;

                      let highlightClass = isConfirmed
                        ? 'bg-emerald-100 text-emerald-950 border-b-2 border-emerald-500'
                        : 'bg-amber-100 text-amber-950 border-b-2 border-amber-500';

                      if (isExcluded && isConfirmed) {
                        highlightClass =
                          'bg-emerald-50 text-emerald-950 border-b-2 border-dashed border-rose-500';
                      }

                      if (isActive) {
                        highlightClass += ' ring-2 ring-brand font-semibold highlight-active';
                      }

                      return (
                        <mark
                          key={`${seg.match.id}-${idx}`}
                          id={`src-quote-${seg.match.id}`}
                          onClick={() => onSelectItem(seg.match.id, true)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectItem(seg.match.id, true);
                            }
                          }}
                          title={`${seg.match.classification.toUpperCase()} — ${seg.match.field}: ${seg.match.label}`}
                          className={`cursor-pointer rounded px-1 py-0.5 transition ${highlightClass}`}
                        >
                          {seg.text}
                        </mark>
                      );
                    })}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-200 border border-emerald-500" />
                    Confirmed
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="h-2.5 w-2.5 rounded-sm bg-amber-200 border border-amber-500" />
                    Unclear / tentative
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-50 border border-dashed border-rose-500" />
                    Exclusion
                  </span>
                </div>
                <span className="font-mono text-[10px] text-slate-400">
                  click quote to sync →
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Evidence Gate Summary Card */}
      {brief && (
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-navy-dark">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Evidence Gate Summary
            </h3>
            <span className="rounded-full border border-brand-border bg-brand-soft px-2.5 py-0.5 font-mono text-[10px] font-semibold text-brand">
              {brief.engine_used}
            </span>
          </div>

          <div className="mb-3">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Scope Clarity Split</span>
              <span className="font-mono text-navy-dark">{confirmedPct}% confirmed</span>
            </div>
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-surface-muted">
              <div style={{ width: `${confirmedPct}%` }} className="bg-emerald-500 transition-all duration-500" />
              <div style={{ width: `${unclearPct}%` }} className="bg-amber-400 transition-all duration-500" />
              <div style={{ width: `${missingPct}%` }} className="bg-rose-400 transition-all duration-500" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-center">
              <div className="text-2xl font-bold text-emerald-700 leading-none">
                {brief.stats.confirmed_count}
              </div>
              <div className="mt-1 text-[11px] font-medium text-emerald-700">Confirmed</div>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-center">
              <div className="text-2xl font-bold text-amber-700 leading-none">
                {brief.stats.unclear_count}
              </div>
              <div className="mt-1 text-[11px] font-medium text-amber-700">Unclear</div>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-center">
              <div className="text-2xl font-bold text-rose-700 leading-none">
                {brief.stats.missing_count}
              </div>
              <div className="mt-1 text-[11px] font-medium text-rose-700">Missing</div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-surface-border pt-3 text-center text-[11px] text-slate-600">
            <div>
              <span className="font-mono font-bold text-navy-dark">{brief.stats.downgraded_quotes}</span> downgraded
            </div>
            <div>
              <span className="font-mono font-bold text-navy-dark">{brief.stats.tentative_flagged}</span> tentative
            </div>
            <div>
              <span className="font-mono font-bold text-navy-dark">{brief.stats.negations_detected}</span> negations
            </div>
          </div>

          {brief.fallback_reason && (
            <p className="mt-3 rounded-lg bg-surface-bg px-3 py-2 text-[11px] text-slate-500 border border-surface-border">
              {brief.fallback_reason}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
