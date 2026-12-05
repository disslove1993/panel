import React, { useEffect, useState } from 'react';
import { MessageCircle, Check, Copy, ExternalLink, Loader2, Send } from 'lucide-react';

/** آیدی وارد شده را به شکل استاندارد تلگرام تبدیل می‌کند: @username یا 123456789 */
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

/** لینک گفتگو در تلگرام از روی آیدی */
export function telegramProfileUrl(rawId: string): string {
  const clean = normalizeTelegramId(rawId);
  if (!clean) return '';
  return `https://t.me/${clean.replace(/^@/, '')}`;
}

/**
 * صفحه اختصاصی پشتیبانی تلگرام:
 * آیدی ذخیره‌شده در سرور را (که کاربران اپ و نمایندگان می‌بینند) نمایش و ویرایش می‌کند.
 */
export const SupportTelegramSection: React.FC = () => {
  const [savedId, setSavedId] = useState<string>('');
  const [inputId, setInputId] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const load = async () => {
    setIsLoading(true);
    setMsg(null);
    try {
      const res = await fetch('/api/support/telegram');
      const data = await res.json();
      if (data?.success) {
        const id = String(data.supportTelegramId || '');
        setSavedId(id);
        setInputId(id);
      } else {
        setMsg({ type: 'error', text: data?.message || 'خطا در دریافت آیدی پشتیبانی' });
      }
    } catch {
      setMsg({ type: 'error', text: 'خطا در ارتباط با سرور' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    setMsg(null);
    try {
      const res = await fetch('/api/bridge/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ supportTelegramId: normalizeTelegramId(inputId) }),
      });
      const data = await res.json();
      if (data?.success) {
        const id = String(data.settings?.supportTelegramId ?? normalizeTelegramId(inputId));
        setSavedId(id);
        setInputId(id);
        setMsg({
          type: 'success',
          text: id ? `آیدی پشتیبانی «${id}» در سرور ذخیره شد ✅` : 'آیدی پشتیبانی پاک شد.',
        });
      } else {
        setMsg({ type: 'error', text: data?.message || 'ذخیره انجام نشد.' });
      }
    } catch (err: any) {
      setMsg({ type: 'error', text: err?.message || 'خطا در ارتباط با سرور' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopy = () => {
    if (!savedId) return;
    navigator.clipboard.writeText(savedId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const link = telegramProfileUrl(savedId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm font-bold text-slate-500 dark:text-slate-400">
        <Loader2 className="w-4 h-4 animate-spin" />
        در حال دریافت تنظیمات پشتیبانی...
      </div>
    );
  }

  return (
    <section className="space-y-4">
      {/* عنوان صفحه */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#229ED9]/10 dark:bg-[#229ED9]/20 text-[#229ED9] flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </span>
            پشتیبانی تلگرام
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
            این آیدی پشتیبانی در اپلیکیشن و پرتال نمایندگان نمایش داده می‌شود و کاربران با آن مستقیم در تلگرام گفتگو می‌کنند.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="self-start sm:self-auto px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer inline-flex items-center gap-1.5"
        >
          <Loader2 className={'w-3.5 h-3.5 ' + (isLoading ? 'animate-spin' : '')} />
          به‌روزرسانی
        </button>
      </div>

      {/* وضعیت فعلی */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.06)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-xl bg-[#229ED9]/10 dark:bg-[#229ED9]/20 text-[#229ED9] flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">پشتیبانی تلگرام</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                کاربران اپلیکیشن و نمایندگان با آیدی روبه‌رو مستقیم در تلگرام گفتگو می‌کنند.
              </p>
            </div>
          </div>

          <span
            className={`self-start sm:self-auto text-[11px] font-bold px-3 py-1.5 rounded-xl border ${
              savedId
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
            }`}
          >
            {savedId ? 'فعال' : 'تنظیم نشده'}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">آیدی پشتیبانی</span>
            <span className="text-sm font-black font-mono text-slate-900 dark:text-white mt-1 block" dir="ltr">
              {savedId || '—'}
            </span>
            <div className="flex items-center gap-2 mt-3">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!savedId}
                className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'کپی شد' : 'کپی'}
              </button>
              <a
                href={link || '#'}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => {
                  if (!link) e.preventDefault();
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors ${
                  link
                    ? 'bg-[#229ED9] hover:bg-[#1e8bc0] text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-400 cursor-not-allowed'
                }`}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                باز کردن چت
              </a>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">لینک نهایی</span>
            <span className="text-xs font-mono text-slate-700 dark:text-slate-300 mt-1 block break-all" dir="ltr">
              {link || 'https://t.me/…'}
            </span>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">وضعیت نمایش در اپ</span>
            <span
              className={`text-xs font-bold mt-1 block ${
                savedId ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {savedId ? 'دکمه پشتیبانی در اپ و پرتال نماینده فعال است' : 'بدون آیدی، دکمه پشتیبانی در اپ نمایش داده نمی‌شود'}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 block leading-relaxed">
              آیدی از سرور خوانده می‌شود، پس روی همه دستگاه‌ها یکسان است.
            </span>
          </div>
        </div>
      </div>

      {/* فرم ویرایش */}
      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.06)] space-y-4"
      >
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Send className="w-4 h-4 text-[#0061FF]" />
            تغییر آیدی پشتیبانی
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            می‌توانی <span className="font-mono">@username</span> یا آیدی عددی مثل{' '}
            <span className="font-mono">123456789</span> یا لینک <span className="font-mono">t.me/…</span> را وارد کنی؛
            خودکار یک‌دست می‌شود. برای فعال‌ماندن دکمه پشتیبانی در اپ، خالی نگذار.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 items-stretch">
          <input
            type="text"
            dir="ltr"
            value={inputId}
            onChange={(e) => setInputId(e.target.value)}
            placeholder="@my_support یا 123456789"
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#F7FAFF] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-[#0061FF] focus:ring-2 focus:ring-[#0061FF]/15 transition"
          />
          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#0061FF] to-[#2B7FFF] text-white text-xs font-bold disabled:opacity-60 inline-flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition cursor-pointer"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            ذخیره در سرور
          </button>
        </div>

        {msg && (
          <div
            className={`text-xs font-bold px-3.5 py-2.5 rounded-xl border ${
              msg.type === 'success'
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30'
            }`}
          >
            {msg.text}
          </div>
        )}
      </form>
    </section>
  );
};
