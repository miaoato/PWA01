import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { CATEGORY_COLORS, CATEGORY_ICON_OPTIONS } from '../constants/categories';
import type { Category, CategoryIconKey, TransactionType } from '../types/ledger';
import { CategoryIcon } from './CategoryIcon';

interface CategoryManagerProps {
  categories: Category[];
  onAddCategory: (category: Omit<Category, 'id'>) => void;
  onDeleteCategory: (categoryId: string) => void;
}

export const CategoryManager: React.FC<CategoryManagerProps> = ({
  categories,
  onAddCategory,
  onDeleteCategory,
}) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [icon, setIcon] = useState<CategoryIconKey>('coffee');
  const [color, setColor] = useState<string>(CATEGORY_COLORS[0]);
  const [error, setError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const incomeCategories = categories.filter((c) => c.type === 'income');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('請輸入分類名稱');
      return;
    }
    if (trimmed.length > 12) {
      setError('分類名稱請勿超過 12 個字');
      return;
    }
    const duplicate = categories.some(
      (c) => c.type === type && c.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setError(`「${trimmed}」已存在於${type === 'expense' ? '支出' : '收入'}分類中`);
      return;
    }

    onAddCategory({
      name: trimmed,
      type,
      icon,
      color,
      isDefault: false,
    });
    setName('');
    setError(null);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Add Custom Category Form */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5">
        <h2 className="text-base font-semibold text-slate-900">新增自訂分類</h2>
        <p className="mt-1 text-xs text-slate-500">
          建立符合個人習慣的收支分類，新增後即可在快速記帳中使用。
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" role="group" aria-label="新分類類型">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors ${
                type === 'expense'
                  ? 'bg-white text-rose-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              支出分類
            </button>
            <button
              type="button"
              onClick={() => setType('income')}
              className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors ${
                type === 'income'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              收入分類
            </button>
          </div>

          <div>
            <label htmlFor="new-category-name" className="block text-xs font-medium text-slate-600">
              分類名稱
            </label>
            <input
              id="new-category-name"
              type="text"
              maxLength={12}
              placeholder="例如：寵物照護、咖啡、接案..."
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-600">選擇圖示</span>
            <div className="mt-2 grid grid-cols-6 gap-2">
              {CATEGORY_ICON_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  aria-label={`選擇圖示 ${opt.label}`}
                  onClick={() => setIcon(opt.key)}
                  className={`flex h-10 items-center justify-center rounded-xl border transition-colors ${
                    icon === opt.key
                      ? 'border-teal-600 bg-teal-50 text-teal-800 ring-1 ring-teal-600'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <CategoryIcon icon={opt.key} className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-600">代表色彩</span>
            <div className="mt-2 flex flex-wrap gap-2.5">
              {CATEGORY_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`選擇顏色 ${c}`}
                  onClick={() => setColor(c)}
                  className={`h-8 w-8 rounded-full transition-transform ${
                    color === c ? 'scale-110 ring-2 ring-slate-900 ring-offset-2' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            新增分類
          </button>
        </form>
      </section>

      {/* Existing Categories List */}
      <section className="space-y-6 lg:col-span-7">
        {[
          { title: '支出分類', list: expenseCategories },
          { title: '收入分類', list: incomeCategories },
        ].map((group) => (
          <div key={group.title} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">{group.title}</h3>
              <span className="font-numeric text-xs text-slate-500">{group.list.length} 個分類</span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {group.list.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                      style={{ backgroundColor: `${cat.color}1F`, color: cat.color }}
                    >
                      <CategoryIcon icon={cat.icon} className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{cat.name}</p>
                      <p className="text-xs text-slate-500">
                        {cat.isDefault ? '系統預設' : '自訂分類'}
                      </p>
                    </div>
                  </div>

                  {!cat.isDefault && (
                    pendingDeleteId === cat.id ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteCategory(cat.id);
                            setPendingDeleteId(null);
                          }}
                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-700"
                        >
                          確認刪除
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(null)}
                          className="rounded-lg bg-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-300"
                        >
                          取消
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPendingDeleteId(cat.id)}
                        aria-label={`刪除分類「${cat.name}」`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
};
