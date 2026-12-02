import { useEffect, useMemo, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import {
  FolderKanban,
  LayoutDashboard,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';
import { DashboardHomeView } from './components/DashboardHomeView';
import { ProjectDetailView } from './components/ProjectDetailView';
import { ProjectFormModal } from './components/ProjectFormModal';
import { ProjectsDashboard } from './components/ProjectsDashboard';
import { ReportPreviewModal } from './components/ReportPreviewModal';
import { SettingsView } from './components/SettingsView';
import { SupplierFormModal } from './components/SupplierFormModal';
import { createSeedProjects } from './data/seedData';
import {
  CurrencyUnit,
  DEFAULT_CURRENCIES,
  Project,
  ProjectPriority,
  ProjectStatus,
  SupplierContact,
  SupplierStatus,
} from './types/procurement';

const STORAGE_KEY = 'peygir_kharid_projects_v1';
const THEME_KEY = 'peygir_kharid_theme_v1';
const CURRENCIES_KEY = 'peygir_kharid_currencies_v1';

type ActiveRoute =
  | { type: 'dashboard' }
  | { type: 'projects' }
  | { type: 'settings' }
  | { type: 'project'; projectId: string; supplierId?: string };

function normalizeProjects(list: Project[]): Project[] {
  return list.map((p) => {
    const rawStatus = String(p.status);
    const status =
      rawStatus === ProjectStatus.COMPLETED ? ProjectStatus.COMPLETED : ProjectStatus.ACTIVE;
    const suppliers = Array.isArray(p.suppliers)
      ? p.suppliers.map((s) => {
          const rawSupStatus = String(s.status);
          const supStatus =
            rawSupStatus === SupplierStatus.APPROVED
              ? SupplierStatus.APPROVED
              : rawSupStatus === SupplierStatus.REJECTED
              ? SupplierStatus.REJECTED
              : SupplierStatus.IN_PROGRESS;
          return { ...s, status: supStatus };
        })
      : [];
    return { ...p, status, suppliers };
  });
}

function normalizeCurrencies(list: unknown): string[] {
  if (!Array.isArray(list)) return DEFAULT_CURRENCIES;
  const cleaned: string[] = [];
  for (const item of list) {
    if (typeof item === 'string') {
      const trimmed = item.trim();
      if (trimmed && !cleaned.includes(trimmed)) {
        cleaned.push(trimmed);
      }
    }
  }
  return cleaned.length > 0 ? cleaned : DEFAULT_CURRENCIES;
}

export default function App() {
  const [projects, setProjects] = useState<Project[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return normalizeProjects(parsed);
      }
    } catch {
      // ignore corrupted storage and fall back to seed
    }
    return createSeedProjects();
  });

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [currencies, setCurrencies] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(CURRENCIES_KEY);
      if (saved) {
        return normalizeCurrencies(JSON.parse(saved));
      }
    } catch {
      // ignore corrupted storage
    }
    return DEFAULT_CURRENCIES;
  });

  const [route, setRoute] = useState<ActiveRoute>({ type: 'dashboard' });

  // Modals state
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<SupplierContact | null>(null);
  const [targetProjectIdForModal, setTargetProjectIdForModal] = useState<string | null>(null);

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // ignore storage quota issues
    }
  }, [projects]);

  useEffect(() => {
    try {
      localStorage.setItem(CURRENCIES_KEY, JSON.stringify(currencies));
    } catch {
      // ignore storage quota issues
    }
  }, [currencies]);

  useEffect(() => {
    const root = document.documentElement;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem(THEME_KEY, 'dark');
      if (themeMeta) themeMeta.setAttribute('content', '#0f172a');
    } else {
      root.classList.remove('dark');
      localStorage.setItem(THEME_KEY, 'light');
      if (themeMeta) themeMeta.setAttribute('content', '#ffffff');
    }
  }, [isDark]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [route.type]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const listenerPromise = CapApp.addListener('backButton', () => {
      if (reportModalOpen) {
        setReportModalOpen(false);
        return;
      }
      if (supplierModalOpen) {
        setSupplierModalOpen(false);
        setEditingSupplier(null);
        setTargetProjectIdForModal(null);
        return;
      }
      if (projectModalOpen) {
        setProjectModalOpen(false);
        setEditingProject(null);
        return;
      }
      if (route.type === 'project') {
        if (route.supplierId) {
          setRoute({ type: 'project', projectId: route.projectId });
        } else {
          setRoute({ type: 'projects' });
        }
        return;
      }
      if (route.type === 'projects' || route.type === 'settings') {
        setRoute({ type: 'dashboard' });
        return;
      }
      CapApp.exitApp();
    });

    return () => {
      listenerPromise.then((handle) => handle.remove());
    };
  }, [route, reportModalOpen, supplierModalOpen, projectModalOpen]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const activeProject = useMemo(() => {
    if (route.type !== 'project') return null;
    return projects.find((p) => p.id === route.projectId) || null;
  }, [projects, route]);

  const modalProject = useMemo(() => {
    const id = targetProjectIdForModal || (route.type === 'project' ? route.projectId : null);
    if (!id) return null;
    return projects.find((p) => p.id === id) || null;
  }, [projects, targetProjectIdForModal, route]);

  // Project CRUD
  const handleSaveProject = (data: {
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
  }) => {
    const now = new Date().toISOString();
    if (editingProject) {
      setProjects((prev) =>
        prev.map((p) => (p.id === editingProject.id ? { ...p, ...data, updatedAt: now } : p))
      );
      showToast('مشخصات پروژه به‌روزرسانی شد.');
    } else {
      const newProj: Project = {
        id: `proj-${Date.now()}`,
        ...data,
        suppliers: [],
        callLogs: [],
        createdAt: now,
        updatedAt: now,
      };
      setProjects((prev) => [newProj, ...prev]);
      setRoute({ type: 'project', projectId: newProj.id });
      showToast('پروژه جدید ایجاد شد.');
    }
  };

  const handleDeleteProject = (projectId: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    if (route.type === 'project' && route.projectId === projectId) {
      setRoute({ type: 'projects' });
    }
    showToast('پروژه حذف شد.');
  };

  // Supplier CRUD
  const handleSaveSupplier = (data: {
    companyName: string;
    phone: string;
    notes?: string;
  }) => {
    if (!modalProject) return;
    const now = new Date().toISOString();

    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== modalProject.id) return p;
        if (editingSupplier) {
          return {
            ...p,
            updatedAt: now,
            suppliers: p.suppliers.map((s) =>
              s.id === editingSupplier.id
                ? { ...s, ...data, mobile: undefined, updatedAt: now }
                : s
            ),
          };
        }
        const defaultCurrency = currencies[0] || CurrencyUnit.TOMAN;
        const newSup: SupplierContact = {
          id: `sup-${Date.now()}`,
          projectId: p.id,
          companyName: data.companyName,
          phone: data.phone,
          notes: data.notes,
          status: SupplierStatus.IN_PROGRESS,
          currency: currencies.includes(p.currency) ? p.currency : defaultCurrency,
          comments: [],
          createdAt: now,
          updatedAt: now,
        };
        return {
          ...p,
          updatedAt: now,
          suppliers: [newSup, ...p.suppliers],
        };
      })
    );
    showToast(editingSupplier ? 'اطلاعات تامین‌کننده ویرایش شد.' : 'تامین‌کننده جدید اضافه شد.');
  };

  const handleUpdateSupplierDetails = (
    projectId: string,
    supplierId: string,
    patch: {
      quotedPrice?: number;
      currency?: string;
      nextFollowUpDate?: string;
    },
    toastText?: string
  ) => {
    const now = new Date().toISOString();
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          updatedAt: now,
          suppliers: p.suppliers.map((s) =>
            s.id === supplierId ? { ...s, ...patch, updatedAt: now } : s
          ),
        };
      })
    );
    if (toastText) showToast(toastText);
  };

  const handleDeleteSupplier = (projectId: string, supplierId: string) => {
    const now = new Date().toISOString();
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          updatedAt: now,
          suppliers: p.suppliers.filter((s) => s.id !== supplierId),
          callLogs: p.callLogs.filter((c) => c.supplierId !== supplierId),
        };
      })
    );
    showToast('تامین‌کننده حذف شد.');
  };

  const handleChangeSupplierStatus = (
    projectId: string,
    supplierId: string,
    status: SupplierStatus
  ) => {
    const now = new Date().toISOString();
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          updatedAt: now,
          suppliers: p.suppliers.map((s) =>
            s.id === supplierId ? { ...s, status, updatedAt: now } : s
          ),
        };
      })
    );
  };

  // Comments CRUD
  const handleAddComment = (projectId: string, supplierId: string, text: string) => {
    const now = new Date().toISOString();
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          updatedAt: now,
          suppliers: p.suppliers.map((s) =>
            s.id === supplierId
              ? {
                  ...s,
                  updatedAt: now,
                  comments: [
                    ...s.comments,
                    { id: `cmt-${Date.now()}`, supplierId, text, createdAt: now },
                  ],
                }
              : s
          ),
        };
      })
    );
  };

  const handleDeleteComment = (projectId: string, supplierId: string, commentId: string) => {
    const now = new Date().toISOString();
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          updatedAt: now,
          suppliers: p.suppliers.map((s) =>
            s.id === supplierId
              ? {
                  ...s,
                  updatedAt: now,
                  comments: s.comments.filter((c) => c.id !== commentId),
                }
              : s
          ),
        };
      })
    );
  };

  const handleAddCurrency = (name: string): boolean => {
    const trimmed = name.trim();
    if (!trimmed || currencies.includes(trimmed)) return false;
    setCurrencies((prev) => [...prev, trimmed]);
    showToast(`واحد پولی «${trimmed}» اضافه شد.`);
    return true;
  };

  const handleRemoveCurrency = (name: string) => {
    if (currencies.length <= 1) return;
    setCurrencies((prev) => prev.filter((c) => c !== name));
    showToast(`واحد پولی «${name}» حذف شد.`);
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="flex min-h-screen">
        {/* Desktop Sidebar Navigation (256px) */}
        <aside className="hidden w-64 shrink-0 flex-col border-l border-slate-200 bg-white lg:flex dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-16 items-center border-b border-slate-200 px-5 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setRoute({ type: 'dashboard' })}
              className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-slate-100"
            >
              پیگیر خرید
            </button>
          </div>

          <nav className="no-scrollbar flex-1 overflow-y-auto p-4">
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setRoute({ type: 'dashboard' })}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  route.type === 'dashboard'
                    ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                }`}
              >
                <LayoutDashboard className="h-4 w-4 shrink-0" />
                <span>داشبورد</span>
              </button>

              <button
                type="button"
                onClick={() => setRoute({ type: 'projects' })}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  route.type === 'projects' || route.type === 'project'
                    ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                }`}
              >
                <FolderKanban className="h-4 w-4 shrink-0" />
                <span>پروژه‌ها</span>
              </button>

              <button
                type="button"
                onClick={() => setRoute({ type: 'settings' })}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  route.type === 'settings'
                    ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                }`}
              >
                <Settings className="h-4 w-4 shrink-0" />
                <span>تنظیمات</span>
              </button>
            </div>

            {projects.length > 0 && (
              <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
                <div className="mb-2 px-3 text-xs font-semibold text-slate-400 dark:text-slate-500">
                  دسترسی سریع پروژه‌ها
                </div>
                <div className="space-y-1">
                  {projects.slice(0, 6).map((p) => {
                    const isActive = route.type === 'project' && route.projectId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setRoute({ type: 'project', projectId: p.id })}
                        className={`flex w-full flex-col items-start rounded-xl px-3 py-2 text-start transition-colors ${
                          isActive
                            ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/40 dark:hover:text-slate-200'
                        }`}
                      >
                        <span className="w-full truncate text-xs font-medium">{p.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </nav>

          <div className="border-t border-slate-200 p-4 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
              <span>{isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تیره'}</span>
            </button>
          </div>
        </aside>

        {/* Main Viewport */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Minimal Sticky Top Bar (No date in corner) */}
          <header className="pt-safe sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6 lg:h-16 lg:px-8">
              <div className="flex min-w-0 items-center gap-2">
                {route.type === 'project' && activeProject ? (
                  <>
                    <span className="text-base font-bold text-slate-900 lg:hidden dark:text-slate-100">
                      جزئیات پروژه
                    </span>
                    <button
                      type="button"
                      onClick={() => setRoute({ type: 'projects' })}
                      className="hidden text-xs text-slate-500 hover:text-slate-900 lg:inline whitespace-nowrap shrink-0 dark:text-slate-400 dark:hover:text-slate-100"
                    >
                      پروژه‌ها
                    </button>
                    <span aria-hidden="true" className="hidden text-xs text-slate-400 lg:inline">
                      /
                    </span>
                    <span className="hidden text-xs font-medium text-slate-700 lg:inline dark:text-slate-300">
                      جزئیات پروژه
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-base font-bold text-slate-900 lg:hidden dark:text-slate-100">
                      {route.type === 'projects'
                        ? 'پروژه‌ها'
                        : route.type === 'settings'
                        ? 'تنظیمات'
                        : 'داشبورد'}
                    </span>
                    <span className="hidden text-xs font-medium text-slate-700 lg:inline dark:text-slate-300">
                      {route.type === 'projects'
                        ? 'پروژه‌ها'
                        : route.type === 'settings'
                        ? 'تنظیمات و پشتیبان'
                        : 'داشبورد وضعیت و پیگیری‌ها'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="mx-auto w-full max-w-6xl flex-1 p-4 pb-28 sm:p-6 sm:pb-28 lg:p-8 lg:pb-24">
            {route.type === 'dashboard' && (
              <DashboardHomeView
                projects={projects}
                onOpenProjectsList={() => setRoute({ type: 'projects' })}
                onOpenProject={(projectId, supplierId) =>
                  setRoute({ type: 'project', projectId, supplierId })
                }
              />
            )}

            {route.type === 'projects' && (
              <ProjectsDashboard
                projects={projects}
                onOpenProject={(projectId) => setRoute({ type: 'project', projectId })}
                onAddProject={() => {
                  setEditingProject(null);
                  setProjectModalOpen(true);
                }}
              />
            )}

            {route.type === 'settings' && (
              <SettingsView
                projects={projects}
                isDark={isDark}
                currencies={currencies}
                onToggleDark={() => setIsDark((d) => !d)}
                onAddCurrency={handleAddCurrency}
                onRemoveCurrency={handleRemoveCurrency}
                onImportProjects={(list, importedCurrencies) => {
                  setProjects(normalizeProjects(list));
                  if (importedCurrencies) {
                    setCurrencies(normalizeCurrencies(importedCurrencies));
                  }
                  setRoute({ type: 'dashboard' });
                  showToast('داده‌ها بازیابی شدند.');
                }}
              />
            )}

            {route.type === 'project' && activeProject && (
              <ProjectDetailView
                project={activeProject}
                currencies={currencies}
                initialSupplierId={route.supplierId}
                onEditProject={() => {
                  setEditingProject(activeProject);
                  setProjectModalOpen(true);
                }}
                onDeleteProject={() => handleDeleteProject(activeProject.id)}
                onAddSupplier={() => {
                  setTargetProjectIdForModal(activeProject.id);
                  setEditingSupplier(null);
                  setSupplierModalOpen(true);
                }}
                onEditSupplier={(sup) => {
                  setTargetProjectIdForModal(activeProject.id);
                  setEditingSupplier(sup);
                  setSupplierModalOpen(true);
                }}
                onDeleteSupplier={(supId) => handleDeleteSupplier(activeProject.id, supId)}
                onChangeSupplierStatus={(supId, status) =>
                  handleChangeSupplierStatus(activeProject.id, supId, status)
                }
                onUpdateSupplier={(supId, patch, toastText) =>
                  handleUpdateSupplierDetails(activeProject.id, supId, patch, toastText)
                }
                onAddComment={(supId, text) => handleAddComment(activeProject.id, supId, text)}
                onDeleteComment={(supId, cmtId) =>
                  handleDeleteComment(activeProject.id, supId, cmtId)
                }
                onOpenReportModal={() => setReportModalOpen(true)}
                onSelectSupplier={(supId) =>
                  setRoute({ type: 'project', projectId: activeProject.id, supplierId: supId })
                }
              />
            )}
          </main>
        </div>
      </div>

      {/* Fixed Native Bottom Tab Bar (Mobile Only < lg) */}
      <nav
        aria-label="ناوبری پایین موبایل"
        className="no-print pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-900/95"
      >
        <div className="grid h-16 grid-cols-3 items-center">
          <button
            type="button"
            onClick={() => setRoute({ type: 'dashboard' })}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
              route.type === 'dashboard'
                ? 'text-teal-700 dark:text-teal-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <LayoutDashboard className="h-5 w-5" />
            <span className="text-[11px] font-medium">داشبورد</span>
          </button>

          <button
            type="button"
            onClick={() => setRoute({ type: 'projects' })}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
              route.type === 'projects' || route.type === 'project'
                ? 'text-teal-700 dark:text-teal-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <FolderKanban className="h-5 w-5" />
            <span className="text-[11px] font-medium">پروژه‌ها</span>
          </button>

          <button
            type="button"
            onClick={() => setRoute({ type: 'settings' })}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
              route.type === 'settings'
                ? 'text-teal-700 dark:text-teal-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Settings className="h-5 w-5" />
            <span className="text-[11px] font-medium">تنظیمات</span>
          </button>
        </div>
      </nav>

      {/* Modals */}
      <ProjectFormModal
        isOpen={projectModalOpen}
        initialProject={editingProject}
        defaultCurrency={currencies[0] || CurrencyUnit.TOMAN}
        onClose={() => {
          setProjectModalOpen(false);
          setEditingProject(null);
        }}
        onSave={handleSaveProject}
      />

      <SupplierFormModal
        isOpen={supplierModalOpen}
        initialSupplier={editingSupplier}
        onClose={() => {
          setSupplierModalOpen(false);
          setEditingSupplier(null);
          setTargetProjectIdForModal(null);
        }}
        onSave={handleSaveSupplier}
      />

      <ReportPreviewModal
        isOpen={reportModalOpen}
        project={activeProject}
        onClose={() => setReportModalOpen(false)}
      />

      {/* Non-blocking Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          className="no-print fixed bottom-20 left-4 right-4 z-50 mx-auto max-w-sm rounded-2xl border border-slate-200 bg-slate-900 px-4 py-3 text-center text-xs font-medium text-white shadow-lg sm:right-auto sm:left-6 lg:bottom-6 dark:border-slate-700 dark:bg-slate-800"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
