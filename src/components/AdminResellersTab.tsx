import React, { useEffect, useState } from 'react';
import {
  UserPlus,
  Users,
  Copy,
  Check,
  RefreshCw,
  Power,
  PlusCircle,
  Trash2,
  Edit2,
  CheckCircle2,
  XCircle,
  HardDrive,
  Server,
  AlertCircle,
  Clock,
  KeyRound,
} from 'lucide-react';
import { formatBytes } from '../utils/sanaeiHelpers';

interface ResellerSummary {
  id: string;
  username: string;
  name: string;
  isActive: boolean;
  connectionCode: string;
  allowedInboundIds: number[];
  totalQuotaBytes: number;
  usedQuotaBytes: number;
  remainingQuotaBytes: number;
  totalQuotaGB: number;
  usedQuotaGB: number;
  remainingQuotaGB: number;
  usersCount: number;
  createdAt: number;
  updatedAt: number;
}

interface QuotaPurchaseItem {
  id: string;
  resellerId: string;
  resellerUsername: string;
  amountGB: number;
  type: 'request' | 'admin_topup' | 'initial';
  status: 'pending' | 'approved' | 'rejected';
  note?: string;
  createdAt: number;
  reviewedAt?: number;
}

interface InboundOption {
  id: number;
  remark: string;
  protocol: string;
  port: number;
  enable: boolean;
}

interface AdminResellersTabProps {
  authToken: string;
  availableInbounds: InboundOption[];
}

export const AdminResellersTab: React.FC<AdminResellersTabProps> = ({ authToken, availableInbounds }) => {
  const [resellers, setResellers] = useState<ResellerSummary[]>([]);
  const [quotaPurchases, setQuotaPurchases] = useState<QuotaPurchaseItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Create Reseller form
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [initialQuotaGB, setInitialQuotaGB] = useState('100');
  const [selectedInbounds, setSelectedInbounds] = useState<number[]>([]);
  const [manualInboundsInput, setManualInboundsInput] = useState('');
  const [creating, setCreating] = useState(false);

  // Top-up Modal / Inline
  const [topupTarget, setTopupTarget] = useState<ResellerSummary | null>(null);
  const [topupAmountGB, setTopupAmountGB] = useState('50');
  const [topupNote, setTopupNote] = useState('');

  // Edit Inbounds Modal
  const [editTarget, setEditTarget] = useState<ResellerSummary | null>(null);
  const [editInbounds, setEditInbounds] = useState<number[]>([]);
  const [editManualInbounds, setEditManualInbounds] = useState('');
  const [editPassword, setEditPassword] = useState('');

  const headersWithAuth = (extra?: Record<string, string>) => ({
    Authorization: `Bearer ${authToken}`,
    ...extra,
  });

  const fetchResellers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/bridge/admin/resellers', {
        headers: headersWithAuth(),
      });
      const data = await res.json();
      if (data.success) {
        setResellers(data.resellers || []);
        setQuotaPurchases(data.quotaPurchases || []);
      }
    } catch {
      setStatusMsg({ type: 'error', text: 'خطا در دریافت لیست نمایندگان.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResellers();
  }, []);

  const showToast = (type: 'success' | 'error', text: string) => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg(null), 5000);
  };

  const toggleInboundSelection = (id: number, list: number[], setter: (v: number[]) => void) => {
    if (list.includes(id)) {
      setter(list.filter((x) => x !== id));
    } else {
      setter([...list, id]);
    }
  };

  const mergeInboundIds = (checked: number[], manualText: string): number[] => {
    const manual = manualText
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    return Array.from(new Set([...checked, ...manual]));
  };

  const handleCreateReseller = async (e: React.FormEvent) => {
    e.preventDefault();
    const allowedInboundIds = mergeInboundIds(selectedInbounds, manualInboundsInput);
    if (!username.trim() || !password) {
      showToast('error', 'نام کاربری و رمز عبور نماینده الزامی است.');
      return;
    }
    if (allowedInboundIds.length === 0) {
      showToast('error', 'حداقل یک شناسه این‌باند مجاز (Inbound ID) انتخاب یا وارد کنید.');
      return;
    }

    setCreating(true);
    try {
      const res = await fetch('/api/bridge/admin/resellers', {
        method: 'POST',
        headers: headersWithAuth({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          username: username.trim(),
          password,
          name: name.trim() || username.trim(),
          allowedInboundIds,
          initialQuotaGB: Number(initialQuotaGB) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast('error', data?.message || 'خطا در ایجاد نماینده.');
        return;
      }
      showToast('success', data.message);
      setUsername('');
      setPassword('');
      setName('');
      setInitialQuotaGB('100');
      setSelectedInbounds([]);
      setManualInboundsInput('');
      fetchResellers();
    } catch {
      showToast('error', 'خطا در ارتباط با سرور.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (r: ResellerSummary) => {
    try {
      const res = await fetch(`/api/bridge/admin/resellers/${r.id}`, {
        method: 'PUT',
        headers: headersWithAuth({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ isActive: !r.isActive }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('success', r.isActive ? `حساب «${r.username}» غیرفعال شد.` : `حساب «${r.username}» فعال شد.`);
        fetchResellers();
      } else {
        showToast('error', data.message || 'خطا در تغییر وضعیت.');
      }
    } catch {
      showToast('error', 'خطا در ارتباط با سرور.');
    }
  };

  const handleTopupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topupTarget) return;
    try {
      const res = await fetch(`/api/bridge/admin/resellers/${topupTarget.id}/topup`, {
        method: 'POST',
        headers: headersWithAuth({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          amountGB: Number(topupAmountGB),
          note: topupNote.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast('error', data?.message || 'خطا در افزایش حجم.');
        return;
      }
      showToast('success', data.message);
      setTopupTarget(null);
      setTopupAmountGB('50');
      setTopupNote('');
      fetchResellers();
    } catch {
      showToast('error', 'خطا در ارتباط با سرور.');
    }
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    const allowedInboundIds = mergeInboundIds(editInbounds, editManualInbounds);
    try {
      const res = await fetch(`/api/bridge/admin/resellers/${editTarget.id}`, {
        method: 'PUT',
        headers: headersWithAuth({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          allowedInboundIds,
          password: editPassword.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast('error', data?.message || 'خطا در ویرایش نماینده.');
        return;
      }
      showToast('success', data.message);
      setEditTarget(null);
      setEditPassword('');
      fetchResellers();
    } catch {
      showToast('error', 'خطا در ارتباط با سرور.');
    }
  };

  const handleRegenerateCode = async (r: ResellerSummary) => {
    try {
      const res = await fetch(`/api/bridge/admin/resellers/${r.id}/regenerate-code`, {
        method: 'POST',
        headers: headersWithAuth(),
      });
      const data = await res.json();
      if (data.success) {
        showToast('success', data.message);
        fetchResellers();
      }
    } catch {
      showToast('error', 'خطا در صدور مجدد کد اتصال.');
    }
  };

  const handleDeleteReseller = async (r: ResellerSummary) => {
    if (!confirm(`آیا از حذف نماینده «${r.username}» مطمئن هستید؟`)) return;
    try {
      const res = await fetch(`/api/bridge/admin/resellers/${r.id}`, {
        method: 'DELETE',
        headers: headersWithAuth(),
      });
      const data = await res.json();
      if (data.success) {
        showToast('success', data.message);
        fetchResellers();
      }
    } catch {
      showToast('error', 'خطا در حذف نماینده.');
    }
  };

  const handleReviewQuota = async (purchaseId: string, action: 'approve' | 'reject') => {
    try {
      const res = await fetch('/api/bridge/admin/reseller-quota/review', {
        method: 'POST',
        headers: headersWithAuth({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ purchaseId, action }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('success', data.message);
        fetchResellers();
      } else {
        showToast('error', data.message || 'خطا در بررسی درخواست.');
      }
    } catch {
      showToast('error', 'خطا در ارتباط با سرور.');
    }
  };

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const pendingRequests = quotaPurchases.filter((p) => p.status === 'pending');

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
            statusMsg.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-300'
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Create Reseller Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-500 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">ایجاد نماینده جدید (Create Reseller)</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                تعریف حساب نماینده، این‌باندهای مجاز و سهمیه حجم اولیه (به گیگابایت)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={fetchResellers}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>بروزرسانی</span>
          </button>
        </div>

        <form onSubmit={handleCreateReseller} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">نام کاربری نماینده *</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="مثال: ali_vpn"
              dir="ltr"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm outline-none focus:border-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">رمز عبور *</label>
            <input
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="حداقل ۳ کاراکتر"
              dir="ltr"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm outline-none focus:border-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">نام نمایشی / برند</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: تیم فروش علی"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm outline-none focus:border-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">سهمیه حجم اولیه (GB) *</label>
            <input
              type="number"
              min="0"
              step="1"
              value={initialQuotaGB}
              onChange={(e) => setInitialQuotaGB(e.target.value)}
              dir="ltr"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm outline-none focus:border-sky-500"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-4 space-y-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              این‌باندهای مجاز (Allowed Inbound IDs) *
            </label>
            {availableInbounds.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {availableInbounds.map((inb) => {
                  const checked = selectedInbounds.includes(inb.id);
                  return (
                    <button
                      type="button"
                      key={inb.id}
                      onClick={() => toggleInboundSelection(inb.id, selectedInbounds, setSelectedInbounds)}
                      className={`px-3 py-1.5 rounded-xl border text-xs flex items-center gap-1.5 transition cursor-pointer ${
                        checked
                          ? 'bg-sky-500/15 border-sky-500 text-sky-600 dark:text-sky-300 font-semibold'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Server className="w-3.5 h-3.5" />
                      <span>#{inb.id}</span>
                      <span>{inb.remark || inb.protocol}</span>
                      <span className="opacity-70">({inb.protocol}:{inb.port})</span>
                    </button>
                  );
                })}
              </div>
            )}
            <input
              type="text"
              value={manualInboundsInput}
              onChange={(e) => setManualInboundsInput(e.target.value)}
              placeholder="یا شناسه‌های این‌باند را با کاما وارد کنید (مثال: 1, 4, 7)"
              dir="ltr"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs outline-none focus:border-sky-500"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-4 flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{creating ? 'در حال ایجاد...' : 'ایجاد حساب نماینده'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Pending Quota Requests */}
      {pendingRequests.length > 0 && (
        <div className="bg-amber-500/5 border border-amber-500/30 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3 text-amber-600 dark:text-amber-400 font-bold text-sm">
            <Clock className="w-4 h-4" />
            <span>درخواست‌های خرید حجم در انتظار تایید ({pendingRequests.length})</span>
          </div>
          <div className="space-y-2.5">
            {pendingRequests.map((reqItem) => (
              <div
                key={reqItem.id}
                className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5"
              >
                <div className="text-xs space-y-0.5">
                  <div className="font-bold text-slate-900 dark:text-white">
                    نماینده: <span className="text-sky-500">{reqItem.resellerUsername}</span> — مقدار:{' '}
                    <span className="text-emerald-500">{reqItem.amountGB} GB</span>
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">
                    توضیحات: {reqItem.note || '—'} | تاریخ:{' '}
                    {new Date(reqItem.createdAt).toLocaleString('fa-IR')}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleReviewQuota(reqItem.id, 'approve')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>تایید و شارژ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReviewQuota(reqItem.id, 'reject')}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>رد</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resellers List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center gap-2.5 mb-5">
          <Users className="w-5 h-5 text-indigo-500" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            لیست نمایندگان ({resellers.length})
          </h3>
        </div>

        {resellers.length === 0 ? (
          <div className="text-center py-10 text-sm text-slate-500 dark:text-slate-400">
            هنوز هیچ نماینده‌ای ایجاد نشده است. از فرم بالا اولین نماینده را بسازید.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {resellers.map((r) => {
              const percent =
                r.totalQuotaBytes > 0
                  ? Math.min(100, Math.round((r.usedQuotaBytes / r.totalQuotaBytes) * 100))
                  : 0;
              return (
                <div
                  key={r.id}
                  className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50/70 dark:bg-slate-950/60 space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white text-sm">{r.name}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            r.isActive
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {r.isActive ? 'فعال' : 'غیرفعال'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono" dir="ltr">
                        @{r.username} • {r.usersCount} کاربر
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setTopupTarget(r)}
                        title="افزایش حجم"
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25 text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>شارژ حجم</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditTarget(r);
                          setEditInbounds(r.allowedInboundIds || []);
                          setEditManualInbounds('');
                          setEditPassword('');
                        }}
                        title="ویرایش این‌باند و رمز"
                        className="p-1.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(r)}
                        title={r.isActive ? 'غیرفعال کردن' : 'فعال کردن'}
                        className={`p-1.5 rounded-lg cursor-pointer ${
                          r.isActive
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteReseller(r)}
                        title="حذف نماینده"
                        className="p-1.5 rounded-lg bg-rose-500/15 text-rose-500 hover:bg-rose-500/25 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Quota Progress */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <HardDrive className="w-3.5 h-3.5" />
                        مصرف: {formatBytes(r.usedQuotaBytes)} از {formatBytes(r.totalQuotaBytes)}
                      </span>
                      <span
                        className={`font-bold ${
                          r.remainingQuotaBytes <= 0
                            ? 'text-rose-500'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        باقی‌مانده: {r.remainingQuotaGB} GB
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          percent >= 90 ? 'bg-rose-500' : percent >= 70 ? 'bg-amber-500' : 'bg-sky-500'
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>

                  {/* Connection Code & Allowed Inbounds */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800 text-xs">
                    <div className="flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-sky-500" />
                      <code className="font-mono bg-slate-200/70 dark:bg-slate-900 px-2 py-0.5 rounded text-[11px]">
                        {r.connectionCode}
                      </code>
                      <button
                        type="button"
                        onClick={() => copyText(r.connectionCode, `code_${r.id}`)}
                        className="p-1 text-slate-400 hover:text-sky-500 cursor-pointer"
                        title="کپی کد اتصال"
                      >
                        {copiedId === `code_${r.id}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRegenerateCode(r)}
                        className="p-1 text-slate-400 hover:text-amber-500 cursor-pointer"
                        title="تولید کد جدید"
                      >
                        <RefreshCw className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      این‌باندهای مجاز:{' '}
                      <span className="font-mono text-slate-700 dark:text-slate-200">
                        {r.allowedInboundIds.length > 0 ? r.allowedInboundIds.map((id) => `#${id}`).join(', ') : '—'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Top-up Modal */}
      {topupTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setTopupTarget(null)}
        >
          <form
            onSubmit={handleTopupSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl my-8"
          >
            <h4 className="font-bold text-base text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
              افزایش سهمیه حجم برای «{topupTarget.username}»
            </h4>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">مقدار افزایش (GB)</label>
              <input
                type="number"
                min="1"
                step="1"
                value={topupAmountGB}
                onChange={(e) => setTopupAmountGB(e.target.value)}
                dir="ltr"
                className="w-full rounded-xl border border-[#E6EDFF] dark:border-slate-700 bg-[#F8FAFF] dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:border-[#0061FF] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">توضیحات (اختیاری)</label>
              <input
                type="text"
                value={topupNote}
                onChange={(e) => setTopupNote(e.target.value)}
                placeholder="مثال: پرداخت کارت به کارت تایید شد"
                className="w-full rounded-xl border border-[#E6EDFF] dark:border-slate-700 bg-[#F8FAFF] dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:border-[#0061FF] outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setTopupTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition-colors cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                افزایش حجم
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Reseller Modal */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setEditTarget(null)}
        >
          <form
            onSubmit={handleEditSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl my-8"
          >
            <h4 className="font-bold text-base text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
              ویرایش نماینده «{editTarget.username}»
            </h4>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                تغییر رمز عبور (در صورت خالی بودن تغییر نمی‌کند)
              </label>
              <input
                type="text"
                value={editPassword}
                onChange={(e) => setEditPassword(e.target.value)}
                placeholder="رمز عبور جدید"
                dir="ltr"
                className="w-full rounded-xl border border-[#E6EDFF] dark:border-slate-700 bg-[#F8FAFF] dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-[#0061FF] outline-none"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">این‌باندهای مجاز</label>
              {availableInbounds.length > 0 && (
                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                  {availableInbounds.map((inb) => {
                    const checked = editInbounds.includes(inb.id);
                    return (
                      <button
                        type="button"
                        key={inb.id}
                        onClick={() => toggleInboundSelection(inb.id, editInbounds, setEditInbounds)}
                        className={`px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${
                          checked
                            ? 'bg-sky-500/15 border-sky-500 text-sky-600 dark:text-sky-300'
                            : 'bg-[#F8FAFF] dark:bg-slate-950 border-[#E6EDFF] dark:border-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        #{inb.id} {inb.remark || inb.protocol}
                      </button>
                    );
                  })}
                </div>
              )}
              <input
                type="text"
                value={editManualInbounds}
                onChange={(e) => setEditManualInbounds(e.target.value)}
                placeholder="افزودن شناسه دستی با کاما (مثال: 2, 5)"
                dir="ltr"
                className="w-full rounded-xl border border-[#E6EDFF] dark:border-slate-700 bg-[#F8FAFF] dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-[#0061FF] outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition-colors cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                ذخیره تغییرات
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
