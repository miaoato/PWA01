import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCategoryBreakdown,
  calculateMonthlySummary,
  calculateRecentTrend,
  exportBackupToJSON,
  exportTransactionsToCSV,
  filterTransactions,
  formatCurrency,
  groupTransactionsByDate,
  parseBackupFromJSON,
  parseTransactionsFromCSV,
  validateTransactionInput,
} from './ledgerLogic';
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '../constants/categories';
import type { Transaction } from '../types/ledger';

const sampleTx: Transaction[] = [
  {
    id: 't1',
    type: 'expense',
    amount: 120.5,
    categoryId: 'exp-food',
    datetime: '2026-12-14T12:30',
    note: '牛肉麵午餐',
    createdAt: 1000,
    updatedAt: 1000,
  },
  {
    id: 't2',
    type: 'expense',
    amount: 50,
    categoryId: 'exp-transport',
    datetime: '2026-12-14T08:30',
    note: '捷運通勤',
    createdAt: 900,
    updatedAt: 900,
  },
  {
    id: 't3',
    type: 'income',
    amount: 50000,
    categoryId: 'inc-salary',
    datetime: '2026-12-05T09:00',
    note: '12月薪資',
    createdAt: 800,
    updatedAt: 800,
  },
  {
    id: 't4',
    type: 'expense',
    amount: 300,
    categoryId: 'exp-food',
    datetime: '2026-11-28T19:00',
    note: '上月聚餐',
    createdAt: 700,
    updatedAt: 700,
  },
];

test('validateTransactionInput rejects zero, negative, and invalid amounts', () => {
  assert.equal(
    validateTransactionInput({ amountInput: '0', categoryId: 'exp-food', datetime: '2026-12-14T12:00' }).valid,
    false
  );
  assert.equal(
    validateTransactionInput({ amountInput: '-50', categoryId: 'exp-food', datetime: '2026-12-14T12:00' }).valid,
    false
  );
  assert.equal(
    validateTransactionInput({ amountInput: 'abc', categoryId: 'exp-food', datetime: '2026-12-14T12:00' }).valid,
    false
  );
  const ok = validateTransactionInput({ amountInput: '285.567', categoryId: 'exp-food', datetime: '2026-12-14T12:00' });
  assert.equal(ok.valid, true);
  assert.equal(ok.amount, 285.57);
});

test('formatCurrency formats integers and decimals cleanly', () => {
  assert.equal(formatCurrency(1250), 'NT$1,250');
  assert.equal(formatCurrency(285.5), 'NT$285.50');
  assert.equal(formatCurrency(-300), '-NT$300');
});

test('filterTransactions filters by month, type, category, and keyword', () => {
  const decAll = filterTransactions(
    sampleTx,
    { month: '2026-12', type: 'all', categoryId: 'all', keyword: '' },
    DEFAULT_CATEGORIES
  );
  assert.equal(decAll.length, 3);

  const decFood = filterTransactions(
    sampleTx,
    { month: '2026-12', type: 'expense', categoryId: 'exp-food', keyword: '' },
    DEFAULT_CATEGORIES
  );
  assert.equal(decFood.length, 1);
  assert.equal(decFood[0].id, 't1');

  const keywordSearch = filterTransactions(
    sampleTx,
    { month: 'all', type: 'all', categoryId: 'all', keyword: '餐飲' },
    DEFAULT_CATEGORIES
  );
  assert.equal(keywordSearch.length, 2);
});

test('groupTransactionsByDate computes daily subtotals accurately', () => {
  const decTx = filterTransactions(
    sampleTx,
    { month: '2026-12', type: 'all', categoryId: 'all', keyword: '' },
    DEFAULT_CATEGORIES
  );
  const groups = groupTransactionsByDate(decTx);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].date, '2026-12-14');
  assert.equal(groups[0].expenseTotal, 170.5);
  assert.equal(groups[0].incomeTotal, 0);
  assert.equal(groups[0].netTotal, -170.5);
});

test('calculateMonthlySummary and calculateCategoryBreakdown compute totals and percentages', () => {
  const decTx = filterTransactions(
    sampleTx,
    { month: '2026-12', type: 'all', categoryId: 'all', keyword: '' },
    DEFAULT_CATEGORIES
  );
  const summary = calculateMonthlySummary(decTx);
  assert.equal(summary.totalIncome, 50000);
  assert.equal(summary.totalExpense, 170.5);
  assert.equal(summary.netBalance, 49829.5);

  const breakdown = calculateCategoryBreakdown(decTx, DEFAULT_CATEGORIES, 'expense');
  assert.equal(breakdown.length, 2);
  assert.equal(breakdown[0].categoryId, 'exp-food');
  assert.equal(breakdown[0].amount, 120.5);
});

test('calculateRecentTrend returns multi-day or multi-month points', () => {
  const allTrend = calculateRecentTrend(sampleTx, 'all');
  assert.equal(allTrend.length, 2);
  assert.equal(allTrend[0].key, '2026-11');
  assert.equal(allTrend[1].key, '2026-12');
});

test('CSV and JSON export/import round-trip cleanly', () => {
  const csv = exportTransactionsToCSV(sampleTx, DEFAULT_CATEGORIES);
  const parsedCSV = parseTransactionsFromCSV(csv, DEFAULT_CATEGORIES);
  assert.equal(parsedCSV.skipped, 0);
  assert.equal(parsedCSV.transactions.length, 4);
  assert.equal(parsedCSV.transactions[0].note, '牛肉麵午餐');

  const json = exportBackupToJSON(sampleTx, DEFAULT_CATEGORIES, DEFAULT_SETTINGS);
  const parsedJSON = parseBackupFromJSON(json);
  assert.equal(parsedJSON.transactions.length, 4);
  assert.equal(parsedJSON.categories.length, DEFAULT_CATEGORIES.length);
  assert.equal(parsedJSON.settings.currency, 'NT$');
});
