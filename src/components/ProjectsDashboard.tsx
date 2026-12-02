import { FolderOpen, Plus } from 'lucide-react';
import { Project } from '../types/procurement';
import { toPersianDigits } from '../utils/jalali';

interface ProjectsDashboardProps {
  projects: Project[];
  onOpenProject: (projectId: string) => void;
  onAddProject: () => void;
}

export function ProjectsDashboard({
  projects,
  onOpenProject,
  onAddProject,
}: ProjectsDashboardProps) {
  return (
    <div className="space-y-5">
      {/* Desktop Header */}
      <div className="hidden items-center justify-between border-b border-slate-200 pb-4 lg:flex dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            لیست پروژه‌ها
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            برای مشاهده جزئیات، مدیریت تامین‌کنندگان و ثبت تماس روی هر پروژه کلیک کنید
          </p>
        </div>
      </div>

      {/* Empty State or Clean Project Cards */}
      {projects.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center dark:border-slate-800 dark:bg-slate-900">
          <FolderOpen className="mx-auto h-10 w-10 text-slate-400 dark:text-slate-600" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            هنوز پروژه‌ای تعریف نشده است
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            از دکمه مثبت (+) پایین صفحه برای افزودن اولین پروژه استفاده کنید.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {projects.map((project) => (
            <button
              key={project.id}
              type="button"
              onClick={() => onOpenProject(project.id)}
              className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-start transition-colors hover:border-teal-300 active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700"
            >
              <h3 className="truncate text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
                {project.title}
              </h3>

              <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="tabular-nums">
                  {toPersianDigits(project.suppliers.length)} تامین‌کننده
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Floating Add Project Button (+) */}
      <button
        type="button"
        onClick={onAddProject}
        aria-label="افزودن پروژه جدید"
        title="افزودن پروژه جدید"
        className="fixed bottom-20 left-4 z-30 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-700 text-white shadow-lg shadow-teal-900/20 transition-transform hover:bg-teal-800 active:scale-95 lg:bottom-8 lg:left-8 dark:bg-teal-600 dark:hover:bg-teal-700"
      >
        <Plus className="h-6 w-6" />
      </button>
    </div>
  );
}
