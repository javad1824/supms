import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Banknote,
  Bell,
  Edit3,
  FileSpreadsheet,
  FileText,
  MessageSquare,
  MessageSquarePlus,
  MoreVertical,
  Phone,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  CurrencyUnit,
  Project,
  SUPPLIER_STATUS_LABELS,
  SupplierContact,
  SupplierStatus,
} from '../types/procurement';
import { exportProjectToExcel } from '../utils/exporters';
import {
  addDaysISO,
  formatCurrency,
  formatJalaliDateTime,
  getRelativeFollowUpLabel,
  getTodayISO,
  toPersianDigits,
} from '../utils/jalali';
import { JalaliDateInput } from './JalaliDateInput';
import { SupplierStatusText } from './StatusIndicator';

interface ProjectDetailViewProps {
  project: Project;
  currencies: string[];
  initialSupplierId?: string;
  onEditProject: () => void;
  onDeleteProject: () => void;
  onAddSupplier: () => void;
  onEditSupplier: (supplier: SupplierContact) => void;
  onDeleteSupplier: (supplierId: string) => void;
  onChangeSupplierStatus: (supplierId: string, status: SupplierStatus) => void;
  onUpdateSupplier: (
    supplierId: string,
    patch: {
      quotedPrice?: number;
      currency?: string;
      nextFollowUpDate?: string;
    },
    toastText?: string
  ) => void;
  onAddComment: (supplierId: string, text: string) => void;
  onDeleteComment: (supplierId: string, commentId: string) => void;
  onOpenReportModal: () => void;
  onSelectSupplier?: (supplierId?: string) => void;
}

type QuickActionType = 'price' | 'reminder' | 'comment' | null;

export function ProjectDetailView({
  project,
  currencies,
  initialSupplierId,
  onEditProject,
  onDeleteProject,
  onAddSupplier,
  onEditSupplier,
  onDeleteSupplier,
  onChangeSupplierStatus,
  onUpdateSupplier,
  onAddComment,
  onDeleteComment,
  onOpenReportModal,
  onSelectSupplier,
}: ProjectDetailViewProps) {
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(
    initialSupplierId || ''
  );
  const [supplierDetailOpen, setSupplierDetailOpen] = useState<boolean>(
    Boolean(initialSupplierId)
  );
  const [commentText, setCommentText] = useState('');
  const [activeQuickAction, setActiveQuickAction] = useState<QuickActionType>(null);
  const [quickPrice, setQuickPrice] = useState('');
  const [quickCurrency, setQuickCurrency] = useState<string>(
    currencies[0] || CurrencyUnit.TOMAN
  );
  const [quickReminderDate, setQuickReminderDate] = useState('');
  const [confirmDeleteSupId, setConfirmDeleteSupId] = useState<string | null>(null);
  const [confirmDeleteProject, setConfirmDeleteProject] = useState(false);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [supplierMenuOpen, setSupplierMenuOpen] = useState(false);
  const projectMenuRef = useRef<HTMLDivElement>(null);
  const supplierMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setConfirmDeleteProject(false);
    setConfirmDeleteSupId(null);
    setProjectMenuOpen(false);
    setSupplierMenuOpen(false);
    setActiveQuickAction(null);
    if (initialSupplierId) {
      setSelectedSupplierId(initialSupplierId);
      setSupplierDetailOpen(true);
    } else {
      setSelectedSupplierId('');
      setSupplierDetailOpen(false);
    }
  }, [project.id, initialSupplierId]);

  useEffect(() => {
    if (!projectMenuOpen && !supplierMenuOpen) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (projectMenuOpen && projectMenuRef.current && !projectMenuRef.current.contains(target)) {
        setProjectMenuOpen(false);
      }
      if (supplierMenuOpen && supplierMenuRef.current && !supplierMenuRef.current.contains(target)) {
        setSupplierMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProjectMenuOpen(false);
        setSupplierMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [projectMenuOpen, supplierMenuOpen]);

  useEffect(() => {
    if (supplierDetailOpen && selectedSupplierId) {
      const exists = project.suppliers.some((s) => s.id === selectedSupplierId);
      if (!exists) {
        setSupplierDetailOpen(false);
        setSelectedSupplierId('');
      }
    }
  }, [project.suppliers, supplierDetailOpen, selectedSupplierId]);

  const selectedSupplier = useMemo(() => {
    if (!selectedSupplierId) return null;
    return project.suppliers.find((s) => s.id === selectedSupplierId) || null;
  }, [project.suppliers, selectedSupplierId]);

  const selectableCurrencies = useMemo(() => {
    if (!selectedSupplier?.currency || currencies.includes(selectedSupplier.currency)) {
      return currencies;
    }
    return [...currencies, selectedSupplier.currency];
  }, [currencies, selectedSupplier?.currency]);

  useEffect(() => {
    if (selectedSupplier) {
      setQuickPrice(selectedSupplier.quotedPrice ? String(selectedSupplier.quotedPrice) : '');
      const fallbackCurrency = currencies[0] || CurrencyUnit.TOMAN;
      setQuickCurrency(
        selectedSupplier.quotedPrice || currencies.includes(selectedSupplier.currency)
          ? selectedSupplier.currency
          : fallbackCurrency
      );
      setQuickReminderDate(selectedSupplier.nextFollowUpDate || addDaysISO(1));
    }
    setActiveQuickAction(null);
    setCommentText('');
  }, [selectedSupplier?.id, currencies]);

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier || !commentText.trim()) return;
    onAddComment(selectedSupplier.id, commentText.trim());
    setCommentText('');
    setActiveQuickAction(null);
  };

  const handleToggleQuickAction = (action: Exclude<QuickActionType, null>) => {
    if (!selectedSupplier) return;
    if (activeQuickAction === action) {
      setActiveQuickAction(null);
      return;
    }
    if (action === 'price') {
      setQuickPrice(selectedSupplier.quotedPrice ? String(selectedSupplier.quotedPrice) : '');
      const fallbackCurrency = currencies[0] || CurrencyUnit.TOMAN;
      setQuickCurrency(
        selectedSupplier.quotedPrice || currencies.includes(selectedSupplier.currency)
          ? selectedSupplier.currency
          : fallbackCurrency
      );
    } else if (action === 'reminder') {
      setQuickReminderDate(selectedSupplier.nextFollowUpDate || addDaysISO(1));
    }
    setActiveQuickAction(action);
  };

  const handleSaveQuickPrice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier) return;
    const cleaned = quickPrice.trim().replace(/,/g, '');
    const parsed = cleaned ? Number(cleaned) : undefined;
    if (cleaned && (parsed === undefined || Number.isNaN(parsed) || parsed < 0)) return;
    onUpdateSupplier(
      selectedSupplier.id,
      { quotedPrice: parsed, currency: quickCurrency },
      parsed ? 'قیمت پیشنهادی ثبت شد.' : 'قیمت پیشنهادی حذف شد.'
    );
    setActiveQuickAction(null);
  };

  const handleSaveQuickReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier) return;
    onUpdateSupplier(
      selectedSupplier.id,
      { nextFollowUpDate: quickReminderDate || undefined },
      quickReminderDate ? 'یادآور پیگیری ثبت شد.' : 'یادآور پیگیری حذف شد.'
    );
    setActiveQuickAction(null);
  };

  const isViewingDedicatedSupplier =
    supplierDetailOpen && Boolean(selectedSupplier);

  // Dedicated Supplier Page View (opened when clicking any supplier card)
  if (isViewingDedicatedSupplier && selectedSupplier) {
    const followUp = getRelativeFollowUpLabel(selectedSupplier.nextFollowUpDate);

    return (
      <div className="space-y-4">
        {/* Card 1: Supplier Profile & Structured Details */}
        <div className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
          {/* Header Row */}
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0">
              <h1 className="text-base font-bold leading-snug text-slate-900 sm:text-lg dark:text-slate-100">
                {selectedSupplier.companyName}
              </h1>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <select
                value={selectedSupplier.status}
                onChange={(e) =>
                  onChangeSupplierStatus(
                    selectedSupplier.id,
                    e.target.value as SupplierStatus
                  )
                }
                aria-label="تغییر وضعیت تامین‌کننده"
                className="min-h-[38px] max-w-[140px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs font-medium text-slate-800 focus:border-teal-600 focus:outline-none sm:max-w-none sm:px-2.5 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {Object.values(SupplierStatus).map((st) => (
                  <option key={st} value={st}>
                    {SUPPLIER_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>

              <div className="relative" ref={supplierMenuRef}>
                <button
                  type="button"
                  onClick={() => setSupplierMenuOpen((prev) => !prev)}
                  aria-label="گزینه‌های تامین‌کننده"
                  aria-expanded={supplierMenuOpen}
                  className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>

                {supplierMenuOpen && (
                  <div
                    role="menu"
                    className="absolute left-0 top-full z-30 mt-1.5 w-48 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/40"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setSupplierMenuOpen(false);
                        onEditSupplier(selectedSupplier);
                      }}
                      className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                      <span>ویرایش تامین‌کننده</span>
                    </button>
                    <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setSupplierMenuOpen(false);
                        setConfirmDeleteSupId(selectedSupplier.id);
                      }}
                      className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-4 w-4 shrink-0" />
                      <span>حذف تامین‌کننده</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Structured Info Box */}
          <div className="space-y-3 rounded-xl bg-slate-50/80 p-3.5 dark:bg-slate-950/50">
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400 dark:text-slate-500">قیمت پیشنهادی</div>
                <div className="tabular-nums mt-0.5 truncate font-semibold text-slate-900 dark:text-slate-100">
                  {formatCurrency(selectedSupplier.quotedPrice, selectedSupplier.currency)}
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400 dark:text-slate-500">موعد پیگیری</div>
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
            </div>

            {/* Direct Call, SMS, Price, Reminder & Comment Quick Actions */}
            <div className="grid grid-cols-5 gap-1.5 border-t border-slate-200/70 pt-2.5 sm:gap-2 dark:border-slate-800">
              <a
                href={`tel:${selectedSupplier.phone}`}
                aria-label="تماس با تامین‌کننده"
                title="تماس"
                className="flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-1 text-teal-600 transition-colors hover:border-teal-300 hover:bg-teal-50/50 active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-teal-400 dark:hover:border-teal-700"
              >
                <Phone className="h-4 w-4 shrink-0" />
                <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300">
                  تماس
                </span>
              </a>

              <a
                href={`sms:${selectedSupplier.phone}`}
                aria-label="ارسال پیامک به تامین‌کننده"
                title="پیامک"
                className="flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-1 text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-100 active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600"
              >
                <MessageSquare className="h-4 w-4 shrink-0" />
                <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300">
                  پیامک
                </span>
              </a>

              <button
                type="button"
                onClick={() => handleToggleQuickAction('price')}
                aria-label="ثبت قیمت"
                aria-expanded={activeQuickAction === 'price'}
                className={`flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl border px-1 transition-colors active:scale-95 ${
                  activeQuickAction === 'price'
                    ? 'border-teal-600 bg-teal-50 text-teal-700 dark:border-teal-500 dark:bg-teal-950/50 dark:text-teal-300'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                <Banknote className="h-4 w-4 shrink-0" />
                <span className="text-[10px] font-medium">قیمت</span>
              </button>

              <button
                type="button"
                onClick={() => handleToggleQuickAction('reminder')}
                aria-label="ثبت یادآور"
                aria-expanded={activeQuickAction === 'reminder'}
                className={`flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl border px-1 transition-colors active:scale-95 ${
                  activeQuickAction === 'reminder'
                    ? 'border-teal-600 bg-teal-50 text-teal-700 dark:border-teal-500 dark:bg-teal-950/50 dark:text-teal-300'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                <Bell className="h-4 w-4 shrink-0" />
                <span className="text-[10px] font-medium">یادآور</span>
              </button>

              <button
                type="button"
                onClick={() => handleToggleQuickAction('comment')}
                aria-label="ثبت کامنت"
                aria-expanded={activeQuickAction === 'comment'}
                className={`flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl border px-1 transition-colors active:scale-95 ${
                  activeQuickAction === 'comment'
                    ? 'border-teal-600 bg-teal-50 text-teal-700 dark:border-teal-500 dark:bg-teal-950/50 dark:text-teal-300'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                <MessageSquarePlus className="h-4 w-4 shrink-0" />
                <span className="text-[10px] font-medium">کامنت</span>
              </button>
            </div>

            {/* Inline Quick Action Panels */}
            {activeQuickAction === 'price' && (
              <form
                onSubmit={handleSaveQuickPrice}
                className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900"
              >
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  ثبت قیمت پیشنهادی
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    inputMode="numeric"
                    value={quickPrice}
                    onChange={(e) => setQuickPrice(e.target.value)}
                    placeholder="مبلغ پیشنهادی"
                    dir="ltr"
                    className="tabular-nums min-h-[40px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-left text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <select
                    value={quickCurrency}
                    onChange={(e) => setQuickCurrency(e.target.value)}
                    className="min-h-[40px] shrink-0 rounded-xl border border-slate-300 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {selectableCurrencies.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveQuickAction(null)}
                    className="min-h-[36px] rounded-xl border border-slate-200 px-3 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                  >
                    بستن
                  </button>
                  <button
                    type="submit"
                    className="min-h-[36px] rounded-xl bg-teal-700 px-4 text-xs font-medium text-white hover:bg-teal-800 dark:bg-teal-600"
                  >
                    ذخیره قیمت
                  </button>
                </div>
              </form>
            )}

            {activeQuickAction === 'reminder' && (
              <form
                onSubmit={handleSaveQuickReminder}
                className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900"
              >
                <JalaliDateInput
                  label="تاریخ یادآور پیگیری (شمسی)"
                  value={quickReminderDate}
                  onChange={setQuickReminderDate}
                />
                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setQuickReminderDate(getTodayISO())}
                    className="min-h-[34px] rounded-lg border border-slate-200 px-2 text-[11px] text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    امروز
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickReminderDate(addDaysISO(1))}
                    className="min-h-[34px] rounded-lg border border-slate-200 px-2 text-[11px] text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    فردا
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickReminderDate(addDaysISO(2))}
                    className="min-h-[34px] rounded-lg border border-slate-200 px-2 text-[11px] text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    ۲ روزه
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickReminderDate(addDaysISO(7))}
                    className="min-h-[34px] rounded-lg border border-slate-200 px-2 text-[11px] text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    هفتگی
                  </button>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveQuickAction(null)}
                    className="min-h-[36px] rounded-xl border border-slate-200 px-3 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                  >
                    بستن
                  </button>
                  <button
                    type="submit"
                    className="min-h-[36px] rounded-xl bg-teal-700 px-4 text-xs font-medium text-white hover:bg-teal-800 dark:bg-teal-600"
                  >
                    ثبت یادآور
                  </button>
                </div>
              </form>
            )}

            {activeQuickAction === 'comment' && (
              <form
                onSubmit={handleSubmitComment}
                className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900"
              >
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  ثبت نتیجه پیگیری / کامنت جدید
                </label>
                <textarea
                  rows={2}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={`نتیجه مذاکره، شرایط یا یادداشت برای ${selectedSupplier.companyName}...`}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  required
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveQuickAction(null)}
                    className="min-h-[36px] rounded-xl border border-slate-200 px-3 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                  >
                    بستن
                  </button>
                  <button
                    type="submit"
                    className="min-h-[36px] rounded-xl bg-teal-700 px-4 text-xs font-medium text-white hover:bg-teal-800 dark:bg-teal-600"
                  >
                    ثبت کامنت
                  </button>
                </div>
              </form>
            )}

            {selectedSupplier.notes && (
              <div className="border-t border-slate-200/70 pt-2.5 text-xs dark:border-slate-800">
                <span className="text-[11px] text-slate-400 dark:text-slate-500">شرایط و توضیحات: </span>
                <span className="leading-relaxed text-slate-700 dark:text-slate-300">
                  {selectedSupplier.notes}
                </span>
              </div>
            )}
          </div>

          {/* Inline Delete Supplier Confirmation */}
          {confirmDeleteSupId === selectedSupplier.id && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs dark:border-rose-900/60 dark:bg-rose-950/30">
              <span className="font-medium text-rose-700 dark:text-rose-300">
                این تامین‌کننده و سوابق تماسش حذف شود؟
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteSupplier(selectedSupplier.id);
                    setConfirmDeleteSupId(null);
                    setSupplierDetailOpen(false);
                    onSelectSupplier?.(undefined);
                  }}
                  className="min-h-[34px] rounded-lg bg-rose-600 px-3 font-medium text-white hover:bg-rose-700"
                >
                  حذف شود
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteSupId(null)}
                  className="min-h-[34px] rounded-lg border border-slate-300 bg-white px-3 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  لغو
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Card 2: Comments & Call Outcomes */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-3 text-sm font-bold text-slate-900 dark:text-slate-100">
            کامنت‌ها و نتایج پیگیری ({toPersianDigits(selectedSupplier.comments.length)})
          </h2>

          {selectedSupplier.comments.length === 0 ? (
            <p className="rounded-xl bg-slate-50/70 px-3.5 py-4 text-center text-xs text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
              برای ثبت نتیجه مذاکره یا یادداشت، از آیکون کامنت در بالای صفحه استفاده کنید.
            </p>
          ) : (
            <div className="space-y-2">
              {[...selectedSupplier.comments].reverse().map((cmt) => (
                <div
                  key={cmt.id}
                  className="flex items-start justify-between gap-3 rounded-xl bg-slate-50/80 p-3 dark:bg-slate-950/50"
                >
                  <div className="space-y-1">
                    <p className="text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                      {cmt.text}
                    </p>
                    <div className="tabular-nums text-[11px] text-slate-400 dark:text-slate-500">
                      {formatJalaliDateTime(cmt.createdAt)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteComment(selectedSupplier.id, cmt.id)}
                    className="shrink-0 rounded-lg p-1 text-slate-400 hover:text-rose-600"
                    title="حذف کامنت"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Unified Compact Project Overview Card */}
      <div className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        {/* Top Row: Title + Status Selector + Three-Dots Menu */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <h1 className="text-base font-bold leading-snug text-slate-900 sm:text-lg dark:text-slate-100">
              {project.title}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="relative" ref={projectMenuRef}>
              <button
                type="button"
                onClick={() => setProjectMenuOpen((prev) => !prev)}
                aria-label="گزینه‌های پروژه"
                aria-expanded={projectMenuOpen}
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <MoreVertical className="h-4 w-4" />
              </button>

              {projectMenuOpen && (
                <div
                  role="menu"
                  className="absolute left-0 top-full z-30 mt-1.5 w-48 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/40"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProjectMenuOpen(false);
                      exportProjectToExcel(project);
                    }}
                    className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>خروجی اکسل</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProjectMenuOpen(false);
                      onOpenReportModal();
                    }}
                    className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <FileText className="h-4 w-4 shrink-0 text-rose-600" />
                    <span>گزارش PDF</span>
                  </button>
                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProjectMenuOpen(false);
                      onEditProject();
                    }}
                    className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                    <span>ویرایش پروژه</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProjectMenuOpen(false);
                      setConfirmDeleteProject(true);
                    }}
                    className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-4 w-4 shrink-0" />
                    <span>حذف پروژه</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Compact Project Info Box (Quantity, Deadline, Stats & Description) */}
        <div className="space-y-3 rounded-xl bg-slate-50/80 p-3.5 dark:bg-slate-950/50">
          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs sm:flex sm:flex-wrap sm:items-center sm:gap-8">
            <div className="min-w-0">
              <div className="text-[11px] text-slate-400 dark:text-slate-500">مقدار / تعداد</div>
              <div className="mt-0.5 truncate font-semibold text-slate-900 dark:text-slate-100">
                {project.quantityLabel}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-400 dark:text-slate-500">تامین‌کنندگان</div>
              <div className="tabular-nums mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                {toPersianDigits(project.suppliers.length)} تامین‌کننده
              </div>
            </div>
          </div>

          {project.itemSpecs && (
            <div className="border-t border-slate-200/70 pt-2.5 text-xs dark:border-slate-800">
              <span className="text-[11px] text-slate-400 dark:text-slate-500">توضیحات پروژه: </span>
              <span className="leading-relaxed text-slate-700 dark:text-slate-300">
                {project.itemSpecs}
              </span>
            </div>
          )}
        </div>

        {/* Inline Delete Confirmation */}
        {confirmDeleteProject && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs dark:border-rose-900/60 dark:bg-rose-950/30">
            <span className="font-medium text-rose-700 dark:text-rose-300">
              این پروژه و تمامی تماس‌هایش حذف شود؟
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onDeleteProject}
                className="min-h-[34px] rounded-lg bg-rose-600 px-3 font-medium text-white hover:bg-rose-700"
              >
                حذف شود
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteProject(false)}
                className="min-h-[34px] rounded-lg border border-slate-300 bg-white px-3 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                لغو
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Separate Supplier Cards Grid (clicking opens dedicated supplier page) */}
      {project.suppliers.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-900">
          <UserPlus className="mx-auto h-10 w-10 text-slate-400 dark:text-slate-600" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            هنوز تامین‌کننده‌ای اضافه نشده است
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            از دکمه مثبت (+) پایین صفحه برای افزودن اولین تامین‌کننده استفاده کنید.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {project.suppliers.map((sup) => {
            const followUp = getRelativeFollowUpLabel(sup.nextFollowUpDate);

            return (
              <button
                key={sup.id}
                type="button"
                onClick={() => {
                  setSelectedSupplierId(sup.id);
                  setSupplierDetailOpen(true);
                  onSelectSupplier?.(sup.id);
                }}
                className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-start transition-colors hover:border-teal-300 active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                      {sup.companyName}
                    </div>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      <span dir="ltr" className="tabular-nums">
                        {toPersianDigits(sup.phone)}
                      </span>
                    </div>
                  </div>
                  <SupplierStatusText status={sup.status} />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                  <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {sup.quotedPrice
                      ? formatCurrency(sup.quotedPrice, sup.currency)
                      : 'بدون قیمت'}
                  </span>
                  <span className="tabular-nums text-slate-500 dark:text-slate-400">
                    {toPersianDigits(sup.comments.length)} کامنت
                  </span>
                </div>

                {sup.nextFollowUpDate && (
                  <div
                    className={`tabular-nums mt-1.5 text-[11px] ${
                      followUp.state === 'overdue'
                        ? 'text-rose-600 dark:text-rose-400'
                        : followUp.state === 'today'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    پیگیری بعدی: {followUp.label}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Floating Action Button (+) inside Project */}
      <button
        type="button"
        onClick={onAddSupplier}
        aria-label="افزودن تامین‌کننده جدید"
        title="افزودن تامین‌کننده جدید"
        className="fixed bottom-20 left-4 z-30 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-700 text-white shadow-lg shadow-teal-900/20 transition-transform hover:bg-teal-800 active:scale-95 lg:bottom-8 lg:left-8 dark:bg-teal-600 dark:hover:bg-teal-700"
      >
        <Plus className="h-6 w-6" />
      </button>
    </div>
  );
}
