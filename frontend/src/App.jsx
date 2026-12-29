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
  ArrowRight,
  FileText,
  FileCheck2,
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

  function scrollToAnalyzer() {
    document.getElementById('analyzer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  function handleClearInput() {
    setDraftText('');
    setSelectedProjectType('');
    setError('');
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

  const workflowStages = [
    { n: 1, title: 'Submit Idea', status: brief ? 'Done' : 'Waiting for input' },
    { n: 2, title: 'Understand Requirements', status: brief ? 'Done' : 'Automatic' },
    { n: 3, title: 'Review Requirements', status: brief ? 'Done' : 'Automatic' },
    {
      n: 4,
      title: 'Answer Questions',
      status: lastUpdates.length > 0 ? 'Done' : brief ? 'Ready' : 'Choice-based',
    },
    {
      n: 5,
      title: 'Refine Project Plan',
      status: brief?.contradictions?.length > 0 ? 'Review conflicts' : lastUpdates.length > 0 ? 'Done' : brief ? 'Ready' : 'Conflict guard',
    },
    { n: 6, title: 'Get Project Brief', status: brief ? 'Ready' : 'Verified brief' },
    { n: 7, title: 'Share With Developers', status: brief ? 'Ready to copy' : 'One-click copy' },
  ];

  function renderWorkflowStrip() {
    return (
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-navy-dark">
              How BriefReady Works
            </h2>
            <p className="text-xs text-slate-500">
              {brief
                ? 'Live progress for your current brief — all 7 stages are active.'
                : 'Paste a client request above (or click Load Sample Request) to run all 7 stages live.'}
            </p>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
            All 7 stages built &amp; live
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {workflowStages.map((stage, idx) => {
            const isDone = stage.status === 'Done';
            const isReady = stage.status === 'Ready' || stage.status === 'Ready to copy';
            const isActive = stage.status === 'Waiting for input' || stage.status === 'Review conflicts';
            return (
              <React.Fragment key={stage.n}>
                <div
                  className={`rounded-xl border px-3.5 py-2 transition ${
                    isDone
                      ? 'border-emerald-200 bg-emerald-50'
                      : isActive
                        ? 'border-brand bg-brand-soft shadow-sm'
                        : isReady
                          ? 'border-brand-border bg-white'
                          : 'border-surface-border bg-white'
                  }`}
                >
                  <div className="text-xs font-bold text-navy-dark whitespace-nowrap">
                    {stage.n}. {stage.title}
                  </div>
                  <div
                    className={`mt-0.5 text-[11px] font-medium ${
                      isDone
                        ? 'text-emerald-700'
                        : isActive
                          ? 'text-brand'
                          : isReady
                            ? 'text-brand'
                            : 'text-slate-400'
                    }`}
                  >
                    {stage.status}
                  </div>
                </div>
                {idx < workflowStages.length - 1 && (
                  <ArrowRight className="h-3.5 w-3.5 text-brand-muted shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </section>
    );
  }

  const overviewRows = [
    { label: 'Project overview', status: brief ? 'Ready' : 'Pending', desc: brief ? `${brief.project_type} brief verified` : 'Awaiting project description' },
    { label: 'Confirmed requirements', status: brief ? 'Ready' : 'Pending', desc: brief ? `${brief.stats.confirmed_count} quote-backed item(s)` : 'Awaiting project description' },
    { label: 'Unclear wording', status: brief ? (brief.stats.unclear_count > 0 ? 'Needs Review' : 'Ready') : 'Pending', desc: brief ? `${brief.stats.unclear_count} vague or tentative phrase(s)` : 'Awaiting project description' },
    { label: 'Missing scope', status: brief ? (brief.stats.missing_count > 0 ? 'Needs Review' : 'Ready') : 'Pending', desc: brief ? `${brief.stats.missing_count} item(s) To be confirmed` : 'Awaiting project description' },
    { label: 'Negations / exclusions', status: brief ? 'Ready' : 'Pending', desc: brief ? `${brief.stats.negations_detected} explicit exclusion(s)` : 'Awaiting project description' },
    { label: 'Clarification questions', status: brief ? 'Ready' : 'Pending', desc: brief ? `${brief.questions.length} choice-based question(s)` : 'Awaiting project description' },
    { label: 'Client reply evidence', status: lastUpdates.length > 0 ? 'Ready' : 'Pending', desc: lastUpdates.length > 0 ? `${lastUpdates.length} update(s) recorded` : 'Paste client reply below' },
    { label: 'Contradiction review', status: brief?.contradictions?.length > 0 ? 'Flagged' : brief ? 'Clear' : 'Pending', desc: brief?.contradictions?.length > 0 ? `${brief.contradictions.length} conflict(s) detected` : 'No conflicts detected yet' },
    { label: 'Deliverables checklist', status: brief ? 'Ready' : 'Pending', desc: brief ? `${brief.checklist.length} checklist item(s)` : 'Awaiting project description' },
    { label: 'Pending decisions', status: brief ? (brief.stats.missing_count > 0 ? 'Pending' : 'Ready') : 'Pending', desc: brief ? 'Kept strictly To be confirmed' : 'Awaiting project description' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-surface-bg text-navy-dark">
      {/* Deep Navy Top Header (matching screenshot 1) */}
      <header className="sticky top-0 z-40 bg-navy text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-2.5 text-left"
          >
            <FileText className="h-5 w-5 text-white/90" />
            <span className="text-lg font-bold tracking-tight text-white">
              BriefReady
            </span>
          </button>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium text-indigo-100">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {healthInfo?.llm_configured ? 'Live LLM + Evidence Gate' : 'Evidence Gate Active'}
            </span>

            {brief ? (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-bold text-navy hover:bg-brand-soft transition"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                New Request
              </button>
            ) : (
              <button
                type="button"
                onClick={scrollToAnalyzer}
                className="rounded-lg bg-white px-4 py-2 text-xs font-bold text-navy hover:bg-brand-soft transition"
              >
                Start Reviewing
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 space-y-8">
        {/* Clean 2-Column Hero (exact layout from screenshot 1) */}
        {!brief && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center pt-2 pb-2">
            {/* Left Headline & CTAs */}
            <div className="lg:col-span-6 space-y-5">
              <h1 className="text-4xl sm:text-[52px] font-extrabold leading-[1.08] tracking-tight text-navy-dark">
                Make the unknown visible before work begins
              </h1>
              <p className="text-lg leading-relaxed text-slate-600 max-w-xl">
                Paste a client request to separate evidenced requirements, unclear wording, and missing scope.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={scrollToAnalyzer}
                  className="inline-flex items-center gap-2 rounded-lg bg-brand px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-hover transition"
                >
                  Start Reviewing
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handlePickSample(SAMPLE_REQUESTS[0])}
                  className="inline-flex items-center gap-2 rounded-lg border border-surface-strong bg-white px-6 py-3 text-sm font-semibold text-navy-dark hover:border-brand hover:text-brand transition"
                >
                  Load Sample Request
                </button>
              </div>
            </div>

            {/* Right Sample Review Output Preview Card */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-surface-border bg-white p-6 shadow-elevated space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-navy-dark">
                    Sample review output
                  </span>
                  <span className="rounded-full border border-brand-border bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">
                    Website Development
                  </span>
                </div>

                <div>
                  <div className="mb-1.5 text-xs font-medium text-slate-500">
                    Client request
                  </div>
                  <div className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-navy-dark">
                    &ldquo;Build a modern website quickly. It should look attractive and be easy to use.&rdquo;
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  <div className="border-b border-surface-border pb-3">
                    <span className="inline-block rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      Confirmed
                    </span>
                    <div className="mt-1.5 text-sm font-bold text-navy-dark">
                      Build a website
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      Evidence: <span className="font-mono text-navy-dark">&ldquo;website&rdquo;</span>
                    </div>
                  </div>

                  <div className="border-b border-surface-border pb-3">
                    <span className="inline-block rounded-md border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                      Unclear
                    </span>
                    <div className="mt-1.5 text-sm font-bold text-navy-dark">
                      &ldquo;modern&rdquo;, &ldquo;quickly&rdquo;, &ldquo;attractive&rdquo;, &ldquo;easy to use&rdquo;
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      Subjective goals without pages, examples, or launch date.
                    </div>
                  </div>

                  <div>
                    <span className="inline-block rounded-md border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                      Missing
                    </span>
                    <div className="mt-1.5 text-sm font-bold text-navy-dark">
                      Required pages, content owner, deadline, and acceptance criteria
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Analyzer (when empty) OR Dual-Pane Brief Workspace (when analyzed) */}
        {!brief ? (
          <>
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
              onClear={handleClearInput}
              isAnalyzing={isAnalyzing}
              activeItemId={activeItemId}
              onSelectItem={handleSelectItem}
              error={error}
            />

            {/* How BriefReady Works 7-Step Flow */}
            {renderWorkflowStrip()}

            {/* 2-Column Project Brief Structure Card (matching screenshot 3) */}
            <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-card space-y-5">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-white">
                  <FileCheck2 className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-navy-dark">
                    Get Your Evidence-Backed Project Brief
                  </h2>
                  <p className="text-sm text-slate-500">
                    Generated once your client request is analyzed — every claim backed by verbatim quotes.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                {overviewRows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-start justify-between gap-3 border-b border-surface-border pb-3"
                  >
                    <div>
                      <div className="text-sm font-bold text-navy-dark">{row.label}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{row.desc}</div>
                    </div>
                    <span className="shrink-0 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                      {row.status}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={scrollToAnalyzer}
                className="inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover transition"
              >
                Go to Request Box
                <ArrowRight className="h-4 w-4" />
              </button>
            </section>
          </>
        ) : (
          <div className="space-y-6">
            {renderWorkflowStrip()}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* LEFT PANE — Locked Source View */}
            <div className="lg:col-span-5">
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
                onClear={handleClearInput}
                isAnalyzing={isAnalyzing}
                activeItemId={activeItemId}
                onSelectItem={handleSelectItem}
                error={error}
              />
            </div>

            {/* RIGHT PANE — Verified Draft Brief */}
            <div className="lg:col-span-7 space-y-5">
              {/* Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-surface-border bg-white px-5 py-3.5 shadow-card">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-sm font-bold text-navy-dark">Draft Brief</h2>
                  <select
                    aria-label="Brief project type"
                    value={brief.project_type}
                    onChange={(e) => handleChangeChecklistType(e.target.value)}
                    className="rounded-lg border border-brand-border bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand focus:outline-none"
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
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-hover transition"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy Draft Brief
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyQuestions}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-surface-border bg-white px-3.5 py-2 text-xs font-semibold text-navy-dark hover:border-brand hover:bg-brand-soft hover:text-brand transition"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy Prioritised Questions
                  </button>
                </div>
              </div>

              {/* Automated Check Disclaimer */}
              <div className="flex items-center gap-2.5 rounded-xl border border-brand-border bg-brand-soft/60 px-4 py-2.5 text-xs font-medium text-navy-dark">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  Automated checks verify quote existence to reduce false confirmations.
                  Please review before sending.
                </span>
              </div>

              {/* Editable Executive Summary */}
              <div className="rounded-2xl border border-surface-border bg-white p-5 shadow-card">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-semibold text-slate-500">
                    Project Summary (click to edit)
                  </span>
                  {!editingSummary && (
                    <button
                      type="button"
                      onClick={() => {
                        setSummaryDraft(brief.project_summary);
                        setEditingSummary(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold text-slate-500 hover:bg-brand-soft hover:text-brand transition"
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
                      className="w-full rounded-lg border border-brand bg-surface-bg px-3.5 py-2 text-sm text-navy-dark focus:bg-white focus:outline-none"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingSummary(false)}
                        className="inline-flex items-center gap-1 rounded-lg border border-surface-border px-3 py-1.5 text-xs font-semibold text-slate-600"
                      >
                        <X className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveSummary}
                        className="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover"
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
                    className="text-[15.5px] font-medium leading-relaxed text-navy-dark cursor-text"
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
                      { id: 'confirmed', label: `Confirmed (${brief.stats.confirmed_count})` },
                      { id: 'unclear', label: `Unclear (${brief.stats.unclear_count})` },
                      { id: 'missing', label: `Missing (${brief.stats.missing_count})` },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFilterClass(tab.id)}
                        className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition ${
                          filterClass === tab.id
                            ? 'border-brand bg-brand text-white shadow-sm'
                            : 'border-surface-border bg-white text-slate-600 hover:border-brand hover:text-brand'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleAddBriefItem}
                    className="inline-flex items-center gap-1 rounded-lg border border-surface-border bg-white px-3 py-1.5 text-xs font-semibold text-navy-dark hover:border-brand hover:text-brand transition"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Item
                  </button>
                </div>

                <div className="space-y-2.5">
                  {filteredItems.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-surface-strong bg-white p-6 text-center text-xs text-slate-500">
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
            </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer with Privacy Notice & Team Attribution */}
      <footer className="mt-12 border-t border-surface-border bg-white">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 space-y-2.5">
          <p className="text-xs leading-relaxed text-slate-600">
            <strong className="text-navy-dark">Privacy &amp; Responsible Design:</strong>{' '}
            Pasted text is sent to a third-party LLM provider for extraction. BriefReady
            does not store it in a server database. Users should remove names, contact
            details, and confidential information before pasting.
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 border-t border-surface-border pt-2.5">
            <span>
              Built by <strong className="text-navy-dark">Team AI Troops</strong> — Gayathri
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
          className={`toast-enter fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold shadow-elevated ${
            toast.tone === 'error'
              ? 'bg-rose-600 text-white'
              : 'bg-navy text-white'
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
