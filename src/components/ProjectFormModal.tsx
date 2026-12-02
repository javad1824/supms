import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  CurrencyUnit,
  PROJECT_STATUS_LABELS,
  Project,
  ProjectPriority,
  ProjectStatus,
} from '../types/procurement';

interface ProjectFormModalProps {
  isOpen: boolean;
  initialProject?: Project | null;
  defaultCurrency?: string;
  onClose: () => void;
  onSave: (data: {
    code: string;
    title: string;
    requesterDepartment: string;
    requesterPerson: string;
    itemSpecs: string;
    quantityLabel: string;
    estimatedBudget?: number;
    currency: string;
    status: ProjectStatus;
    priority: ProjectPriority;
    deadlineDate?: string;
  }) => void;
}

export function ProjectFormModal({
  isOpen,
  initialProject,
  defaultCurrency = CurrencyUnit.TOMAN,
  onClose,
  onSave,
}: ProjectFormModalProps) {
  const [title, setTitle] = useState('');
  const [quantityLabel, setQuantityLabel] = useState('');
  const [status, setStatus] = useState<ProjectStatus>(ProjectStatus.ACTIVE);
  const [itemSpecs, setItemSpecs] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialProject) {
      setTitle(initialProject.title);
      setQuantityLabel(initialProject.quantityLabel);
      setStatus(initialProject.status);
      setItemSpecs(initialProject.itemSpecs);
    } else {
      setTitle('');
      setQuantityLabel('');
      setStatus(ProjectStatus.ACTIVE);
      setItemSpecs('');
    }
  }, [isOpen, initialProject]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('لطفاً عنوان پروژه را وارد کنید.');
      return;
    }
    const autoCode =
      initialProject?.code || `PRJ-1405-${String(Math.floor(100 + Math.random() * 899))}`;
    onSave({
      code: autoCode,
      title: title.trim(),
      requesterDepartment: initialProject?.requesterDepartment || 'داخلی',
      requesterPerson: initialProject?.requesterPerson || '—',
      itemSpecs: itemSpecs.trim(),
      quantityLabel: quantityLabel.trim() || 'طبق درخواست',
      estimatedBudget: initialProject?.estimatedBudget,
      currency: initialProject?.currency || defaultCurrency,
      status,
      priority: initialProject?.priority || ProjectPriority.NORMAL,
      deadlineDate: initialProject?.deadlineDate,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-xs sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-modal-title"
        className="flex max-h-[92dvh] w-full flex-col rounded-t-3xl border border-slate-200 bg-white shadow-xl sm:max-h-[88vh] sm:max-w-lg sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />

        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 sm:px-6 dark:border-slate-800">
          <h2 id="project-modal-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {initialProject ? 'ویرایش مشخصات پروژه' : 'تعریف پروژه خرید جدید'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="بستن پنجره"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="no-scrollbar flex-1 overflow-y-auto p-5 sm:p-6">
            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  عنوان پروژه یا درخواست خرید *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: خرید سرور و تجهیزات شبکه اتاق سرور"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    مقدار / تعداد مورد نیاز
                  </label>
                  <input
                    type="text"
                    value={quantityLabel}
                    onChange={(e) => setQuantityLabel(e.target.value)}
                    placeholder="مثال: ۱۲ عدد یا ۵۰۰ کیلوگرم"
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    وضعیت پروژه
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {Object.values(ProjectStatus).map((st) => (
                      <option key={st} value={st}>
                        {PROJECT_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  شرح فنی کالا و توضیحات پروژه
                </label>
                <textarea
                  rows={3}
                  value={itemSpecs}
                  onChange={(e) => setItemSpecs(e.target.value)}
                  placeholder="جزئیات فنی کالا، برند مدنظر یا نکات مهم استعلام..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div className="pb-safe flex items-center justify-end gap-3 border-t border-slate-200 bg-white px-5 py-3.5 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-300 px-5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="min-h-[44px] flex-1 rounded-xl bg-teal-700 px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 active:scale-[0.99] sm:flex-none whitespace-nowrap shrink-0 dark:bg-teal-600 dark:hover:bg-teal-700"
            >
              {initialProject ? 'ذخیره تغییرات' : 'ایجاد پروژه'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
