import type { AppSettings, Category, CategoryIconKey, Transaction } from '../types/ledger';

export const CATEGORY_COLORS: string[] = [
  '#E11D48', // Rose
  '#EA580C', // Orange
  '#D97706', // Amber
  '#059669', // Emerald
  '#0D9488', // Teal
  '#0284C7', // Sky
  '#2563EB', // Blue
  '#4F46E5', // Indigo
  '#7C3AED', // Violet
  '#64748B', // Slate
];

export const CATEGORY_ICON_OPTIONS: { key: CategoryIconKey; label: string }[] = [
  { key: 'utensils', label: '餐飲' },
  { key: 'coffee', label: '飲品' },
  { key: 'bus', label: '交通' },
  { key: 'home', label: '居住' },
  { key: 'shopping-bag', label: '購物' },
  { key: 'gamepad-2', label: '娛樂' },
  { key: 'heart-pulse', label: '醫療' },
  { key: 'book-open', label: '學習' },
  { key: 'paw-print', label: '寵物' },
  { key: 'plane', label: '旅遊' },
  { key: 'dumbbell', label: '運動' },
  { key: 'smartphone', label: '數位' },
  { key: 'wallet', label: '薪資' },
  { key: 'gift', label: '獎金' },
  { key: 'trending-up', label: '投資' },
  { key: 'briefcase', label: '副業' },
  { key: 'sparkles', label: '生活' },
  { key: 'circle-ellipsis', label: '其他' },
];

export const DEFAULT_CATEGORIES: Category[] = [
  // Expense categories
  { id: 'exp-food', name: '餐飲', type: 'expense', icon: 'utensils', color: '#EA580C', isDefault: true },
  { id: 'exp-transport', name: '交通', type: 'expense', icon: 'bus', color: '#0284C7', isDefault: true },
  { id: 'exp-housing', name: '居住', type: 'expense', icon: 'home', color: '#4F46E5', isDefault: true },
  { id: 'exp-entertainment', name: '娛樂', type: 'expense', icon: 'gamepad-2', color: '#7C3AED', isDefault: true },
  { id: 'exp-medical', name: '醫療', type: 'expense', icon: 'heart-pulse', color: '#E11D48', isDefault: true },
  { id: 'exp-shopping', name: '購物', type: 'expense', icon: 'shopping-bag', color: '#D97706', isDefault: true },
  { id: 'exp-other', name: '其他', type: 'expense', icon: 'circle-ellipsis', color: '#64748B', isDefault: true },
  // Income categories
  { id: 'inc-salary', name: '薪水', type: 'income', icon: 'wallet', color: '#059669', isDefault: true },
  { id: 'inc-bonus', name: '獎金', type: 'income', icon: 'gift', color: '#0D9488', isDefault: true },
  { id: 'inc-invest', name: '投資', type: 'income', icon: 'trending-up', color: '#2563EB', isDefault: true },
  { id: 'inc-other', name: '其他', type: 'income', icon: 'circle-ellipsis', color: '#64748B', isDefault: true },
];

export const DEFAULT_SETTINGS: AppSettings = {
  currency: 'NT$',
  monthlyBudget: 35000,
};

export const CURRENCY_OPTIONS = [
  { code: 'NT$', label: '新台幣 (NT$)' },
  { code: 'USD$', label: '美元 (USD$)' },
  { code: 'HK$', label: '港幣 (HK$)' },
  { code: '¥', label: '日圓 (¥)' },
];

export function createSeedTransactions(referenceDate: Date = new Date()): Transaction[] {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const todayDay = referenceDate.getDate();

  const clampDay = (offsetDays: number) => {
    const d = new Date(year, referenceDate.getMonth(), Math.max(1, todayDay - offsetDays));
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const monthFirst = `${year}-${month}-01`;
  const monthFifth = `${year}-${month}-${String(Math.min(5, todayDay)).padStart(2, '0')}`;
  const d0 = clampDay(0);
  const d1 = clampDay(1);
  const d2 = clampDay(2);
  const d4 = clampDay(4);
  const nowTs = referenceDate.getTime();

  return [
    {
      id: 'seed-1',
      type: 'expense',
      amount: 145,
      categoryId: 'exp-food',
      datetime: `${d0}T12:25`,
      note: '健康便當與無糖綠茶',
      createdAt: nowTs - 1000 * 60 * 60 * 3,
      updatedAt: nowTs - 1000 * 60 * 60 * 3,
    },
    {
      id: 'seed-2',
      type: 'expense',
      amount: 60,
      categoryId: 'exp-transport',
      datetime: `${d0}T08:40`,
      note: '捷運通勤單程儲值',
      createdAt: nowTs - 1000 * 60 * 60 * 6,
      updatedAt: nowTs - 1000 * 60 * 60 * 6,
    },
    {
      id: 'seed-3',
      type: 'expense',
      amount: 320,
      categoryId: 'exp-food',
      datetime: `${d1}T19:15`,
      note: '巷口牛肉麵與小菜',
      createdAt: nowTs - 1000 * 60 * 60 * 24,
      updatedAt: nowTs - 1000 * 60 * 60 * 24,
    },
    {
      id: 'seed-4',
      type: 'expense',
      amount: 890,
      categoryId: 'exp-shopping',
      datetime: `${d1}T15:30`,
      note: '日用品與補充包採購',
      createdAt: nowTs - 1000 * 60 * 60 * 28,
      updatedAt: nowTs - 1000 * 60 * 60 * 28,
    },
    {
      id: 'seed-5',
      type: 'income',
      amount: 3200,
      categoryId: 'inc-invest',
      datetime: `${d2}T10:00`,
      note: '高股息 ETF 季配息入帳',
      createdAt: nowTs - 1000 * 60 * 60 * 48,
      updatedAt: nowTs - 1000 * 60 * 60 * 48,
    },
    {
      id: 'seed-6',
      type: 'expense',
      amount: 450,
      categoryId: 'exp-entertainment',
      datetime: `${d2}T20:10`,
      note: '電影票與爆米花',
      createdAt: nowTs - 1000 * 60 * 60 * 50,
      updatedAt: nowTs - 1000 * 60 * 60 * 50,
    },
    {
      id: 'seed-7',
      type: 'expense',
      amount: 250,
      categoryId: 'exp-medical',
      datetime: `${d4}T16:45`,
      note: '牙科定期洗牙掛號費',
      createdAt: nowTs - 1000 * 60 * 60 * 96,
      updatedAt: nowTs - 1000 * 60 * 60 * 96,
    },
    {
      id: 'seed-8',
      type: 'expense',
      amount: 14500,
      categoryId: 'exp-housing',
      datetime: `${monthFifth}T09:00`,
      note: '本月房租與管理費',
      createdAt: nowTs - 1000 * 60 * 60 * 140,
      updatedAt: nowTs - 1000 * 60 * 60 * 140,
    },
    {
      id: 'seed-9',
      type: 'income',
      amount: 58000,
      categoryId: 'inc-salary',
      datetime: `${monthFirst}T09:05`,
      note: '本月薪資入帳',
      createdAt: nowTs - 1000 * 60 * 60 * 200,
      updatedAt: nowTs - 1000 * 60 * 60 * 200,
    },
  ];
}
