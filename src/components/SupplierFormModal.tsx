import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { SupplierContact } from '../types/procurement';

interface SupplierFormModalProps {
  isOpen: boolean;
  initialSupplier?: SupplierContact | null;
  onClose: () => void;
  onSave: (data: {
    companyName: string;
    phone: string;
    notes?: string;
  }) => void;
}

export function SupplierFormModal({
  isOpen,
  initialSupplier,
  onClose,
  onSave,
}: SupplierFormModalProps) {
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialSupplier) {
      setCompanyName(initialSupplier.companyName || initialSupplier.contactName || '');
      setPhone(initialSupplier.phone || initialSupplier.mobile || '');
      setNotes(initialSupplier.notes || '');
    } else {
      setCompanyName('');
      setPhone('');
      setNotes('');
    }
  }, [isOpen, initialSupplier]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !phone.trim()) {
      setError('نام تامین‌کننده و شماره تماس الزامی است.');
      return;
    }
    onSave({
      companyName: companyName.trim(),
      phone: phone.trim(),
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-xs sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="supplier-modal-title"
        className="flex max-h-[92dvh] w-full flex-col rounded-t-3xl border border-slate-200 bg-white shadow-xl sm:max-h-[88vh] sm:max-w-md sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />

        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 sm:px-5 dark:border-slate-800">
          <h2 id="supplier-modal-title" className="text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
            {initialSupplier ? 'ویرایش تامین‌کننده' : 'افزودن تامین‌کننده'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="بستن پنجره"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="no-scrollbar flex-1 space-y-3.5 overflow-y-auto p-4 sm:p-5">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                نام تامین‌کننده (فرد یا شرکت) *
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="مثال: شبکه پردازش آتیه یا آقای کریمی"
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                شماره تماس (ثابت یا همراه) *
              </label>
              <input
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09123456789 یا 021-88764320"
                dir="ltr"
                className="tabular-nums min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-left text-sm text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                توضیحات (اختیاری)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="شرایط پرداخت، گارانتی یا نکات مهم..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="pb-safe flex items-center justify-end gap-2.5 border-t border-slate-200 bg-white px-4 py-3 sm:px-5 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-slate-300 px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="min-h-[42px] flex-1 rounded-xl bg-teal-700 px-5 text-sm font-medium text-white transition-colors hover:bg-teal-800 active:scale-[0.99] sm:flex-none whitespace-nowrap shrink-0 dark:bg-teal-600 dark:hover:bg-teal-700"
            >
              {initialSupplier ? 'ذخیره تغییرات' : 'ثبت تامین‌کننده'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
