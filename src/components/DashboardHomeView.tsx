import { useMemo } from 'react';
import { ArrowUpLeft, CalendarClock, MessageSquare, Phone } from 'lucide-react';
import { Project, ProjectStatus, SupplierContact, SupplierStatus } from '../types/procurement';
import { formatCurrency, getRelativeFollowUpLabel, toPersianDigits } from '../utils/jalali';
import { SupplierStatusText } from './StatusIndicator';

interface DashboardHomeViewProps {
  projects: Project[];
  onOpenProjectsList: () => void;
  onOpenProject: (projectId: string, supplierId?: string) => void;
}

interface AgendaItem {
  project: Project;
  supplier: SupplierContact;
  followUp: ReturnType<typeof getRelativeFollowUpLabel>;
}

export function DashboardHomeView({
  projects,
  onOpenProjectsList,
  onOpenProject,
}: DashboardHomeViewProps) {

  const metrics = useMemo(() => {
    const totalProjects = projects.length;
    const totalSuppliers = projects.reduce((sum, p) => sum + p.suppliers.length, 0);
    return { totalProjects, totalSuppliers };
  }, [projects]);

  const agendaItems = useMemo(() => {
    const items: AgendaItem[] = [];
    projects.forEach((project) => {
      if (project.status === ProjectStatus.COMPLETED) {
        return;
      }
      project.suppliers.forEach((supplier) => {
        if (
          supplier.status === SupplierStatus.APPROVED ||
          supplier.status === SupplierStatus.REJECTED
        ) {
          return;
        }
        const followUp = getRelativeFollowUpLabel(supplier.nextFollowUpDate);
        items.push({ project, supplier, followUp });
      });
    });

    // Sort all follow-ups chronologically by date (earliest first, unscheduled last)
    items.sort((a, b) => {
      const da = a.supplier.nextFollowUpDate || '9999-12-31';
      const db = b.supplier.nextFollowUpDate || '9999-12-31';
      return da.localeCompare(db);
    });

    return items;
  }, [projects]);

  return (
    <div className="space-y-6">
      {/* Desktop Header */}
      <div className="hidden items-center justify-between border-b border-slate-200 pb-4 lg:flex dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            داشبورد وضعیت و پیگیری‌ها
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            نمای کلی پروژه‌های خرید داخلی و برنامه پیگیری‌های تلفنی به ترتیب تاریخ
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenProjectsList}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <span>مشاهده همه پروژه‌ها</span>
          <ArrowUpLeft className="h-4 w-4" />
        </button>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={onOpenProjectsList}
          className="rounded-2xl border border-slate-200 bg-white p-4 text-start transition-colors hover:border-teal-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400">تعداد کل پروژه‌ها</div>
          <div className="tabular-nums mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
            {toPersianDigits(metrics.totalProjects)}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">پروژه ثبت‌شده</div>
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">تعداد تامین‌کنندگان</div>
          <div className="tabular-nums mt-2 text-2xl font-bold text-teal-700 dark:text-teal-400">
            {toPersianDigits(metrics.totalSuppliers)}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">در کل پروژه‌ها</div>
        </div>
      </div>

      {/* Chronological Follow-ups List */}
      <div className="space-y-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            لیست پیگیری‌ها به ترتیب تاریخ
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            تمامی تامین‌کنندگان فعال مرتب‌شده بر اساس نزدیک‌ترین موعد تماس
          </p>
        </div>

        {agendaItems.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
            <CalendarClock className="mx-auto h-9 w-9 text-slate-400 dark:text-slate-600" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
              پیگیری فعالی در پروژه‌ها وجود ندارد
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              با افزودن تامین‌کنندگان به پروژه‌های فعال، برنامه تماس‌های شما اینجا مرتب می‌شود.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {agendaItems.map(({ project, supplier, followUp }) => (
              <div
                key={supplier.id}
                className="flex flex-col justify-between gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
              >
                {/* Header: Supplier & Status */}
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenProject(project.id, supplier.id)}
                    className="min-w-0 text-start"
                  >
                    <h3 className="truncate text-sm font-bold text-slate-900 transition-colors hover:text-teal-700 sm:text-base dark:text-slate-100 dark:hover:text-teal-400">
                      {supplier.companyName}
                    </h3>
                  </button>
                  <SupplierStatusText status={supplier.status} />
                </div>

                {/* Structured Project, Follow-up & Price Block */}
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50/80 p-3 text-xs dark:bg-slate-950/50">
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-400 dark:text-slate-500">پروژه</div>
                    <button
                      type="button"
                      onClick={() => onOpenProject(project.id, supplier.id)}
                      className="mt-0.5 block w-full truncate text-start font-medium text-slate-800 transition-colors hover:text-teal-700 dark:text-slate-200 dark:hover:text-teal-400"
                    >
                      {project.title}
                    </button>
                  </div>

                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-400 dark:text-slate-500">
                      موعد پیگیری
                    </div>
                    <div
                      className={`tabular-nums mt-0.5 truncate font-semibold ${
                        followUp.state === 'overdue'
                          ? 'text-rose-600 dark:text-rose-400'
                          : followUp.state === 'today'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {followUp.label}
                    </div>
                  </div>

                  {supplier.quotedPrice && (
                    <div className="col-span-2 flex items-center justify-between border-t border-slate-200/70 pt-2 dark:border-slate-800">
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">
                        قیمت پیشنهادی
                      </span>
                      <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                        {formatCurrency(supplier.quotedPrice, supplier.currency)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="flex items-center gap-2">
                  <a
                    href={`tel:${supplier.phone}`}
                    aria-label="تماس"
                    title="تماس"
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-teal-600 transition-colors hover:border-teal-300 hover:bg-teal-50/50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-950 dark:text-teal-400 dark:hover:border-teal-700"
                  >
                    <Phone className="h-4 w-4 shrink-0" />
                  </a>
                  <a
                    href={`sms:${supplier.phone}`}
                    aria-label="پیامک"
                    title="پیامک"
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-slate-600"
                  >
                    <MessageSquare className="h-4 w-4 shrink-0" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
