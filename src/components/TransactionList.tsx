import React from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { Category, DailyTransactionGroup, LedgerFilter, Transaction } from '../types/ledger';
import { formatCurrency, formatDateHeading } from '../utils/ledgerLogic';
import { CategoryIcon } from './CategoryIcon';

interface TransactionListProps {
  groups: DailyTransactionGroup[];
  categories: Category[];
  currency: string;
  filter: LedgerFilter;
  totalUnfilteredCount: number;
  onFilterChange: (next: LedgerFilter) => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (tx: Transaction) => void;
  onOpenAddModal: () => void;
}

export const TransactionList: React.FC<TransactionListProps> = ({
  groups,
  categories,
  currency,
  filter,
  totalUnfilteredCount,
  onFilterChange,
  onEditTransaction,
  onDeleteTransaction,
  onOpenAddModal,
}) => {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const availableCategoriesForType =
    filter.type === 'all' ? categories : categories.filter((c) => c.type === filter.type);

  const hasActiveSubFilters =
    filter.type !== 'all' || filter.categoryId !== 'all' || filter.keyword.trim() !== '';

  return (
    <section aria-label="帳目明細" className="rounded-2xl border border-slate-200 bg-white">
      {/* Filter Header */}
      <div className="border-b border-slate-100 p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">帳目明細</h2>

          {/* Type segmented filter */}
          <div className="inline-flex rounded-lg bg-slate-100 p-1" role="group" aria-label="依收支類型篩選">
            {(
              [
                { value: 'all', label: '全部' },
                { value: 'expense', label: '支出' },
                { value: 'income', label: '收入' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() =>
                  onFilterChange({
                    ...filter,
                    type: opt.value,
                    categoryId: 'all',
                  })
                }
                className={`min-h-[34px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                  filter.type === opt.value
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category + Keyword search row */}
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <select
            aria-label="依分類篩選"
            value={filter.categoryId}
            onChange={(e) => onFilterChange({ ...filter, categoryId: e.target.value })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-800 focus:border-teal-600 focus:bg-white focus:outline-none sm:w-44"
          >
            <option value="all">所有分類</option>
            {availableCategoriesForType.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}（{c.type === 'expense' ? '支出' : '收入'}）
              </option>
            ))}
          </select>

          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="搜尋備註、分類或金額"
              placeholder="搜尋備註、分類或金額..."
              value={filter.keyword}
              onChange={(e) => onFilterChange({ ...filter, keyword: e.target.value })}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
            {filter.keyword && (
              <button
                type="button"
                aria-label="清除搜尋關鍵字"
                onClick={() => onFilterChange({ ...filter, keyword: '' })}
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {hasActiveSubFilters && (
            <button
              type="button"
              onClick={() =>
                onFilterChange({
                  ...filter,
                  type: 'all',
                  categoryId: 'all',
                  keyword: '',
                })
              }
              className="h-10 rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
            >
              重置篩選
            </button>
          )}
        </div>
      </div>

      {/* Grouped Transaction Rows or Empty State */}
      {groups.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <Search className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900">
            {totalUnfilteredCount === 0 ? '目前還沒有任何記帳紀錄' : '找不到符合條件的帳目'}
          </h3>
          <p className="mt-1.5 max-w-sm text-sm text-slate-500">
            {totalUnfilteredCount === 0
              ? '點擊「新增記帳」開始記錄您的第一筆日常開銷或收入，資料會自動安全保存於本機。'
              : '試著調整月份、分類或清除搜尋關鍵字，看看其他期間的紀錄。'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {hasActiveSubFilters && (
              <button
                type="button"
                onClick={() =>
                  onFilterChange({
                    ...filter,
                    type: 'all',
                    categoryId: 'all',
                    keyword: '',
                  })
                }
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                顯示全部紀錄
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              新增記帳
            </button>
          </div>
        </div>
      ) : (
        <div className="divide-y divide-slate-100" data-testid="transaction-groups">
          {groups.map((group) => (
            <div key={group.date} className="py-2">
              {/* Day Group Header with Subtotals */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/80 px-4 py-2 text-xs sm:px-5">
                <span className="font-semibold text-slate-700">
                  {formatDateHeading(group.date)}
                </span>
                <div className="flex items-center gap-2 font-numeric text-slate-500">
                  {group.incomeTotal > 0 && (
                    <span className="text-emerald-700">
                      收入 +{formatCurrency(group.incomeTotal, currency)}
                    </span>
                  )}
                  {group.incomeTotal > 0 && group.expenseTotal > 0 && (
                    <span aria-hidden="true">·</span>
                  )}
                  {group.expenseTotal > 0 && (
                    <span className="text-rose-600">
                      支出 -{formatCurrency(group.expenseTotal, currency)}
                    </span>
                  )}
                </div>
              </div>

              {/* Day Transactions */}
              <ul className="divide-y divide-slate-100">
                {group.transactions.map((tx) => {
                  const cat = categoryMap.get(tx.categoryId);
                  const catName = cat?.name ?? '其他';
                  const catColor = cat?.color ?? '#64748B';
                  const timeStr = tx.datetime.slice(11, 16) || '00:00';
                  const itemLabel = tx.note ? `${catName}「${tx.note}」` : `${catName} ${formatCurrency(tx.amount, currency)}`;

                  return (
                    <li
                      key={tx.id}
                      className="group flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-slate-50/70 sm:px-5"
                    >
                      <button
                        type="button"
                        onClick={() => onEditTransaction(tx)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        aria-label={`編輯 ${itemLabel}`}
                      >
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                          style={{ backgroundColor: `${catColor}1A`, color: catColor }}
                        >
                          <CategoryIcon icon={cat?.icon ?? 'circle-ellipsis'} className="h-5 w-5" />
                        </span>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {catName}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            {tx.note ? (
                              <>
                                <span>{tx.note}</span>
                                <span aria-hidden="true"> · </span>
                              </>
                            ) : null}
                            <span className="font-numeric">{timeStr}</span>
                          </p>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                        <span
                          className={`font-numeric text-sm font-semibold sm:text-base ${
                            tx.type === 'income' ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatCurrency(tx.amount, currency)}
                        </span>

                        <button
                          type="button"
                          onClick={() => onEditTransaction(tx)}
                          aria-label={`修改 ${itemLabel}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(tx)}
                          aria-label={`刪除 ${itemLabel}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
