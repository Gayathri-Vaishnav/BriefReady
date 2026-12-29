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
  ArrowRight,
  FileCheck2,
  Sparkles,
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

  const activeStep = !brief
    ? 1
    : brief.contradictions.length > 0 || lastUpdates.length > 0
      ? 3
      : 2;

  return (
    <div className="min-h-screen flex flex-col text-obsidian">
      {/* Winning-Level Obsidian Command Header */}
      <header className="obsidian-grid border-b border-obsidian text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-crimson text-white shadow-crimson">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-[22px] font-semibold leading-none tracking-tight text-white">
                  BriefReady
                </h1>
                <span className="rounded bg-crimson/20 border border-crimson/50 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.12em] text-rose-300">
                  Round 2
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-stone-400">
                Evidence-Grounded Project Brief Reviewer · Zero Login
              </p>
            </div>
          </div>

          {/* Live 3-Step Workflow Strip */}
          <nav
            aria-label="Workflow progress"
            className="hidden md:flex items-center gap-1.5 rounded-full border border-stone-800 bg-obsidian-soft/90 px-2.5 py-1.5 text-[11px]"
          >
            {[
              { n: 1, label: 'Source Request' },
              { n: 2, label: 'Verified Brief' },
              { n: 3, label: 'Reply & Conflicts' },
            ].map((step, i) => {
              const reached = activeStep >= step.n;
              return (
                <React.Fragment key={step.n}>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold transition ${
                      activeStep === step.n
                        ? 'bg-crimson text-white'
                        : reached
                          ? 'text-emerald-300'
                          : 'text-stone-500'
                    }`}
                  >
                    <span className="font-mono text-[10px]">{step.n}</span>
                    {step.label}
                  </span>
                  {i < 2 && <span className="text-stone-700">›</span>}
                </React.Fragment>
              );
            })}
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-700 bg-obsidian-soft px-3 py-1 text-[11px] font-semibold text-stone-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {healthInfo?.llm_configured
                ? 'Live LLM + Evidence Gate'
                : 'Evidence Gate Active'}
            </span>
            {brief && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-600 bg-obsidian-soft px-3 py-1.5 text-xs font-bold text-white hover:border-crimson hover:bg-crimson transition"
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
        {/* Editorial Hero Banner (only on landing state) */}
        {!brief && (
          <div className="obsidian-grid relative mb-6 overflow-hidden rounded-2xl border border-obsidian p-6 sm:p-9 text-white shadow-elevated">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-crimson via-crimson to-rose-400" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
              <div className="lg:col-span-8">
                <p className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.18em] text-rose-400">
                  <Sparkles className="h-3.5 w-3.5" />
                  HackTheFuture · Round 2 — The Build
                </p>
                <h2 className="mt-3 font-serif text-3xl sm:text-[42px] font-semibold leading-[1.08] tracking-tight text-white">
                  Turn vague client messages into{' '}
                  <span className="italic text-rose-300">evidence-backed</span>{' '}
                  project briefs.
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone-300">
                  Paste any raw email or chat message. Every{' '}
                  <strong className="text-emerald-300">Confirmed</strong> claim must cite an exact substring verbatim. Vague &amp; tentative phrases become{' '}
                  <strong className="text-white">&ldquo;Which did you mean?&rdquo;</strong> choices, and client reply contradictions are caught automatically.
                </p>
              </div>

              <div className="lg:col-span-4 grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-stone-800 bg-obsidian-soft/90 px-2.5 py-3">
                  <div className="font-serif text-2xl font-semibold text-white">
                    53→0
                  </div>
                  <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                    False Conf.
                  </div>
                </div>
                <div className="rounded-xl border border-stone-800 bg-obsidian-soft/90 px-2.5 py-3">
                  <div className="font-serif text-2xl font-semibold text-emerald-400">
                    17/17
                  </div>
                  <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                    Negations
                  </div>
                </div>
                <div className="rounded-xl border border-stone-800 bg-obsidian-soft/90 px-2.5 py-3">
                  <div className="font-serif text-2xl font-semibold text-rose-400">
                    &lt;60s
                  </div>
                  <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                    No Login
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Dual-Pane Workspace */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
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

          {/* RIGHT PANE — Empty Guide OR Full Verified Brief */}
          <div className={brief ? 'lg:col-span-7 space-y-5' : 'lg:col-span-5'}>
            {!brief ? (
              <div className="card-accent-top rounded-xl border border-editorial-border bg-white p-6 shadow-card space-y-5">
                <div>
                  <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-crimson">
                    How It Works
                  </p>
                  <h3 className="mt-1 font-serif text-xl font-semibold text-obsidian">
                    Three checks between a vague chat and sign-off.
                  </h3>
                </div>

                <ol className="space-y-3.5 text-sm text-stone-700">
                  <li className="flex gap-3">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-obsidian font-mono text-xs font-bold text-white">
                      01
                    </span>
                    <div>
                      <div className="font-bold text-obsidian">Keep source wording locked</div>
                      <p className="text-xs leading-relaxed text-stone-500">
                        Confirmed items stay visually tied to exact quotes via green/amber highlight sync.
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-obsidian font-mono text-xs font-bold text-white">
                      02
                    </span>
                    <div>
                      <div className="font-bold text-obsidian">Run the Deterministic Evidence Gate</div>
                      <p className="text-xs leading-relaxed text-stone-500">
                        Python verifies verbatim quotes, catches negations (&ldquo;no login needed&rdquo;), and blocks tentative guesses (&ldquo;maybe later&rdquo;).
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-obsidian font-mono text-xs font-bold text-white">
                      03
                    </span>
                    <div>
                      <div className="font-bold text-obsidian">Close the reply &amp; contradiction loop</div>
                      <p className="text-xs leading-relaxed text-stone-500">
                        Paste a client reply like <span className="font-mono text-obsidian">1B, 2A</span> to store full evidence and flag reversals instantly.
                      </p>
                    </div>
                  </li>
                </ol>

                <div className="border-t border-editorial-border pt-4">
                  <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-stone-400">
                    Fastest Judge Demo
                  </p>
                  <button
                    type="button"
                    onClick={() => handlePickSample(SAMPLE_REQUESTS[0])}
                    className="group w-full flex items-center justify-between gap-3 rounded-xl bg-obsidian px-4 py-3 text-left text-white shadow-card hover:bg-crimson transition"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold">Run Sample #1 Instantly</div>
                      <div className="truncate font-mono text-[11px] text-stone-300 group-hover:text-rose-100">
                        &ldquo;{SAMPLE_REQUESTS[0].text}&rdquo;
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 group-hover:translate-x-0.5 transition" />
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Top Action Bar */}
                <div className="card-accent-top flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-editorial-border bg-white px-5 py-3.5 pt-4 shadow-card">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-obsidian">
                      Draft Brief
                    </h2>
                    <select
                      aria-label="Brief project type"
                      value={brief.project_type}
                      onChange={(e) => handleChangeChecklistType(e.target.value)}
                      className="rounded-lg border border-editorial-border bg-editorial-bg px-2.5 py-1 text-xs font-bold text-obsidian focus:border-obsidian focus:outline-none"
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
                      className="inline-flex items-center gap-1.5 rounded-lg bg-obsidian px-3.5 py-2 text-xs font-bold text-white hover:bg-crimson transition"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy Draft Brief
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyQuestions}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-editorial-border bg-editorial-bg px-3.5 py-2 text-xs font-bold text-obsidian hover:border-crimson hover:bg-crimson-light hover:text-crimson transition"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy Prioritised Questions
                    </button>
                  </div>
                </div>

                {/* Required Automated Check Note */}
                <div className="flex items-center gap-2.5 rounded-lg border border-editorial-border bg-editorial-muted/90 px-4 py-2.5 text-xs font-medium text-stone-700">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
                  <span>
                    Automated checks verify quote existence to reduce false confirmations.
                    Please review before sending.
                  </span>
                </div>

                {/* Editable Project Summary */}
                <div className="rounded-xl border border-editorial-border bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-stone-400">
                      Executive Summary · Click to edit
                    </span>
                    {!editingSummary && (
                      <button
                        type="button"
                        onClick={() => {
                          setSummaryDraft(brief.project_summary);
                          setEditingSummary(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold text-stone-500 hover:bg-editorial-muted hover:text-obsidian transition"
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
                        className="w-full rounded-lg border border-obsidian bg-editorial-bg px-3.5 py-2 text-sm text-obsidian focus:bg-white focus:outline-none"
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingSummary(false)}
                          className="inline-flex items-center gap-1 rounded-lg border border-editorial-border px-3 py-1.5 text-xs font-semibold text-stone-600"
                        >
                          <X className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveSummary}
                          className="inline-flex items-center gap-1 rounded-lg bg-obsidian px-3 py-1.5 text-xs font-bold text-white hover:bg-crimson"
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
                      className="font-serif text-[18px] leading-relaxed text-obsidian cursor-text"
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
                          className={`rounded-full border px-3.5 py-1 text-xs font-bold transition ${
                            filterClass === tab.id
                              ? 'border-obsidian bg-obsidian text-white shadow-sm'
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
                      className="inline-flex items-center gap-1 rounded-lg border border-editorial-border bg-white px-3 py-1.5 text-xs font-bold text-obsidian hover:border-crimson hover:text-crimson transition"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Item
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {filteredItems.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-editorial-strong bg-white p-6 text-center text-xs text-stone-500">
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
      <footer className="mt-12 border-t border-editorial-border bg-white">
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
          className={`toast-enter fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-bold shadow-elevated ${
            toast.tone === 'error'
              ? 'bg-crimson text-white'
              : 'bg-obsidian text-white border border-stone-700'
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
