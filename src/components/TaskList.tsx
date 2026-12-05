import { useMemo } from 'react';
import { Inbox } from 'lucide-react';
import type { Category, Task } from '../types';
import { cstNow } from '../utils';
import { TaskCard } from './TaskCard';

interface Props {
  tasks: Task[];
  categories: Category[];
  onToggle: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  search: string;
  onClearSearch: () => void;
}

export function TaskList({ tasks, categories, onToggle, onEdit, onDelete, search, onClearSearch }: Props) {
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const groups = useMemo(() => {
    const overdue: Task[] = [];
    const today: Task[] = [];
    const upcoming: Task[] = [];
    const someday: Task[] = [];
    const noDate: Task[] = [];

    const todayDs = todayString();
    const startOfWeek = startOfWeekString();

    for (const t of tasks) {
      if (!t.dueDate) { noDate.push(t); continue; }
      if (t.dueDate < todayDs && !t.completed) overdue.push(t);
      else if (t.dueDate === todayDs) today.push(t);
      else if (t.dueDate < startOfWeek && t.completed) { /* completed past — skip from active groups */ }
      else if (t.dueDate < startOfWeek) overdue.push(t);
      else if (t.dueDate <= endOfWeekString()) upcoming.push(t);
      else someday.push(t);
    }

    const sortFn = (a: Task, b: Task) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      const pri = { high: 0, medium: 1, low: 2 };
      if (a.priority !== b.priority) return pri[a.priority] - pri[b.priority];
      const ad = a.dueDate ?? '9999';
      const bd = b.dueDate ?? '9999';
      if (ad !== bd) return ad < bd ? -1 : 1;
      return a.createdAt < b.createdAt ? -1 : 1;
    };

    return [
      { title: 'Overdue', tasks: overdue.sort(sortFn) },
      { title: 'Today', tasks: today.sort(sortFn) },
      { title: 'This week', tasks: upcoming.sort(sortFn) },
      { title: 'Later', tasks: someday.sort(sortFn) },
      { title: 'No date', tasks: noDate.sort(sortFn) },
    ].filter((g) => g.tasks.length > 0);
  }, [tasks]);

  if (tasks.length === 0) {
    return (
      <div className="card flex flex-col items-center justify-center py-16 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-olive-100/70 text-olive-400 dark:bg-olive-500/15 dark:text-olive-300/60">
          <Inbox className="h-7 w-7" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-slate-700 dark:text-olive-100/80">
          {search ? 'No tasks match your search' : 'No tasks yet'}
        </h3>
        <p className="mt-1 text-sm text-olive-600/60 dark:text-olive-200/40">
          {search ? 'Try a different keyword' : 'Click "New task" to get started.'}
        </p>
        {search && (
          <button onClick={onClearSearch} className="btn-ghost mt-4 px-4 py-2 text-sm">Clear search</button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <section key={g.title}>
          <h2 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-olive-600/60 dark:text-olive-200/40">
            {g.title}
            <span className="rounded-full bg-olive-100/70 px-2 py-0.5 text-olive-700 dark:bg-olive-500/15 dark:text-olive-200/60">{g.tasks.length}</span>
          </h2>
          <div className="space-y-2">
            {g.tasks.map((t) => (
              <TaskCard
                key={t.id}
                task={t}
                category={catMap.get(t.category)}
                onToggle={onToggle}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function todayString(): string {
  const d = cstNow(); d.setHours(0, 0, 0, 0);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function startOfWeekString(): string {
  const d = cstNow(); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function endOfWeekString(): string {
  const d = cstNow(); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay() + 6);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
