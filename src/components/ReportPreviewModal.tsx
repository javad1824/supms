import { useRef, useState } from 'react';
import { Download, FileSpreadsheet, Printer, X } from 'lucide-react';
import { Project, SUPPLIER_STATUS_LABELS, SupplierStatus } from '../types/procurement';
import { exportProjectToExcel, exportReportElementToPdf } from '../utils/exporters';
import {
  formatCurrency,
  formatJalaliDate,
  getTodayISO,
  toPersianDigits,
} from '../utils/jalali';

interface ReportPreviewModalProps {
  isOpen: boolean;
  project: Project | null;
  onClose: () => void;
}

const SUPPLIER_STATUS_BADGE_STYLES: Record<SupplierStatus, string> = {
  [SupplierStatus.IN_PROGRESS]: 'border-amber-200 bg-amber-50 text-amber-800',
  [SupplierStatus.APPROVED]: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  [SupplierStatus.REJECTED]: 'border-rose-200 bg-rose-50 text-rose-700',
};

export function ReportPreviewModal({ isOpen, project, onClose }: ReportPreviewModalProps) {
  const reportRef = useRef<HTMLDivElement>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');

  if (!isOpen || !project) return null;

  const statusOrder: Record<SupplierStatus, number> = {
    [SupplierStatus.APPROVED]: 0,
    [SupplierStatus.IN_PROGRESS]: 1,
    [SupplierStatus.REJECTED]: 2,
  };

  const sortedSuppliers = [...project.suppliers].sort(
    (a, b) => (statusOrder[a.status] ?? 1) - (statusOrder[b.status] ?? 1)
  );

  const handleDownloadPdf = async () => {
    if (!reportRef.current) return;
    setIsGeneratingPdf(true);
    setPdfError('');
    try {
      const safeCode = project.code.replace(/[^a-zA-Z0-9_-]/g, '_');
      await exportReportElementToPdf(reportRef.current, `گزارش_پروژه_${safeCode}.pdf`);
    } catch {
      setPdfError('خطا در تولید فایل PDF. از گزینه چاپ استفاده کنید.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/60 backdrop-blur-xs">
      <div className="no-print pt-safe flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
            پیش‌نمایش گزارش پروژه
          </h2>
          {pdfError && <span className="text-xs text-rose-600">{pdfError}</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportProjectToExcel(project)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span className="hidden sm:inline">خروجی اکسل</span>
            <span className="sm:hidden">اکسل</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="hidden min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:inline-flex whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Printer className="h-4 w-4" />
            <span>چاپ گزارش</span>
          </button>
          <button
            type="button"
            disabled={isGeneratingPdf}
            onClick={handleDownloadPdf}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" />
            <span>{isGeneratingPdf ? 'در حال ساخت...' : 'دانلود PDF'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="بستن پیش‌نمایش"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="no-scrollbar flex-1 overflow-y-auto p-3 sm:p-8">
        <div
          ref={reportRef}
          dir="rtl"
          className="print-only-container mx-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm"
        >
          {/* Top Accent Band */}
          <div className="h-2 bg-teal-700" />

          <div className="space-y-6 p-4 sm:p-8">
            {/* Report Header */}
            <div className="border-b border-slate-200 pb-4">
              <h1 className="break-words [overflow-wrap:anywhere] text-lg font-bold leading-snug text-slate-900 sm:text-xl">
                {project.title}
              </h1>
            </div>

            {/* Cohesive Key Metrics & Specs Block */}
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <div className="text-[11px] text-slate-500">مقدار / تعداد</div>
                  <div className="mt-1 break-words [overflow-wrap:anywhere] text-xs font-bold leading-snug text-slate-900 sm:text-sm">
                    {project.quantityLabel}
                  </div>
                </div>
                <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <div className="text-[11px] text-slate-500">تعداد تامین‌کنندگان</div>
                  <div className="tabular-nums mt-1 text-xs font-bold leading-snug text-slate-900 sm:text-sm">
                    {toPersianDigits(project.suppliers.length)} مورد
                  </div>
                </div>
              </div>

              {project.itemSpecs && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-xs">
                  <div className="mb-1 text-[11px] font-semibold text-slate-500">
                    شرح فنی و توضیحات پروژه
                  </div>
                  <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-relaxed text-slate-700">
                    {project.itemSpecs}
                  </p>
                </div>
              )}
            </div>

            {/* Unified Suppliers, Terms, Prices & Comments Section */}
            <div className="space-y-3">
              <div className="border-b border-slate-200 pb-2">
                <h3 className="text-sm font-bold text-slate-900">
                  فهرست تامین‌کنندگان و نتایج استعلام
                </h3>
              </div>

              {sortedSuppliers.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
                  تامین‌کننده‌ای برای این پروژه ثبت نشده است.
                </p>
              ) : (
                <div className="space-y-3.5">
                  {sortedSuppliers.map((sup) => {
                    const statusLabel =
                      SUPPLIER_STATUS_LABELS[sup.status] ||
                      SUPPLIER_STATUS_LABELS[SupplierStatus.IN_PROGRESS];
                    const statusStyle =
                      SUPPLIER_STATUS_BADGE_STYLES[sup.status] ||
                      SUPPLIER_STATUS_BADGE_STYLES[SupplierStatus.IN_PROGRESS];

                    return (
                      <div
                        key={sup.id}
                        className={`break-inside-avoid overflow-hidden rounded-xl border bg-white ${
                          sup.status === SupplierStatus.APPROVED
                            ? 'border-emerald-300'
                            : 'border-slate-200'
                        }`}
                      >
                        {/* Supplier Header Bar */}
                        <div
                          className={`flex items-start justify-between gap-3 border-b px-4 py-3 ${
                            sup.status === SupplierStatus.APPROVED
                              ? 'border-emerald-200/80 bg-emerald-50/40'
                              : 'border-slate-200 bg-slate-50/80'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <h4 className="break-words [overflow-wrap:anywhere] text-sm font-bold leading-snug text-slate-900">
                              {sup.companyName}
                            </h4>
                          </div>

                          <div className="flex shrink-0 items-center justify-end">
                            <span
                              className={`rounded-lg border px-2 py-0.5 text-[10px] font-semibold ${statusStyle}`}
                            >
                              {statusLabel}
                            </span>
                          </div>
                        </div>

                        {/* Cohesive 2-Column Key Info Grid */}
                        <div className="grid grid-cols-2 divide-x divide-x-reverse divide-slate-200 border-b border-slate-200/80 bg-slate-50/30 text-xs">
                          <div className="min-w-0 px-3.5 py-2.5">
                            <div className="text-[10px] text-slate-400">قیمت پیشنهادی</div>
                            <div className="tabular-nums mt-0.5 break-words [overflow-wrap:anywhere] font-bold leading-snug text-slate-900">
                              {formatCurrency(sup.quotedPrice, sup.currency)}
                            </div>
                          </div>
                          <div className="min-w-0 px-3.5 py-2.5">
                            <div className="text-[10px] text-slate-400">شماره تماس</div>
                            <div
                              dir="ltr"
                              className="tabular-nums mt-0.5 break-all text-right font-medium leading-snug text-slate-700"
                            >
                              {toPersianDigits(sup.phone)}
                            </div>
                          </div>
                        </div>

                        {/* Supplier Terms & Comments Body */}
                        {(sup.notes || sup.comments.length > 0) && (
                          <div className="space-y-2.5 px-4 py-3 text-xs">
                            {sup.notes && (
                              <div className="rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs leading-relaxed text-slate-700">
                                <span className="font-semibold text-slate-500">
                                  شرایط و توضیحات:{' '}
                                </span>
                                <span className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                                  {sup.notes}
                                </span>
                              </div>
                            )}

                            {sup.comments.length > 0 && (
                              <div className={sup.notes ? 'border-t border-slate-100 pt-2.5' : ''}>
                                <div className="mb-1.5 text-[11px] font-semibold text-slate-500">
                                  کامنت‌ها و نتایج پیگیری ({toPersianDigits(sup.comments.length)})
                                </div>
                                <ul className="space-y-1.5">
                                  {sup.comments.map((cmt) => (
                                    <li
                                      key={cmt.id}
                                      className="rounded-lg border border-slate-100 bg-slate-50/40 px-3 py-2 text-xs text-slate-700"
                                    >
                                      <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-relaxed">
                                        {cmt.text}
                                      </p>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Subtle Report Footer */}
            <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-[11px] text-slate-400">
              <span>گزارش تهیه شده توسط سامانه پیگیر خرید</span>
              <span className="tabular-nums">{formatJalaliDate(getTodayISO())}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
