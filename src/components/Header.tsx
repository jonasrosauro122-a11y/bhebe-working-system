import { Menu, Moon, Sun, Plus, List, Calendar as CalIcon, Bell, BellOff, FileText, ScanLine } from 'lucide-react';
import type { ViewMode, TaskSubView } from '../types';
import type { NotifPermission } from '../useNotifications';

interface Props {
  view: ViewMode;
  onViewChange: (v: ViewMode) => void;
  taskSubView: TaskSubView;
  onTaskSubViewChange: (v: TaskSubView) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenSidebar: () => void;
  onNewTask: () => void;
  notifPermission: NotifPermission;
  onToggleNotifications: () => void;
}

export function Header({
  view, onViewChange, taskSubView, onTaskSubViewChange, theme, onToggleTheme, onOpenSidebar, onNewTask, notifPermission, onToggleNotifications,
}: Props) {
  return (
    <header className="sticky top-0 z-20 border-b border-olive-200/70 bg-white/80 backdrop-blur-md dark:border-olive-400/20 dark:bg-olive-950/80">
      <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
        <button onClick={onOpenSidebar} className="btn-ghost p-2 md:hidden" aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>

        {/* Primary tabs */}
        <div className="flex rounded-xl bg-olive-100/60 p-1 dark:bg-olive-500/15">
          <button
            onClick={() => onViewChange('tasks')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-all
              ${view === 'tasks' ? 'bg-white text-olive-700 shadow-sm dark:bg-olive-800 dark:text-olive-200' : 'text-slate-500 hover:text-olive-700 dark:text-olive-100/60 dark:hover:text-olive-200'}`}
          >
            <List className="h-4 w-4" /> <span className="hidden sm:inline">Tasks</span>
          </button>
          <button
            onClick={() => onViewChange('claims')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-all
              ${view === 'claims' ? 'bg-white text-olive-700 shadow-sm dark:bg-olive-800 dark:text-olive-200' : 'text-slate-500 hover:text-olive-700 dark:text-olive-100/60 dark:hover:text-olive-200'}`}
          >
            <FileText className="h-4 w-4" /> <span className="hidden sm:inline">Claims</span>
          </button>
          <button
            onClick={() => onViewChange('reader')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-all
              ${view === 'reader' ? 'bg-white text-olive-700 shadow-sm dark:bg-olive-800 dark:text-olive-200' : 'text-slate-500 hover:text-olive-700 dark:text-olive-100/60 dark:hover:text-olive-200'}`}
          >
            <ScanLine className="h-4 w-4" /> <span className="hidden sm:inline">Scan</span>
          </button>
        </div>

        {/* Tasks sub-view toggle (List / Calendar) */}
        {view === 'tasks' && (
          <div className="flex rounded-lg bg-olive-50 p-0.5 dark:bg-olive-500/10">
            <button
              onClick={() => onTaskSubViewChange('list')}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-all
                ${taskSubView === 'list' ? 'bg-white text-olive-700 shadow-sm dark:bg-olive-800 dark:text-olive-200' : 'text-slate-500 hover:text-olive-700 dark:text-olive-100/60 dark:hover:text-olive-200'}`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
            <button
              onClick={() => onTaskSubViewChange('calendar')}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-all
                ${taskSubView === 'calendar' ? 'bg-white text-olive-700 shadow-sm dark:bg-olive-800 dark:text-olive-200' : 'text-slate-500 hover:text-olive-700 dark:text-olive-100/60 dark:hover:text-olive-200'}`}
            >
              <CalIcon className="h-3.5 w-3.5" /> Calendar
            </button>
          </div>
        )}

        <div className="ml-auto flex items-center gap-2">
          {view === 'tasks' && (
            <button onClick={onNewTask} className="btn-primary px-3.5 py-2 text-sm">
              <Plus className="h-4 w-4" /> <span className="hidden sm:inline">New task</span>
            </button>
          )}
          <button
            onClick={onToggleNotifications}
            className={`btn-ghost p-2 ${notifPermission === 'granted' ? 'text-olive-600 dark:text-olive-400' : ''}`}
            aria-label={notifPermission === 'granted' ? 'Notifications on' : 'Enable notifications'}
            title={notifPermission === 'granted' ? 'Notifications enabled' : 'Enable due reminders'}
          >
            {notifPermission === 'granted' ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
          </button>
          <button onClick={onToggleTheme} className="btn-ghost p-2" aria-label="Toggle theme">
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>
      </div>
    </header>
  );
}
