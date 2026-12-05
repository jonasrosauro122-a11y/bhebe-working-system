import { useEffect, useState } from 'react';
import { X, Repeat, Trash2 } from 'lucide-react';
import type { Category, Priority, Recurrence, Task } from '../types';
import { PRIORITY_META, PRIORITY_ORDER, RECURRENCE_META } from '../types';
import { todayStr } from '../utils';
import type { NewTaskInput } from '../useTasks';

interface Props {
  open: boolean;
  categories: Category[];
  editing: Task | null;
  defaultCategory?: string;
  defaultDate?: string | null;
  onClose: () => void;
  onSave: (input: NewTaskInput, id?: string) => void;
  onDelete?: (id: string) => void;
}

const RECURRENCE_KEYS: Recurrence[] = ['none', 'daily', 'weekly', 'monthly'];

export function TaskFormModal({ open, categories, editing, defaultCategory, defaultDate, onClose, onSave, onDelete }: Props) {
  const [title, setTitle] = useState('');
  const [policyNumber, setPolicyNumber] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState<string>('');
  const [dueTime, setDueTime] = useState<string>('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [category, setCategory] = useState<string>('payment-due');
  const [recurrence, setRecurrence] = useState<Recurrence>('none');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setTitle(editing.title);
      setPolicyNumber(editing.policyNumber);
      setDescription(editing.description);
      setDueDate(editing.dueDate ?? '');
      setDueTime(editing.dueTime ?? '');
      setPriority(editing.priority);
      setCategory(editing.category);
      setRecurrence(editing.recurrence);
      setNotes(editing.notes ?? '');
    } else {
      setTitle(''); setPolicyNumber(''); setDescription(''); setDueDate(defaultDate ?? ''); setDueTime('');
      setPriority('medium'); setCategory(defaultCategory ?? 'payment-due'); setRecurrence('none'); setNotes('');
    }
  }, [open, editing, defaultCategory, defaultDate]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    onSave(
      {
        title: title.trim(),
        policyNumber: policyNumber.trim(),
        description: description.trim(),
        dueDate: dueDate || null,
        dueTime: dueTime || null,
        priority,
        category,
        recurrence,
        notes,
      },
      editing?.id,
    );
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
      <div className="absolute inset-0 bg-olive-950/50 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="form-title"
        className="relative z-10 w-full max-w-lg max-h-[92vh] overflow-y-auto card rounded-b-none sm:rounded-2xl p-5 sm:p-6 animate-slide-up"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 id="form-title" className="text-lg font-bold text-slate-900 dark:text-olive-50">
            {editing ? 'Edit task' : 'New task'}
          </h2>
          <button onClick={onClose} className="btn-ghost p-2" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label" htmlFor="t-title">Name Insured</label>
            <input
              id="t-title" autoFocus className="input" placeholder="Insured name"
              value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required
            />
          </div>

          <div>
            <label className="label" htmlFor="t-policy">Policy number</label>
            <input
              id="t-policy" className="input font-mono" placeholder="e.g. PA-1234567-01"
              value={policyNumber} onChange={(e) => setPolicyNumber(e.target.value)} maxLength={50}
            />
          </div>

          <div>
            <label className="label" htmlFor="t-desc">Description</label>
            <textarea
              id="t-desc" className="input min-h-[80px] resize-y" placeholder="Add details (optional)"
              value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="t-date">Due date</label>
              <input id="t-date" type="date" className="input" value={dueDate} min={todayStr()} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="t-time">Due time</label>
              <input id="t-time" type="time" className="input" value={dueTime} onChange={(e) => setDueTime(e.target.value)} />
            </div>
          </div>

          <div>
            <span className="label">Priority</span>
            <div className="grid grid-cols-3 gap-2">
              {PRIORITY_ORDER.map((p) => {
                const m = PRIORITY_META[p];
                const sel = priority === p;
                return (
                  <button
                    type="button" key={p} onClick={() => setPriority(p)}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all
                      ${sel
                        ? `${m.bg} ${m.text} border-transparent ring-2 ${m.ring}`
                        : 'border-olive-200/70 text-slate-500 hover:bg-olive-50 dark:border-olive-400/25 dark:text-olive-100/60 dark:hover:bg-olive-500/10'}`}
                  >
                    <span className={`h-2 w-2 rounded-full ${m.dot}`} /> {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="t-cat">Category</label>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => {
                const sel = category === c.id;
                return (
                  <button
                    type="button" key={c.id} onClick={() => setCategory(c.id)}
                    className={`chip px-3 py-1.5 transition-all ${sel
                      ? 'ring-2 ring-offset-1 ring-olive-400 dark:ring-offset-olive-950'
                      : 'opacity-70 hover:opacity-100'}`}
                    style={sel
                      ? { backgroundColor: c.color + '20', color: c.color }
                      : { backgroundColor: c.color + '14', color: c.color }}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} /> {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="label flex items-center gap-1.5"><Repeat className="h-3.5 w-3.5" /> Repeat</span>
            <div className="grid grid-cols-4 gap-2">
              {RECURRENCE_KEYS.map((r) => {
                const sel = recurrence === r;
                return (
                  <button
                    type="button" key={r} onClick={() => setRecurrence(r)}
                    className={`rounded-xl border px-2 py-2 text-xs font-medium transition-all
                      ${sel
                        ? 'bg-olive-50 text-olive-700 border-transparent ring-2 ring-olive-500/30 dark:bg-olive-500/10 dark:text-olive-300'
                        : 'border-olive-200/70 text-slate-500 hover:bg-olive-50 dark:border-olive-400/25 dark:text-olive-100/60 dark:hover:bg-olive-500/10'}`}
                  >
                    {RECURRENCE_META[r].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="t-notes">Notes</label>
            <textarea
              id="t-notes" className="input min-h-[80px] resize-y" placeholder="Add notes (optional)"
              value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000}
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-2">
            {editing && onDelete ? (
              <button type="button" onClick={() => { onDelete(editing.id); onClose(); }} className="btn-danger px-3 py-2 text-sm">
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            ) : <span />}
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="btn-ghost px-4 py-2 text-sm">Cancel</button>
              <button type="submit" className="btn-primary px-5 py-2 text-sm">{editing ? 'Save changes' : 'Add task'}</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
