import React, { useMemo, useState } from 'react';
import type { Category, Transaction, TransactionType } from '../types/ledger';
import {
  calculateCategoryBreakdown,
  calculateRecentTrend,
  formatCurrency,
} from '../utils/ledgerLogic';
import { CategoryIcon } from './CategoryIcon';

interface ChartsPanelProps {
  transactions: Transaction[];
  categories: Category[];
  currency: string;
  selectedMonth: string;
  activeCategoryFilter: string;
  onSelectCategoryFilter?: (categoryId: string) => void;
  expanded?: boolean;
}

export const ChartsPanel: React.FC<ChartsPanelProps> = ({
  transactions,
  categories,
  currency,
  selectedMonth,
  activeCategoryFilter,
  onSelectCategoryFilter,
  expanded = false,
}) => {
  const [breakdownType, setBreakdownType] = useState<TransactionType>('expense');
  const [hoveredCategoryId, setHoveredCategoryId] = useState<string | null>(null);
  const [hoveredTrendKey, setHoveredTrendKey] = useState<string | null>(null);

  const monthFilteredTx = useMemo(() => {
    if (selectedMonth === 'all') return transactions;
    return transactions.filter((t) => t.datetime.startsWith(selectedMonth));
  }, [transactions, selectedMonth]);

  const breakdown = useMemo(
    () => calculateCategoryBreakdown(monthFilteredTx, categories, breakdownType),
    [monthFilteredTx, categories, breakdownType]
  );

  const breakdownTotal = useMemo(
    () => breakdown.reduce((acc, item) => acc + item.amount, 0),
    [breakdown]
  );

  const trendData = useMemo(
    () => calculateRecentTrend(transactions, selectedMonth, expanded ? 14 : 7),
    [transactions, selectedMonth, expanded]
  );

  const maxTrendValue = useMemo(() => {
    let max = 0;
    for (const point of trendData) {
      if (point.income > max) max = point.income;
      if (point.expense > max) max = point.expense;
    }
    return max > 0 ? max : 1000;
  }, [trendData]);

  // SVG Donut Geometry
  const size = expanded ? 196 : 168;
  const strokeWidth = expanded ? 24 : 20;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    let accumulatedRatio = 0;
    return breakdown.map((item) => {
      const ratio = breakdownTotal > 0 ? item.amount / breakdownTotal : 0;
      const dashLength = ratio * circumference;
      const offset = -accumulatedRatio * circumference;
      accumulatedRatio += ratio;
      return {
        ...item,
        dashArray: `${Math.max(0, dashLength - 2)} ${circumference}`,
        dashOffset: offset,
      };
    });
  }, [breakdown, breakdownTotal, circumference]);

  const activeCategory = breakdown.find(
    (b) => b.categoryId === (hoveredCategoryId ?? activeCategoryFilter)
  );

  const activeTrendPoint = trendData.find((p) => p.key === hoveredTrendKey) ?? trendData[trendData.length - 1];

  return (
    <div className={expanded ? 'grid grid-cols-1 gap-6 lg:grid-cols-2' : 'space-y-6'}>
      {/* Donut Chart Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {breakdownType === 'expense' ? '支出分類佔比' : '收入分類佔比'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              點擊分類可篩選下方帳目明細
            </p>
          </div>
          <div className="inline-flex rounded-lg bg-slate-100 p-1" role="group" aria-label="圓餅圖收支類型切換">
            <button
              type="button"
              onClick={() => setBreakdownType('expense')}
              className={`min-h-[32px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                breakdownType === 'expense'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              支出
            </button>
            <button
              type="button"
              onClick={() => setBreakdownType('income')}
              className={`min-h-[32px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                breakdownType === 'income'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              收入
            </button>
          </div>
        </div>

        {breakdown.length === 0 ? (
          <div className="flex h-56 flex-col items-center justify-center text-center text-sm text-slate-500">
            <p>目前區間尚無{breakdownType === 'expense' ? '支出' : '收入'}資料</p>
          </div>
        ) : (
          <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
            <div className="relative shrink-0" style={{ width: size, height: size }}>
              <svg
                width={size}
                height={size}
                viewBox={`0 0 ${size} ${size}`}
                className="-rotate-90 transform"
                role="img"
                aria-label={`${breakdownType === 'expense' ? '支出' : '收入'}分類佔比甜甜圈圖`}
              >
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth={strokeWidth}
                />
                {segments.map((seg) => {
                  const isHighlighted =
                    hoveredCategoryId === seg.categoryId ||
                    activeCategoryFilter === seg.categoryId;
                  return (
                    <circle
                      key={seg.categoryId}
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={isHighlighted ? strokeWidth + 4 : strokeWidth}
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                      className="cursor-pointer transition-all duration-200"
                      opacity={
                        hoveredCategoryId && hoveredCategoryId !== seg.categoryId ? 0.4 : 1
                      }
                      onMouseEnter={() => setHoveredCategoryId(seg.categoryId)}
                      onMouseLeave={() => setHoveredCategoryId(null)}
                      onClick={() =>
                        onSelectCategoryFilter?.(
                          activeCategoryFilter === seg.categoryId ? 'all' : seg.categoryId
                        )
                      }
                    />
                  );
                })}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                <span className="text-xs font-medium text-slate-500">
                  {activeCategory ? activeCategory.name : breakdownType === 'expense' ? '總支出' : '總收入'}
                </span>
                <span className="mt-0.5 font-numeric text-base font-bold text-slate-900">
                  {formatCurrency(activeCategory ? activeCategory.amount : breakdownTotal, currency)}
                </span>
                {activeCategory && (
                  <span className="mt-0.5 font-numeric text-xs text-slate-500">
                    {activeCategory.percentage}%
                  </span>
                )}
              </div>
            </div>

            <div className="w-full flex-1 space-y-2">
              {breakdown.map((item) => {
                const isSelected = activeCategoryFilter === item.categoryId;
                return (
                  <button
                    key={item.categoryId}
                    type="button"
                    onMouseEnter={() => setHoveredCategoryId(item.categoryId)}
                    onMouseLeave={() => setHoveredCategoryId(null)}
                    onClick={() =>
                      onSelectCategoryFilter?.(isSelected ? 'all' : item.categoryId)
                    }
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors ${
                      isSelected
                        ? 'bg-teal-50 ring-1 ring-teal-200'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                        style={{ backgroundColor: `${item.color}1A`, color: item.color }}
                      >
                        <CategoryIcon icon={item.icon} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                        <p className="whitespace-nowrap font-numeric text-xs text-slate-500">
                          {item.percentage}% · {item.count} 筆
                        </p>
                      </div>
                    </div>
                    <span className="font-numeric text-sm font-semibold text-slate-900 shrink-0">
                      {formatCurrency(item.amount, currency)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Trend Bar Chart Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {selectedMonth === 'all' ? '各月收支趨勢' : '近期每日收支趨勢'}
            </h2>
            {activeTrendPoint ? (
              <p className="mt-0.5 font-numeric text-xs text-slate-500">
                {activeTrendPoint.label}：收入 {formatCurrency(activeTrendPoint.income, currency)} · 支出{' '}
                {formatCurrency(activeTrendPoint.expense, currency)}
              </p>
            ) : (
              <p className="mt-0.5 text-xs text-slate-500">收入與支出對比</p>
            )}
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" aria-hidden="true" />
              收入
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-rose-600" aria-hidden="true" />
              支出
            </span>
          </div>
        </div>

        {trendData.length === 0 ? (
          <div className="flex h-56 items-center justify-center text-sm text-slate-500">
            尚無趨勢資料
          </div>
        ) : (
          <div className="mt-5 pb-3">
            <div className="relative h-48 w-full">
              {/* Grid lines */}
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-6">
                {[1, 0.5, 0].map((step) => (
                  <div key={step} className="flex items-center gap-2">
                    <span className="w-12 text-right font-numeric text-[11px] text-slate-400">
                      {step === 0 ? '0' : formatCurrency(Math.round(maxTrendValue * step), '')}
                    </span>
                    <div className="h-px flex-1 bg-slate-100" />
                  </div>
                ))}
              </div>

              {/* Bars */}
              <div className="relative z-10 flex h-full items-end gap-1.5 pl-14 pb-6">
                {trendData.map((point) => {
                  const incHeight = point.income > 0 ? Math.max(4, Math.round((point.income / maxTrendValue) * 100)) : 0;
                  const expHeight = point.expense > 0 ? Math.max(4, Math.round((point.expense / maxTrendValue) * 100)) : 0;
                  const isHovered = hoveredTrendKey === point.key;

                  return (
                    <button
                      key={point.key}
                      type="button"
                      onMouseEnter={() => setHoveredTrendKey(point.key)}
                      onFocus={() => setHoveredTrendKey(point.key)}
                      onMouseLeave={() => setHoveredTrendKey(null)}
                      aria-label={`${point.label} 收入 ${formatCurrency(point.income, currency)} 支出 ${formatCurrency(point.expense, currency)}`}
                      className={`group relative flex h-full flex-1 flex-col items-center justify-end rounded-lg px-0.5 transition-colors ${
                        isHovered ? 'bg-slate-50' : ''
                      }`}
                    >
                      <div className="flex h-full w-full items-end justify-center gap-1 pt-2">
                        <div
                          className="w-2.5 rounded-t-sm bg-emerald-600 transition-all duration-200 sm:w-3"
                          style={{ height: `${incHeight}%` }}
                        />
                        <div
                          className="w-2.5 rounded-t-sm bg-rose-600 transition-all duration-200 sm:w-3"
                          style={{ height: `${expHeight}%` }}
                        />
                      </div>
                      <span className="absolute -bottom-6 font-numeric text-[11px] text-slate-500">
                        {point.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
