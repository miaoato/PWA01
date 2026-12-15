import React, { useRef, useState } from 'react';
import { Download, FileSpreadsheet, FileUp, RotateCcw, Trash2 } from 'lucide-react';
import { CURRENCY_OPTIONS } from '../constants/categories';
import type { AppSettings, Category, Transaction } from '../types/ledger';
import {
  exportBackupToJSON,
  exportTransactionsToCSV,
  parseBackupFromJSON,
  parseTransactionsFromCSV,
} from '../utils/ledgerLogic';
import { PWAInstallButton } from './PWAInstallButton';

interface BackupSettingsPanelProps {
  transactions: Transaction[];
  categories: Category[];
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onImportData: (payload: {
    transactions: Transaction[];
    categories?: Category[];
    settings?: AppSettings;
    mode: 'merge' | 'replace';
  }) => void;
  onResetSampleData: () => void;
  onClearAllData: () => void;
}

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const BackupSettingsPanel: React.FC<BackupSettingsPanelProps> = ({
  transactions,
  categories,
  settings,
  onUpdateSettings,
  onImportData,
  onResetSampleData,
  onClearAllData,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [budgetInput, setBudgetInput] = useState<string>(
    settings.monthlyBudget !== null ? String(settings.monthlyBudget) : ''
  );
  const [confirmClear, setConfirmClear] = useState(false);

  const todayTag = new Date().toISOString().slice(0, 10);

  const handleExportJSON = () => {
    const json = exportBackupToJSON(transactions, categories, settings);
    triggerDownload(json, `simple-ledger-backup-${todayTag}.json`, 'application/json;charset=utf-8');
    setFeedback({
      type: 'success',
      message: `已匯出完整 JSON 備份（共 ${transactions.length} 筆紀錄）。`,
    });
  };

  const handleExportCSV = () => {
    const csv = exportTransactionsToCSV(transactions, categories);
    triggerDownload(csv, `simple-ledger-${todayTag}.csv`, 'text/csv;charset=utf-8');
    setFeedback({
      type: 'success',
      message: `已匯出 CSV 試算表檔案（共 ${transactions.length} 筆紀錄）。`,
    });
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const lowerName = file.name.toLowerCase();

      if (lowerName.endsWith('.json')) {
        const parsed = parseBackupFromJSON(text);
        onImportData({
          transactions: parsed.transactions,
          categories: parsed.categories,
          settings: parsed.settings,
          mode: importMode,
        });
        setFeedback({
          type: 'success',
          message: `已從 JSON 成功${importMode === 'merge' ? '合併' : '還原'} ${parsed.transactions.length} 筆記帳紀錄。`,
        });
      } else if (lowerName.endsWith('.csv')) {
        const { transactions: parsedTx, skipped } = parseTransactionsFromCSV(text, categories);
        onImportData({
          transactions: parsedTx,
          mode: importMode,
        });
        setFeedback({
          type: 'success',
          message: `已從 CSV 成功匯入 ${parsedTx.length} 筆紀錄${skipped > 0 ? `（略過 ${skipped} 筆格式異常列）` : ''}。`,
        });
      } else {
        setFeedback({
          type: 'error',
          message: '不支援的檔案格式，請選擇 .json 或 .csv 檔案。',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : '匯入檔案失敗，請確認檔案格式。',
      });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleBudgetSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = budgetInput.trim();
    if (!trimmed) {
      onUpdateSettings({ ...settings, monthlyBudget: null });
      setFeedback({ type: 'success', message: '已關閉每月預算上限提示。' });
      return;
    }
    const num = Number(trimmed);
    if (!Number.isFinite(num) || num <= 0) {
      setFeedback({ type: 'error', message: '每月預算必須為大於 0 的數字。' });
      return;
    }
    onUpdateSettings({ ...settings, monthlyBudget: Math.round(num) });
    setFeedback({ type: 'success', message: '已更新每月預算上限設定。' });
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Backup & Restore */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-7 space-y-6">
        <div>
          <h2 className="text-base font-semibold text-slate-900">資料匯出與備份還原</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            所有記帳資料預設儲存於本機瀏覽器中。建議定期匯出 JSON 備份（含自訂分類與設定）或 CSV 報表。
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleExportJSON}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-medium text-white transition-colors hover:bg-slate-800"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            匯出 JSON 完整備份
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-teal-700" aria-hidden="true" />
            匯出 CSV 試算表
          </button>
        </div>

        <div className="border-t border-slate-100 pt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">從檔案匯入還原（JSON / CSV）</h3>
            <div className="inline-flex rounded-lg bg-slate-100 p-1" role="group" aria-label="匯入方式">
              <button
                type="button"
                onClick={() => setImportMode('merge')}
                className={`min-h-[30px] rounded-md px-2.5 text-xs font-medium transition-colors ${
                  importMode === 'merge' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                合併匯入
              </button>
              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={`min-h-[30px] rounded-md px-2.5 text-xs font-medium transition-colors ${
                  importMode === 'replace' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                覆蓋還原
              </button>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.csv,application/json,text/csv"
            aria-label="選擇要匯入的 JSON 或 CSV 檔案"
            onChange={(e) => void handleFileImport(e)}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 text-sm font-medium text-slate-700 transition-colors hover:border-teal-600 hover:bg-teal-50/40 hover:text-teal-800"
          >
            <FileUp className="h-4 w-4" aria-hidden="true" />
            選擇 .json 或 .csv 檔案進行匯入
          </button>
        </div>

        {feedback && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`rounded-xl border px-4 py-3 text-xs font-medium ${
              feedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-700'
            }`}
          >
            {feedback.message}
          </div>
        )}
      </section>

      {/* Preferences & PWA Installation */}
      <section className="space-y-6 lg:col-span-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">離線安裝與 PWA 狀態</h2>
          <p className="text-xs leading-relaxed text-slate-500">
            本應用程式已啟用 Service Worker 離線快取，安裝到手機主畫面或電腦桌面後，無網路環境也能順暢記帳。
          </p>
          <PWAInstallButton variant="card" />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">記帳偏好設定</h2>

          <div>
            <label htmlFor="currency-select" className="block text-xs font-medium text-slate-600">
              顯示幣別
            </label>
            <select
              id="currency-select"
              value={settings.currency}
              onChange={(e) => onUpdateSettings({ ...settings, currency: e.target.value })}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <form onSubmit={handleBudgetSave} className="space-y-2">
            <label htmlFor="budget-input" className="block text-xs font-medium text-slate-600">
              每月支出預算上限（留空表示不限制）
            </label>
            <div className="flex gap-2">
              <input
                id="budget-input"
                type="number"
                min="0"
                step="100"
                placeholder="例如：35000"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                className="h-11 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-numeric text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="h-11 rounded-xl bg-teal-700 px-4 text-sm font-medium text-white hover:bg-teal-800 whitespace-nowrap"
              >
                儲存
              </button>
            </div>
          </form>

          <div className="border-t border-slate-100 pt-4 space-y-2.5">
            <p className="text-xs font-medium text-slate-600">本機資料管理</p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onResetSampleData();
                  setFeedback({ type: 'success', message: '已載入預設範例記帳資料。' });
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                載入範例資料
              </button>

              {confirmClear ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllData();
                      setConfirmClear(false);
                      setFeedback({ type: 'success', message: '已清空所有記帳紀錄。' });
                    }}
                    className="min-h-[40px] rounded-xl bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    確定全部清空
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    取消
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  清空所有帳目
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
