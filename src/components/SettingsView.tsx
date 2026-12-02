import React, { useRef, useState } from 'react';
import {
  Coins,
  Download,
  FileSpreadsheet,
  Moon,
  Plus,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { Project } from '../types/procurement';
import { exportAllProjectsToExcel, exportDatabaseBackup } from '../utils/exporters';
import { toPersianDigits } from '../utils/jalali';

interface SettingsViewProps {
  projects: Project[];
  isDark: boolean;
  currencies: string[];
  onToggleDark: () => void;
  onAddCurrency: (name: string) => boolean;
  onRemoveCurrency: (name: string) => void;
  onImportProjects: (projects: Project[], currencies?: string[]) => void;
}

export function SettingsView({
  projects,
  isDark,
  currencies,
  onToggleDark,
  onAddCurrency,
  onRemoveCurrency,
  onImportProjects,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [newCurrency, setNewCurrency] = useState('');
  const [currencyError, setCurrencyError] = useState('');

  const handleAddCurrencySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCurrency.trim();
    if (!trimmed) {
      setCurrencyError('نام واحد پولی را وارد کنید.');
      return;
    }
    if (currencies.includes(trimmed)) {
      setCurrencyError('این واحد پولی قبلاً اضافه شده است.');
      return;
    }
    const added = onAddCurrency(trimmed);
    if (added) {
      setNewCurrency('');
      setCurrencyError('');
    }
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : parsed?.projects;
      if (!Array.isArray(list)) {
        setStatusNote('فایل پشتیبان معتبر نیست.');
        return;
      }
      const importedCurrencies = Array.isArray(parsed?.currencies)
        ? parsed.currencies
        : undefined;
      onImportProjects(list, importedCurrencies);
      setStatusNote('اطلاعات با موفقیت بازیابی شد.');
    } catch {
      setStatusNote('خطا در خواندن فایل پشتیبان.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
        <h1 className="text-lg font-bold text-slate-900 sm:text-xl dark:text-slate-100">
          تنظیمات و پشتیبان‌گیری
        </h1>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
          مدیریت ظاهر برنامه، واحدهای پولی و نگهداری فایل پشتیبان داده‌ها
        </p>
      </div>

      {statusNote && (
        <div className="rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-medium text-teal-800 dark:border-teal-900/50 dark:bg-teal-950/30 dark:text-teal-300">
          {statusNote}
        </div>
      )}

      {/* Appearance */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-4 p-4 sm:p-5">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              ظاهر برنامه
            </div>
            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              تغییر بین حالت روشن و تیره
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleDark}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            <span>{isDark ? 'حالت روشن' : 'حالت تیره'}</span>
          </button>
        </div>
      </div>

      {/* Currency Units Management */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Coins className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <span>واحدهای پولی</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              واحدهای پولی قابل انتخاب هنگام ثبت قیمت تامین‌کنندگان را اضافه یا حذف کنید
            </p>
          </div>
          <span className="tabular-nums shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400">
            {toPersianDigits(currencies.length)} واحد
          </span>
        </div>

        {/* Add New Currency Form */}
        <form onSubmit={handleAddCurrencySubmit} className="space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              value={newCurrency}
              onChange={(e) => {
                setNewCurrency(e.target.value);
                if (currencyError) setCurrencyError('');
              }}
              placeholder="نام واحد جدید (مثلاً: دلار، یورو، درهم...)"
              className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <button
              type="submit"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-xs font-medium text-white transition-colors hover:bg-teal-800 active:scale-[0.99] dark:bg-teal-600 dark:hover:bg-teal-700"
            >
              <Plus className="h-4 w-4" />
              <span>افزودن</span>
            </button>
          </div>
          {currencyError && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{currencyError}</p>
          )}
        </form>

        {/* Active Currencies List */}
        <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/60 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950/40">
          {currencies.map((unit) => {
            const isOnlyOne = currencies.length <= 1;
            return (
              <div
                key={unit}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5"
              >
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {unit}
                </span>
                <button
                  type="button"
                  disabled={isOnlyOne}
                  onClick={() => onRemoveCurrency(unit)}
                  aria-label={`حذف واحد ${unit}`}
                  title={
                    isOnlyOne
                      ? 'حداقل یک واحد پولی باید باقی بماند'
                      : `حذف واحد ${unit}`
                  }
                  className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Export & Backup */}
      <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-4 p-4 sm:p-5">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              خروجی اکسل کل پروژه‌ها
            </div>
            <div className="tabular-nums mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              شامل {toPersianDigits(projects.length)} پروژه و اطلاعات تامین‌کنندگان
            </div>
          </div>
          <button
            type="button"
            disabled={projects.length === 0}
            onClick={() => exportAllProjectsToExcel(projects)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>دانلود اکسل</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 p-4 sm:p-5">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              نسخه پشتیبان (JSON)
            </div>
            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              ذخیره یا انتقال داده‌ها بین گوشی و کامپیوتر
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => exportDatabaseBackup(projects, currencies)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-4 w-4" />
              <span>ذخیره</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600"
            >
              <Upload className="h-4 w-4" />
              <span>بازیابی</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportJson}
              className="hidden"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
