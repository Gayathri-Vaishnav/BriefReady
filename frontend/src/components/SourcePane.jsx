import React, { useMemo, useState } from 'react';
import {
  FileText,
  Lock,
  Pencil,
  Sparkles,
  AlertTriangle,
  ShieldCheck,
  Loader2,
  Eye,
  Code2,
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

  // Sort: active item first (so overlapping quotes highlight the selected one), then earliest, then longest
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

  return (
    <section className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
      <div className="rounded-xl border border-editorial-border bg-white shadow-sm overflow-hidden">
        {/* Pane Header */}
        <div className="flex items-center justify-between gap-2 border-b border-editorial-border bg-editorial-muted/70 px-4 py-3">
          <div className="flex items-center gap-2">
            {isLocked ? (
              <Lock className="h-4 w-4 text-crimson" />
            ) : (
              <FileText className="h-4 w-4 text-obsidian" />
            )}
            <h2 className="text-sm font-bold uppercase tracking-wider text-obsidian">
              Original Request
            </h2>
            <span className="rounded-full border border-editorial-border bg-white px-2 py-0.5 text-[11px] font-medium text-stone-600">
              {isLocked ? 'Locked Source' : 'Draft Input'}
            </span>
          </div>

          {brief && (
            <div className="flex items-center gap-1.5">
              {isLocked && (
                <button
                  type="button"
                  onClick={() => setShowRaw((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-md border border-editorial-border bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:border-obsidian hover:text-obsidian transition"
                  title="Toggle raw vs highlighted source text"
                >
                  {showRaw ? <Eye className="h-3.5 w-3.5" /> : <Code2 className="h-3.5 w-3.5" />}
                  {showRaw ? 'Highlights' : 'Raw'}
                </button>
              )}
              <button
                type="button"
                onClick={onToggleLock}
                className="inline-flex items-center gap-1 rounded-md border border-editorial-border bg-white px-2.5 py-1 text-xs font-medium text-obsidian hover:border-crimson hover:text-crimson transition"
              >
                <Pencil className="h-3.5 w-3.5" />
                {isLocked ? 'Edit' : 'View Locked'}
              </button>
            </div>
          )}
        </div>

        {/* Sample Requests Strip */}
        {!isLocked && (
          <div className="border-b border-editorial-border bg-editorial-bg px-4 py-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              Try Example Request (One Click)
            </p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_REQUESTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => onPickSample(sample)}
                  className="group inline-flex items-center gap-1.5 rounded-lg border border-editorial-border bg-white px-2.5 py-1.5 text-left text-xs font-medium text-obsidian hover:border-crimson hover:bg-crimson-light transition"
                >
                  <Sparkles className="h-3 w-3 text-crimson shrink-0" />
                  <span>{sample.shortLabel}</span>
                  <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-normal text-stone-500 group-hover:bg-white">
                    {sample.tag}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Body */}
        <div className="p-4">
          {!isLocked ? (
            <div className="flex flex-col gap-3">
              <label htmlFor="client-request-input" className="sr-only">
                Paste raw client project request
              </label>
              <textarea
                id="client-request-input"
                value={draftText}
                onChange={(e) => onDraftTextChange(e.target.value)}
                rows={7}
                placeholder='Paste a raw client email, chat message, or WhatsApp note here… e.g., "Build a modern website quickly, no login needed"'
                className="w-full resize-y rounded-lg border border-editorial-border bg-editorial-bg px-3.5 py-3 text-sm leading-relaxed text-obsidian placeholder:text-stone-400 focus:border-obsidian focus:bg-white focus:outline-none focus:ring-2 focus:ring-crimson/20"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="project-type-pre"
                    className="text-xs font-medium text-stone-600"
                  >
                    Project Type:
                  </label>
                  <select
                    id="project-type-pre"
                    value={selectedProjectType}
                    onChange={(e) => onSelectProjectType(e.target.value)}
                    className="rounded-md border border-editorial-border bg-white px-2.5 py-1.5 text-xs font-medium text-obsidian focus:border-obsidian focus:outline-none"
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
                  className="inline-flex items-center gap-2 rounded-lg bg-crimson px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-crimson-dark disabled:cursor-not-allowed disabled:opacity-50 transition"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Checking Evidence…
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      Analyze Request
                    </>
                  )}
                </button>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-crimson-border bg-crimson-light px-3 py-2.5 text-xs text-rose-800">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-crimson" />
                  <span>{error}</span>
                </div>
              )}

              <p className="rounded-lg border border-editorial-border bg-editorial-bg px-3 py-2 text-[11px] leading-relaxed text-stone-500">
                Pasted text is sent to a third-party LLM provider for extraction. BriefReady
                does not store it in a server database. Users should remove names, contact
                details, and confidential information before pasting.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {/* Highlight Sync View */}
              <div className="min-h-[150px] max-h-[360px] overflow-y-auto thin-scroll rounded-lg border border-editorial-border bg-editorial-bg p-4 font-serif text-[16px] leading-[1.85] text-obsidian whitespace-pre-wrap">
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
                          'bg-emerald-50 text-emerald-950 border-b-2 border-dashed border-crimson';
                      }

                      if (isActive) {
                        highlightClass += ' ring-2 ring-crimson font-medium highlight-active';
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
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-600">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-200 border border-emerald-500" />
                    Confirmed quote
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-amber-200 border border-amber-500" />
                    Unclear / tentative
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-50 border border-dashed border-crimson" />
                    Exclusion / negation
                  </span>
                </div>
                <span className="text-stone-400">Click quote to sync →</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Deterministic Evidence Gate Stats */}
      {brief && (
        <div className="rounded-xl border border-editorial-border bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-obsidian">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Evidence Gate Summary
            </h3>
            <span className="rounded bg-editorial-muted px-2 py-0.5 font-mono text-[10px] font-medium text-stone-700">
              {brief.engine_used}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-center">
              <div className="text-xl font-bold text-emerald-800">
                {brief.stats.confirmed_count}
              </div>
              <div className="text-[11px] font-medium text-emerald-700">Confirmed</div>
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-center">
              <div className="text-xl font-bold text-amber-800">
                {brief.stats.unclear_count}
              </div>
              <div className="text-[11px] font-medium text-amber-700">Unclear</div>
            </div>
            <div className="rounded-lg border border-crimson-border bg-crimson-light px-3 py-2 text-center">
              <div className="text-xl font-bold text-rose-800">
                {brief.stats.missing_count}
              </div>
              <div className="text-[11px] font-medium text-rose-700">Missing</div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-editorial-border pt-3 text-center text-[11px] text-stone-600">
            <div>
              <span className="font-semibold text-obsidian">
                {brief.stats.downgraded_quotes}
              </span>{' '}
              downgraded
            </div>
            <div>
              <span className="font-semibold text-obsidian">
                {brief.stats.tentative_flagged}
              </span>{' '}
              tentative caught
            </div>
            <div>
              <span className="font-semibold text-obsidian">
                {brief.stats.negations_detected}
              </span>{' '}
              negations
            </div>
          </div>

          {brief.fallback_reason && (
            <p className="mt-2.5 rounded-md bg-editorial-muted px-2.5 py-1.5 text-[11px] text-stone-600">
              {brief.fallback_reason}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
