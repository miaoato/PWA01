import type { AppSettings, Category, Transaction } from '../types/ledger';
import { createSeedTransactions, DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '../constants/categories';

const STORAGE_KEYS = {
  transactions: 'simple_ledger_transactions_v1',
  categories: 'simple_ledger_categories_v1',
  settings: 'simple_ledger_settings_v1',
  initialized: 'simple_ledger_initialized_v1',
} as const;

export interface StoredLedgerState {
  transactions: Transaction[];
  categories: Category[];
  settings: AppSettings;
}

export function loadLedgerState(): StoredLedgerState {
  try {
    const initialized = localStorage.getItem(STORAGE_KEYS.initialized);
    const rawTx = localStorage.getItem(STORAGE_KEYS.transactions);
    const rawCat = localStorage.getItem(STORAGE_KEYS.categories);
    const rawSettings = localStorage.getItem(STORAGE_KEYS.settings);

    const categories: Category[] = rawCat
      ? JSON.parse(rawCat)
      : DEFAULT_CATEGORIES;

    const settings: AppSettings = rawSettings
      ? { ...DEFAULT_SETTINGS, ...JSON.parse(rawSettings) }
      : DEFAULT_SETTINGS;

    if (!initialized && !rawTx) {
      const seed = createSeedTransactions();
      localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(seed));
      localStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(categories));
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
      localStorage.setItem(STORAGE_KEYS.initialized, '1');
      return { transactions: seed, categories, settings };
    }

    const transactions: Transaction[] = rawTx ? JSON.parse(rawTx) : [];
    return {
      transactions: Array.isArray(transactions) ? transactions : [],
      categories: Array.isArray(categories) && categories.length > 0 ? categories : DEFAULT_CATEGORIES,
      settings,
    };
  } catch {
    return {
      transactions: createSeedTransactions(),
      categories: DEFAULT_CATEGORIES,
      settings: DEFAULT_SETTINGS,
    };
  }
}

export function saveTransactions(transactions: Transaction[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
    localStorage.setItem(STORAGE_KEYS.initialized, '1');
  } catch {
    // Ignore quota errors gracefully
  }
}

export function saveCategories(categories: Category[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(categories));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  } catch {
    // Ignore quota errors gracefully
  }
}
