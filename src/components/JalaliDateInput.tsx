import { useMemo } from 'react';
import {
  JALALI_MONTH_NAMES,
  getJalaliMonthMaxDays,
  getTodayISO,
  isoToJalaliParts,
  jalaliPartsToIso,
  toPersianDigits,
} from '../utils/jalali';

interface JalaliDateInputProps {
  label: string;
  value: string; // YYYY-MM-DD (Gregorian ISO stored internally)
  onChange: (isoDate: string) => void;
  allowClear?: boolean;
}

export function JalaliDateInput({
  label,
  value,
  onChange,
  allowClear = true,
}: JalaliDateInputProps) {
  const todayParts = useMemo(() => isoToJalaliParts(getTodayISO()) || { year: 1405, month: 9, day: 10 }, []);
  const parts = useMemo(() => isoToJalaliParts(value), [value]);

  const yearOptions = useMemo(() => {
    const start = todayParts.year - 2;
    const list: number[] = [];
    for (let y = start; y <= todayParts.year + 5; y++) {
      list.push(y);
    }
    return list;
  }, [todayParts.year]);

  const activeYear = parts?.year ?? todayParts.year;
  const activeMonth = parts?.month ?? todayParts.month;
  const maxDay = getJalaliMonthMaxDays(activeYear, activeMonth);
  const dayOptions = useMemo(() => {
    const list: number[] = [];
    for (let d = 1; d <= maxDay; d++) {
      list.push(d);
    }
    return list;
  }, [maxDay]);

  const handlePartChange = (field: 'day' | 'month' | 'year', numVal: string) => {
    if (!numVal) {
      onChange('');
      return;
    }
    const n = Number(numVal);
    const current = parts || todayParts;
    const nextYear = field === 'year' ? n : current.year;
    const nextMonth = field === 'month' ? n : current.month;
    const nextDay = field === 'day' ? n : current.day;
    onChange(jalaliPartsToIso(nextYear, nextMonth, nextDay));
  };

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
          {label}
        </label>
        {allowClear && value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-[11px] text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
          >
            پاک کردن
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2">
        {/* کادر روز */}
        <select
          value={parts ? String(parts.day) : ''}
          onChange={(e) => handlePartChange('day', e.target.value)}
          aria-label="روز"
          className="tabular-nums min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-2 text-center text-xs font-medium text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        >
          <option value="" disabled>
            روز
          </option>
          {dayOptions.map((d) => (
            <option key={d} value={d}>
              {toPersianDigits(d)}
            </option>
          ))}
        </select>

        {/* کادر ماه */}
        <select
          value={parts ? String(parts.month) : ''}
          onChange={(e) => handlePartChange('month', e.target.value)}
          aria-label="ماه"
          className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-2 text-center text-xs font-medium text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        >
          <option value="" disabled>
            ماه
          </option>
          {JALALI_MONTH_NAMES.map((mName, idx) => (
            <option key={mName} value={idx + 1}>
              {mName}
            </option>
          ))}
        </select>

        {/* کادر سال */}
        <select
          value={parts ? String(parts.year) : ''}
          onChange={(e) => handlePartChange('year', e.target.value)}
          aria-label="سال"
          className="tabular-nums min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-2 text-center text-xs font-medium text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        >
          <option value="" disabled>
            سال
          </option>
          {yearOptions.map((y) => (
            <option key={y} value={y}>
              {toPersianDigits(y)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
