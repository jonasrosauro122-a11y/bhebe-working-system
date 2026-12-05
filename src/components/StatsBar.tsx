import { CheckCircle2, Clock, AlertTriangle, CalendarClock } from 'lucide-react';

interface Stats {
  total: number;
  completed: number;
  overdue: number;
  dueToday: number;
  active: number;
}

export function StatsBar({ stats }: { stats: Stats }) {
  const items = [
    { label: 'Active', value: stats.active, icon: Clock, color: 'text-olive-600 dark:text-olive-400', bg: 'bg-olive-500/10', ring: 'ring-olive-500/20' },
    { label: 'Due today', value: stats.dueToday, icon: CalendarClock, color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-500/10', ring: 'ring-orange-500/20' },
    { label: 'Overdue', value: stats.overdue, icon: AlertTriangle, color: 'text-red-600 dark:text-red-400', bg: 'bg-red-500/10', ring: 'ring-red-500/20' },
    { label: 'Completed', value: stats.completed, icon: CheckCircle2, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/10', ring: 'ring-emerald-500/20' },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((it) => (
        <div key={it.label} className={`card flex items-center gap-3 p-4 ring-1 ${it.ring}`}>
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${it.bg} ${it.color}`}>
            <it.icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-2xl font-bold tabular-nums text-slate-900 dark:text-olive-50 leading-none">{it.value}</div>
            <div className="mt-1 text-xs font-medium text-slate-500 dark:text-olive-100/60 truncate">{it.label}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
