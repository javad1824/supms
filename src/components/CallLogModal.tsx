import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  CALL_OUTCOME_LABELS,
  CallOutcome,
  SupplierContact,
  SupplierStatus,
} from '../types/procurement';
import {
  addDaysISO,
  getNowTimeString,
  getTodayISO,
} from '../utils/jalali';
import { JalaliDateInput } from './JalaliDateInput';

interface CallLogModalProps {
  isOpen: boolean;
  suppliers: SupplierContact[];
  preselectedSupplierId?: string;
  onClose: () => void;
  onSave: (data: {
    supplierId: string;
    callDate: string;
    callTime: string;
    outcome: CallOutcome;
    durationMinutes?: number;
    summary: string;
    quotedPrice?: number;
    nextFollowUpDate?: string;
    updateSupplierStatus?: SupplierStatus;
  }) => void;
}

export function CallLogModal({
  isOpen,
  suppliers,
  preselectedSupplierId,
  onClose,
  onSave,
}: CallLogModalProps) {
  const [supplierId, setSupplierId] = useState('');
  const [callDate, setCallDate] = useState(getTodayISO());
  const [callTime, setCallTime] = useState(getNowTimeString());
  const [outcome, setOutcome] = useState<CallOutcome>(CallOutcome.ANSWERED);
  const [durationMinutes, setDurationMinutes] = useState('5');
  const [summary, setSummary] = useState('');
  const [quotedPrice, setQuotedPrice] = useState('');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [updateStatus, setUpdateStatus] = useState<SupplierStatus | ''>('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setSupplierId(preselectedSupplierId || suppliers[0]?.id || '');
    setCallDate(getTodayISO());
    setCallTime(getNowTimeString());
    setOutcome(CallOutcome.ANSWERED);
    setDurationMinutes('5');
    setSummary('');
    setQuotedPrice('');
    setNextFollowUpDate(addDaysISO(1));
    setUpdateStatus(SupplierStatus.IN_PROGRESS);
  }, [isOpen, preselectedSupplierId, suppliers]);

  useEffect(() => {
    if (outcome === CallOutcome.QUOTE_SENT || outcome === CallOutcome.PRICE_UPDATED) {
      setUpdateStatus(SupplierStatus.IN_PROGRESS);
    } else if (outcome === CallOutcome.CONFIRMED) {
      setUpdateStatus(SupplierStatus.APPROVED);
      setNextFollowUpDate('');
    } else if (
      outcome === CallOutcome.ANSWERED ||
      outcome === CallOutcome.FOLLOW_UP_NEEDED ||
      outcome === CallOutcome.BUSY
    ) {
      setUpdateStatus(SupplierStatus.IN_PROGRESS);
    }
  }, [outcome]);

  if (!isOpen) return null;

  const selectedSupplier = suppliers.find((s) => s.id === supplierId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId) {
      setError('لطفاً تامین‌کننده را انتخاب کنید.');
      return;
    }
    if (!summary.trim()) {
      setError('لطفاً توضیحات و نتیجه مکالمه تلفنی را ثبت کنید.');
      return;
    }
    const parsedPrice = quotedPrice.trim() ? Number(quotedPrice.replace(/,/g, '')) : undefined;
    const parsedDuration = durationMinutes.trim() ? Number(durationMinutes) : undefined;
    onSave({
      supplierId,
      callDate,
      callTime,
      outcome,
      durationMinutes: parsedDuration && !Number.isNaN(parsedDuration) ? parsedDuration : undefined,
      summary: summary.trim(),
      quotedPrice: parsedPrice && !Number.isNaN(parsedPrice) ? parsedPrice : undefined,
      nextFollowUpDate: nextFollowUpDate || undefined,
      updateSupplierStatus: updateStatus || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-xs sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="call-modal-title"
        className="flex max-h-[92dvh] w-full flex-col rounded-t-3xl border border-slate-200 bg-white shadow-xl sm:max-h-[88vh] sm:max-w-xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />

        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 sm:px-6 dark:border-slate-800">
          <h2 id="call-modal-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
            ثبت تماس روزانه و نتیجه پیگیری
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
                  تامین‌کننده مورد نظر *
                </label>
                <select
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {suppliers.map((sup) => (
                    <option key={sup.id} value={sup.id}>
                      {sup.companyName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  نتیجه تماس *
                </label>
                <select
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value as CallOutcome)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {Object.values(CallOutcome).map((item) => (
                    <option key={item} value={item}>
                      {CALL_OUTCOME_LABELS[item]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  توضیحات تامین‌کننده و جزئیات مکالمه *
                </label>
                <textarea
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="تامین‌کننده چه قیمتی اعلام کرد؟ موجودی داشت؟ چه قولی برای ارسال پیش‌فاکتور داد؟"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    قیمت اعلامی جدید ({selectedSupplier?.currency || 'تومان'})
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={quotedPrice}
                    onChange={(e) => setQuotedPrice(e.target.value)}
                    placeholder={
                      selectedSupplier?.quotedPrice
                        ? `فعلی: ${selectedSupplier.quotedPrice}`
                        : 'مبلغ جدید (اختیاری)'
                    }
                    dir="ltr"
                    className="tabular-nums min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-left text-sm text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      ساعت
                    </label>
                    <input
                      type="time"
                      value={callTime}
                      onChange={(e) => setCallTime(e.target.value)}
                      dir="ltr"
                      className="tabular-nums min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-left text-sm text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      مدت (دقیقه)
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(e.target.value)}
                      dir="ltr"
                      className="tabular-nums min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-left text-sm text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>

              <JalaliDateInput
                label="تاریخ تماس (شمسی)"
                value={callDate}
                onChange={(val) => val && setCallDate(val)}
                allowClear={false}
              />

              <div>
                <JalaliDateInput
                  label="تاریخ پیگیری بعدی (شمسی)"
                  value={nextFollowUpDate}
                  onChange={setNextFollowUpDate}
                />
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setNextFollowUpDate(getTodayISO())}
                    className="min-h-[36px] rounded-lg border border-slate-200 px-2 text-xs text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    امروز
                  </button>
                  <button
                    type="button"
                    onClick={() => setNextFollowUpDate(addDaysISO(1))}
                    className="min-h-[36px] rounded-lg border border-slate-200 px-2 text-xs text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    فردا
                  </button>
                  <button
                    type="button"
                    onClick={() => setNextFollowUpDate(addDaysISO(2))}
                    className="min-h-[36px] rounded-lg border border-slate-200 px-2 text-xs text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    ۲ روزه
                  </button>
                  <button
                    type="button"
                    onClick={() => setNextFollowUpDate(addDaysISO(7))}
                    className="min-h-[36px] rounded-lg border border-slate-200 px-2 text-xs text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    هفتگی
                  </button>
                </div>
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
              ثبت تماس
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
