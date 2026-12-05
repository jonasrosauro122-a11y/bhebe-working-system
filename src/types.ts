export type Priority = 'low' | 'medium' | 'high';

export type Recurrence = 'none' | 'daily' | 'weekly' | 'monthly';

export interface Task {
  id: string;
  title: string;
  policyNumber: string;
  description: string;
  dueDate: string | null;      // ISO date (yyyy-mm-dd) or null
  dueTime: string | null;      // HH:mm or null
  priority: Priority;
  category: string;
  recurrence: Recurrence;
  completed: boolean;
  completedAt: string | null;  // ISO timestamp
  createdAt: string;           // ISO timestamp
  updatedAt: string;           // ISO timestamp
  notified: boolean;           // whether a due notification fired for this cycle
  notes: string;               // free-form notes
}

export interface Category {
  id: string;
  name: string;
  color: string;
}

export type ViewMode = 'tasks' | 'claims' | 'reader';
export type TaskSubView = 'list' | 'calendar';
export type FilterStatus = 'all' | 'active' | 'completed';

export const PRIORITY_META: Record<Priority, { label: string; color: string; ring: string; bg: string; text: string; dot: string }> = {
  high:   { label: 'High',   color: '#e0479a', ring: 'ring-pink-500/30',    bg: 'bg-pink-500/10',    text: 'text-pink-600 dark:text-pink-400',    dot: 'bg-pink-500' },
  medium: { label: 'Medium', color: '#c2185b', ring: 'ring-pink-600/30',   bg: 'bg-pink-600/10',    text: 'text-pink-700 dark:text-pink-300',    dot: 'bg-pink-600' },
  low:    { label: 'Low',    color: '#8cc63f', ring: 'ring-lime-500/30',   bg: 'bg-lime-500/10',    text: 'text-lime-700 dark:text-lime-300',    dot: 'bg-lime-500' },
};

export const RECURRENCE_META: Record<Recurrence, { label: string; short: string }> = {
  none:    { label: 'None',    short: 'One-time' },
  daily:   { label: 'Daily',   short: 'Repeats daily' },
  weekly:  { label: 'Weekly',  short: 'Repeats weekly' },
  monthly: { label: 'Monthly', short: 'Repeats monthly' },
};

export const PRIORITY_ORDER: Priority[] = ['high', 'medium', 'low'];
