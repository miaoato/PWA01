import React from 'react';
import { ArrowDownRight, ArrowUpRight, Calendar, ChevronLeft, ChevronRight, Scale } from 'lucide-react';
import type { MonthlySummary } from '../types/ledger';
import { formatCurrency, formatMonthLabel } from '../utils/ledgerLogic';

interface SummaryCardsProps {
  summary: MonthlySummary;
  currency: string;
  selectedMonth: string;
  availableMonths: string[];
  monthlyBudget: number | null;
  onMonthChange: (month: string) => void;
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({
  summary,
  currency,
  selectedMonth,
  availableMonths,
  monthlyBudget,
  onMonthChange,
}) => {
  const showBudget = selectedMonth !== 'all' && monthlyBudget !== null && monthlyBudget > 0;
  const budgetRatio = showBudget ? Math.min(100, Math.round((summary.totalExpense / monthlyBudget) * 100)) : 0;
  const isOverBudget = showBudget && summary.totalExpense > monthlyBudget;

  const stepMonth = (delta: number) => {
    if (selectedMonth === 'all') {
      if (availableMonths.length > 0) onMonthChange(availableMonths[0]);
      return;
    }
    const [y, m] = selectedMonth.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    const nextKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    onMonthChange(nextKey);
  };

  const monthOptions = Array.from(
    new Set(selectedMonth === 'all' ? availableMonths : [selectedMonth, ...availableMonths])
  ).sort((a, b) => b.localeCompare(a));

  return (
    <section aria-label="收支摘要" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => stepMonth(-1)}
            aria-label="上一個月"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="relative flex items-center">
            <Calendar className="pointer-events-none absolute left-3 h-4 w-4 text-slate-500" aria-hidden="true" />
            <select
              aria-label="選擇統計月份"
              value={selectedMonth}
              onChange={(e) => onMonthChange(e.target.value)}
              className="h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-300 focus:border-teal-600 focus:outline-none"
            >
              <option value="all">全部月份</option>
              {monthOptions.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m)}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => stepMonth(1)}
            aria-label="下一個月"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs text-slate-500">
          共 <span className="font-numeric font-medium text-slate-800">{summary.transactionCount}</span> 筆收支紀錄
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {/* Net Balance */}
        <div className="col-span-2 rounded-2xl border border-slate-200 bg-white p-4 sm:col-span-1 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              {selectedMonth === 'all' ? '累計結餘' : '本月結餘'}
            </span>
            <Scale className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>
          <p
            data-testid="summary-net-balance"
            className={`mt-1.5 font-numeric text-2xl font-bold tracking-tight sm:mt-2 sm:text-3xl ${
              summary.netBalance < 0 ? 'text-rose-600' : 'text-slate-900'
            }`}
          >
            {formatCurrency(summary.netBalance, currency)}
          </p>
          {showBudget ? (
            <div className="mt-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>月預算使用</span>
                <span className={`font-numeric font-medium ${isOverBudget ? 'text-rose-600' : 'text-slate-700'}`}>
                  {budgetRatio}% · 上限 {formatCurrency(monthlyBudget, currency)}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isOverBudget ? 'bg-rose-600' : budgetRatio >= 80 ? 'bg-amber-500' : 'bg-teal-600'
                  }`}
                  style={{ width: `${budgetRatio}%` }}
                />
              </div>
            </div>
          ) : (
            <p className="mt-3 text-xs text-slate-500">
              收入減去支出的淨額
            </p>
          )}
        </div>

        {/* Total Income */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 sm:text-sm">
              {selectedMonth === 'all' ? '累計總收入' : '本月總收入'}
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 sm:h-7 sm:w-7">
              <ArrowDownRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            </span>
          </div>
          <p
            data-testid="summary-total-income"
            className="mt-1.5 font-numeric text-lg font-bold tracking-tight text-emerald-700 sm:mt-2 sm:text-2xl lg:text-3xl"
          >
            +{formatCurrency(summary.totalIncome, currency)}
          </p>
          <p className="mt-2 text-xs text-slate-500 sm:mt-3">
            共 <span className="font-numeric font-medium text-slate-700">{summary.incomeCount}</span> 筆收入
          </p>
        </div>

        {/* Total Expense */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 sm:text-sm">
              {selectedMonth === 'all' ? '累計總支出' : '本月總支出'}
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-rose-50 text-rose-600 sm:h-7 sm:w-7">
              <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            </span>
          </div>
          <p
            data-testid="summary-total-expense"
            className="mt-1.5 font-numeric text-lg font-bold tracking-tight text-rose-600 sm:mt-2 sm:text-2xl lg:text-3xl"
          >
            -{formatCurrency(summary.totalExpense, currency)}
          </p>
          <p className="mt-2 text-xs text-slate-500 sm:mt-3">
            共 <span className="font-numeric font-medium text-slate-700">{summary.expenseCount}</span> 筆支出
          </p>
        </div>
      </div>
    </section>
  );
};
