import React, { useState } from 'react';
import {
  HelpCircle,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Copy,
} from 'lucide-react';

export default function ClarificationSection({
  questions,
  onResolveOption,
  onCopyQuestions,
}) {
  const [showAll, setShowAll] = useState(false);
  const [customValues, setCustomValues] = useState({});

  if (!questions || questions.length === 0) return null;

  const TOP_LIMIT = 4;
  const topQuestions = questions.slice(0, TOP_LIMIT);
  const moreQuestions = questions.slice(TOP_LIMIT);

  function renderQuestionCard(q) {
    const isResolved = Boolean(q.resolved_text);
    return (
      <div
        key={q.id}
        className={`rounded-xl border p-4 transition ${
          isResolved
            ? 'border-emerald-200 bg-emerald-50/40'
            : 'border-surface-border bg-white shadow-sm hover:border-brand-border'
        }`}
      >
        <div className="flex items-start gap-3">
          <span
            className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
              isResolved
                ? 'bg-emerald-600 text-white'
                : 'bg-brand-soft text-brand border border-brand-border'
            }`}
          >
            Q{q.number}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[10.5px] font-medium text-amber-800">
                Flagged: &ldquo;{q.flagged_phrase}&rdquo;
              </span>
              {isResolved ? (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Confirmed from choice
                </span>
              ) : (
                <span className="italic text-slate-400">
                  Suggestions only — field stays To be confirmed
                </span>
              )}
            </div>
            <h4 className="mt-1.5 text-[14.5px] font-semibold leading-snug text-navy-dark">
              {q.question}
            </h4>
            <p className="mt-0.5 text-xs text-slate-500">{q.reason}</p>
          </div>
        </div>

        {/* Multiple-choice A / B / C options */}
        <div className="mt-3.5 space-y-2 sm:pl-10">
          {q.options.map((opt) => {
            const isPicked = q.resolved_option_key === opt.key;
            const customKey = `${q.id}_${opt.key}`;
            return (
              <div
                key={opt.key}
                className={`flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border px-3 py-2.5 text-xs transition ${
                  isPicked
                    ? 'border-emerald-500 bg-emerald-50 font-semibold text-emerald-950'
                    : 'border-surface-border bg-surface-bg hover:border-brand-border hover:bg-brand-soft/40'
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    onResolveOption(q, opt, (customValues[customKey] || '').trim())
                  }
                  className="flex flex-1 items-start gap-2.5 text-left"
                >
                  <span
                    className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-bold transition ${
                      isPicked
                        ? 'bg-emerald-600 text-white'
                        : 'border border-surface-strong bg-white text-navy-dark'
                    }`}
                  >
                    {opt.key}
                  </span>
                  <span className="leading-snug text-navy-dark">{opt.text}</span>
                </button>

                {opt.allows_custom_input && (
                  <div className="flex items-center gap-1.5 pl-7 sm:pl-0">
                    <input
                      type="text"
                      value={customValues[customKey] || ''}
                      onChange={(e) =>
                        setCustomValues((prev) => ({
                          ...prev,
                          [customKey]: e.target.value,
                        }))
                      }
                      placeholder="Specific detail…"
                      className="w-40 rounded-md border border-surface-border bg-white px-2.5 py-1.5 text-xs text-navy-dark focus:border-brand focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onResolveOption(q, opt, (customValues[customKey] || '').trim())
                      }
                      className="rounded-md bg-brand px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-hover transition"
                    >
                      Use
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Recorded Evidence Preview */}
        {q.evidence_record && (
          <div className="mt-3 sm:ml-10 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-[11px] text-emerald-900">
            <span className="font-semibold">Saved evidence:</span>{' '}
            {q.evidence_record.chosen_option_text}
            <span className="text-slate-500">
              {' '}
              (Reply: &ldquo;{q.evidence_record.client_reply_snippet}&rdquo;)
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <section
      id="questions-section"
      className="rounded-2xl border border-surface-border bg-white shadow-card overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-surface-border px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand border border-brand-border">
            <HelpCircle className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-navy-dark">
              Which did you mean?
            </h3>
            <p className="text-xs text-slate-500">
              Top {Math.min(questions.length, TOP_LIMIT)} prioritised choice-based questions (click an option or paste reply below).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCopyQuestions}
          className="inline-flex items-center gap-1.5 rounded-lg border border-surface-border bg-white px-3 py-1.5 text-xs font-semibold text-navy-dark hover:border-brand hover:bg-brand-soft hover:text-brand transition"
        >
          <Copy className="h-3.5 w-3.5" />
          Copy Prioritised Questions
        </button>
      </div>

      <div className="p-5 space-y-3 bg-surface-bg/60">
        {topQuestions.map(renderQuestionCard)}

        {moreQuestions.length > 0 && (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-xl border border-dashed border-surface-strong bg-white px-4 py-3 text-xs font-semibold text-navy-dark hover:border-brand hover:text-brand transition"
            >
              <span>
                {showAll
                  ? 'Hide additional questions'
                  : `More questions (${moreQuestions.length})`}
              </span>
              {showAll ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {showAll && (
              <div className="mt-3 space-y-3">
                {moreQuestions.map(renderQuestionCard)}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
