import React, { useState } from 'react';
import { CheckSquare, Plus, Trash2, Pencil, Check, X } from 'lucide-react';
import { PROJECT_TYPES } from '../data/samples.js';

export default function DeliverablesChecklist({
  projectType,
  checklist,
  onChangeProjectType,
  onToggleItem,
  onUpdateTitle,
  onAddItem,
  onDeleteItem,
}) {
  const [newTitle, setNewTitle] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');

  function handleAdd(e) {
    e.preventDefault();
    const cleaned = newTitle.trim();
    if (!cleaned) return;
    onAddItem(cleaned);
    setNewTitle('');
  }

  function startEdit(item) {
    setEditingId(item.id);
    setDraftTitle(item.title);
  }

  function saveEdit(id) {
    if (draftTitle.trim()) {
      onUpdateTitle(id, draftTitle.trim());
    }
    setEditingId(null);
  }

  const doneCount = checklist.filter((c) => c.checked).length;
  const pct = checklist.length > 0 ? Math.round((doneCount / checklist.length) * 100) : 0;

  return (
    <section
      id="checklist-section"
      className="card-accent-top rounded-xl border border-editorial-border bg-white shadow-card overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-editorial-border bg-white px-5 py-3.5 pt-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-obsidian text-white">
            <CheckSquare className="h-4 w-4" />
          </span>
          <div>
            <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.12em] text-obsidian">
              Deliverables Checklist
              <span className="rounded-full border border-editorial-border bg-editorial-bg px-2 py-0.5 font-mono text-[10.5px] font-semibold text-stone-700">
                {doneCount}/{checklist.length}
              </span>
            </h3>
            <p className="text-[11px] text-stone-500">
              Grounded only in confirmed details; unresolved items stay strictly &ldquo;To be confirmed&rdquo;.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="checklist-project-type"
            className="text-[10.5px] font-bold uppercase tracking-wider text-stone-500"
          >
            Template
          </label>
          <select
            id="checklist-project-type"
            value={projectType}
            onChange={(e) => onChangeProjectType(e.target.value)}
            className="rounded-lg border border-editorial-border bg-editorial-bg px-2.5 py-1.5 text-xs font-bold text-obsidian focus:border-obsidian focus:outline-none"
          >
            {PROJECT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Thin Progress Line */}
      <div className="h-1 w-full bg-editorial-muted">
        <div
          style={{ width: `${pct}%` }}
          className="h-full bg-emerald-600 transition-all duration-300"
        />
      </div>

      <div className="p-5 space-y-2">
        {checklist.map((item) => {
          const isConfirmed = item.status_label === 'Confirmed';
          const isExcluded = item.status_label === 'Excluded';
          return (
            <div
              key={item.id}
              className="group flex items-start gap-3 rounded-lg border border-editorial-border bg-editorial-bg/40 px-3.5 py-2.5 hover:border-editorial-strong hover:bg-white transition"
            >
              <input
                type="checkbox"
                checked={item.checked}
                onChange={() => onToggleItem(item.id)}
                className="mt-1 h-4 w-4 shrink-0 rounded border-stone-400 accent-crimson cursor-pointer"
                aria-label={item.title}
              />

              <div className="flex-1 min-w-0">
                {editingId === item.id ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveEdit(item.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      className="flex-1 rounded-md border border-obsidian bg-white px-2.5 py-1 text-xs text-obsidian focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => saveEdit(item.id)}
                      className="rounded-md bg-obsidian p-1.5 text-white hover:bg-crimson"
                      aria-label="Save checklist item"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-md border border-editorial-border p-1.5 text-stone-600"
                      aria-label="Cancel editing"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      onClick={() => startEdit(item)}
                      className={`text-sm font-medium cursor-text ${
                        item.checked ? 'line-through text-stone-400' : 'text-obsidian'
                      }`}
                      title="Click to edit inline"
                    >
                      {item.title}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                        isConfirmed
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : isExcluded
                            ? 'border-crimson-border bg-white text-crimson'
                            : 'border-amber-200 bg-amber-50 text-amber-800'
                      }`}
                    >
                      {item.status_label}
                    </span>
                  </div>
                )}
              </div>

              {editingId !== item.id && (
                <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="rounded-md p-1 text-stone-400 hover:bg-editorial-muted hover:text-obsidian"
                    aria-label="Edit checklist item"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    className="rounded-md p-1 text-stone-400 hover:bg-crimson-light hover:text-crimson"
                    aria-label="Delete checklist item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}

        <form onSubmit={handleAdd} className="mt-3 flex gap-2 pt-3 border-t border-editorial-border">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Add custom deliverable (starts as To be confirmed)…"
            className="flex-1 rounded-lg border border-editorial-border bg-editorial-bg/70 px-3.5 py-2 text-xs text-obsidian placeholder:text-stone-400 focus:border-obsidian focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newTitle.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-obsidian px-4 py-2 text-xs font-bold text-white hover:bg-crimson disabled:opacity-40 transition"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>
      </div>
    </section>
  );
}
