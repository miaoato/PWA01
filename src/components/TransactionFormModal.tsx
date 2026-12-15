import React, { useEffect, useState } from 'react';
import { Clock, X } from 'lucide-react';
import type { Category, Transaction, TransactionType } from '../types/ledger';
import { getCurrentLocalDatetime, validateTransactionInput } from '../utils/ledgerLogic';
import { CategoryIcon } from './CategoryIcon';

interface TransactionFormModalProps {
  isOpen: boolean;
  editingTransaction: Transaction | null;
  categories: Category[];
  currency: string;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    type: TransactionType;
    amount: number;
    categoryId: string;
    datetime: string;
    note: string;
  }) => void;
}

const QUICK_ADD_AMOUNTS = [50, 100, 500, 1000];

export const TransactionFormModal: React.FC<TransactionFormModalProps> = ({
  isOpen,
  editingTransaction,
  categories,
  currency,
  onClose,
  onSave,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [amountInput, setAmountInput] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [datetime, setDatetime] = useState<string>(getCurrentLocalDatetime());
  const [note, setNote] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmountInput(String(editingTransaction.amount));
      setCategoryId(editingTransaction.categoryId);
      setDatetime(editingTransaction.datetime);
      setNote(editingTransaction.note);
      setError(null);
    } else {
      setType('expense');
      setAmountInput('');
      const firstExpenseCat = categories.find((c) => c.type === 'expense');
      setCategoryId(firstExpenseCat?.id ?? '');
      setDatetime(getCurrentLocalDatetime());
      setNote('');
      setError(null);
    }
  }, [isOpen, editingTransaction, categories]);

  const filteredCategories = categories.filter((c) => c.type === type);

  const handleTypeSwitch = (nextType: TransactionType) => {
    setType(nextType);
    setError(null);
    const matchesCurrent = categories.some((c) => c.id === categoryId && c.type === nextType);
    if (!matchesCurrent) {
      const first = categories.find((c) => c.type === nextType);
      setCategoryId(first?.id ?? '');
    }
  };

  const handleQuickAdd = (delta: number) => {
    setError(null);
    const current = Number(amountInput);
    const base = Number.isFinite(current) && current > 0 ? current : 0;
    const next = Math.round((base + delta) * 100) / 100;
    setAmountInput(String(next));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateTransactionInput({
      amountInput,
      categoryId,
      datetime,
    });

    if (!result.valid) {
      setError(result.error ?? '請檢查輸入欄位');
      return;
    }

    onSave({
      id: editingTransaction?.id,
      type,
      amount: result.amount,
      categoryId,
      datetime,
      note: note.trim(),
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="flex max-h-[92vh] w-full flex-col rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:max-w-lg sm:rounded-2xl">
        {/* Mobile grab handle */}
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" aria-hidden="true" />

        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 id="tx-modal-title" className="text-lg font-semibold text-slate-900">
            {editingTransaction ? '編輯記帳紀錄' : '新增一筆記帳'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉記帳視窗"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Expense / Income Segmented Switch */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" role="group" aria-label="記帳類型">
            <button
              type="button"
              onClick={() => handleTypeSwitch('expense')}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                type === 'expense'
                  ? 'bg-white text-rose-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              支出
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('income')}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                type === 'income'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              收入
            </button>
          </div>

          {/* Amount Input + Quick Amount Buttons */}
          <div>
            <label htmlFor="tx-amount-input" className="block text-xs font-medium text-slate-600">
              金額（{currency}，支援小數點）
            </label>
            <div className="mt-1.5 flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 focus-within:border-teal-600 focus-within:bg-white">
              <span className="font-numeric text-lg font-semibold text-slate-500">{currency}</span>
              <input
                id="tx-amount-input"
                type="number"
                inputMode="decimal"
                step="0.01"
                placeholder="0"
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  if (error) setError(null);
                }}
                autoFocus
                className="no-spinner w-full bg-transparent py-3 pl-2 font-numeric text-2xl font-bold text-slate-900 placeholder:text-slate-300 focus:outline-none"
              />
              {amountInput && (
                <button
                  type="button"
                  onClick={() => setAmountInput('')}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-200 hover:text-slate-800"
                >
                  清除
                </button>
              )}
            </div>

            <div className="mt-2.5 flex flex-wrap gap-2">
              {QUICK_ADD_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleQuickAdd(val)}
                  className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-3 font-numeric text-xs font-medium text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                >
                  +{val}
                </button>
              ))}
            </div>
          </div>

          {/* Category Grid */}
          <div>
            <span className="block text-xs font-medium text-slate-600">選擇分類</span>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {filteredCategories.map((cat) => {
                const isSelected = categoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategoryId(cat.id);
                      if (error) setError(null);
                    }}
                    className={`flex min-h-[64px] flex-col items-center justify-center gap-1.5 rounded-xl border p-2 transition-all ${
                      isSelected
                        ? 'border-teal-600 bg-teal-50/70 text-slate-900 ring-1 ring-teal-600'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg"
                      style={{ backgroundColor: `${cat.color}1F`, color: cat.color }}
                    >
                      <CategoryIcon icon={cat.icon} className="h-4 w-4" />
                    </span>
                    <span className="w-full truncate text-center text-xs font-medium">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* DateTime */}
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="tx-datetime-input" className="block text-xs font-medium text-slate-600">
                日期與時間
              </label>
              <button
                type="button"
                onClick={() => setDatetime(getCurrentLocalDatetime())}
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800"
              >
                <Clock className="h-3 w-3" aria-hidden="true" />
                設為現在
              </button>
            </div>
            <input
              id="tx-datetime-input"
              type="datetime-local"
              value={datetime}
              onChange={(e) => {
                setDatetime(e.target.value);
                if (error) setError(null);
              }}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-numeric text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>

          {/* Note */}
          <div>
            <label htmlFor="tx-note-input" className="block text-xs font-medium text-slate-600">
              備註（選填）
            </label>
            <input
              id="tx-note-input"
              type="text"
              maxLength={80}
              placeholder="例如：午餐便當、捷運儲值、咖啡..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          <div className="flex items-center gap-3 pt-1 pb-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] flex-1 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              取消
            </button>
            <button
              type="submit"
              className="min-h-[48px] flex-[2] rounded-xl bg-teal-700 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800"
            >
              {editingTransaction ? '儲存變更' : '儲存紀錄'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
