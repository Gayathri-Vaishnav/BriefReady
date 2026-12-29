import React from 'react';
import {
  Send,
  AlertOctagon,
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
      className="rounded-2xl border border-brand-border bg-white shadow-card overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-navy px-5 py-4 text-white">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white">
            <MessageSquareText className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold">Paste Client Reply</h3>
            <p className="text-xs text-indigo-200">
              Stores Question + Option Text + Reply together and flags contradictions against the original request.
            </p>
          </div>
        </div>

        {suggestedReply && (
          <button
            type="button"
            onClick={() => onReplyTextChange(suggestedReply)}
            className="inline-flex items-center rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white hover:text-navy transition"
          >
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
            className="flex-1 resize-y rounded-xl border border-surface-border bg-surface-bg px-3.5 py-2.5 font-mono text-xs sm:text-sm text-navy-dark placeholder:font-sans placeholder:text-slate-400 focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
          <button
            type="button"
            onClick={onSubmitReply}
            disabled={isApplying || !replyText.trim()}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-45 transition sm:self-end"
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
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950 space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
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
          <div className="rounded-lg border border-surface-border bg-surface-bg px-3 py-2.5 text-[11px] text-slate-600 flex items-start gap-2">
            <Info className="h-3.5 w-3.5 mt-0.5 shrink-0 text-slate-500" />
            <span>
              Free-text note(s) scanned for contradictions:{' '}
              <span className="font-mono font-medium text-navy-dark">
                {unparsedSegments.join(' | ')}
              </span>
            </span>
          </div>
        )}

        {/* Contradiction Review Cards */}
        {contradictions && contradictions.length > 0 && (
          <div className="space-y-3 pt-1">
            <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-700">
              <AlertOctagon className="h-4 w-4" />
              Contradiction Review ({contradictions.length})
            </h4>

            {contradictions.map((ctr) => (
              <div
                key={ctr.id}
                className="rounded-xl border-2 border-rose-400 bg-rose-50/70 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-rose-900">
                    {ctr.topic} — Scope Reversal Detected
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      ctr.resolution === 'pending'
                        ? 'bg-rose-600 text-white'
                        : 'bg-navy text-white'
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
                  <div className="rounded-lg border border-surface-border bg-white p-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Original Request
                    </div>
                    <div className="mt-1 font-mono text-[12px] font-medium text-navy-dark">
                      &ldquo;{ctr.original_quote}&rdquo;
                    </div>
                  </div>
                  <div className="rounded-lg border border-rose-200 bg-white p-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
                      Client Reply
                    </div>
                    <div className="mt-1 font-mono text-[12px] font-medium text-navy-dark">
                      &ldquo;{ctr.reply_quote}&rdquo;
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onResolveContradiction(ctr.id, 'accepted_reply')}
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold transition ${
                      ctr.resolution === 'accepted_reply'
                        ? 'bg-brand text-white'
                        : 'border border-brand bg-white text-brand hover:bg-brand hover:text-white'
                    }`}
                  >
                    Accept Reply Change
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveContradiction(ctr.id, 'kept_original')}
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold transition ${
                      ctr.resolution === 'kept_original'
                        ? 'bg-navy text-white'
                        : 'border border-surface-border bg-white text-slate-700 hover:border-navy'
                    }`}
                  >
                    Keep Original Scope
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveContradiction(ctr.id, 'to_be_confirmed')}
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold transition ${
                      ctr.resolution === 'to_be_confirmed'
                        ? 'bg-amber-600 text-white'
                        : 'border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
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
