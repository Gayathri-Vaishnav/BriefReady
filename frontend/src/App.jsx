import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Copy,
  RotateCcw,
  Plus,
  Pencil,
  Check,
  X,
  CheckCircle2,
  AlertTriangle,
  ArrowDown,
  FileCheck2,
  Lock,
} from 'lucide-react';
import {
  analyzeRequest,
  applyClientReply,
  checkHealth,
  regenerateChecklist,
} from './api/client.js';
import { PROJECT_TYPES, SAMPLE_REQUESTS } from './data/samples.js';
import {
  formatDraftBrief,
  formatPrioritisedQuestions,
} from './utils/formatCopy.js';
import SourcePane from './components/SourcePane.jsx';
import BriefItemCard from './components/BriefItemCard.jsx';
import ClarificationSection from './components/ClarificationSection.jsx';
import ClientReplyPanel from './components/ClientReplyPanel.jsx';
import DeliverablesChecklist from './components/DeliverablesChecklist.jsx';

function recomputeLocalStats(items, previousStats) {
  return {
    total_items: items.length,
    confirmed_count: items.filter((i) => i.classification === 'confirmed').length,
    unclear_count: items.filter((i) => i.classification === 'unclear').length,
    missing_count: items.filter((i) => i.classification === 'missing').length,
    downgraded_quotes: previousStats?.downgraded_quotes ?? 0,
    tentative_flagged: previousStats?.tentative_flagged ?? 0,
    negations_detected: previousStats?.negations_detected ?? 0,
  };
}

export default function App() {
  const [draftText, setDraftText] = useState('');
  const [selectedProjectType, setSelectedProjectType] = useState('');
  const [activeSample, setActiveSample] = useState(null);

  const [brief, setBrief] = useState(null);
  const [isLocked, setIsLocked] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState('');

  const [activeItemId, setActiveItemId] = useState(null);
  const [filterClass, setFilterClass] = useState('all');

  const [editingSummary, setEditingSummary] = useState(false);
  const [summaryDraft, setSummaryDraft] = useState('');

  const [replyText, setReplyText] = useState('');
  const [isApplyingReply, setIsApplyingReply] = useState(false);
  const [lastUpdates, setLastUpdates] = useState([]);
  const [unparsedSegments, setUnparsedSegments] = useState([]);

  const [healthInfo, setHealthInfo] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    checkHealth()
      .then((info) => setHealthInfo(info))
      .catch(() => setHealthInfo(null));
  }, []);

  function showToast(message, tone = 'dark') {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3000);
  }

  async function runAnalysis(textToAnalyze, projectTypeOverride) {
    const cleaned = (textToAnalyze || '').trim();
    if (cleaned.length < 3) {
      setError('Please paste a client request (at least a few words) to analyze.');
      return;
    }

    setError('');
    setIsAnalyzing(true);
    setLastUpdates([]);
    setUnparsedSegments([]);

    try {
      const result = await analyzeRequest({
        text: cleaned,
        projectType: projectTypeOverride || null,
      });
      setBrief(result);
      setIsLocked(true);
      setFilterClass('all');
      setActiveItemId(result.items[0]?.id || null);
      setSummaryDraft(result.project_summary);
      showToast('Brief analyzed & verified through Evidence Gate.');
    } catch (err) {
      setError(
        err.message ||
          'Could not reach the BriefReady API. Make sure the backend server is running.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  function handlePickSample(sample) {
    setActiveSample(sample);
    setDraftText(sample.text);
    setSelectedProjectType(sample.suggestedType || '');
    setReplyText('');
    runAnalysis(sample.text, sample.suggestedType || null);
  }

  function handleReset() {
    setBrief(null);
    setIsLocked(false);
    setDraftText('');
    setSelectedProjectType('');
    setActiveSample(null);
    setActiveItemId(null);
    setFilterClass('all');
    setReplyText('');
    setLastUpdates([]);
    setUnparsedSegments([]);
    setError('');
  }

  function handleSelectItem(itemId, fromSourcePane) {
    setActiveItemId(itemId);
    if (fromSourcePane) {
      setFilterClass('all');
      window.setTimeout(() => {
        const el = document.getElementById(`brief-item-${itemId}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 40);
    } else {
      window.setTimeout(() => {
        const el = document.getElementById(`src-quote-${itemId}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 40);
    }
  }

  function handleUpdateItem(updatedItem) {
    setBrief((prev) => {
      if (!prev) return prev;
      const items = prev.items.map((it) =>
        it.id === updatedItem.id ? updatedItem : it
      );
      return {
        ...prev,
        items,
        stats: recomputeLocalStats(items, prev.stats),
      };
    });
    showToast(`Updated "${updatedItem.field}".`);
  }

  function handleDeleteItem(itemId) {
    setBrief((prev) => {
      if (!prev) return prev;
      const items = prev.items.filter((it) => it.id !== itemId);
      return {
        ...prev,
        items,
        stats: recomputeLocalStats(items, prev.stats),
      };
    });
    if (activeItemId === itemId) setActiveItemId(null);
    showToast('Removed brief item.');
  }

  function handleAddBriefItem() {
    if (!brief) return;
    const newItem = {
      id: `item_${Date.now()}`,
      field: 'New Requirement',
      label: 'To be confirmed',
      classification: 'missing',
      polarity: 'unspecified',
      quote: null,
      verification_warning: null,
      needs_verification: false,
      is_negated: false,
      is_tentative: false,
      notes: null,
      evidence_history: [],
    };
    setBrief((prev) => {
      const items = [...prev.items, newItem];
      return {
        ...prev,
        items,
        stats: recomputeLocalStats(items, prev.stats),
      };
    });
    setFilterClass('all');
    setActiveItemId(newItem.id);
    showToast('Added new "To be confirmed" item — click pencil to edit.');
  }

  function handleSaveSummary() {
    if (!brief) return;
    setBrief((prev) => ({
      ...prev,
      project_summary: summaryDraft.trim() || prev.project_summary,
    }));
    setEditingSummary(false);
    showToast('Updated project summary.');
  }

  async function handleCopyDraftBrief() {
    if (!brief) return;
    try {
      await navigator.clipboard.writeText(formatDraftBrief(brief));
      showToast('Draft Brief copied to clipboard!');
    } catch {
      showToast('Clipboard blocked — please copy manually.', 'error');
    }
  }

  async function handleCopyQuestions() {
    if (!brief) return;
    try {
      await navigator.clipboard.writeText(
        formatPrioritisedQuestions(brief.questions)
      );
      showToast('Prioritised Questions copied to clipboard!');
    } catch {
      showToast('Clipboard blocked — please copy manually.', 'error');
    }
  }

  async function handleResolveOption(question, option, customDetail) {
    if (!brief) return;
    const snippet = customDetail
      ? `${question.number}${option.key}: ${customDetail}`
      : `${question.number}${option.key}`;
    setIsApplyingReply(true);
    try {
      const res = await applyClientReply({ replyText: snippet, brief });
      setBrief(res.brief);
      setLastUpdates(res.applied_updates);
      showToast(`Saved Q${question.number} (${option.key}) with full evidence.`);
    } catch (err) {
      showToast(err.message || 'Could not record selection.', 'error');
    } finally {
      setIsApplyingReply(false);
    }
  }

  async function handleSubmitReply() {
    if (!brief || !replyText.trim()) return;
    setIsApplyingReply(true);
    try {
      const res = await applyClientReply({
        replyText: replyText.trim(),
        brief,
      });
      setBrief(res.brief);
      setLastUpdates(res.applied_updates);
      setUnparsedSegments(res.unparsed_segments);
      if (res.new_contradictions.length > 0) {
        showToast(
          `Reply applied — ${res.new_contradictions.length} contradiction(s) flagged!`,
          'error'
        );
      } else {
        showToast('Client reply applied with full evidence.');
      }
    } catch (err) {
      showToast(err.message || 'Failed to apply client reply.', 'error');
    } finally {
      setIsApplyingReply(false);
    }
  }

  function handleResolveContradiction(ctrId, resolution) {
    setBrief((prev) => {
      if (!prev) return prev;
      const target = prev.contradictions.find((c) => c.id === ctrId);
      const contradictions = prev.contradictions.map((c) =>
        c.id === ctrId ? { ...c, resolution } : c
      );

      let items = prev.items;
      if (target && target.related_item_id) {
        items = prev.items.map((it) => {
          if (it.id !== target.related_item_id) return it;
          if (resolution === 'accepted_reply') {
            return {
              ...it,
              classification: 'confirmed',
              is_negated: false,
              polarity: 'required',
              label: `Updated per client reply: ${target.reply_quote}`,
              verification_warning: 'Updated after resolving contradiction with client reply.',
              needs_verification: false,
            };
          }
          if (resolution === 'kept_original') {
            return {
              ...it,
              verification_warning: 'Original scope kept after contradiction review.',
              needs_verification: false,
            };
          }
          if (resolution === 'to_be_confirmed') {
            return {
              ...it,
              classification: 'unclear',
              label: 'To be confirmed (contradiction pending sign-off)',
              needs_verification: true,
            };
          }
          return it;
        });
      }

      return {
        ...prev,
        contradictions,
        items,
        stats: recomputeLocalStats(items, prev.stats),
      };
    });
    showToast(`Contradiction marked "${resolution.replace('_', ' ')}".`);
  }

  async function handleChangeChecklistType(nextType) {
    if (!brief) return;
    try {
      const nextChecklist = await regenerateChecklist({
        projectType: nextType,
        items: brief.items,
      });
      setBrief((prev) => ({
        ...prev,
        project_type: nextType,
        checklist: nextChecklist,
      }));
      showToast(`Checklist updated for ${nextType}.`);
    } catch {
      setBrief((prev) => ({ ...prev, project_type: nextType }));
    }
  }

  function handleToggleChecklist(id) {
    setBrief((prev) => ({
      ...prev,
      checklist: prev.checklist.map((c) =>
        c.id === id ? { ...c, checked: !c.checked } : c
      ),
    }));
  }

  function handleUpdateChecklistTitle(id, title) {
    setBrief((prev) => ({
      ...prev,
      checklist: prev.checklist.map((c) => (c.id === id ? { ...c, title } : c)),
    }));
  }

  function handleAddChecklistItem(title) {
    setBrief((prev) => ({
      ...prev,
      checklist: [
        ...prev.checklist,
        {
          id: `chk_${Date.now()}`,
          title,
          checked: false,
          status_label: 'To be confirmed',
          source_item_id: null,
          quote: null,
        },
      ],
    }));
    showToast('Added checklist item (To be confirmed).');
  }

  function handleDeleteChecklistItem(id) {
    setBrief((prev) => ({
      ...prev,
      checklist: prev.checklist.filter((c) => c.id !== id),
    }));
  }

  const filteredItems = brief
    ? brief.items.filter((it) =>
        filterClass === 'all' ? true : it.classification === filterClass
      )
    : [];

  return (
    <div className="min-h-screen flex flex-col bg-editorial-bg text-obsidian">
      {/* Obsidian Top Header */}
      <header className="border-b border-obsidian bg-obsidian text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-crimson text-white shadow-sm">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-xl font-semibold tracking-tight text-white">
                  BriefReady
                </h1>
                <span className="rounded bg-crimson px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  Beta
                </span>
              </div>
              <p className="text-[11px] text-stone-300">
                Evidence-Grounded Project Brief Reviewer · Zero Login
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-700 bg-stone-900 px-3 py-1 text-[11px] font-medium text-stone-200">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              {healthInfo?.llm_configured
                ? 'Live LLM + Evidence Gate'
                : 'Evidence Gate Active'}
            </span>
            <span className="hidden sm:inline-flex items-center rounded-full border border-stone-700 px-3 py-1 text-[11px] font-semibold text-stone-200">
              Team AI Troops
            </span>
            {brief && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-600 bg-stone-800 px-3 py-1.5 text-xs font-medium text-white hover:border-crimson hover:bg-crimson transition"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                New Request
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {/* Compact Intro Strip */}
        {!brief && (
          <div className="mb-6 rounded-xl border border-editorial-border bg-white p-5 sm:p-6 shadow-sm">
            <div className="max-w-3xl">
              <p className="text-[11px] font-bold uppercase tracking-widest text-crimson">
                HackTheFuture Round 2 · Zero-Integration Scope Guard
              </p>
              <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-obsidian">
                Turn vague client messages into verified, sign-off-ready briefs in under 60 seconds.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                Every <strong className="text-emerald-700">Confirmed</strong> claim must cite an exact quote from the client&rsquo;s original wording. Vague and tentative phrases get turned into choice-based{' '}
                <strong className="text-obsidian">&ldquo;Which did you mean?&rdquo;</strong> questions, and contradictions in client replies are flagged automatically.
              </p>
            </div>
          </div>
        )}

        {/* Dual-Pane Workspace */}
        <div
          className={`grid grid-cols-1 gap-6 ${
            brief ? 'lg:grid-cols-12' : 'lg:grid-cols-12'
          }`}
        >
          {/* LEFT PANE — Original Request */}
          <div className={brief ? 'lg:col-span-5' : 'lg:col-span-7'}>
            <SourcePane
              draftText={draftText}
              onDraftTextChange={setDraftText}
              selectedProjectType={selectedProjectType}
              onSelectProjectType={setSelectedProjectType}
              brief={brief}
              isLocked={isLocked}
              onToggleLock={() => setIsLocked((prev) => !prev)}
              onAnalyze={() => runAnalysis(draftText, selectedProjectType || null)}
              onPickSample={handlePickSample}
              isAnalyzing={isAnalyzing}
              activeItemId={activeItemId}
              onSelectItem={handleSelectItem}
              error={error}
            />
          </div>

          {/* RIGHT PANE — Empty Preview OR Full Draft Brief */}
          <div className={brief ? 'lg:col-span-7 space-y-5' : 'lg:col-span-5'}>
            {!brief ? (
              <div className="rounded-xl border border-dashed border-stone-300 bg-white/80 p-6 space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-crimson">
                  <Lock className="h-3.5 w-3.5" />
                  How BriefReady Works
                </div>
                <ol className="space-y-3 text-sm text-stone-700">
                  <li className="flex gap-3">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-obsidian text-xs font-bold text-white">
                      1
                    </span>
                    <span>
                      <strong className="text-obsidian">Paste or try a sample request</strong> — no sign-in, no integrations needed.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-obsidian text-xs font-bold text-white">
                      2
                    </span>
                    <span>
                      <strong className="text-obsidian">Deterministic Evidence Gate</strong> verifies every quote verbatim, catches negations &amp; tentative wording.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-obsidian text-xs font-bold text-white">
                      3
                    </span>
                    <span>
                      <strong className="text-obsidian">Copy choice-based questions</strong>, paste the client&rsquo;s reply, and catch contradictions instantly.
                    </span>
                  </li>
                </ol>

                <div className="pt-2 border-t border-editorial-border">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    Fastest Demo Start
                  </p>
                  <button
                    type="button"
                    onClick={() => handlePickSample(SAMPLE_REQUESTS[0])}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-obsidian px-4 py-2.5 text-sm font-semibold text-white hover:bg-crimson transition"
                  >
                    Try &ldquo;{SAMPLE_REQUESTS[0].text}&rdquo;
                    <ArrowDown className="h-4 w-4 -rotate-90" />
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Top Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-editorial-border bg-white px-4 py-3 shadow-sm">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-obsidian">
                      Draft Brief
                    </h2>
                    <select
                      aria-label="Brief project type"
                      value={brief.project_type}
                      onChange={(e) => handleChangeChecklistType(e.target.value)}
                      className="rounded-md border border-editorial-border bg-editorial-bg px-2 py-1 text-xs font-semibold text-obsidian focus:border-obsidian focus:outline-none"
                    >
                      {PROJECT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyDraftBrief}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-obsidian px-3 py-1.5 text-xs font-semibold text-white hover:bg-crimson transition"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy Draft Brief
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyQuestions}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-editorial-border bg-white px-3 py-1.5 text-xs font-semibold text-obsidian hover:border-crimson hover:text-crimson transition"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy Prioritised Questions
                    </button>
                  </div>
                </div>

                {/* Quick Verification Note */}
                <div className="flex items-start gap-2 rounded-lg border border-editorial-border bg-editorial-muted px-3.5 py-2.5 text-xs text-stone-700">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <span>
                    Automated checks verify quote existence to reduce false confirmations.
                    Please review before sending.
                  </span>
                </div>

                {/* Editable Project Summary */}
                <div className="rounded-xl border border-editorial-border bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                      Executive Summary (Inline Editable)
                    </span>
                    {!editingSummary && (
                      <button
                        type="button"
                        onClick={() => {
                          setSummaryDraft(brief.project_summary);
                          setEditingSummary(true);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500 hover:text-obsidian"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                    )}
                  </div>

                  {editingSummary ? (
                    <div className="space-y-2">
                      <textarea
                        value={summaryDraft}
                        onChange={(e) => setSummaryDraft(e.target.value)}
                        rows={2}
                        className="w-full rounded-md border border-obsidian bg-editorial-bg px-3 py-2 text-sm text-obsidian focus:bg-white focus:outline-none"
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingSummary(false)}
                          className="inline-flex items-center gap-1 rounded border border-editorial-border px-2.5 py-1 text-xs text-stone-600"
                        >
                          <X className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveSummary}
                          className="inline-flex items-center gap-1 rounded bg-obsidian px-2.5 py-1 text-xs font-semibold text-white hover:bg-crimson"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p
                      onClick={() => {
                        setSummaryDraft(brief.project_summary);
                        setEditingSummary(true);
                      }}
                      className="font-serif text-[16px] leading-relaxed text-obsidian cursor-text"
                      title="Click to edit summary"
                    >
                      {brief.project_summary}
                    </p>
                  )}
                </div>

                {/* Three-Way Classification Filter & Items */}
                <section className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { id: 'all', label: `All (${brief.items.length})` },
                        {
                          id: 'confirmed',
                          label: `Confirmed (${brief.stats.confirmed_count})`,
                        },
                        {
                          id: 'unclear',
                          label: `Unclear (${brief.stats.unclear_count})`,
                        },
                        {
                          id: 'missing',
                          label: `Missing (${brief.stats.missing_count})`,
                        },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setFilterClass(tab.id)}
                          className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                            filterClass === tab.id
                              ? 'border-obsidian bg-obsidian text-white'
                              : 'border-editorial-border bg-white text-stone-700 hover:border-obsidian'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleAddBriefItem}
                      className="inline-flex items-center gap-1 rounded-md border border-editorial-border bg-white px-2.5 py-1 text-xs font-semibold text-obsidian hover:border-crimson hover:text-crimson transition"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Item
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {filteredItems.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-stone-300 bg-white p-6 text-center text-xs text-stone-500">
                        No items in this category yet.
                      </div>
                    ) : (
                      filteredItems.map((item) => (
                        <BriefItemCard
                          key={item.id}
                          item={item}
                          isActive={item.id === activeItemId}
                          onSelect={handleSelectItem}
                          onUpdate={handleUpdateItem}
                          onDelete={handleDeleteItem}
                        />
                      ))
                    )}
                  </div>
                </section>

                {/* Signature Feature: Which Did You Mean? */}
                <ClarificationSection
                  questions={brief.questions}
                  onResolveOption={handleResolveOption}
                  onCopyQuestions={handleCopyQuestions}
                />

                {/* Client Reply Loop & Contradiction Review */}
                <ClientReplyPanel
                  replyText={replyText}
                  onReplyTextChange={setReplyText}
                  onSubmitReply={handleSubmitReply}
                  isApplying={isApplyingReply}
                  suggestedReply={
                    activeSample?.sampleReply ||
                    '1B, 2A, actually we do need user login'
                  }
                  lastUpdates={lastUpdates}
                  unparsedSegments={unparsedSegments}
                  contradictions={brief.contradictions}
                  onResolveContradiction={handleResolveContradiction}
                />

                {/* Deliverables Checklist */}
                <DeliverablesChecklist
                  projectType={brief.project_type}
                  checklist={brief.checklist}
                  onChangeProjectType={handleChangeChecklistType}
                  onToggleItem={handleToggleChecklist}
                  onUpdateTitle={handleUpdateChecklistTitle}
                  onAddItem={handleAddChecklistItem}
                  onDeleteItem={handleDeleteChecklistItem}
                />
              </>
            )}
          </div>
        </div>
      </main>

      {/* Footer with Privacy Notice & Team Attribution */}
      <footer className="mt-10 border-t border-editorial-border bg-white">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 space-y-2.5">
          <p className="text-xs leading-relaxed text-stone-600">
            <strong className="text-obsidian">Privacy &amp; Responsible Design:</strong>{' '}
            Pasted text is sent to a third-party LLM provider for extraction. BriefReady
            does not store it in a server database. Users should remove names, contact
            details, and confidential information before pasting.
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500 border-t border-editorial-border pt-2.5">
            <span>
              Built by <strong className="text-obsidian">Team AI Troops</strong> — Gayathri
              Vaishnav (CB.SC.U4AIE24337) &amp; Prakhar Goyal (CB.SC.U4AIE24366)
            </span>
            <span>Amrita Vishwa Vidyapeetham, Coimbatore · HackTheFuture Round 2</span>
          </div>
        </div>
      </footer>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold shadow-lg ${
            toast.tone === 'error'
              ? 'bg-crimson text-white'
              : 'bg-obsidian text-white'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
