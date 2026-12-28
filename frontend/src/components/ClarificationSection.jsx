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

  const TOP_LIMIT = 4; // Show top 3–5 prioritised questions by default
  const topQuestions = questions.slice(0, TOP_LIMIT);
  const moreQuestions = questions.slice(TOP_LIMIT);

  function renderQuestionCard(q) {
    const isResolved = Boolean(q.resolved_text);
    return (
      <div
        key={q.id}
        className={`rounded-lg border p-3.5 transition ${
          isResolved
            ? 'border-emerald-200 bg-emerald-50/40'
            : 'border-editorial-border bg-white'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <span
              className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                isResolved
                  ? 'bg-emerald-700 text-white'
                  : 'bg-obsidian text-white'
              }`}
            >
              {q.number}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 font-mono font-medium text-amber-900">
                  Flagged: &ldquo;{q.flagged_phrase}&rdquo;
                </span>
                {isResolved ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                    Confirmed from choice
                  </span>
                ) : (
                  <span className="italic text-stone-500">
                    Suggestions only — field stays To be confirmed
                  </span>
                )}
              </div>
              <h4 className="mt-1.5 text-sm font-semibold text-obsidian">
                {q.question}
              </h4>
              <p className="mt-0.5 text-xs text-stone-500">{q.reason}</p>
            </div>
          </div>
        </div>

        {/* Multiple-choice A / B / C options */}
        <div className="mt-3 space-y-1.5 pl-8">
          {q.options.map((opt) => {
            const isPicked = q.resolved_option_key === opt.key;
            const customKey = `${q.id}_${opt.key}`;
            return (
              <div
                key={opt.key}
                className={`flex flex-col sm:flex-row sm:items-center gap-2 rounded-md border px-2.5 py-2 text-xs transition ${
                  isPicked
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium'
                    : 'border-editorial-border bg-editorial-bg/70 hover:border-obsidian'
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    onResolveOption(q, opt, (customValues[customKey] || '').trim())
                  }
                  className="flex flex-1 items-start gap-2 text-left"
                >
                  <span
                    className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[11px] font-bold ${
                      isPicked
                        ? 'bg-emerald-700 text-white'
                        : 'bg-white border border-stone-300 text-obsidian'
                    }`}
                  >
                    {opt.key}
                  </span>
                  <span className="leading-snug text-obsidian">{opt.text}</span>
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
                      placeholder="Fill specific detail…"
                      className="w-40 rounded border border-editorial-border bg-white px-2 py-1 text-xs text-obsidian focus:border-obsidian focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onResolveOption(q, opt, (customValues[customKey] || '').trim())
                      }
                      className="rounded bg-obsidian px-2 py-1 text-[11px] font-semibold text-white hover:bg-crimson transition"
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
          <div className="mt-2.5 ml-8 rounded border border-emerald-200 bg-white px-2.5 py-1.5 text-[11px] text-emerald-900">
            <span className="font-semibold">Saved evidence:</span>{' '}
            {q.evidence_record.chosen_option_text}
            <span className="text-stone-500">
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
      className="rounded-xl border border-editorial-border bg-white shadow-sm overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-editorial-border bg-editorial-muted/70 px-4 py-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-obsidian">
            <HelpCircle className="h-4 w-4 text-crimson" />
            Which Did You Mean?
          </h3>
          <p className="text-xs text-stone-500">
            Top {Math.min(questions.length, TOP_LIMIT)} prioritised choice-based questions (click an option or paste reply below).
          </p>
        </div>

        <button
          type="button"
          onClick={onCopyQuestions}
          className="inline-flex items-center gap-1.5 rounded-lg border border-editorial-border bg-white px-3 py-1.5 text-xs font-semibold text-obsidian hover:border-crimson hover:text-crimson transition"
        >
          <Copy className="h-3.5 w-3.5" />
          Copy Prioritised Questions
        </button>
      </div>

      <div className="p-4 space-y-3">
        {topQuestions.map(renderQuestionCard)}

        {moreQuestions.length > 0 && (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-lg border border-dashed border-stone-300 bg-editorial-bg px-3.5 py-2.5 text-xs font-semibold text-obsidian hover:border-crimson hover:text-crimson transition"
            >
              <span>
                {showAll
                  ? 'Hide additional questions'
                  : `More questions (${moreQuestions.length})`}
              </span>
              {showAll ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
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
