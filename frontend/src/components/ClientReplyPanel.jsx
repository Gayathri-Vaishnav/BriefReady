import React from 'react';
import {
  Send,
  AlertOctagon,
  Sparkles,
  Loader2,
  CheckCircle2,
  Info,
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
      className="rounded-xl border border-editorial-border bg-white shadow-sm overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-editorial-border bg-obsidian px-4 py-3 text-white">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider">
            Paste Client Reply
          </h3>
          <p className="text-xs text-stone-300">
            Updates fields with Question + Option Text + Reply, and flags scope contradictions.
          </p>
        </div>

        {suggestedReply && (
          <button
            type="button"
            onClick={() => onReplyTextChange(suggestedReply)}
            className="inline-flex items-center gap-1.5 rounded-md border border-stone-600 bg-stone-800 px-2.5 py-1 text-xs font-medium text-white hover:border-crimson hover:bg-crimson transition"
          >
            <Sparkles className="h-3 w-3" />
            Try Sample Reply
          </button>
        )}
      </div>

      <div className="p-4 space-y-4">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <textarea
            value={replyText}
            onChange={(e) => onReplyTextChange(e.target.value)}
            rows={2}
            placeholder="e.g., 1B, 2A, actually we do need user login"
            className="flex-1 resize-y rounded-lg border border-editorial-border bg-editorial-bg px-3 py-2.5 text-sm text-obsidian placeholder:text-stone-400 focus:border-obsidian focus:bg-white focus:outline-none focus:ring-2 focus:ring-crimson/20"
          />
          <button
            type="button"
            onClick={onSubmitReply}
            disabled={isApplying || !replyText.trim()}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-crimson px-5 py-2.5 text-sm font-semibold text-white hover:bg-crimson-dark disabled:cursor-not-allowed disabled:opacity-50 transition sm:self-end"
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
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 space-y-1">
            <div className="flex items-center gap-1.5 font-bold">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
              Applied {lastUpdates.length} structured update(s):
            </div>
            <ul className="list-disc pl-5 space-y-0.5">
              {lastUpdates.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        )}

        {unparsedSegments && unparsedSegments.length > 0 && (
          <div className="rounded-lg border border-editorial-border bg-editorial-bg p-2.5 text-[11px] text-stone-600 flex items-start gap-1.5">
            <Info className="h-3.5 w-3.5 mt-0.5 shrink-0 text-stone-500" />
            <span>
              Free-text note(s) checked for contradictions:{' '}
              <span className="font-mono text-obsidian">
                {unparsedSegments.join(' | ')}
              </span>
            </span>
          </div>
        )}

        {/* Contradiction Review Panel */}
        {contradictions && contradictions.length > 0 && (
          <div className="space-y-2.5">
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-crimson">
              <AlertOctagon className="h-4 w-4" />
              Contradiction Review ({contradictions.length})
            </h4>

            {contradictions.map((ctr) => (
              <div
                key={ctr.id}
                className="rounded-lg border-2 border-crimson bg-crimson-light/60 p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-rose-900">
                    {ctr.topic} — Scope Conflict Detected
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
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

                <p className="text-xs text-rose-950">{ctr.explanation}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="rounded border border-editorial-border bg-white p-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                      Original Request
                    </div>
                    <div className="mt-0.5 font-mono text-obsidian">
                      &ldquo;{ctr.original_quote}&rdquo;
                    </div>
                  </div>
                  <div className="rounded border border-crimson-border bg-white p-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-crimson">
                      Client Reply
                    </div>
                    <div className="mt-0.5 font-mono text-obsidian">
                      &ldquo;{ctr.reply_quote}&rdquo;
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onResolveContradiction(ctr.id, 'accepted_reply')}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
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
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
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
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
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
