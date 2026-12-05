import React, { useState } from 'react';
import { Send, Check, Copy, ExternalLink, MessageCircle } from 'lucide-react';

interface SupportTelegramSectionProps {
  /** آیدی تلگرام پشتیبانی که در سرور ذخیره شده است */
  initialSupportId?: string;
  /** اگر false باشد، دکمه پشتیبانی در اپلیکیشن نمایش داده نمی‌شود */
  initialEnabled?: boolean;
  /** فراخوانی برای ذخیره در سرور (برگرداندن پیام خطا در صورت شکست) */
  onSave: (payload: { supportTelegramId: string; supportTelegramEnabled: boolean }) => Promise<{
    success: boolean;
    message?: string;
  }>;
  /** نام پنل/برند برای متن راهنما */
  brandName?: string;
}

/** آیدی وارد شده را به شکل استاندارد تلگرام تبدیل می‌کند: 123456789 یا @username */
export function normalizeTelegramId(raw: string): string {
  let value = String(raw || '').trim();
  if (!value) return '';
  value = value.replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '').replace(/^t\.me\//i, '');
  value = value.split(/[?\s]/)[0];
  if (value.startsWith('@')) value = value.slice(1);
  value = value.replace(/^\/+|\/+$/g, '');
  if (!value) return '';
  if (/^-?\d+$/.test(value)) return value;
  return `@${value}`;
}

export const SupportTelegramSection: React.FC<SupportTelegramSectionProps> = ({
  initialSupportId = '',
  initialEnabled = true,
  onSave,
  brandName,
}) => {
  const [supportId, setSupportId] = useState<string>(initialSupportId);
  const [enabled, setEnabled] = useState<boolean>(initialEnabled);
  const [isSaving, setIsSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [copied, setCopied] = useState(false);

  const normalized = normalizeTelegramId(supportId);
  const publicLink = normalized ? `https://t.me/${normalized.replace(/^@/, '')}` : '';

  const handleSave = async () => {
    const clean = normalizeTelegramId(supportId);
    if (!clean) {
      setIsError(true);
      setMsg('لطفاً آیدی یا شماره عددی تلگرام خود را وارد کنید.');
      return;
    }
    setIsSaving(true);
    setMsg(null);
    try {
      const result = await onSave({ supportTelegramId: clean, supportTelegramEnabled: enabled });
      if (result?.success) {
        setSupportId(clean);
        setIsError(false);
        setMsg('آیدی پشتیبانی تلگرام با موفقیت ذخیره شد ✅');
      } else {
        setIsError(true);
        setMsg(result?.message || 'خطا در ذخیره آیدی پشتیبانی');
      }
    } catch (err: any) {
      setIsError(true);
      setMsg(err?.message || 'خطا در ارتباط با سرور');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopy = () => {
    if (!normalized) return;
    navigator.clipboard.writeText(normalized);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="rounded-2xl border border-sky-200 dark:border-slate-800 bg-gradient-to-br from-sky-50 to-white dark:from-slate-900 dark:to-slate-900/60 p-4 sm:p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center shrink-0">
            <MessageCircle className="w-4.5 h-4.5" />
          </span>
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">پشتیبانی تلگرامی</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              آیدی تلگرام خود را وارد کنید تا نمایندگان (و کاربران اپ) بتوانند مستقیم با شما در ارتباط باشند.
            </p>
          </div>
        </div>
        <label className="flex items-center gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="w-4 h-4 accent-sky-600 cursor-pointer"
          />
          <span>فعال</span>
        </label>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
          آیدی تلگرام پشتیبانی:
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={supportId}
            onChange={(e) => setSupportId(e.target.value)}
            placeholder="@MySupport یا 123456789"
            dir="ltr"
            className="flex-1 px-3 py-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSave}
            className="px-4 py-2.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isSaving ? 'در حال ذخیره...' : 'ذخیره آیدی پشتیبانی'}</span>
          </button>
        </div>
      </div>

      {normalized && (
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-slate-100 font-mono" dir="ltr">
            {normalized}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold flex items-center gap-1 cursor-pointer hover:bg-slate-50"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'کپی شد' : 'کپی'}</span>
          </button>
          <a
            href={publicLink}
            target="_blank"
            rel="noreferrer"
            className="px-2.5 py-1 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-bold flex items-center gap-1 hover:bg-sky-200"
          >
            <ExternalLink className="w-3 h-3" />
            <span>باز کردن چت تلگرام</span>
          </a>
        </div>
      )}

      {msg && (
        <div
          className={`text-[11px] font-bold px-3 py-2 rounded-lg ${
            isError
              ? 'bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300 border border-red-200 dark:border-red-900'
              : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
          }`}
        >
          {msg}
        </div>
      )}

      <div className="text-[11px] text-slate-500 dark:text-slate-400 bg-white/70 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1 leading-relaxed">
        <div className="font-bold text-sky-600 dark:text-sky-400">این آیدی کجا نمایش داده می‌شود؟</div>
        <div>• در منوی همبرگری پنل {brandName ? <strong>{brandName}</strong> : null} و پرتال نمایندگان، دکمه «پشتیبانی تلگرام» با همین آیدی باز می‌شود.</div>
        <div>• در اپلیکیشن موبایل هم از طریق API با نام <code dir="ltr">supportTelegramId</code> برگردانده می‌شود.</div>
        <div>• اگر برای یک نماینده آیدی اختصاصی ثبت شود، همان آیدی به کاربران آن نمایندگی نمایش داده می‌شود.</div>
        <div>• اگر ربات تلگرام (بخش بالا) را هم متصل کرده باشید، دکمه <Send className="w-3 h-3 inline" /> «ارسال پیام به پشتیبانی» از داخل خود ربات هم کار می‌کند.</div>
      </div>
    </div>
  );
};
