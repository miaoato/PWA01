import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Database,
  LayoutList,
  PieChart,
  Plus,
  Tags,
} from 'lucide-react';
import { createSeedTransactions, DEFAULT_CATEGORIES } from './constants/categories';
import type { AppSettings, Category, LedgerFilter, Transaction, TransactionType } from './types/ledger';
import {
  calculateMonthlySummary,
  filterTransactions,
  getAvailableMonths,
  getCurrentMonthKey,
  groupTransactionsByDate,
} from './utils/ledgerLogic';
import {
  loadLedgerState,
  saveCategories,
  saveSettings,
  saveTransactions,
} from './utils/storage';
import { BackupSettingsPanel } from './components/BackupSettingsPanel';
import { CategoryManager } from './components/CategoryManager';
import { ChartsPanel } from './components/ChartsPanel';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SummaryCards } from './components/SummaryCards';
import { TransactionFormModal } from './components/TransactionFormModal';
import { TransactionList } from './components/TransactionList';
import { UndoToast } from './components/UndoToast';

type NavTab = 'ledger' | 'analytics' | 'categories' | 'backup';

export default function App() {
  const initialState = useMemo(() => loadLedgerState(), []);

  const [transactions, setTransactions] = useState<Transaction[]>(initialState.transactions);
  const [categories, setCategories] = useState<Category[]>(initialState.categories);
  const [settings, setSettings] = useState<AppSettings>(initialState.settings);
  const [activeTab, setActiveTab] = useState<NavTab>('ledger');

  const [filter, setFilter] = useState<LedgerFilter>(() => ({
    month: getCurrentMonthKey(),
    type: 'all',
    categoryId: 'all',
    keyword: '',
  }));

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const [undoItem, setUndoItem] = useState<Transaction | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveTransactions(transactions);
  }, [transactions]);

  useEffect(() => {
    saveCategories(categories);
  }, [categories]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const availableMonths = useMemo(
    () => getAvailableMonths(transactions),
    [transactions]
  );

  const monthOnlyTransactions = useMemo(() => {
    if (filter.month === 'all') return transactions;
    return transactions.filter((t) => t.datetime.startsWith(filter.month));
  }, [transactions, filter.month]);

  const summary = useMemo(
    () => calculateMonthlySummary(monthOnlyTransactions),
    [monthOnlyTransactions]
  );

  const filteredTransactions = useMemo(
    () => filterTransactions(transactions, filter, categories),
    [transactions, filter, categories]
  );

  const groupedTransactions = useMemo(
    () => groupTransactionsByDate(filteredTransactions),
    [filteredTransactions]
  );

  const handleOpenAdd = () => {
    setEditingTx(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (tx: Transaction) => {
    setEditingTx(tx);
    setIsModalOpen(true);
  };

  const handleSaveTransaction = (payload: {
    id?: string;
    type: TransactionType;
    amount: number;
    categoryId: string;
    datetime: string;
    note: string;
  }) => {
    const now = Date.now();
    if (payload.id) {
      setTransactions((prev) =>
        prev.map((item) =>
          item.id === payload.id
            ? {
                ...item,
                type: payload.type,
                amount: payload.amount,
                categoryId: payload.categoryId,
                datetime: payload.datetime,
                note: payload.note,
                updatedAt: now,
              }
            : item
        )
      );
    } else {
      const newTx: Transaction = {
        id: `tx-${now}-${Math.random().toString(36).slice(2, 7)}`,
        type: payload.type,
        amount: payload.amount,
        categoryId: payload.categoryId,
        datetime: payload.datetime,
        note: payload.note,
        createdAt: now,
        updatedAt: now,
      };
      setTransactions((prev) => [newTx, ...prev]);
      const txMonth = payload.datetime.slice(0, 7);
      if (filter.month !== 'all' && filter.month !== txMonth) {
        setFilter((prev) => ({ ...prev, month: txMonth }));
      }
    }
  };

  const handleDeleteTransaction = (tx: Transaction) => {
    setTransactions((prev) => prev.filter((item) => item.id !== tx.id));
    setUndoItem(tx);
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
    }
    undoTimerRef.current = window.setTimeout(() => {
      setUndoItem(null);
    }, 6000);
  };

  const handleUndoDelete = () => {
    if (!undoItem) return;
    setTransactions((prev) => [undoItem, ...prev]);
    setUndoItem(null);
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
    }
  };

  const handleAddCategory = (cat: Omit<Category, 'id'>) => {
    const newCat: Category = {
      ...cat,
      id: `custom-${Date.now().toString(36)}`,
    };
    setCategories((prev) => [...prev, newCat]);
  };

  const handleDeleteCategory = (categoryId: string) => {
    const target = categories.find((c) => c.id === categoryId);
    if (!target || target.isDefault) return;
    const fallbackId = target.type === 'income' ? 'inc-other' : 'exp-other';
    setTransactions((prev) =>
      prev.map((tx) => (tx.categoryId === categoryId ? { ...tx, categoryId: fallbackId } : tx))
    );
    setCategories((prev) => prev.filter((c) => c.id !== categoryId));
    if (filter.categoryId === categoryId) {
      setFilter((prev) => ({ ...prev, categoryId: 'all' }));
    }
  };

  const handleImportData = (payload: {
    transactions: Transaction[];
    categories?: Category[];
    settings?: AppSettings;
    mode: 'merge' | 'replace';
  }) => {
    if (payload.mode === 'replace') {
      setTransactions(payload.transactions);
      if (payload.categories) setCategories(payload.categories);
      if (payload.settings) setSettings(payload.settings);
    } else {
      setTransactions((prev) => {
        const existingIds = new Set(prev.map((t) => t.id));
        const additions = payload.transactions.filter((t) => !existingIds.has(t.id));
        return [...additions, ...prev];
      });
      if (payload.categories) {
        setCategories((prev) => {
          const existingIds = new Set(prev.map((c) => c.id));
          const additions = payload.categories!.filter((c) => !existingIds.has(c.id));
          return [...prev, ...additions];
        });
      }
    }
  };

  const handleResetSampleData = () => {
    setTransactions(createSeedTransactions());
    setCategories(DEFAULT_CATEGORIES);
    setFilter({
      month: getCurrentMonthKey(),
      type: 'all',
      categoryId: 'all',
      keyword: '',
    });
  };

  const handleClearAllData = () => {
    setTransactions([]);
  };

  const navItems: { key: NavTab; label: string; mobileLabel: string; icon: React.ReactNode }[] = [
    { key: 'ledger', label: '帳本總覽', mobileLabel: '明細', icon: <LayoutList className="h-5 w-5" /> },
    { key: 'analytics', label: '統計圖表', mobileLabel: '統計', icon: <PieChart className="h-5 w-5" /> },
    { key: 'categories', label: '分類管理', mobileLabel: '分類', icon: <Tags className="h-5 w-5" /> },
    { key: 'backup', label: '備份設定', mobileLabel: '備份', icon: <Database className="h-5 w-5" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900 pb-24 lg:pb-12">
      {/* Desktop Top Bar (Strict 3-Zone Contract) */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:h-16 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('ledger');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            簡記帳
          </a>

          {/* Zone 2: Concise Single-Line Navigation */}
          <nav className="hidden lg:flex items-center gap-6" aria-label="主導覽列">
            {navItems.map((item) => {
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-teal-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-teal-700" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action (Desktop) / Compact PWA Action (Mobile) */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="lg:hidden">
              <PWAInstallButton />
            </div>
            <button
              type="button"
              onClick={handleOpenAdd}
              className="hidden lg:inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              新增記帳
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8 lg:pt-7 space-y-6">
        {(activeTab === 'ledger' || activeTab === 'analytics') && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500">
              <span>本機離線儲存已啟用</span>
              <span aria-hidden="true">·</span>
              <span>支援隨時匯出 JSON / CSV 備份</span>
            </div>
            <div className="hidden lg:block">
              <PWAInstallButton />
            </div>
          </div>
        )}

        {activeTab === 'ledger' && (
          <>
            <SummaryCards
              summary={summary}
              currency={settings.currency}
              selectedMonth={filter.month}
              availableMonths={availableMonths}
              monthlyBudget={settings.monthlyBudget}
              onMonthChange={(month) => setFilter((prev) => ({ ...prev, month }))}
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-7">
                <TransactionList
                  groups={groupedTransactions}
                  categories={categories}
                  currency={settings.currency}
                  filter={filter}
                  totalUnfilteredCount={transactions.length}
                  onFilterChange={setFilter}
                  onEditTransaction={handleOpenEdit}
                  onDeleteTransaction={handleDeleteTransaction}
                  onOpenAddModal={handleOpenAdd}
                />
              </div>

              <div className="lg:col-span-5">
                <ChartsPanel
                  transactions={transactions}
                  categories={categories}
                  currency={settings.currency}
                  selectedMonth={filter.month}
                  activeCategoryFilter={filter.categoryId}
                  onSelectCategoryFilter={(categoryId) =>
                    setFilter((prev) => ({ ...prev, categoryId }))
                  }
                />
              </div>
            </div>
          </>
        )}

        {activeTab === 'analytics' && (
          <>
            <SummaryCards
              summary={summary}
              currency={settings.currency}
              selectedMonth={filter.month}
              availableMonths={availableMonths}
              monthlyBudget={settings.monthlyBudget}
              onMonthChange={(month) => setFilter((prev) => ({ ...prev, month }))}
            />

            <ChartsPanel
              transactions={transactions}
              categories={categories}
              currency={settings.currency}
              selectedMonth={filter.month}
              activeCategoryFilter={filter.categoryId}
              onSelectCategoryFilter={(categoryId) => {
                setFilter((prev) => ({ ...prev, categoryId }));
                setActiveTab('ledger');
              }}
              expanded
            />
          </>
        )}

        {activeTab === 'categories' && (
          <CategoryManager
            categories={categories}
            onAddCategory={handleAddCategory}
            onDeleteCategory={handleDeleteCategory}
          />
        )}

        {activeTab === 'backup' && (
          <BackupSettingsPanel
            transactions={transactions}
            categories={categories}
            settings={settings}
            onUpdateSettings={setSettings}
            onImportData={handleImportData}
            onResetSampleData={handleResetSampleData}
            onClearAllData={handleClearAllData}
          />
        )}
      </main>

      {/* Mobile Bottom Thumb-Zone Navigation (Height 64px <= 15% cap with 56px top bar) */}
      <nav
        aria-label="行動版底部導覽列"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe lg:hidden"
      >
        <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center px-1">
          {navItems.slice(0, 2).map((item) => {
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                  isActive ? 'text-teal-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {item.icon}
                <span className="text-[11px] font-medium">{item.mobileLabel}</span>
              </button>
            );
          })}

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={handleOpenAdd}
              aria-label="新增記帳"
              className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-700 text-white shadow-md transition-transform active:scale-95 hover:bg-teal-800"
            >
              <Plus className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>

          {navItems.slice(2).map((item) => {
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                  isActive ? 'text-teal-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {item.icon}
                <span className="text-[11px] font-medium">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Quick Entry / Edit Modal */}
      <TransactionFormModal
        isOpen={isModalOpen}
        editingTransaction={editingTx}
        categories={categories}
        currency={settings.currency}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveTransaction}
      />

      {/* Undo Delete Toast */}
      {undoItem && (
        <UndoToast
          message={`已刪除「${undoItem.note || '記帳紀錄'}」`}
          onUndo={handleUndoDelete}
          onDismiss={() => setUndoItem(null)}
        />
      )}

      {/* Offline Status Indicator */}
      <OfflineIndicator />
    </div>
  );
}
