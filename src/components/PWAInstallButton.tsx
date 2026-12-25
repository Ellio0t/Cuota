import { useState } from 'react';
import { Download, MoreVertical, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useI18n } from '../lib/i18n';

interface PWAInstallButtonProps {
  variant?: 'toolbar' | 'footer';
}

export function PWAInstallButton({ variant = 'toolbar' }: PWAInstallButtonProps) {
  const { t } = useI18n();
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  async function handleClick() {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  }

  const buttonClasses =
    variant === 'footer'
      ? 'h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg bg-white/80 dark:bg-[#13161E] border border-slate-200/80 dark:border-slate-800/90 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      : 'h-[38px] inline-flex items-center gap-2 px-3 rounded-xl bg-white dark:bg-[#13161E] border border-slate-200/90 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={buttonClasses}
        title={t.installCuotaTitle}
      >
        <Download className={variant === 'footer' ? 'w-3.5 h-3.5 text-slate-400 dark:text-slate-500' : 'w-3.5 h-3.5 text-slate-500 dark:text-slate-400'} />
        <span>{t.installApp}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png?v=4"
                  alt="Cuota"
                  className="w-11 h-11 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 shadow-sm bg-white"
                />
                <div>
                  <h3
                    id="pwa-guide-title"
                    className="text-base font-bold text-slate-900 dark:text-white"
                  >
                    {t.installCuotaTitle}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.installCuotaSubtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label={t.close}
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              {/* iOS Safari */}
              <div
                className={`p-4 rounded-2xl border ${
                  isIOS
                    ? 'bg-blue-50/70 border-blue-200 dark:bg-blue-500/10 dark:border-blue-500/30'
                    : 'bg-slate-50 border-slate-200/80 dark:bg-slate-800/40 dark:border-slate-800'
                }`}
              >
                <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-2">
                  <Smartphone className="w-4 h-4" />
                  {t.iosTitle}
                </p>
                <ol className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <li className="flex items-center gap-2">
                    <span className="font-semibold">1.</span>
                    <Share className="w-3.5 h-3.5 inline text-blue-600 dark:text-blue-400" />
                    <span>Safari → Share</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="font-semibold">2.</span>
                    <PlusSquare className="w-3.5 h-3.5 inline text-slate-700 dark:text-slate-200" />
                    <span>Add to Home Screen</span>
                  </li>
                  <li>
                    <span className="font-semibold">3.</span> Add
                  </li>
                </ol>
              </div>

              {/* Android / Desktop */}
              <div
                className={`p-4 rounded-2xl border ${
                  isAndroid
                    ? 'bg-blue-50/70 border-blue-200 dark:bg-blue-500/10 dark:border-blue-500/30'
                    : 'bg-slate-50 border-slate-200/80 dark:bg-slate-800/40 dark:border-slate-800'
                }`}
              >
                <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-2">
                  <Download className="w-4 h-4" />
                  {t.androidTitle}
                </p>
                <ol className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <li className="flex items-center gap-2">
                    <span className="font-semibold">1.</span>
                    <MoreVertical className="w-3.5 h-3.5 inline" />
                    <span>Browser menu</span>
                  </li>
                  <li>
                    <span className="font-semibold">2.</span> Install app / Add to Home screen
                  </li>
                </ol>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-xl text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {t.gotIt}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
