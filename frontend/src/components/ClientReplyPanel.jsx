import React from 'react';
import {
  Send,
  AlertOctagon,
  Sparkles,
  Loader2,
  CheckCircle2,
  Info,
  MessageSquareText,
} from 'lucide-react';

export default function ClientReplyPanel({
  replyText,
  onReplyTextChange,
  onSubmitReply,
  isApplying,
  suggestedReply,
  lastUpdates,
  unparsedSegments,
  contradictions,
  onResolveContradiction,
}) {
  return (
    <section
      id="reply-loop-section"
      className="rounded-xl border border-obsidian bg-white shadow-elevated overflow-hidden"
    >
      <div className="obsidian-grid flex flex-wrap items-center justify-between gap-2.5 px-5 py-4 text-white">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-crimson text-white shadow-crimson">
            <MessageSquareText className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-[0.14em]">
              Paste Client Reply
            </h3>
            <p className="text-[11px] text-stone-300">
              Stores Question + Option Text + Reply together and catches contradictions against the original request.
            </p>
          </div>
        </div>

        {suggestedReply && (
          <button
            type="button"
            onClick={() => onReplyTextChange(suggestedReply)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-600 bg-obsidian-soft px-3 py-1.5 text-xs font-semibold text-white hover:border-crimson hover:bg-crimson transition"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Try Sample Reply
          </button>
        )}
      </div>

      <div className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <textarea
            value={replyText}
            onChange={(e) => onReplyTextChange(e.target.value)}
            rows={2}
            placeholder="e.g., 1B, 2A, actually we do need user login"
            className="flex-1 resize-y rounded-lg border border-editorial-border bg-editorial-bg/70 px-3.5 py-2.5 font-mono text-xs sm:text-sm text-obsidian placeholder:font-sans placeholder:text-stone-400 focus:border-obsidian focus:bg-white focus:outline-none focus:ring-2 focus:ring-crimson/15"
          />
          <button
            type="button"
            onClick={onSubmitReply}
            disabled={isApplying || !replyText.trim()}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-crimson px-5 py-2.5 text-sm font-bold text-white shadow-crimson hover:bg-crimson-dark disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none transition sm:self-end"
          >
            {isApplying ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Checking…
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Apply Reply
              </>
            )}
          </button>
        </div>

        {/* Applied updates feedback */}
        {lastUpdates && lastUpdates.length > 0 && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              Applied {lastUpdates.length} structured evidence update(s):
            </div>
            <ul className="list-disc pl-5 space-y-0.5 leading-relaxed">
              {lastUpdates.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        )}

        {unparsedSegments && unparsedSegments.length > 0 && (
          <div className="rounded-lg border border-editorial-border bg-editorial-bg px-3 py-2.5 text-[11px] text-stone-600 flex items-start gap-2">
            <Info className="h-3.5 w-3.5 mt-0.5 shrink-0 text-stone-500" />
            <span>
              Free-text note(s) scanned for contradictions:{' '}
              <span className="font-mono font-medium text-obsidian">
                {unparsedSegments.join(' | ')}
              </span>
            </span>
          </div>
        )}

        {/* Contradiction Review Cards */}
        {contradictions && contradictions.length > 0 && (
          <div className="space-y-3 pt-1">
            <h4 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.12em] text-crimson">
              <AlertOctagon className="h-4 w-4" />
              Contradiction Review ({contradictions.length})
            </h4>

            {contradictions.map((ctr) => (
              <div
                key={ctr.id}
                className="rounded-xl border-2 border-crimson bg-crimson-light/60 p-4 space-y-3 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wide text-rose-900">
                    {ctr.topic} — Scope Reversal Detected
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      ctr.resolution === 'pending'
                        ? 'bg-crimson text-white'
                        : 'bg-obsidian text-white'
                    }`}
                  >
                    {ctr.resolution === 'pending'
                      ? 'Needs Review'
                      : ctr.resolution.replace('_', ' ')}
                  </span>
                </div>

                <p className="text-xs font-medium text-rose-950 leading-relaxed">
                  {ctr.explanation}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-lg border border-editorial-border bg-white p-3">
                    <div className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-stone-400">
                      Original Request
                    </div>
                    <div className="mt-1 font-mono text-[12px] font-medium text-obsidian">
                      &ldquo;{ctr.original_quote}&rdquo;
                    </div>
                  </div>
                  <div className="rounded-lg border border-crimson-border bg-white p-3">
                    <div className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-crimson">
                      Client Reply
                    </div>
                    <div className="mt-1 font-mono text-[12px] font-medium text-obsidian">
                      &ldquo;{ctr.reply_quote}&rdquo;
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onResolveContradiction(ctr.id, 'accepted_reply')}
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                      ctr.resolution === 'accepted_reply'
                        ? 'bg-obsidian text-white'
                        : 'border border-obsidian bg-white text-obsidian hover:bg-obsidian hover:text-white'
                    }`}
                  >
                    Accept Reply Change
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveContradiction(ctr.id, 'kept_original')}
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                      ctr.resolution === 'kept_original'
                        ? 'bg-obsidian text-white'
                        : 'border border-editorial-border bg-white text-stone-700 hover:border-obsidian'
                    }`}
                  >
                    Keep Original Scope
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveContradiction(ctr.id, 'to_be_confirmed')}
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                      ctr.resolution === 'to_be_confirmed'
                        ? 'bg-amber-700 text-white'
                        : 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                    }`}
                  >
                    Mark To be confirmed
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
