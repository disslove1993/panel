import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import { PanelAuthSession } from '../types/bridge';
import { authFetch } from '../utils/authFetch';

interface LoginViewProps {
  needsSetup: boolean;
  defaultAdminUsername: string;
  brandName?: string;
  isDark: boolean;
  onToggleDark: () => void;
  onAuthenticated: (session: PanelAuthSession) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  needsSetup,
  defaultAdminUsername,
  brandName,
  isDark,
  onToggleDark,
  onAuthenticated,
}) => {
  const [username, setUsername] = useState(needsSetup ? defaultAdminUsername || 'admin' : '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!username.trim()) {
      setErrorMsg('لطفاً نام کاربری را وارد کنید.');
      return;
    }
    if (!password) {
      setErrorMsg('لطفاً رمز عبور را وارد کنید.');
      return;
    }

    if (needsSetup) {
      if (password.length < 4) {
        setErrorMsg('رمز عبور مدیر باید حداقل ۴ کاراکتر باشد.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('رمز عبور و تکرار آن یکسان نیستند.');
        return;
      }
    }

    setIsLoading(true);
    try {
      const endpoint = needsSetup ? '/api/auth/setup-admin' : '/api/auth/login';
      const res = await authFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.session) {
        throw new Error(data?.message || 'نام کاربری یا رمز عبور نامعتبر است.');
      }
      onAuthenticated(data.session);
    } catch (err: any) {
      setErrorMsg(err?.message || 'خطا در برقراری ارتباط با سرور.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FE] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="flex items-center justify-between px-6 py-4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-[#E6EDFF] dark:border-slate-800">
        <div className="flex items-center gap-2.5 text-lg font-black text-[#0061FF] dark:text-blue-400">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] flex items-center justify-center text-white shadow-md shadow-blue-500/25">
            <Eye className="w-5 h-5" />
          </span>
          <span>{brandName || 'چشمک'} · پنل مدیریت و نمایندگی</span>
        </div>

        <button
          type="button"
          onClick={onToggleDark}
          className="p-2.5 rounded-xl bg-[#EEF4FF] dark:bg-slate-800 text-[#0061FF] dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-slate-700 transition-colors"
          title={isDark ? 'تم روشن' : 'تم تاریک'}
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-[0_12px_40px_-10px_rgba(0,97,255,0.14)] space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EEF4FF] dark:bg-blue-950/50 text-[#0061FF] dark:text-blue-400 flex items-center justify-center">
              {needsSetup ? <KeyRound className="w-7 h-7" /> : <ShieldCheck className="w-7 h-7" />}
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {needsSetup ? 'راه‌اندازی اولیه حساب مدیر اصلی' : 'ورود به پنل مدیریت و نمایندگان'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {needsSetup
                ? 'برای محافظت از پنل، یک رمز عبور برای حساب مدیر کل تعیین کنید. پس از ورود می‌توانید نمایندگی‌های جدید ایجاد کنید.'
                : 'مدیر اصلی با نام کاربری مدیریت و نمایندگان با نام کاربری و رمز اختصاصی خود وارد می‌شوند.'}
            </p>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                نام کاربری
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  dir="ltr"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={needsSetup ? defaultAdminUsername || 'admin' : 'admin یا نام کاربری نماینده'}
                  className="w-full pr-10 pl-3.5 py-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0061FF]/30 focus:border-[#0061FF]"
                />
              </div>
              {!needsSetup && (
                <p className="text-[11px] text-slate-400 mt-1">
                  نام کاربری پیش‌فرض مدیر کل: <span className="font-mono text-slate-600 dark:text-slate-300">{defaultAdminUsername || 'admin'}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {needsSetup ? 'رمز عبور جدید مدیر اصلی' : 'رمز عبور'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pr-10 pl-10 py-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0061FF]/30 focus:border-[#0061FF]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {needsSetup && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  تکرار رمز عبور
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pr-10 pl-3.5 py-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0061FF]/30 focus:border-[#0061FF]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 text-sm font-bold text-white bg-gradient-to-r from-[#0061FF] to-[#2B7FFF] hover:from-[#0052D6] hover:to-[#1D68E8] rounded-xl shadow-md shadow-blue-500/25 flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>در حال احراز هویت...</span>
                </>
              ) : (
                <span>{needsSetup ? 'تنظیم رمز و ورود به پنل مدیریت' : 'ورود به پنل'}</span>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>اتصال امن و رمزنگاری‌شده به هسته پنل</span>
            <span className="font-mono text-[#0061FF] dark:text-blue-400">Admin / Reseller</span>
          </div>
        </div>
      </main>
    </div>
  );
};
