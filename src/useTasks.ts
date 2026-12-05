import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { Category, Recurrence, Task } from './types';
import { useLocalStorage } from './useLocalStorage';
import { advanceRecurrence, dueDateTime, isOverdue, todayStr } from './utils';
import { useNotifications } from './useNotifications';

function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export interface NewTaskInput {
  title: string;
  policyNumber: string;
  description: string;
  dueDate: string | null;
  dueTime: string | null;
  priority: Task['priority'];
  category: string;
  recurrence: Recurrence;
  notes: string;
}

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'payment-due', name: 'Payment Due', color: '#e0479a' },
  { id: 'carrier-requests', name: 'Carrier Requests', color: '#568203' },
  { id: 'insured-requests', name: 'Insured Requests', color: '#8cc63f' },
  { id: 'check-status', name: 'Check Status', color: '#c2185b' },
];

export function useTasks() {
  const [tasks, setTasks] = useLocalStorage<Task[]>('taskflow.tasks', []);
  const [categories, setCategories] = useLocalStorage<Category[]>('taskflow.categories', DEFAULT_CATEGORIES);
  const { notify } = useNotifications();
  const notifiedRef = useRef<Set<string>>(new Set());

  // One-time migration: if the stored categories are the old generic defaults,
  // replace them with the insurance categories.
  useEffect(() => {
    setCategories((prev) => {
      if (!prev || prev.length === 0) return DEFAULT_CATEGORIES;
      const oldIds = ['work', 'personal', 'health', 'learning', 'errands'];
      const hasOld = prev.some((c) => oldIds.includes(c.id));
      const hasNew = prev.some((c) => c.id === 'payment-due');
      if (hasOld && !hasNew) return DEFAULT_CATEGORIES;
      return prev;
    });
  }, [setCategories]);

  // Re-point any tasks still tagged with an old category id to a valid new one,
  // and normalize the notes field for tasks saved before notes existed.
  useEffect(() => {
    setTasks((prev) => {
      const validIds = new Set(DEFAULT_CATEGORIES.map((c) => c.id));
      if (!prev.some((t) => (t.category && !validIds.has(t.category)) || t.notes === undefined)) return prev;
      const remap: Record<string, string> = {
        work: 'carrier-requests',
        personal: 'insured-requests',
        health: 'check-status',
        learning: 'insured-requests',
        errands: 'check-status',
      };
      return prev.map((t) =>
        t.notes === undefined
          ? { ...t, notes: '', category: (t.category && !validIds.has(t.category) && remap[t.category]) ? remap[t.category] : t.category }
          : (t.category && !validIds.has(t.category) && remap[t.category])
            ? { ...t, category: remap[t.category] }
            : t,
      );
    });
  }, [setTasks]);

  const addTask = useCallback((input: NewTaskInput) => {
    const task: Task = {
      id: uid(),
      title: input.title.trim(),
      policyNumber: input.policyNumber.trim(),
      description: input.description.trim(),
      dueDate: input.dueDate,
      dueTime: input.dueTime,
      priority: input.priority,
      category: input.category || 'payment-due',
      recurrence: input.recurrence,
      notes: input.notes.trim(),
      completed: false,
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      notified: false,
    };
    setTasks((prev) => [task, ...prev]);
    return task;
  }, [setTasks]);

  const updateTask = useCallback((id: string, patch: Partial<Task>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t)));
  }, [setTasks]);

  const toggleComplete = useCallback((id: string) => {
    setTasks((prev) => prev.map((t) => {
      if (t.id !== id) return t;
      const completed = !t.completed;
      const patch: Partial<Task> = {
        completed,
        completedAt: completed ? new Date().toISOString() : null,
      };
      if (completed && t.recurrence !== 'none' && t.dueDate) {
        // Schedule the next occurrence instead of marking complete in place.
        const nextDate = advanceRecurrence(t.dueDate, t.recurrence);
        return {
          ...t,
          completed: false,
          completedAt: null,
          dueDate: nextDate,
          notified: false,
          updatedAt: new Date().toISOString(),
        };
      }
      return { ...t, ...patch };
    }));
  }, [setTasks]);

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, [setTasks]);

  const addCategory = useCallback((name: string, color: string) => {
    const id = name.toLowerCase().replace(/\s+/g, '-').slice(0, 24) || uid();
    setCategories((prev) => [...prev, { id, name: name.trim(), color }]);
    return id;
  }, [setCategories]);

  const deleteCategory = useCallback((id: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== id));
  }, [setCategories]);

  // Due-notification watcher. Fires a browser notification when a task reaches its due time.
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now(); // UTC ms — dueDateTime returns CST-aware Date
      setTasks((prev) => prev.map((t) => {
        if (t.completed || !t.dueDate) return t;
        const due = dueDateTime(t.dueDate, t.dueTime);
        if (!due) return t;
        const dueTs = due.getTime();
        // Notify in the minute the task becomes due, within a 2.5-minute window.
        if (dueTs <= now && now - dueTs < 150000 && !t.notified) {
          const key = `${t.id}-${t.dueDate}-${t.dueTime ?? ''}`;
          if (!notifiedRef.current.has(key)) {
            notifiedRef.current.add(key);
            notify('Task due now', `${t.title}${t.dueTime ? ' — ' + t.dueTime : ''}`);
          }
          return { ...t, notified: true };
        }
        return t;
      }));
    }, 20000);
    return () => clearInterval(interval);
  }, [setTasks, notify]);

  // Derived stats
  const stats = useMemo(() => {
    let total = tasks.length;
    let completed = 0;
    let overdue = 0;
    let dueToday = 0;
    const todayDs = todayStr();
    for (const t of tasks) {
      if (t.completed) completed++;
      else {
        if (isOverdue(t.dueDate, t.dueTime, false)) overdue++;
        if (t.dueDate === todayDs) dueToday++;
      }
    }
    return { total, completed, overdue, dueToday, active: total - completed };
  }, [tasks]);

  return {
    tasks, categories,
    addTask, updateTask, toggleComplete, deleteTask,
    addCategory, deleteCategory,
    stats,
  };
}
