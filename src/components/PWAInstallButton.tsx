import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'default' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'default' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-800">
          目前已以獨立應用程式模式（PWA）執行。
        </div>
      );
    }
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          variant === 'card'
            ? 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0'
            : 'inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-medium text-teal-800 transition-colors hover:bg-teal-100 whitespace-nowrap shrink-0'
        }
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        安裝到桌面或手機
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={
          variant === 'card'
            ? 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0'
            : 'inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0'
        }
      >
        <Smartphone className="h-4 w-4 text-teal-700" aria-hidden="true" />
        {isIOS ? 'iOS 安裝教學' : '如何安裝 PWA'}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <h3 id="pwa-guide-title" className="text-lg font-semibold text-slate-900">
                將「簡記帳」安裝到桌面或主畫面
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="關閉安裝說明"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-600">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="font-semibold text-slate-900">iPhone / iPad（Safari）</p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-4">
                  <li>
                    點擊 Safari 底部或右上角的 <span className="inline-flex items-center gap-1 font-medium text-slate-900"><Share className="h-3.5 w-3.5" aria-hidden="true" /> 分享</span> 按鈕。
                  </li>
                  <li>向下滑動並選擇「加入主畫面」。</li>
                  <li>點擊右上角「新增」，即可離線開啟使用。</li>
                </ol>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="font-semibold text-slate-900">電腦版 Chrome / Edge / Android</p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-4">
                  <li>點擊瀏覽器網址列右側的「安裝」圖示，或開啟右上角選單選擇「安裝簡記帳」。</li>
                  <li>安裝完成後將以獨立視窗執行，並支援離線記帳與查帳。</li>
                </ol>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 min-h-[44px] w-full rounded-xl bg-slate-900 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800"
            >
              我知道了
            </button>
          </div>
        </div>
      )}
    </>
  );
};
