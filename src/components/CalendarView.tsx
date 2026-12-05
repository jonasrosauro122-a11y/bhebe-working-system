import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import type { Task } from '../types';
import { calendarGrid, cstNow, MONTHS, todayStr, toDateStr, WEEKDAYS } from '../utils';

interface Props {
  tasks: Task[];
  onSelectDate: (dateStr: string) => void;
  onAddOnDate: (dateStr: string) => void;
}

export function CalendarView({ tasks, onSelectDate, onAddOnDate }: Props) {
  const now = cstNow();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());

  const grid = useMemo(() => calendarGrid(year, month), [year, month]);
  const today = todayStr();

  // Map dateStr -> tasks due that day
  const byDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) {
      if (!t.dueDate) continue;
      const arr = map.get(t.dueDate) ?? [];
      arr.push(t);
      map.set(t.dueDate, arr);
    }
    return map;
  }, [tasks]);

  function prevMonth() {
    if (month === 0) { setMonth(11); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
  }
  function nextMonth() {
    if (month === 11) { setMonth(0); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  }
  function goToday() {
    const t = cstNow();
    setYear(t.getFullYear()); setMonth(t.getMonth());
  }

  return (
    <div className="card p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900 dark:text-olive-50">
          {MONTHS[month]} <span className="font-normal text-slate-400">{year}</span>
        </h2>
        <div className="flex items-center gap-1">
          <button onClick={goToday} className="btn-ghost px-3 py-1.5 text-xs mr-1">Today</button>
          <button onClick={prevMonth} aria-label="Previous month" className="btn-ghost p-2"><ChevronLeft className="h-4 w-4" /></button>
          <button onClick={nextMonth} aria-label="Next month" className="btn-ghost p-2"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAYS.map((d) => (
          <div key={d} className="py-1 text-center text-xs font-semibold uppercase tracking-wide text-slate-400">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {grid.map((d, i) => {
          const ds = toDateStr(d);
          const inMonth = d.getMonth() === month;
          const isToday = ds === today;
          const dayTasks = byDate.get(ds) ?? [];
          const hasOverdue = dayTasks.some((t) => !t.completed && t.dueDate === ds && isOverdueDay(ds));
          return (
            <button
              key={i}
              onClick={() => onSelectDate(ds)}
              className={`group relative aspect-square sm:aspect-[4/3] rounded-lg p-1.5 text-left transition-all
                ${inMonth ? 'bg-olive-50 hover:bg-olive-100 dark:bg-olive-500/[0.06] dark:hover:bg-olive-500/10' : 'bg-transparent text-slate-300 dark:text-slate-700'}
                ${isToday ? 'ring-2 ring-olive-500' : ''}`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-xs font-semibold ${isToday ? 'text-olive-600 dark:text-olive-400' : inMonth ? 'text-slate-700 dark:text-olive-100/80' : 'text-slate-300 dark:text-slate-700'}`}>
                  {d.getDate()}
                </span>
                <span
                  onClick={(e) => { e.stopPropagation(); onAddOnDate(ds); }}
                  className="hidden rounded p-0.5 text-slate-400 hover:text-olive-600 group-hover:block dark:hover:text-olive-400"
                  aria-label={`Add task on ${ds}`}
                >
                  <Plus className="h-3 w-3" />
                </span>
              </div>
              {dayTasks.length > 0 && (
                <div className="mt-1 hidden sm:flex flex-col gap-0.5 overflow-hidden">
                  {dayTasks.slice(0, 2).map((t) => (
                    <span
                      key={t.id}
                      className={`truncate rounded px-1 py-0.5 text-[10px] font-medium
                        ${t.completed ? 'bg-slate-200/60 text-slate-400 line-through dark:bg-olive-500/20'
                          : hasOverdue ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                          : 'bg-olive-500/15 text-olive-600 dark:text-olive-400'}`}
                    >
                      {t.title}
                    </span>
                  ))}
                  {dayTasks.length > 2 && (
                    <span className="px-1 text-[10px] text-slate-400">+{dayTasks.length - 2} more</span>
                  )}
                </div>
              )}
              {dayTasks.length > 0 && (
                <span className={`sm:hidden absolute bottom-1 left-1.5 h-1.5 w-1.5 rounded-full ${hasOverdue ? 'bg-red-500' : 'bg-olive-500'}`} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function isOverdueDay(ds: string): boolean {
  const today = toDateStr(new Date());
  return ds < today;
}
