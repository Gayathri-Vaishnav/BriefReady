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

  return (
    <section
      id="checklist-section"
      className="rounded-xl border border-editorial-border bg-white shadow-sm overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-editorial-border bg-editorial-muted/70 px-4 py-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-obsidian">
            <CheckSquare className="h-4 w-4 text-obsidian" />
            Deliverables Checklist
            <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-stone-600 border border-editorial-border">
              {doneCount}/{checklist.length}
            </span>
          </h3>
          <p className="text-xs text-stone-500">
            Generated strictly from confirmed details. Unresolved items stay labeled &ldquo;To be confirmed&rdquo;.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="checklist-project-type"
            className="text-[11px] font-semibold uppercase tracking-wider text-stone-500"
          >
            Template:
          </label>
          <select
            id="checklist-project-type"
            value={projectType}
            onChange={(e) => onChangeProjectType(e.target.value)}
            className="rounded-md border border-editorial-border bg-white px-2.5 py-1 text-xs font-semibold text-obsidian focus:border-obsidian focus:outline-none"
          >
            {PROJECT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="p-4 space-y-2">
        {checklist.map((item) => {
          const isConfirmed = item.status_label === 'Confirmed';
          const isExcluded = item.status_label === 'Excluded';
          return (
            <div
              key={item.id}
              className="group flex items-start gap-2.5 rounded-lg border border-editorial-border bg-editorial-bg/40 px-3 py-2 hover:border-stone-400 transition"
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
                      className="flex-1 rounded border border-obsidian bg-white px-2 py-1 text-xs text-obsidian focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => saveEdit(item.id)}
                      className="rounded bg-obsidian p-1 text-white"
                      aria-label="Save checklist item"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded border border-editorial-border p-1 text-stone-600"
                      aria-label="Cancel editing"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      onClick={() => startEdit(item)}
                      className={`text-sm cursor-text ${
                        item.checked ? 'line-through text-stone-400' : 'text-obsidian'
                      }`}
                      title="Click to edit inline"
                    >
                      {item.title}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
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
                <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="rounded p-1 text-stone-400 hover:bg-white hover:text-obsidian"
                    aria-label="Edit checklist item"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    className="rounded p-1 text-stone-400 hover:bg-crimson-light hover:text-crimson"
                    aria-label="Delete checklist item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}

        <form onSubmit={handleAdd} className="mt-3 flex gap-2 pt-2 border-t border-editorial-border">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Add custom deliverable (starts as To be confirmed)…"
            className="flex-1 rounded-lg border border-editorial-border bg-editorial-bg px-3 py-2 text-xs text-obsidian placeholder:text-stone-400 focus:border-obsidian focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newTitle.trim()}
            className="inline-flex items-center gap-1 rounded-lg bg-obsidian px-3.5 py-2 text-xs font-semibold text-white hover:bg-crimson disabled:opacity-40 transition"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>
      </div>
    </section>
  );
}
