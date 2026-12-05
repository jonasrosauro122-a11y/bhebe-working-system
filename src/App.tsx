import { useCallback, useMemo, useState } from 'react';
import { ClipboardCopy, Check } from 'lucide-react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { StatsBar } from './components/StatsBar';
import { SearchBar } from './components/SearchBar';
import { TaskList } from './components/TaskList';
import { CalendarView } from './components/CalendarView';
import { ClaimsView } from './components/ClaimsView';
import { ReaderView } from './components/ReaderView';
import { TaskFormModal } from './components/TaskFormModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { useTheme } from './useTheme';
import { useTasks, type NewTaskInput } from './useTasks';
import { useNotifications } from './useNotifications';
import type { FilterStatus, Task, ViewMode, TaskSubView } from './types';
import { todayStr } from './utils';

export default function App() {
  const [theme, toggleTheme] = useTheme();
  const { supported: notifSupported, permission: notifPermission, requestPermission: requestNotif } = useNotifications();
  const {
    tasks, categories, addTask, updateTask, toggleComplete, deleteTask, addCategory, deleteCategory, stats,
  } = useTasks();

  const [view, setView] = useState<ViewMode>('tasks');
  const [taskSubView, setTaskSubView] = useState<TaskSubView>('list');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [search, setSearch] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [defaultDate, setDefaultDate] = useState<string | null>(null);

  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [confirmCat, setConfirmCat] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');

  const openNew = useCallback(() => { setEditing(null); setDefaultDate(null); setFormOpen(true); }, []);
  const openEdit = useCallback((t: Task) => { setEditing(t); setFormOpen(true); }, []);

  const handleSave = useCallback((input: NewTaskInput, id?: string) => {
    if (id) updateTask(id, input);
    else addTask(input);
  }, [addTask, updateTask]);

  const handleToggleNotif = useCallback(() => {
    if (notifPermission !== 'granted') requestNotif();
  }, [notifPermission, requestNotif]);

  const handleCopyDueTasks = useCallback(async () => {
    const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
    const today = todayStr();
    const dueTasks = tasks
      .filter((task) => {
        if (!task.dueDate) return false;
        if (task.dueDate === today) return true;
        return task.dueDate < today && !task.completed;
      })
      .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
    const rows = [
      ['Task', 'Policy Number', 'Details', 'Category', 'Due Date'],
      ...dueTasks.map((task) => [task.title, task.policyNumber, task.description || task.notes, categoryNames.get(task.category) ?? task.category, task.dueDate ?? '']),
    ];
    const spreadsheetText = rows.map((row) => row.map((cell) => cell.replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n');

    try {
      await navigator.clipboard.writeText(spreadsheetText);
      setCopyStatus('copied');
      window.setTimeout(() => setCopyStatus('idle'), 1800);
    } catch {
      setCopyStatus('error');
      window.setTimeout(() => setCopyStatus('idle'), 2400);
    }
  }, [categories, tasks]);

  // Category counts (active only)
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of tasks) if (!t.completed) counts[t.category] = (counts[t.category] ?? 0) + 1;
    return counts;
  }, [tasks]);

  // Filtered + searched tasks
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (activeCategory && t.category !== activeCategory) return false;
      if (statusFilter === 'active' && t.completed) return false;
      if (statusFilter === 'completed' && !t.completed) return false;
      if (q) {
        const hay = `${t.title} ${t.policyNumber} ${t.description} ${t.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, activeCategory, statusFilter, search]);

  const confirmTask = confirmId ? tasks.find((t) => t.id === confirmId) : null;

  return (
    <div className="relative flex min-h-screen">
      <Sidebar
        categories={categories}
        active={activeCategory}
        counts={categoryCounts}
        totalActive={stats.active}
        onSelect={(id) => { setActiveCategory(id); setSidebarOpen(false); }}
        onAdd={addCategory}
        onDelete={(id) => setConfirmCat(id)}
        mobileOpen={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          view={view}
          onViewChange={setView}
          taskSubView={taskSubView}
          onTaskSubViewChange={setTaskSubView}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenSidebar={() => setSidebarOpen(true)}
          onNewTask={openNew}
          notifPermission={notifPermission}
          onToggleNotifications={handleToggleNotif}
        />

        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {view === 'tasks' && (
            <div className="mb-6 space-y-4">
              <StatsBar stats={stats} />

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <SearchBar value={search} onChange={setSearch} />
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex rounded-xl bg-olive-100/70 p-1 dark:bg-olive-500/15">
                  {(['all', 'active', 'completed'] as FilterStatus[]).map((s) => (
                    <button
                      key={s}
                      onClick={() => setStatusFilter(s)}
                      className={`rounded-lg px-3 py-1.5 text-sm font-medium capitalize transition-all
                        ${statusFilter === s ? 'bg-white text-olive-700 shadow-sm dark:bg-olive-800 dark:text-olive-200' : 'text-slate-600 hover:text-olive-700 dark:text-olive-100/60 dark:hover:text-olive-200'}`}
                    >
                      {s}
                    </button>
                  ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyDueTasks}
                    className="btn-ghost inline-flex items-center gap-2 px-3 py-2 text-sm"
                    title="Copy tasks due today or overdue for Excel"
                  >
                    {copyStatus === 'copied' ? <Check className="h-4 w-4" /> : <ClipboardCopy className="h-4 w-4" />}
                    {copyStatus === 'copied' ? 'Copied' : copyStatus === 'error' ? 'Copy failed' : 'Copy for Excel'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {view === 'tasks' && taskSubView === 'list' ? (
            <TaskList
              tasks={filtered}
              categories={categories}
              onToggle={toggleComplete}
              onEdit={openEdit}
              onDelete={(id) => setConfirmId(id)}
              search={search}
              onClearSearch={() => setSearch('')}
            />
          ) : view === 'tasks' && taskSubView === 'calendar' ? (
            <CalendarView
              tasks={filtered}
              onSelectDate={(ds) => { setDefaultDate(ds); setEditing(null); setFormOpen(true); }}
              onAddOnDate={(ds) => { setDefaultDate(ds); setEditing(null); setFormOpen(true); }}
            />
          ) : view === 'claims' ? (
            <ClaimsView />
          ) : (
            <ReaderView />
          )}
        </main>

        {!notifSupported && (
          <p className="px-4 pb-4 text-center text-xs text-slate-400">
            Browser notifications aren't supported in this browser.
          </p>
        )}
      </div>

      <TaskFormModal
        open={formOpen}
        categories={categories}
        editing={editing}
        defaultCategory={activeCategory ?? undefined}
        defaultDate={defaultDate}
        onClose={() => setFormOpen(false)}
        onSave={handleSave}
        onDelete={(id) => setConfirmId(id)}
      />

      <ConfirmDialog
        open={confirmId !== null}
        title="Delete this task?"
        message={confirmTask ? `"${confirmTask.title}" will be permanently removed.` : 'This task will be permanently removed.'}
        confirmLabel="Delete"
        onConfirm={() => { if (confirmId) deleteTask(confirmId); setConfirmId(null); }}
        onCancel={() => setConfirmId(null)}
      />

      <ConfirmDialog
        open={confirmCat !== null}
        title="Delete category?"
        message="Tasks in this category will remain but become uncategorized. Continue?"
        confirmLabel="Delete"
        onConfirm={() => { if (confirmCat) { deleteCategory(confirmCat); if (activeCategory === confirmCat) setActiveCategory(null); } setConfirmCat(null); }}
        onCancel={() => setConfirmCat(null)}
      />
    </div>
  );
}
