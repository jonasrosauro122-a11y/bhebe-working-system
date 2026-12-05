import { Check, Pencil, Trash2, Repeat, CalendarDays, AlertTriangle, CheckCircle2, History } from 'lucide-react';
import type { Category, Task } from '../types';
import { PRIORITY_META, RECURRENCE_META } from '../types';
import { formatTime, isOverdue, relativeDateLabel } from '../utils';

function formatTimestamp(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  const tz = 'America/Chicago';
  const date = d.toLocaleDateString(undefined, { timeZone: tz, month: 'short', day: 'numeric', year: 'numeric' });
  const time = d.toLocaleTimeString(undefined, { timeZone: tz, hour: 'numeric', minute: '2-digit' });
  return `${date} · ${time}`;
}

function mix(hex: string, target: { r: number; g: number; b: number }, amount: number): string {
  const n = hex.replace('#', '');
  const r = parseInt(n.slice(0, 2), 16), g = parseInt(n.slice(2, 4), 16), b = parseInt(n.slice(4, 6), 16);
  const ch = (c: number) => Math.round(c + (target[c === r ? 'r' : c === g ? 'g' : 'b'] - c) * amount);
  return `rgb(${ch(r)}, ${ch(g)}, ${ch(b)})`;
}

function pastel(hex: string): string {
  return mix(hex, { r: 255, g: 255, b: 255 }, 0.82);
}

function darken(hex: string, amount: number): string {
  return mix(hex, { r: 20, g: 20, b: 20 }, amount);
}

interface Props {
  task: Task;
  category?: Category;
  onToggle: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
}

export function TaskCard({ task, category, onToggle, onEdit, onDelete }: Props) {
  const overdue = isOverdue(task.dueDate, task.dueTime, task.completed);
  const pri = PRIORITY_META[task.priority];
  const rec = RECURRENCE_META[task.recurrence];
  const catColor = category?.color ?? '#8CC63F';

  return (
    <div
      className={`group card relative overflow-hidden p-4 pl-5 transition-all duration-200 hover:shadow-md
        ${task.completed ? 'opacity-60' : ''}
        ${overdue ? 'ring-2 ring-red-500/40 bg-red-50/90 dark:bg-red-950/70' : ''}`}
      style={!overdue && category ? { backgroundColor: pastel(catColor), borderColor: `${catColor}40` } : undefined}
    >
      {/* Category bar */}
      <span
        className={`absolute left-0 top-0 h-full w-1.5 ${overdue ? 'bg-red-500' : ''}`}
        style={!overdue ? { backgroundColor: catColor } : undefined}
        aria-hidden
      />

      <div className="flex items-start gap-3 pl-2">
        <button
          onClick={() => onToggle(task.id)}
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-all
            ${task.completed
              ? 'border-emerald-500 bg-emerald-500 text-white'
              : 'border-slate-300 text-transparent hover:border-emerald-500 dark:border-slate-600'}`}
          aria-label={task.completed ? 'Mark as not done' : 'Mark as done'}
        >
          <Check className="h-3.5 w-3.5" strokeWidth={3} />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex flex-wrap items-baseline gap-x-2">
              <h3 className={`text-sm font-semibold leading-snug text-slate-900 dark:text-olive-50 ${task.completed ? 'line-through' : ''}`}>
                {task.title}
              </h3>
              {task.policyNumber && (
                <span className="inline-block rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-500 dark:bg-olive-500/15 dark:text-olive-200/70">
                  {task.policyNumber}
                </span>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
              <IconBtn label="Edit" onClick={() => onEdit(task)}><Pencil className="h-3.5 w-3.5" /></IconBtn>
              <IconBtn label="Delete" danger onClick={() => onDelete(task.id)}><Trash2 className="h-3.5 w-3.5" /></IconBtn>
            </div>
          </div>

          {task.description && (
            <p className={`mt-1 text-sm text-slate-500 dark:text-olive-100/60 ${task.completed ? 'line-through' : ''}`}>
              {task.description}
            </p>
          )}

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className={`chip ${pri.bg} ${pri.text}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${pri.dot}`} /> {pri.label}
            </span>
            {category && (
              <span className="chip text-slate-700 dark:text-slate-200" style={{ backgroundColor: pastel(catColor) }}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: catColor }} /> {category.name}
              </span>
            )}
            {task.recurrence !== 'none' && (
              <span className="chip bg-olive-500/10 text-olive-600 dark:text-olive-300">
                <Repeat className="h-3 w-3" /> {rec.short}
              </span>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-olive-100 pt-2 dark:border-olive-400/10">
            {task.dueDate && (
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-white
                  ${overdue ? 'bg-red-700' : 'bg-olive-600'}`}
                title={`Due: ${task.dueDate}${task.dueTime ? ' ' + task.dueTime : ''}`}
              >
                {overdue ? <AlertTriangle className="h-3 w-3" /> : <CalendarDays className="h-3 w-3" />}
                Due {relativeDateLabel(task.dueDate)}
                {task.dueTime && <span className="opacity-90"> · {formatTime(task.dueTime)}</span>}
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-olive-200/40" title={`Last updated: ${formatTimestamp(task.updatedAt) ?? ''}`}>
              <History className="h-3 w-3" /> Updated {formatTimestamp(task.updatedAt)}
            </span>
            {task.completedAt && (
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400" title={`Completed: ${formatTimestamp(task.completedAt) ?? ''}`}>
                <CheckCircle2 className="h-3 w-3" /> {formatTimestamp(task.completedAt)}
              </span>
            )}
          </div>

          {task.notes && (
            <div className="mt-2 rounded-lg border border-olive-200 bg-olive-50 px-3 py-2 dark:border-olive-500/20 dark:bg-olive-500/[0.06]">
              <p className="whitespace-pre-wrap text-xs leading-relaxed text-olive-900 dark:text-olive-100/80">
                {task.notes}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function IconBtn({ children, label, onClick, danger }: { children: React.ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={`rounded-lg p-1.5 transition-colors
        ${danger
          ? 'text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10'
          : 'text-slate-400 hover:bg-olive-100 hover:text-olive-700 dark:hover:bg-olive-500/15 dark:hover:text-olive-200'}`}
    >
      {children}
    </button>
  );
}
