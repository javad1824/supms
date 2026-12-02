export enum ProjectStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
}

export enum ProjectPriority {
  URGENT = 'urgent',
  HIGH = 'high',
  NORMAL = 'normal',
  LOW = 'low',
}

export enum SupplierStatus {
  IN_PROGRESS = 'in_progress',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export enum CallOutcome {
  ANSWERED = 'answered',
  NO_ANSWER = 'no_answer',
  BUSY = 'busy',
  QUOTE_SENT = 'quote_sent',
  PRICE_UPDATED = 'price_updated',
  FOLLOW_UP_NEEDED = 'follow_up_needed',
  CONFIRMED = 'confirmed',
}

export enum CurrencyUnit {
  TOMAN = 'تومان',
  RIAL = 'ریال',
}

export const DEFAULT_CURRENCIES: string[] = [CurrencyUnit.TOMAN, CurrencyUnit.RIAL];

export interface SupplierComment {
  id: string;
  supplierId: string;
  text: string;
  createdAt: string; // ISO string
  updatedAt?: string;
}

export interface CallLog {
  id: string;
  projectId: string;
  supplierId: string;
  callDate: string; // YYYY-MM-DD
  callTime: string; // HH:mm
  outcome: CallOutcome;
  durationMinutes?: number;
  summary: string; // توضیحات تماس و صحبت‌های تامین‌کننده
  quotedPrice?: number;
  nextFollowUpDate?: string; // YYYY-MM-DD
  createdAt: string;
}

export interface SupplierContact {
  id: string;
  projectId: string;
  companyName: string;
  contactName?: string;
  phone: string;
  mobile?: string;
  specialty?: string;
  status: SupplierStatus;
  quotedPrice?: number;
  currency: string;
  leadTimeDays?: number;
  paymentTerms?: string;
  nextFollowUpDate?: string; // YYYY-MM-DD
  notes?: string;
  comments: SupplierComment[];
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  code: string;
  title: string;
  requesterDepartment: string; // مشتری داخلی / واحد درخواست‌کننده
  requesterPerson: string;
  itemSpecs: string;
  quantityLabel: string; // مثلا "۱۲ دستگاه" یا "۵۰۰ کیلوگرم"
  estimatedBudget?: number;
  currency: string;
  status: ProjectStatus;
  priority: ProjectPriority;
  deadlineDate?: string; // YYYY-MM-DD
  suppliers: SupplierContact[];
  callLogs: CallLog[];
  createdAt: string;
  updatedAt: string;
}

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  [ProjectStatus.ACTIVE]: 'در حال پیگیری',
  [ProjectStatus.COMPLETED]: 'ثبت شده',
};

export const PROJECT_PRIORITY_LABELS: Record<ProjectPriority, string> = {
  [ProjectPriority.URGENT]: 'فوری',
  [ProjectPriority.HIGH]: 'بالا',
  [ProjectPriority.NORMAL]: 'عادی',
  [ProjectPriority.LOW]: 'کم',
};

export const SUPPLIER_STATUS_LABELS: Record<SupplierStatus, string> = {
  [SupplierStatus.IN_PROGRESS]: 'در حال پیگیری',
  [SupplierStatus.APPROVED]: 'تایید',
  [SupplierStatus.REJECTED]: 'رد',
};

export const CALL_OUTCOME_LABELS: Record<CallOutcome, string> = {
  [CallOutcome.ANSWERED]: 'پاسخ داد — مذاکره اولیه',
  [CallOutcome.NO_ANSWER]: 'پاسخ نداد',
  [CallOutcome.BUSY]: 'مشغول / درخواست تماس مجدد',
  [CallOutcome.QUOTE_SENT]: 'پیش‌فاکتور ارسال شد',
  [CallOutcome.PRICE_UPDATED]: 'قیمت و شرایط اعلام شد',
  [CallOutcome.FOLLOW_UP_NEEDED]: 'نیازمند پیگیری بعدی',
  [CallOutcome.CONFIRMED]: 'توافق و تایید نهایی',
};
