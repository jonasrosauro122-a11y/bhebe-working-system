import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { Category } from '../types';

interface Props {
  categories: Category[];
  active: string | null;
  counts: Record<string, number>;
  totalActive: number;
  onSelect: (id: string | null) => void;
  onAdd: (name: string, color: string) => void;
  onDelete: (id: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const PALETTE = ['#8cc63f', '#a4d233', '#6b9b16', '#568203', '#e0479a', '#f06fa8', '#c2185b', '#f8a8c8'];

export function Sidebar({ categories, active, counts, totalActive, onSelect, onAdd, onDelete, mobileOpen, onCloseMobile }: Props) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [color, setColor] = useState(PALETTE[0]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd(name, color);
    setName('');
    setColor(PALETTE[0]);
    setAdding(false);
  }

  return (
    <>
      {mobileOpen && <div className="fixed inset-0 z-30 bg-olive-950/50 backdrop-blur-sm md:hidden" onClick={onCloseMobile} />}
      <aside
        className={`fixed z-40 inset-y-0 left-0 w-72 transform border-r border-olive-200/70 bg-white/85 p-5 backdrop-blur-md transition-transform duration-300
                    dark:border-olive-400/20 dark:bg-olive-950/90 md:static md:translate-x-0
                    ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-olive-400 to-olive-600 text-white shadow-md shadow-olive-500/30">
            <CheckDouble />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-olive-50">TaskFlow</h1>
            <p className="text-xs text-olive-600/70 dark:text-olive-200/50">Stay in focus</p>
          </div>
        </div>

        <nav className="space-y-1">
          <SidebarItem
            label="All tasks"
            count={totalActive}
            active={active === null}
            onClick={() => onSelect(null)}
            swatch={<ListIcon />}
          />
          {categories.map((c) => (
            <SidebarItem
              key={c.id}
              label={c.name}
              count={counts[c.id] ?? 0}
              active={active === c.id}
              onClick={() => onSelect(c.id)}
              swatch={<span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />}
              onDelete={categories.length > 1 ? () => onDelete(c.id) : undefined}
            />
          ))}
        </nav>

        <div className="mt-6">
          {adding ? (
            <form onSubmit={submit} className="card p-3 space-y-3 animate-slide-down">
              <input
                autoFocus
                className="input text-sm"
                placeholder="Category name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={20}
              />
              <div className="flex flex-wrap gap-1.5">
                {PALETTE.map((p) => (
                  <button
                    type="button"
                    key={p}
                    onClick={() => setColor(p)}
                    className={`h-6 w-6 rounded-full transition-transform ${color === p ? 'ring-2 ring-offset-2 ring-olive-400 dark:ring-offset-olive-950 scale-110' : 'hover:scale-110'}`}
                    style={{ backgroundColor: p }}
                    aria-label={`Pick color ${p}`}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                <button type="submit" className="btn-primary px-3 py-1.5 text-xs">Add</button>
                <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setAdding(false)}>Cancel</button>
              </div>
            </form>
          ) : (
            <button onClick={() => setAdding(true)} className="btn-ghost w-full justify-start px-3 py-2 text-sm">
              <Plus className="h-4 w-4" /> New category
            </button>
          )}
        </div>

        <div className="mt-auto pt-6 text-xs text-olive-600/60 dark:text-olive-200/40">
          <p>Saved locally on this device.</p>
        </div>
      </aside>
    </>
  );
}

function SidebarItem({
  label, count, active, onClick, swatch, onDelete,
}: {
  label: string; count: number; active: boolean; onClick: () => void;
  swatch: React.ReactNode; onDelete?: () => void;
}) {
  return (
    <div className="group relative">
      <button
        onClick={onClick}
        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors
          ${active
            ? 'bg-olive-100/70 text-olive-800 dark:bg-olive-500/15 dark:text-olive-200'
            : 'text-slate-600 hover:bg-olive-50 dark:text-olive-100/70 dark:hover:bg-olive-500/10'}`}
      >
        <span className="flex h-5 w-5 items-center justify-center">{swatch}</span>
        <span className="flex-1 text-left truncate">{label}</span>
        <span className={`rounded-full px-2 py-0.5 text-xs ${active ? 'bg-olive-200 text-olive-800 dark:bg-olive-500/20 dark:text-olive-200' : 'bg-olive-100/60 text-olive-700/70 dark:bg-olive-500/15 dark:text-olive-200/50'}`}>
          {count}
        </span>
      </button>
      {onDelete && (
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="absolute right-9 top-1/2 -translate-y-1/2 hidden rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 group-hover:block dark:hover:bg-red-500/10"
          aria-label={`Delete ${label} category`}
        >
          <TrashMini />
        </button>
      )}
    </div>
  );
}

function CheckDouble() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <path d="M2 12l4 4 8-8" />
      <path d="M10 16l1 1 8-8" />
    </svg>
  );
}
function ListIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" />
      <line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" />
    </svg>
  );
}
function TrashMini() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
      <path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m-9 0v14a2 2 0 002 2h6a2 2 0 002-2V6" />
    </svg>
  );
}
