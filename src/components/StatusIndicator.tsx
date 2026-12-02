import {
  AlertCircle,
  CheckCircle2,
  Clock,
  PhoneCall,
  XCircle,
} from 'lucide-react';
import {
  CALL_OUTCOME_LABELS,
  CallOutcome,
  PROJECT_PRIORITY_LABELS,
  PROJECT_STATUS_LABELS,
  ProjectPriority,
  ProjectStatus,
  SUPPLIER_STATUS_LABELS,
  SupplierStatus,
} from '../types/procurement';

export function ProjectStatusText({ status }: { status: ProjectStatus }) {
  const config: Record<ProjectStatus, { color: string; Icon: typeof Clock }> = {
    [ProjectStatus.ACTIVE]: {
      color: 'text-teal-700 dark:text-teal-400',
      Icon: PhoneCall,
    },
    [ProjectStatus.COMPLETED]: {
      color: 'text-emerald-700 dark:text-emerald-400',
      Icon: CheckCircle2,
    },
  };
  const { color, Icon } = config[status] || config[ProjectStatus.ACTIVE];
  const label = PROJECT_STATUS_LABELS[status] || PROJECT_STATUS_LABELS[ProjectStatus.ACTIVE];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${color}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function ProjectPriorityText({ priority }: { priority: ProjectPriority }) {
  const config: Record<ProjectPriority, string> = {
    [ProjectPriority.URGENT]: 'text-rose-700 dark:text-rose-400 font-semibold',
    [ProjectPriority.HIGH]: 'text-amber-700 dark:text-amber-400 font-medium',
    [ProjectPriority.NORMAL]: 'text-slate-600 dark:text-slate-400',
    [ProjectPriority.LOW]: 'text-slate-500 dark:text-slate-500',
  };
  return (
    <span className={`inline-flex items-center gap-1 text-xs whitespace-nowrap ${config[priority]}`}>
      {priority === ProjectPriority.URGENT && (
        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>اولویت {PROJECT_PRIORITY_LABELS[priority]}</span>
    </span>
  );
}

export function SupplierStatusText({ status }: { status: SupplierStatus }) {
  const config: Record<SupplierStatus, { color: string; Icon: typeof Clock }> = {
    [SupplierStatus.IN_PROGRESS]: {
      color: 'text-amber-700 dark:text-amber-400',
      Icon: PhoneCall,
    },
    [SupplierStatus.APPROVED]: {
      color: 'text-emerald-700 dark:text-emerald-400',
      Icon: CheckCircle2,
    },
    [SupplierStatus.REJECTED]: {
      color: 'text-rose-600 dark:text-rose-400',
      Icon: XCircle,
    },
  };
  const { color, Icon } = config[status] || config[SupplierStatus.IN_PROGRESS];
  const label = SUPPLIER_STATUS_LABELS[status] || SUPPLIER_STATUS_LABELS[SupplierStatus.IN_PROGRESS];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${color}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function CallOutcomeText({ outcome }: { outcome: CallOutcome }) {
  const colorMap: Record<CallOutcome, string> = {
    [CallOutcome.ANSWERED]: 'text-slate-700 dark:text-slate-300',
    [CallOutcome.NO_ANSWER]: 'text-rose-600 dark:text-rose-400',
    [CallOutcome.BUSY]: 'text-amber-700 dark:text-amber-400',
    [CallOutcome.QUOTE_SENT]: 'text-teal-700 dark:text-teal-400',
    [CallOutcome.PRICE_UPDATED]: 'text-teal-700 dark:text-teal-400',
    [CallOutcome.FOLLOW_UP_NEEDED]: 'text-amber-700 dark:text-amber-400',
    [CallOutcome.CONFIRMED]: 'text-emerald-700 dark:text-emerald-400',
  };
  return (
    <span className={`text-xs font-medium whitespace-nowrap ${colorMap[outcome]}`}>
      {CALL_OUTCOME_LABELS[outcome]}
    </span>
  );
}
