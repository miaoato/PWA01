export type TransactionType = 'expense' | 'income';

export type CategoryIconKey =
  | 'utensils'
  | 'bus'
  | 'home'
  | 'gamepad-2'
  | 'heart-pulse'
  | 'shopping-bag'
  | 'circle-ellipsis'
  | 'wallet'
  | 'gift'
  | 'trending-up'
  | 'coffee'
  | 'paw-print'
  | 'book-open'
  | 'plane'
  | 'sparkles'
  | 'dumbbell'
  | 'smartphone'
  | 'briefcase';

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: CategoryIconKey;
  color: string;
  isDefault?: boolean;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  /** Local datetime string in YYYY-MM-DDTHH:mm format */
  datetime: string;
  note: string;
  createdAt: number;
  updatedAt: number;
}

export interface AppSettings {
  currency: string;
  monthlyBudget: number | null;
}

export interface LedgerFilter {
  month: string; // 'YYYY-MM' or 'all'
  type: 'all' | TransactionType;
  categoryId: string; // 'all' or category id
  keyword: string;
}

export interface DailyTransactionGroup {
  date: string; // 'YYYY-MM-DD'
  transactions: Transaction[];
  expenseTotal: number;
  incomeTotal: number;
  netTotal: number;
}

export interface MonthlySummary {
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  transactionCount: number;
  expenseCount: number;
  incomeCount: number;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  color: string;
  icon: CategoryIconKey;
  amount: number;
  percentage: number;
  count: number;
}

export interface TrendDataPoint {
  key: string; // 'YYYY-MM-DD' or 'YYYY-MM'
  label: string;
  income: number;
  expense: number;
}

export interface LedgerBackupPayload {
  version: number;
  exportedAt: string;
  transactions: Transaction[];
  categories: Category[];
  settings: AppSettings;
}
