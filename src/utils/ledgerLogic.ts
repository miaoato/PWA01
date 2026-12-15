import type {
  AppSettings,
  Category,
  CategoryBreakdownItem,
  DailyTransactionGroup,
  LedgerBackupPayload,
  LedgerFilter,
  MonthlySummary,
  Transaction,
  TransactionType,
  TrendDataPoint,
} from '../types/ledger';
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '../constants/categories';

export function getCurrentLocalDatetime(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function getCurrentMonthKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function normalizeDatetime(input: string): string | null {
  const trimmed = input.trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const spaceMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})$/);
  if (spaceMatch) {
    return `${spaceMatch[1]}T${spaceMatch[2]}`;
  }
  const dateOnlyMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})$/);
  if (dateOnlyMatch) {
    return `${dateOnlyMatch[1]}T12:00`;
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return getCurrentLocalDatetime(parsed);
  }
  return null;
}

export interface TransactionValidationResult {
  valid: boolean;
  amount: number;
  error?: string;
}

export function validateTransactionInput(params: {
  amountInput: string | number;
  categoryId: string;
  datetime: string;
}): TransactionValidationResult {
  const rawAmount = typeof params.amountInput === 'number'
    ? params.amountInput
    : Number(String(params.amountInput).replace(/,/g, '').trim());

  if (!Number.isFinite(rawAmount) || Number.isNaN(rawAmount)) {
    return { valid: false, amount: 0, error: '請輸入有效的數字金額' };
  }
  if (rawAmount <= 0) {
    return { valid: false, amount: rawAmount, error: '金額必須大於 0' };
  }
  if (rawAmount > 999_999_999) {
    return { valid: false, amount: rawAmount, error: '金額超出系統支援上限' };
  }
  if (!params.categoryId.trim()) {
    return { valid: false, amount: rawAmount, error: '請選擇一個分類' };
  }
  const normalizedDate = normalizeDatetime(params.datetime);
  if (!normalizedDate) {
    return { valid: false, amount: rawAmount, error: '請輸入有效的日期與時間' };
  }

  const rounded = Math.round(rawAmount * 100) / 100;
  return { valid: true, amount: rounded };
}

export function formatCurrency(amount: number, currencySymbol = 'NT$'): string {
  const absVal = Math.abs(amount);
  const hasDecimals = Math.round(absVal * 100) % 100 !== 0;
  const formatted = new Intl.NumberFormat('zh-TW', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(absVal);

  return amount < 0 ? `-${currencySymbol}${formatted}` : `${currencySymbol}${formatted}`;
}

export function formatDateHeading(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  const weekdays = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
  const weekday = weekdays[date.getDay()] ?? '';

  const todayStr = getCurrentLocalDatetime().slice(0, 10);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = getCurrentLocalDatetime(yesterday).slice(0, 10);

  if (dateStr === todayStr) {
    return `今天 · ${m}月${d}日 ${weekday}`;
  }
  if (dateStr === yesterdayStr) {
    return `昨天 · ${m}月${d}日 ${weekday}`;
  }
  return `${y}年${m}月${d}日 ${weekday}`;
}

export function formatMonthLabel(monthKey: string): string {
  if (monthKey === 'all') return '全部月份';
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return `${y} 年 ${m} 月`;
}

export function getAvailableMonths(transactions: Transaction[], currentMonth: string = getCurrentMonthKey()): string[] {
  const set = new Set<string>([currentMonth]);
  for (const tx of transactions) {
    if (tx.datetime.length >= 7) {
      set.add(tx.datetime.slice(0, 7));
    }
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

export function filterTransactions(
  transactions: Transaction[],
  filter: LedgerFilter,
  categories: Category[]
): Transaction[] {
  const categoryNameMap = new Map(categories.map((c) => [c.id, c.name.toLowerCase()]));
  const keyword = filter.keyword.trim().toLowerCase();

  return transactions
    .filter((tx) => {
      if (filter.month !== 'all' && !tx.datetime.startsWith(filter.month)) {
        return false;
      }
      if (filter.type !== 'all' && tx.type !== filter.type) {
        return false;
      }
      if (filter.categoryId !== 'all' && tx.categoryId !== filter.categoryId) {
        return false;
      }
      if (keyword) {
        const noteMatch = tx.note.toLowerCase().includes(keyword);
        const catMatch = (categoryNameMap.get(tx.categoryId) ?? '').includes(keyword);
        const amountMatch = String(tx.amount).includes(keyword);
        if (!noteMatch && !catMatch && !amountMatch) {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => {
      const dateCmp = b.datetime.localeCompare(a.datetime);
      if (dateCmp !== 0) return dateCmp;
      return b.createdAt - a.createdAt;
    });
}

export function groupTransactionsByDate(transactions: Transaction[]): DailyTransactionGroup[] {
  const map = new Map<string, DailyTransactionGroup>();

  for (const tx of transactions) {
    const dateKey = tx.datetime.slice(0, 10);
    let group = map.get(dateKey);
    if (!group) {
      group = {
        date: dateKey,
        transactions: [],
        expenseTotal: 0,
        incomeTotal: 0,
        netTotal: 0,
      };
      map.set(dateKey, group);
    }
    group.transactions.push(tx);
    if (tx.type === 'expense') {
      group.expenseTotal = Math.round((group.expenseTotal + tx.amount) * 100) / 100;
    } else {
      group.incomeTotal = Math.round((group.incomeTotal + tx.amount) * 100) / 100;
    }
    group.netTotal = Math.round((group.incomeTotal - group.expenseTotal) * 100) / 100;
  }

  return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
}

export function calculateMonthlySummary(transactions: Transaction[]): MonthlySummary {
  let totalIncome = 0;
  let totalExpense = 0;
  let expenseCount = 0;
  let incomeCount = 0;

  for (const tx of transactions) {
    if (tx.type === 'income') {
      totalIncome += tx.amount;
      incomeCount += 1;
    } else {
      totalExpense += tx.amount;
      expenseCount += 1;
    }
  }

  totalIncome = Math.round(totalIncome * 100) / 100;
  totalExpense = Math.round(totalExpense * 100) / 100;

  return {
    totalIncome,
    totalExpense,
    netBalance: Math.round((totalIncome - totalExpense) * 100) / 100,
    transactionCount: transactions.length,
    expenseCount,
    incomeCount,
  };
}

export function calculateCategoryBreakdown(
  transactions: Transaction[],
  categories: Category[],
  type: TransactionType = 'expense'
): CategoryBreakdownItem[] {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const totals = new Map<string, { amount: number; count: number }>();
  let grandTotal = 0;

  for (const tx of transactions) {
    if (tx.type !== type) continue;
    grandTotal += tx.amount;
    const prev = totals.get(tx.categoryId) ?? { amount: 0, count: 0 };
    totals.set(tx.categoryId, {
      amount: Math.round((prev.amount + tx.amount) * 100) / 100,
      count: prev.count + 1,
    });
  }

  if (grandTotal <= 0) return [];

  const items: CategoryBreakdownItem[] = [];
  for (const [categoryId, stat] of totals.entries()) {
    const cat = catMap.get(categoryId);
    items.push({
      categoryId,
      name: cat?.name ?? '未分類',
      color: cat?.color ?? '#64748B',
      icon: cat?.icon ?? 'circle-ellipsis',
      amount: stat.amount,
      percentage: Math.round((stat.amount / grandTotal) * 1000) / 10,
      count: stat.count,
    });
  }

  return items.sort((a, b) => b.amount - a.amount);
}

export function calculateRecentTrend(
  transactions: Transaction[],
  selectedMonth: string,
  daysCount = 7
): TrendDataPoint[] {
  if (selectedMonth === 'all') {
    // Group by last 6 months
    const monthTotals = new Map<string, { income: number; expense: number }>();
    for (const tx of transactions) {
      const mKey = tx.datetime.slice(0, 7);
      const curr = monthTotals.get(mKey) ?? { income: 0, expense: 0 };
      if (tx.type === 'income') curr.income += tx.amount;
      else curr.expense += tx.amount;
      monthTotals.set(mKey, curr);
    }
    return Array.from(monthTotals.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([key, val]) => {
        const [, m] = key.split('-').map(Number);
        return {
          key,
          label: `${m}月`,
          income: Math.round(val.income * 100) / 100,
          expense: Math.round(val.expense * 100) / 100,
        };
      });
  }

  // Build daily points for the selected month (latest days up to today or end of month)
  const monthTx = transactions.filter((t) => t.datetime.startsWith(selectedMonth));
  const dailyMap = new Map<string, { income: number; expense: number }>();
  for (const tx of monthTx) {
    const dKey = tx.datetime.slice(0, 10);
    const curr = dailyMap.get(dKey) ?? { income: 0, expense: 0 };
    if (tx.type === 'income') curr.income += tx.amount;
    else curr.expense += tx.amount;
    dailyMap.set(dKey, curr);
  }

  const [y, m] = selectedMonth.split('-').map(Number);
  const currentMonth = getCurrentMonthKey();
  const daysInMonth = new Date(y, m, 0).getDate();
  const anchorDay = selectedMonth === currentMonth ? Math.min(new Date().getDate(), daysInMonth) : daysInMonth;

  const startDay = Math.max(1, anchorDay - daysCount + 1);
  const points: TrendDataPoint[] = [];

  for (let d = startDay; d <= anchorDay; d++) {
    const key = `${selectedMonth}-${String(d).padStart(2, '0')}`;
    const val = dailyMap.get(key) ?? { income: 0, expense: 0 };
    points.push({
      key,
      label: `${m}/${d}`,
      income: Math.round(val.income * 100) / 100,
      expense: Math.round(val.expense * 100) / 100,
    });
  }

  return points;
}

function escapeCSVCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTransactionsToCSV(transactions: Transaction[], categories: Category[]): string {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const headers = ['id', '類型', '金額', '分類ID', '分類名稱', '日期時間', '備註'];
  const rows = [...transactions]
    .sort((a, b) => b.datetime.localeCompare(a.datetime))
    .map((tx) => [
      escapeCSVCell(tx.id),
      escapeCSVCell(tx.type === 'expense' ? '支出' : '收入'),
      escapeCSVCell(tx.amount),
      escapeCSVCell(tx.categoryId),
      escapeCSVCell(catMap.get(tx.categoryId) ?? '其他'),
      escapeCSVCell(tx.datetime),
      escapeCSVCell(tx.note),
    ].join(','));

  // UTF-8 BOM for clean Traditional Chinese rendering in Excel
  return `\uFEFF${[headers.join(','), ...rows].join('\n')}`;
}

function parseCSVLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      cells.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current);
  return cells;
}

export function parseTransactionsFromCSV(
  csvText: string,
  existingCategories: Category[]
): { transactions: Transaction[]; skipped: number } {
  const cleanText = csvText.replace(/^\uFEFF/, '').trim();
  if (!cleanText) {
    throw new Error('CSV 檔案內容為空');
  }

  const lines = cleanText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error('CSV 檔案缺少資料列');
  }

  const headers = parseCSVLine(lines[0]).map((h) => h.trim().toLowerCase());
  const findCol = (aliases: string[]) => headers.findIndex((h) => aliases.includes(h));

  const idxId = findCol(['id']);
  const idxType = findCol(['類型', 'type']);
  const idxAmount = findCol(['金額', 'amount']);
  const idxCatId = findCol(['分類id', 'categoryid', 'category_id']);
  const idxCatName = findCol(['分類名稱', '分類', 'category', 'categoryname']);
  const idxDatetime = findCol(['日期時間', '日期', 'datetime', 'date']);
  const idxNote = findCol(['備註', 'note', 'memo']);

  if (idxAmount === -1 || idxDatetime === -1) {
    throw new Error('CSV 欄位格式不符，至少需包含「金額」與「日期時間」欄位');
  }

  const catById = new Map(existingCategories.map((c) => [c.id, c]));
  const catByNameAndType = new Map(
    existingCategories.map((c) => [`${c.type}:${c.name}`, c])
  );

  const imported: Transaction[] = [];
  let skipped = 0;
  const now = Date.now();

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    const rawType = idxType >= 0 ? (cols[idxType] ?? '').trim().toLowerCase() : 'expense';
    const type: TransactionType =
      rawType === 'income' || rawType === '收入' ? 'income' : 'expense';

    const amountVal = Number((cols[idxAmount] ?? '').replace(/,/g, '').trim());
    const datetimeVal = normalizeDatetime(cols[idxDatetime] ?? '');
    if (!Number.isFinite(amountVal) || amountVal <= 0 || !datetimeVal) {
      skipped += 1;
      continue;
    }

    const rawCatId = idxCatId >= 0 ? (cols[idxCatId] ?? '').trim() : '';
    const rawCatName = idxCatName >= 0 ? (cols[idxCatName] ?? '').trim() : '';
    let matchedCat = rawCatId ? catById.get(rawCatId) : undefined;
    if (!matchedCat && rawCatName) {
      matchedCat = catByNameAndType.get(`${type}:${rawCatName}`);
    }
    const fallbackCatId = type === 'income' ? 'inc-other' : 'exp-other';

    imported.push({
      id: (idxId >= 0 && cols[idxId]?.trim()) || `csv-${now}-${i}`,
      type,
      amount: Math.round(amountVal * 100) / 100,
      categoryId: matchedCat?.id ?? fallbackCatId,
      datetime: datetimeVal,
      note: idxNote >= 0 ? (cols[idxNote] ?? '').trim() : '',
      createdAt: now + i,
      updatedAt: now + i,
    });
  }

  if (imported.length === 0) {
    throw new Error('未能從 CSV 解析出任何有效記帳紀錄');
  }

  return { transactions: imported, skipped };
}

export function exportBackupToJSON(
  transactions: Transaction[],
  categories: Category[],
  settings: AppSettings
): string {
  const payload: LedgerBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    transactions,
    categories,
    settings,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackupFromJSON(jsonText: string): LedgerBackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('JSON 格式無效，請確認檔案未損毀');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('備份檔案結構不正確');
  }

  const obj = parsed as Partial<LedgerBackupPayload>;
  if (!Array.isArray(obj.transactions)) {
    throw new Error('備份檔案缺少 transactions 陣列');
  }

  const validTransactions: Transaction[] = [];
  for (let i = 0; i < obj.transactions.length; i++) {
    const item = obj.transactions[i];
    if (!item || typeof item !== 'object') continue;
    const type: TransactionType = item.type === 'income' ? 'income' : 'expense';
    const amount = Number(item.amount);
    const datetime = normalizeDatetime(String(item.datetime ?? ''));
    if (!Number.isFinite(amount) || amount <= 0 || !datetime) continue;
    validTransactions.push({
      id: typeof item.id === 'string' && item.id.trim() ? item.id : `json-${Date.now()}-${i}`,
      type,
      amount: Math.round(amount * 100) / 100,
      categoryId:
        typeof item.categoryId === 'string' && item.categoryId.trim()
          ? item.categoryId
          : type === 'income'
            ? 'inc-other'
            : 'exp-other',
      datetime,
      note: typeof item.note === 'string' ? item.note : '',
      createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
      updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
    });
  }

  const categories = Array.isArray(obj.categories) && obj.categories.length > 0
    ? obj.categories.filter(
        (c): c is Category =>
          Boolean(c && typeof c.id === 'string' && typeof c.name === 'string' && (c.type === 'expense' || c.type === 'income'))
      )
    : DEFAULT_CATEGORIES;

  const settings: AppSettings = {
    currency: typeof obj.settings?.currency === 'string' ? obj.settings.currency : DEFAULT_SETTINGS.currency,
    monthlyBudget:
      typeof obj.settings?.monthlyBudget === 'number' && obj.settings.monthlyBudget > 0
        ? obj.settings.monthlyBudget
        : obj.settings?.monthlyBudget === null
          ? null
          : DEFAULT_SETTINGS.monthlyBudget,
  };

  return {
    version: typeof obj.version === 'number' ? obj.version : 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    transactions: validTransactions,
    categories,
    settings,
  };
}
