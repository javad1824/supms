import * as XLSX from 'xlsx';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { Project, SUPPLIER_STATUS_LABELS } from '../types/procurement';
import { formatCurrency, formatJalaliDate, formatJalaliDateTime, getTodayISO } from './jalali';

function sanitizeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, '_');
}

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function saveOrShareNativeFile(base64Data: string, filename: string): Promise<void> {
  const safeName = sanitizeFileName(filename);
  const result = await Filesystem.writeFile({
    path: safeName,
    data: base64Data,
    directory: Directory.Cache,
  });
  try {
    await Share.share({
      title: safeName,
      url: result.uri,
      dialogTitle: 'ذخیره یا اشتراک‌گذاری فایل',
    });
  } catch (err) {
    // Ignore user cancellation of Android share sheet
    const msg = err instanceof Error ? err.message : String(err);
    if (!msg.toLowerCase().includes('cancel')) {
      throw err;
    }
  }
}

function setSheetRtlAndWidths(ws: XLSX.WorkSheet, widths: number[]) {
  ws['!cols'] = widths.map((wch) => ({ wch }));
  if (!ws['!views']) ws['!views'] = [];
  ws['!views'].push({ rightToLeft: true });
}

export async function exportProjectToExcel(project: Project): Promise<void> {
  const wb = XLSX.utils.book_new();
  if (!wb.Workbook) wb.Workbook = {};
  wb.Workbook.Views = [{ RTL: true }];

  // Sheet 1: Project Overview
  const overviewRows = [
    ['عنوان فیلد', 'مقدار'],
    ['عنوان پروژه', project.title],
    ['مقدار / تعداد', project.quantityLabel],
    ['تعداد تامین‌کنندگان', project.suppliers.length],
    ['شرح فنی و توضیحات', project.itemSpecs || '—'],
    ['تاریخ تهیه گزارش', formatJalaliDate(getTodayISO())],
  ];
  const wsOverview = XLSX.utils.aoa_to_sheet(overviewRows);
  setSheetRtlAndWidths(wsOverview, [28, 60]);
  XLSX.utils.book_append_sheet(wb, wsOverview, 'خلاصه پروژه');

  // Sheet 2: Suppliers & Comparison
  const supplierHeader = [
    'نام تامین‌کننده (فرد یا شرکت)',
    'شماره تماس',
    'وضعیت فعلی',
    'قیمت پیشنهادی',
    'واحد پول',
    'تاریخ پیگیری بعدی',
    'شرایط و توضیحات',
  ];
  const supplierRows = project.suppliers.map((s) => [
    s.companyName,
    s.phone,
    SUPPLIER_STATUS_LABELS[s.status],
    s.quotedPrice ?? 'ثبت نشده',
    s.currency,
    formatJalaliDate(s.nextFollowUpDate),
    s.notes || '—',
  ]);
  const wsSuppliers = XLSX.utils.aoa_to_sheet([supplierHeader, ...supplierRows]);
  setSheetRtlAndWidths(wsSuppliers, [28, 18, 20, 18, 10, 18, 40]);
  XLSX.utils.book_append_sheet(wb, wsSuppliers, 'تامین‌کنندگان');

  // Sheet 3: Supplier Comments & Follow-up Outcomes
  const commentHeader = ['نام تامین‌کننده', 'تاریخ ثبت', 'نتیجه پیگیری / کامنت'];
  const commentRows: (string | number)[][] = [];
  project.suppliers.forEach((s) => {
    s.comments.forEach((cmt) => {
      commentRows.push([s.companyName, formatJalaliDateTime(cmt.createdAt), cmt.text]);
    });
  });
  const wsComments = XLSX.utils.aoa_to_sheet([commentHeader, ...commentRows]);
  setSheetRtlAndWidths(wsComments, [26, 22, 65]);
  XLSX.utils.book_append_sheet(wb, wsComments, 'کامنت‌ها و نتایج پیگیری');

  const safeCode = project.code.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `گزارش_پروژه_${safeCode}.xlsx`;

  if (Capacitor.isNativePlatform()) {
    const base64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' }) as string;
    await saveOrShareNativeFile(base64, filename);
  } else {
    XLSX.writeFile(wb, filename);
  }
}

export async function exportAllProjectsToExcel(projects: Project[]): Promise<void> {
  const wb = XLSX.utils.book_new();
  if (!wb.Workbook) wb.Workbook = {};
  wb.Workbook.Views = [{ RTL: true }];

  const projectHeader = [
    'عنوان پروژه',
    'مقدار / کالا',
    'تعداد تامین‌کننده',
  ];

  const projectRows = projects.map((p) => [
    p.title,
    p.quantityLabel,
    p.suppliers.length,
  ]);

  const wsProjects = XLSX.utils.aoa_to_sheet([projectHeader, ...projectRows]);
  setSheetRtlAndWidths(wsProjects, [38, 24, 18]);
  XLSX.utils.book_append_sheet(wb, wsProjects, 'فهرست پروژه‌ها');

  const supplierSummaryHeader = [
    'عنوان پروژه',
    'نام تامین‌کننده',
    'شماره تماس',
    'وضعیت',
    'قیمت پیشنهادی',
    'تاریخ پیگیری بعدی',
    'شرایط و توضیحات',
  ];
  const supplierSummaryRows: (string | number)[][] = [];
  projects.forEach((p) => {
    p.suppliers.forEach((s) => {
      supplierSummaryRows.push([
        p.title,
        s.companyName,
        s.phone,
        SUPPLIER_STATUS_LABELS[s.status],
        s.quotedPrice ? formatCurrency(s.quotedPrice, s.currency) : 'ثبت نشده',
        formatJalaliDate(s.nextFollowUpDate),
        s.notes || '—',
      ]);
    });
  });

  const wsAllSuppliers = XLSX.utils.aoa_to_sheet([
    supplierSummaryHeader,
    ...supplierSummaryRows,
  ]);
  setSheetRtlAndWidths(wsAllSuppliers, [32, 26, 18, 20, 22, 18, 42]);
  XLSX.utils.book_append_sheet(wb, wsAllSuppliers, 'تامین‌کنندگان');

  const filename = `گزارش_کلی_پروژه‌های_خرید_${formatJalaliDate(getTodayISO()).replace(/\//g, '-')}.xlsx`;

  if (Capacitor.isNativePlatform()) {
    const base64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' }) as string;
    await saveOrShareNativeFile(base64, filename);
  } else {
    XLSX.writeFile(wb, filename);
  }
}

export async function exportReportElementToPdf(
  element: HTMLElement,
  filename: string
): Promise<void> {
  const captureWidth = 720;
  const wrapper = document.createElement('div');
  wrapper.setAttribute('dir', 'rtl');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-10000px';
  wrapper.style.top = '0';
  wrapper.style.width = `${captureWidth}px`;
  wrapper.style.backgroundColor = '#ffffff';
  wrapper.style.pointerEvents = 'none';
  wrapper.style.zIndex = '-1';

  const clone = element.cloneNode(true) as HTMLElement;
  clone.style.width = `${captureWidth}px`;
  clone.style.maxWidth = `${captureWidth}px`;
  clone.style.margin = '0';
  clone.style.boxShadow = 'none';

  wrapper.appendChild(clone);
  document.body.appendChild(wrapper);

  let dataUrl = '';
  try {
    dataUrl = await toPng(clone, {
      quality: 0.98,
      pixelRatio: 2,
      width: captureWidth,
      backgroundColor: '#ffffff',
    });
  } finally {
    wrapper.remove();
  }

  const img = new Image();
  img.src = dataUrl;
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = (err) => reject(err);
  });

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 8;
  const printableWidth = pageWidth - margin * 2;
  const imgHeightMm = (img.height * printableWidth) / img.width;

  let heightLeft = imgHeightMm;
  let position = margin;

  pdf.addImage(dataUrl, 'PNG', margin, position, printableWidth, imgHeightMm);
  heightLeft -= pageHeight - margin * 2;

  while (heightLeft > 0) {
    position = heightLeft - imgHeightMm + margin;
    pdf.addPage();
    pdf.addImage(dataUrl, 'PNG', margin, position, printableWidth, imgHeightMm);
    heightLeft -= pageHeight - margin * 2;
  }

  if (Capacitor.isNativePlatform()) {
    const dataUri = pdf.output('datauristring');
    const base64 = dataUri.split(',')[1];
    if (base64) {
      await saveOrShareNativeFile(base64, filename);
    }
  } else {
    pdf.save(filename);
  }
}

export async function exportDatabaseBackup(
  projects: Project[],
  currencies?: string[]
): Promise<void> {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    projects,
    ...(currencies ? { currencies } : {}),
  };
  const jsonString = JSON.stringify(payload, null, 2);
  const filename = `backup_procurement_${getTodayISO()}.json`;

  if (Capacitor.isNativePlatform()) {
    await saveOrShareNativeFile(utf8ToBase64(jsonString), filename);
    return;
  }

  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
