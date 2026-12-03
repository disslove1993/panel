import React, { useEffect, useState } from 'react';
import {
  Shield,
  LogOut,
  RefreshCw,
  HardDrive,
  KeyRound,
  Copy,
  Check,
  Download,
  FileJson,
  ShoppingBag,
  Users,
  PlusCircle,
  Server,
  AlertTriangle,
  CheckCircle2,
  Clock,
  XCircle,
  Sun,
  Moon,
  Sparkles,
  Package,
  Smartphone,
} from 'lucide-react';
import { AuthSessionUser, BridgePlan, BridgeUser } from '../types/bridge';
import { formatBytes } from '../utils/sanaeiHelpers';

interface ResellerDashboardViewProps {
  authToken: string;
  authUser: AuthSessionUser;
  isDark: boolean;
  onToggleTheme: () => void;
  onLogout: () => void;
}

export const ResellerDashboardView: React.FC<ResellerDashboardViewProps> = ({
  authToken,
  authUser,
  isDark,
  onToggleTheme,
  onLogout,
}) => {
  const [loading, setLoading] = useState(true);
  const [reseller, setReseller] = useState<any>(null);
  const [serverUrl, setServerUrl] = useState('');
  const [apiBaseUrl, setApiBaseUrl] = useState('');
  const [allowedInbounds, setAllowedInbounds] = useState<any[]>([]);
  const [users, setUsers] = useState<BridgeUser[]>([]);
  const [purchaseHistory, setPurchaseHistory] = useState<any[]>([]);
  const [plans, setPlans] = useState<BridgePlan[]>([]);
  const [exportBundle, setExportBundle] = useState<any>(null);
  const [apkStatus, setApkStatus] = useState<any>(null);
  const [buildingApk, setBuildingApk] = useState(false);
  const [brandNameInput, setBrandNameInput] = useState('');
  const [savingBrand, setSavingBrand] = useState(false);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Quota Request State
  const [requestGB, setRequestGB] = useState('100');
  const [requestNote, setRequestNote] = useState('');
  const [requestingQuota, setRequestingQuota] = useState(false);

  // Create Client State
  const [clientEmail, setClientEmail] = useState('');
  const [clientPlanId, setClientPlanId] = useState('');
  const [clientCustomGB, setClientCustomGB] = useState('10');
  const [clientCustomDays, setClientCustomDays] = useState('30');
  const [clientInboundId, setClientInboundId] = useState<string>('');
  const [creatingClient, setCreatingClient] = useState(false);
  const [lastCreatedUri, setLastCreatedUri] = useState<string | null>(null);

  const authHeaders = (extra?: Record<string, string>) => ({
    Authorization: `Bearer ${authToken}`,
    ...extra,
  });

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const [dashRes, expRes, apkRes] = await Promise.all([
        fetch('/api/reseller/dashboard', { headers: authHeaders() }),
        fetch('/api/reseller/export-config', { headers: authHeaders() }),
        fetch('/api/reseller/apk-status', { headers: authHeaders() }),
      ]);
      if (dashRes.status === 401 || dashRes.status === 403) {
        onLogout();
        return;
      }
      const dashData = await dashRes.json();
      const expData = await expRes.json();
      const apkData = await apkRes.json();
      if (dashData.success) {
        setReseller(dashData.reseller);
        setBrandNameInput(dashData.reseller?.name || '');
        setServerUrl(dashData.serverUrl || window.location.origin);
        setApiBaseUrl(dashData.apiBaseUrl || `${window.location.origin}/api/bridge`);
        setAllowedInbounds(dashData.allowedInbounds || []);
        setUsers(dashData.users || []);
        setPurchaseHistory(dashData.purchaseHistory || []);
        setPlans(dashData.plans || []);
        if (!clientInboundId && dashData.allowedInbounds?.length > 0) {
          setClientInboundId(String(dashData.allowedInbounds[0].id));
        }
      }
      if (expData.success) {
        setExportBundle(expData.bundle);
      }
      if (apkData.success) {
        setApkStatus(apkData);
      }
    } catch {
      showToast('error', 'خطا در دریافت اطلاعات پنل نماینده.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleRegenerateCode = async () => {
    if (!confirm('آیا مطمئن هستید؟ با تولید کد جدید، کد قبلی از کار می‌افتد.')) return;
    try {
      const res = await fetch('/api/reseller/regenerate-code', {
        method: 'POST',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (data.success) {
        showToast('success', data.message);
        fetchDashboard();
      } else {
        showToast('error', data.message || 'خطا در تولید کد.');
      }
    } catch {
      showToast('error', 'خطا در ارتباط با سرور.');
    }
  };

  const handleDownloadExportBundle = () => {
    if (!exportBundle) return;
    const blob = new Blob([JSON.stringify(exportBundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reseller-${authUser.username}-app-config.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveBrandName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandNameInput.trim()) {
      showToast('error', 'نام برند نمی‌تواند خالی باشد.');
      return;
    }
    setSavingBrand(true);
    try {
      const res = await fetch('/api/reseller/brand', {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ brandName: brandNameInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast('error', data?.message || 'خطا در ذخیره نام برند.');
        return;
      }
      showToast('success', data.message);
      fetchDashboard();
    } catch {
      showToast('error', 'خطا در ارتباط با سرور.');
    } finally {
      setSavingBrand(false);
    }
  };

  const handleBuildResellerApk = async () => {
    setBuildingApk(true);
    try {
      const res = await fetch('/api/reseller/build-apk', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ serverUrl: window.location.origin }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast('error', data?.message || 'خطا در ساخت APK اختصاصی نماینده.');
        return;
      }
      showToast('success', data.message);
      fetchDashboard();
    } catch {
      showToast('error', 'خطا در ارتباط با سرور هنگام ساخت APK.');
    } finally {
      setBuildingApk(false);
    }
  };

  const handleRequestQuota = async (e: React.FormEvent) => {
    e.preventDefault();
    setRequestingQuota(true);
    try {
      const res = await fetch('/api/reseller/quota/request', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          amountGB: Number(requestGB),
          note: requestNote.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast('error', data?.message || 'خطا در ثبت درخواست حجم.');
        return;
      }
      showToast('success', data.message);
      setRequestNote('');
      fetchDashboard();
    } catch {
      showToast('error', 'خطا در ارتباط با سرور.');
    } finally {
      setRequestingQuota(false);
    }
  };

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientEmail.trim()) {
      showToast('error', 'شناسه یا ایمیل کاربر الزامی است.');
      return;
    }
    setCreatingClient(true);
    setLastCreatedUri(null);
    try {
      const res = await fetch('/api/reseller/clients/create', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          email: clientEmail.trim(),
          planId: clientPlanId || undefined,
          customGB: clientPlanId ? undefined : Number(clientCustomGB),
          customDays: clientPlanId ? undefined : Number(clientCustomDays),
          inboundId: clientInboundId ? Number(clientInboundId) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast('error', data?.message || 'خطا در ساخت اشتراک.');
        return;
      }
      showToast('success', data.message);
      setLastCreatedUri(data.configUri || null);
      setClientEmail('');
      fetchDashboard();
    } catch {
      showToast('error', 'خطا در ارتباط با سرور.');
    } finally {
      setCreatingClient(false);
    }
  };

  const totalBytes = reseller?.totalQuotaBytes || 0;
  const usedBytes = reseller?.usedQuotaBytes || 0;
  const remainingBytes = reseller?.remainingQuotaBytes || 0;
  const usedPercent = totalBytes > 0 ? Math.min(100, Math.round((usedBytes / totalBytes) * 100)) : 0;
  const isQuotaExhausted = remainingBytes <= 0;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-sky-600 flex items-center justify-center text-white shadow">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                پنل اختصاصی نماینده — {reseller?.name || authUser.name}
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono" dir="ltr">
                @{authUser.username} • Reseller Portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchDashboard}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              title="بروزرسانی"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              title="تغییر پوسته"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {toast && (
          <div
            className={`p-4 rounded-2xl border text-xs flex items-center gap-2.5 ${
              toast.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-300'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        )}

        {isQuotaExhausted && !loading && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 text-rose-500" />
            <div className="text-xs leading-relaxed">
              <strong className="block text-sm mb-0.5">سهمیه حجم شما به پایان رسیده است!</strong>
              در حال حاضر حجم باقی‌مانده شما ۰ گیگابایت است. ساخت اشتراک جدید از طریق پنل یا اپلیکیشن مسدود شده است تا زمانی که حجم جدید خریداری و شارژ کنید.
            </div>
          </div>
        )}

        {/* Quota Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
              <span>حجم باقی‌مانده</span>
              <HardDrive className={`w-4 h-4 ${isQuotaExhausted ? 'text-rose-500' : 'text-emerald-500'}`} />
            </div>
            <div
              className={`text-2xl font-bold ${
                isQuotaExhausted ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {reseller?.remainingQuotaGB ?? 0} GB
            </div>
            <div className="text-[11px] text-slate-400 mt-1">{formatBytes(remainingBytes)}</div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
              <span>حجم مصرف‌شده</span>
              <Sparkles className="w-4 h-4 text-sky-500" />
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white">
              {reseller?.usedQuotaGB ?? 0} GB
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 mt-2 overflow-hidden">
              <div
                className={`h-full ${usedPercent >= 90 ? 'bg-rose-500' : 'bg-sky-500'}`}
                style={{ width: `${usedPercent}%` }}
              />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
              <span>کل سهمیه خریداری‌شده</span>
              <ShoppingBag className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white">
              {reseller?.totalQuotaGB ?? 0} GB
            </div>
            <div className="text-[11px] text-slate-400 mt-1">{formatBytes(totalBytes)}</div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
              <span>کاربران و این‌باندهای مجاز</span>
              <Users className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white">{users.length} کاربر</div>
            <div className="text-[11px] text-slate-400 mt-1">
              {allowedInbounds.length} این‌باند مجاز فعال
            </div>
          </div>
        </div>

        {/* Connection Code & Custom App Export */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Reseller Connection Code */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-500 flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    کد اتصال اختصاصی نماینده (Reseller Connection Code)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    از این کد در هدر <code className="font-mono">X-Reseller-Code</code> یا بدنه درخواست‌های اپ استفاده کنید.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRegenerateCode}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>تولید مجدد</span>
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <code className="text-sm font-mono font-bold text-sky-600 dark:text-sky-400" dir="ltr">
                {reseller?.connectionCode || '—'}
              </code>
              <button
                type="button"
                onClick={() => copyText(reseller?.connectionCode || '', 'conn_code')}
                className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                {copiedKey === 'conn_code' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'conn_code' ? 'کپی شد' : 'کپی کد'}</span>
              </button>
            </div>

            <form onSubmit={handleSaveBrandName} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                نام برند پنل و اپلیکیشن شما (جایگزین «چشمک VPN» در اپ):
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={brandNameInput}
                  onChange={(e) => setBrandNameInput(e.target.value)}
                  placeholder="مثال: آریا VPN یا AriaNet"
                  className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs outline-none focus:border-sky-500"
                />
                <button
                  type="submit"
                  disabled={savingBrand}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  {savingBrand ? 'در حال ذخیره...' : 'ذخیره نام برند'}
                </button>
              </div>
            </form>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800">
                <span className="text-slate-500">آدرس سرور (Server URL):</span>
                <code className="font-mono text-slate-800 dark:text-slate-200" dir="ltr">{serverUrl}</code>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800">
                <span className="text-slate-500">آدرس API اپلیکیشن:</span>
                <code className="font-mono text-slate-800 dark:text-slate-200" dir="ltr">{apiBaseUrl}</code>
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                این‌باندهای مجاز شما ({allowedInbounds.length}):
              </div>
              {allowedInbounds.length === 0 ? (
                <div className="text-xs text-amber-500">
                  این‌باند مجازی برای شما ثبت یا یافت نشد. (شناسه مجاز: {reseller?.allowedInboundIds?.join(', ') || 'ندارد'})
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {allowedInbounds.map((inb) => (
                    <div
                      key={inb.id}
                      className="px-3 py-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-300 text-xs flex items-center gap-1.5"
                    >
                      <Server className="w-3.5 h-3.5" />
                      <span>#{inb.id}</span>
                      <span className="font-semibold">{inb.remark || inb.protocol}</span>
                      <span className="opacity-75">({inb.protocol}:{inb.port})</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Reseller Custom App Export */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
                  <FileJson className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    خروجی اختصاصی اپلیکیشن نماینده (Reseller Custom App Export)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    بسته تنظیمات JSON برای اتصال مستقیم اپلیکیشن شما به سرور و این‌باندهای مجاز
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyText(JSON.stringify(exportBundle || {}, null, 2), 'export_json')}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'export_json' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>کپی JSON</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadExportBundle}
                  disabled={!exportBundle}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>دانلود فایل Config</span>
                </button>
              </div>
            </div>

            <pre
              dir="ltr"
              className="p-3.5 rounded-xl bg-slate-950 text-sky-300 text-[11px] font-mono overflow-x-auto max-h-60 border border-slate-800"
            >
              {exportBundle ? JSON.stringify(exportBundle, null, 2) : 'در حال آماده‌سازی خروجی...'}
            </pre>
          </div>
        </div>

        {/* Reseller Custom APK Builder */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  ساخت و دانلود APK اختصاصی نماینده (White-Label Android APK)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  فایل <code className="font-mono">base.apk</code> پنل به صورت خودکار به آدرس سرور و کد نمایندگی شما (
                  <code className="font-mono">{reseller?.connectionCode || '...'}</code>) متصل و امضا می‌شود تا مستقیماً به مشتریان خود بدهید.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 ${
                  apkStatus?.hasBaseApk
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                {apkStatus?.hasBaseApk
                  ? `APK پایه آماده است (${formatBytes(apkStatus.baseApkSize || 0)})`
                  : 'APK پایه هنوز توسط ادمین آپلود نشده است'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-center">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="font-bold text-slate-700 dark:text-slate-200">
                اطلاعاتی که درون فایل <code className="font-mono">assets/config.json</code> اپلیکیشن تزریق می‌شود:
              </div>
              <pre dir="ltr" className="text-[11px] font-mono text-sky-600 dark:text-sky-400 overflow-x-auto">
{JSON.stringify(
  {
    bridge_server_url: serverUrl || window.location.origin,
    reseller_id: reseller?.id || authUser.id,
    reseller_username: reseller?.username || authUser.username,
    reseller_code: reseller?.connectionCode || '',
    allowed_inbound_ids: reseller?.allowedInboundIds || [],
    app_brand: reseller?.name || authUser.name,
  },
  null,
  2
)}
              </pre>
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={handleBuildResellerApk}
                disabled={buildingApk || !apkStatus?.hasBaseApk}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 cursor-pointer"
              >
                <Package className={`w-4 h-4 ${buildingApk ? 'animate-spin' : ''}`} />
                <span>
                  {buildingApk
                    ? 'در حال دیکد، تزریق کد نماینده و امضای APK... (۱۵ تا ۳۰ ثانیه)'
                    : 'ساخت APK اختصاصی متصل به نمایندگی من'}
                </span>
              </button>

              {apkStatus?.hasCustomApk && (
                <a
                  href={`/api/reseller/download-apk?authToken=${encodeURIComponent(authToken)}`}
                  download={apkStatus.apkFileName}
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    دانلود {apkStatus.apkFileName} ({formatBytes(apkStatus.customApkSize || 0)})
                  </span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Create Client & Request Quota */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Create Client on Allowed Inbound */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                <PlusCircle className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">ساخت اشتراک جدید (کسر از سهمیه مشترک)</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  ساخت کلاینت روی این‌باندهای مجاز شما و تحویل فوری لینک اتصال
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateClient} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  ایمیل یا شناسه مشتری *
                </label>
                <input
                  type="text"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="customer@example.com"
                  dir="ltr"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">انتخاب پلن</label>
                  <select
                    value={clientPlanId}
                    onChange={(e) => setClientPlanId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs outline-none"
                  >
                    <option value="">حجم و زمان دلخواه (Custom)</option>
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.trafficGB}GB / {p.periodDays} روز)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">این‌باند مجاز</label>
                  <select
                    value={clientInboundId}
                    onChange={(e) => setClientInboundId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs outline-none"
                  >
                    {allowedInbounds.map((inb) => (
                      <option key={inb.id} value={inb.id}>
                        #{inb.id} — {inb.remark || inb.protocol} ({inb.port})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {!clientPlanId && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">حجم (GB)</label>
                    <input
                      type="number"
                      min="1"
                      value={clientCustomGB}
                      onChange={(e) => setClientCustomGB(e.target.value)}
                      dir="ltr"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">مدت (روز)</label>
                    <input
                      type="number"
                      min="1"
                      value={clientCustomDays}
                      onChange={(e) => setClientCustomDays(e.target.value)}
                      dir="ltr"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm outline-none"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={creatingClient || isQuotaExhausted}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
              >
                {isQuotaExhausted
                  ? 'سهمیه شما تمام شده است (امکان ساخت وجود ندارد)'
                  : creatingClient
                  ? 'در حال ساخت کلاینت...'
                  : 'ساخت اشتراک و دریافت کانفیگ'}
              </button>
            </form>

            {lastCreatedUri && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  <span>لینک اتصال آماده شد:</span>
                  <button
                    type="button"
                    onClick={() => copyText(lastCreatedUri, 'last_uri')}
                    className="px-2 py-1 rounded bg-emerald-600 text-white flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'last_uri' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>کپی</span>
                  </button>
                </div>
                <div className="text-[11px] font-mono break-all text-slate-700 dark:text-slate-300" dir="ltr">
                  {lastCreatedUri}
                </div>
              </div>
            )}
          </div>

          {/* Purchase / Request More Quota */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  خرید / درخواست افزایش سهمیه حجم
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  ثبت درخواست خرید حجم از پنل اصلی و مشاهده تاریخچه خریدها
                </p>
              </div>
            </div>

            <form onSubmit={handleRequestQuota} className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {[50, 100, 250, 500].map((gb) => (
                  <button
                    type="button"
                    key={gb}
                    onClick={() => setRequestGB(String(gb))}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                      requestGB === String(gb)
                        ? 'bg-amber-500/15 border-amber-500 text-amber-600 dark:text-amber-300'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {gb} GB
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">مقدار حجم (GB)</label>
                  <input
                    type="number"
                    min="1"
                    value={requestGB}
                    onChange={(e) => setRequestGB(e.target.value)}
                    dir="ltr"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    شماره پیگیری / توضیحات
                  </label>
                  <input
                    type="text"
                    value={requestNote}
                    onChange={(e) => setRequestNote(e.target.value)}
                    placeholder="شماره فیش یا توضیح..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={requestingQuota}
                className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
              >
                {requestingQuota ? 'در حال ثبت...' : 'ثبت درخواست خرید حجم'}
              </button>
            </form>

            {/* Purchase History */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">تاریخچه خرید و شارژ حجم</div>
              {purchaseHistory.length === 0 ? (
                <div className="text-xs text-slate-400 py-3">هنوز سابقه خریدی ثبت نشده است.</div>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {purchaseHistory.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-800 dark:text-slate-100">{item.amountGB} GB</span>
                        <span className="text-slate-400 mx-1.5">•</span>
                        <span className="text-slate-500">{item.note || item.type}</span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium flex items-center gap-1 ${
                          item.status === 'approved'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : item.status === 'rejected'
                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                            : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {item.status === 'approved' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : item.status === 'rejected' ? (
                          <XCircle className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {item.status === 'approved' ? 'تایید شده' : item.status === 'rejected' ? 'رد شده' : 'در انتظار تایید'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Reseller's Own Users Table */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-sky-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              کاربران و اشتراک‌های صادرشده توسط شما ({users.length})
            </h2>
          </div>

          {users.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500">
              هنوز هیچ کاربری از طریق پنل یا اپلیکیشن شما ثبت نشده است.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2.5 px-3">کاربر</th>
                    <th className="py-2.5 px-3">پلن</th>
                    <th className="py-2.5 px-3">این‌باند</th>
                    <th className="py-2.5 px-3">حجم کل / مصرف</th>
                    <th className="py-2.5 px-3">وضعیت</th>
                    <th className="py-2.5 px-3">کانفیگ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2.5 px-3 font-mono" dir="ltr">{u.email}</td>
                      <td className="py-2.5 px-3">{u.subscription?.planName || '—'}</td>
                      <td className="py-2.5 px-3">
                        {u.subscription?.inboundId ? `#${u.subscription.inboundId} ${u.subscription.inboundRemark}` : '—'}
                      </td>
                      <td className="py-2.5 px-3">
                        {u.subscription?.trafficTotalBytes
                          ? `${formatBytes(u.subscription.trafficUsedBytes)} / ${formatBytes(u.subscription.trafficTotalBytes)}`
                          : '—'}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] ${
                            u.subscription?.status === 'active'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-slate-500/15 text-slate-400'
                          }`}
                        >
                          {u.subscription?.status === 'active' ? 'فعال' : 'غیرفعال'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        {u.subscription?.configUri ? (
                          <button
                            type="button"
                            onClick={() => copyText(u.subscription!.configUri, `u_${u.id}`)}
                            className="px-2 py-1 rounded bg-sky-500/15 text-sky-500 hover:bg-sky-500/25 flex items-center gap-1 cursor-pointer"
                          >
                            {copiedKey === `u_${u.id}` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            <span>کپی لینک</span>
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
