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
  ArrowUpRight,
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
    <section className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
      <div className="card-accent-top rounded-xl border border-editorial-border bg-white shadow-card overflow-hidden">
        {/* Pane Header */}
        <div className="flex items-center justify-between gap-2 border-b border-editorial-border bg-white px-5 py-3.5 pt-4">
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${
                isLocked
                  ? 'bg-crimson-light text-crimson border border-crimson-border'
                  : 'bg-obsidian text-white'
              }`}
            >
              {isLocked ? (
                <Lock className="h-3.5 w-3.5" />
              ) : (
                <FileText className="h-3.5 w-3.5" />
              )}
            </span>
            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-[0.12em] text-obsidian">
                Original Request
              </h2>
              <p className="text-[11px] text-stone-500">
                {isLocked ? 'Locked verbatim source view' : 'Step 1 · Paste raw client message'}
              </p>
            </div>
          </div>

          {brief && (
            <div className="flex items-center gap-1.5">
              {isLocked && (
                <button
                  type="button"
                  onClick={() => setShowRaw((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-md border border-editorial-border bg-editorial-bg px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 hover:border-obsidian hover:text-obsidian transition"
                  title="Toggle raw vs highlighted source text"
                >
                  {showRaw ? <Eye className="h-3.5 w-3.5" /> : <Code2 className="h-3.5 w-3.5" />}
                  {showRaw ? 'Highlights' : 'Raw'}
                </button>
              )}
              <button
                type="button"
                onClick={onToggleLock}
                className="inline-flex items-center gap-1 rounded-md border border-editorial-border bg-white px-2.5 py-1.5 text-[11px] font-semibold text-obsidian hover:border-crimson hover:text-crimson transition"
              >
                <Pencil className="h-3.5 w-3.5" />
                {isLocked ? 'Edit' : 'Lock'}
              </button>
            </div>
          )}
        </div>

        {/* One-Click Example Cards */}
        {!isLocked && (
          <div className="border-b border-editorial-border bg-editorial-bg/70 px-5 py-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-stone-500">
                Try Example Request
              </p>
              <span className="text-[10px] font-medium text-crimson">
                One-click instant analysis
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {SAMPLE_REQUESTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => onPickSample(sample)}
                  className="group flex flex-col justify-between rounded-lg border border-editorial-border bg-white p-2.5 text-left hover:border-crimson hover:shadow-sm transition"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-obsidian group-hover:text-crimson transition">
                      <Sparkles className="h-3 w-3 text-crimson shrink-0" />
                      {sample.shortLabel}
                    </span>
                    <ArrowUpRight className="h-3 w-3 text-stone-300 group-hover:text-crimson transition" />
                  </div>
                  <span className="mt-1 inline-block w-fit rounded bg-editorial-muted px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-stone-600 group-hover:bg-crimson-light group-hover:text-crimson transition">
                    {sample.tag}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Body */}
        <div className="p-5">
          {!isLocked ? (
            <div className="flex flex-col gap-3.5">
              <label htmlFor="client-request-input" className="sr-only">
                Paste raw client project request
              </label>
              <textarea
                id="client-request-input"
                value={draftText}
                onChange={(e) => onDraftTextChange(e.target.value)}
                rows={7}
                placeholder='Paste a raw client email, chat message, or WhatsApp note here… e.g., "Build a modern website quickly, no login needed"'
                className="w-full resize-y rounded-lg border border-editorial-border bg-editorial-bg/60 px-4 py-3.5 font-serif text-[16px] leading-relaxed text-obsidian placeholder:font-sans placeholder:text-sm placeholder:text-stone-400 focus:border-obsidian focus:bg-white focus:outline-none focus:ring-2 focus:ring-crimson/15 transition"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="project-type-pre"
                    className="text-[11px] font-bold uppercase tracking-wider text-stone-500"
                  >
                    Type
                  </label>
                  <select
                    id="project-type-pre"
                    value={selectedProjectType}
                    onChange={(e) => onSelectProjectType(e.target.value)}
                    className="rounded-lg border border-editorial-border bg-white px-3 py-2 text-xs font-semibold text-obsidian focus:border-obsidian focus:outline-none"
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
                  className="inline-flex items-center gap-2 rounded-lg bg-crimson px-6 py-2.5 text-sm font-bold text-white shadow-crimson hover:bg-crimson-dark disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none transition"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Verifying Evidence…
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
                <div className="flex items-start gap-2 rounded-lg border border-crimson-border bg-crimson-light px-3.5 py-2.5 text-xs font-medium text-rose-800">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-crimson" />
                  <span>{error}</span>
                </div>
              )}

              <p className="rounded-lg border border-editorial-border bg-editorial-bg px-3.5 py-2.5 text-[11px] leading-relaxed text-stone-500">
                Pasted text is sent to a third-party LLM provider for extraction. BriefReady
                does not store it in a server database. Users should remove names, contact
                details, and confidential information before pasting.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3.5">
              {/* Highlight Sync Document Sheet */}
              <div className="min-h-[160px] max-h-[370px] overflow-y-auto thin-scroll rounded-lg border border-editorial-border bg-editorial-bg/70 p-5 font-serif text-[17px] leading-[1.9] text-obsidian whitespace-pre-wrap shadow-inner">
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
                        ? 'bg-emerald-100/90 text-emerald-950 border-b-2 border-emerald-600'
                        : 'bg-amber-100/95 text-amber-950 border-b-2 border-amber-500';

                      if (isExcluded && isConfirmed) {
                        highlightClass =
                          'bg-emerald-50 text-emerald-950 border-b-2 border-dashed border-crimson';
                      }

                      if (isActive) {
                        highlightClass += ' ring-2 ring-crimson font-semibold highlight-active';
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
                          className={`cursor-pointer rounded-sm px-1 py-0.5 transition hover:brightness-95 ${highlightClass}`}
                        >
                          {seg.text}
                        </mark>
                      );
                    })}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-600">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-200 border border-emerald-600" />
                    Confirmed
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="h-2.5 w-2.5 rounded-sm bg-amber-200 border border-amber-500" />
                    Unclear / tentative
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-50 border border-dashed border-crimson" />
                    Exclusion
                  </span>
                </div>
                <span className="font-mono text-[10px] text-stone-400">
                  click quote to sync →
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Deterministic Evidence Gate Panel */}
      {brief && (
        <div className="rounded-xl border border-obsidian bg-obsidian p-5 text-white shadow-elevated">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Evidence Gate Telemetry
            </h3>
            <span className="rounded-md border border-stone-700 bg-obsidian-soft px-2 py-0.5 font-mono text-[10px] font-medium text-stone-300">
              {brief.engine_used}
            </span>
          </div>

          {/* Clarity Distribution Bar */}
          <div className="mb-3.5">
            <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-stone-400">
              <span>Scope Clarity Split</span>
              <span className="font-mono text-stone-300">
                {confirmedPct}% confirmed
              </span>
            </div>
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-obsidian-muted">
              <div
                style={{ width: `${confirmedPct}%` }}
                className="bg-emerald-500 transition-all duration-500"
              />
              <div
                style={{ width: `${unclearPct}%` }}
                className="bg-amber-400 transition-all duration-500"
              />
              <div
                style={{ width: `${missingPct}%` }}
                className="bg-crimson transition-all duration-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-lg border border-emerald-900/60 bg-emerald-950/40 px-3 py-2.5 text-center">
              <div className="font-serif text-2xl font-semibold text-emerald-400 leading-none">
                {brief.stats.confirmed_count}
              </div>
              <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-200/80">
                Confirmed
              </div>
            </div>
            <div className="rounded-lg border border-amber-900/60 bg-amber-950/40 px-3 py-2.5 text-center">
              <div className="font-serif text-2xl font-semibold text-amber-300 leading-none">
                {brief.stats.unclear_count}
              </div>
              <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-amber-200/80">
                Unclear
              </div>
            </div>
            <div className="rounded-lg border border-rose-900/70 bg-rose-950/50 px-3 py-2.5 text-center">
              <div className="font-serif text-2xl font-semibold text-rose-400 leading-none">
                {brief.stats.missing_count}
              </div>
              <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-rose-200/80">
                Missing
              </div>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-stone-800 pt-3 text-center text-[11px] text-stone-400">
            <div>
              <span className="font-mono font-semibold text-white">
                {brief.stats.downgraded_quotes}
              </span>{' '}
              downgraded
            </div>
            <div>
              <span className="font-mono font-semibold text-white">
                {brief.stats.tentative_flagged}
              </span>{' '}
              tentative
            </div>
            <div>
              <span className="font-mono font-semibold text-white">
                {brief.stats.negations_detected}
              </span>{' '}
              negations
            </div>
          </div>

          {brief.fallback_reason && (
            <p className="mt-3 rounded-md border border-stone-800 bg-obsidian-soft px-3 py-2 text-[11px] leading-snug text-stone-400">
              {brief.fallback_reason}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
