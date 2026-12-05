import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  CreditCard,
  Download,
  Edit2,
  ExternalLink,
  Eye,
  HardDrive,
  KeyRound,
  Layers,
  Loader2,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Plus,
  RefreshCw,
  Send,
  Server,
  Settings,
  Shield,
  ShoppingBag,
  Smartphone,
  Sun,
  Terminal,
  Trash2,
  Upload,
  Users,
  Wallet,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  BridgeCardTransferOrder,
  BridgePlan,
  BridgeServerItem,
  BridgeUser,
  BridgeWalletPackage,
  PanelAuthSession,
  PublicResellerAccount,
  ResellerQuotaLog,
  ResellerQuotaOrder,
  ResellerQuotaPackage,
} from '../types/bridge';
import { formatBytes } from '../utils/sanaeiHelpers';
import { authFetch, getAuthToken } from '../utils/authFetch';

interface ResellerPortalViewProps {
  session: PanelAuthSession;
  isDark: boolean;
  onToggleDark: () => void;
  onLogout: () => void;
}

type ResellerTab = 'dashboard' | 'apk' | 'quota' | 'card-payment' | 'plans' | 'users' | 'support' | 'settings' | 'security';

export const ResellerPortalView: React.FC<ResellerPortalViewProps> = ({
  session,
  isDark,
  onToggleDark,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<ResellerTab>('dashboard');
  const [isHamburgerOpen, setIsHamburgerOpen] = useState(false);
  const [reseller, setReseller] = useState<PublicResellerAccount | null>(null);
  const [users, setUsers] = useState<BridgeUser[]>([]);
  const [plans, setPlans] = useState<BridgePlan[]>([]);
  const [servers, setServers] = useState<BridgeServerItem[]>([]);
  const [quotaPackages, setQuotaPackages] = useState<ResellerQuotaPackage[]>([]);
  const [orders, setOrders] = useState<ResellerQuotaOrder[]>([]);
  const [logs, setLogs] = useState<ResellerQuotaLog[]>([]);
  const [supportTelegramId, setSupportTelegramId] = useState<string>('');
  const [paymentInfo, setPaymentInfo] = useState<{
    bankCardNumber: string;
    bankCardOwner: string;
    bankName: string;
  }>({ bankCardNumber: '', bankCardOwner: '', bankName: '' });
  const [apkStatus, setApkStatus] = useState<{
    hasOwnBaseApk: boolean;
    ownBaseApkSize: number;
    hasGlobalBaseApk: boolean;
    canBuildApk: boolean;
    hasCustomApk: boolean;
    customApkSize: number;
    customApkUpdatedAt: number;
    downloadUrl: string;
    staticUrl: string;
  } | null>(null);

  const [mainPanelStatus, setMainPanelStatus] = useState<{
    configured: boolean;
    connected: boolean;
    fromCache: boolean;
    errorMessage: string;
    totalPanelInbounds: number;
    enabledInbounds: number;
    allowedFilteredOut: boolean;
  } | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [brandNameInput, setBrandNameInput] = useState<string>(session.brandName || '');
  const [isSavingBrand, setIsSavingBrand] = useState(false);

  // Quota Purchase State
  const [selectedPackId, setSelectedPackId] = useState<string>('');
  const [customGB, setCustomGB] = useState<string>('100');
  const [paymentRef, setPaymentRef] = useState<string>('');
  const [orderNotes, setOrderNotes] = useState<string>('');
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  // Reseller Plans Editor State
  const [editingPlan, setEditingPlan] = useState<BridgePlan | null>(null);
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [planForm, setPlanForm] = useState({
    id: '',
    name: '',
    periodDays: 30,
    trafficGB: 10,
    priceTokens: 1000,
    priceTomans: 85000,
    inboundId: 0,
    isPopular: false,
    description: '',
  });
  const [isSavingPlans, setIsSavingPlans] = useState(false);

  // Manual Provision User State
  const [provEmail, setProvEmail] = useState('');
  const [provGB, setProvGB] = useState('10');
  const [provDays, setProvDays] = useState('30');
  const [provInboundId, setProvInboundId] = useState<number>(0);
  const [isProvisioning, setIsProvisioning] = useState(false);
  const [provConfigUri, setProvConfigUri] = useState('');
  const [userSearch, setUserSearch] = useState('');

  // APK Builder State
  const [apkServerUrl, setApkServerUrl] = useState(
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'
  );
  const [isUploadingApk, setIsUploadingApk] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isBuildingApk, setIsBuildingApk] = useState(false);
  const [buildProgress, setBuildProgress] = useState(0);
  const [apkBuildLogs, setApkBuildLogs] = useState<string[]>([]);
  const [apkError, setApkError] = useState<string | null>(null);
  const [apkSuccess, setApkSuccess] = useState<{ message: string; downloadUrl: string; fileSize: number } | null>(null);
  const terminalRef = useRef<HTMLDivElement | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  // Reseller Card-to-Card, Wallet Packages & Receipts State
  const [walletPackages, setWalletPackages] = useState<BridgeWalletPackage[]>([]);
  const [cardOrders, setCardOrders] = useState<BridgeCardTransferOrder[]>([]);
  const [c2cEnabled, setC2cEnabled] = useState<boolean>(true);
  const [c2cCardNumber, setC2cCardNumber] = useState<string>('');
  const [c2cCardOwner, setC2cCardOwner] = useState<string>('');
  const [c2cBankName, setC2cBankName] = useState<string>('');
  const [tgBotTokenInput, setTgBotTokenInput] = useState<string>('');
  const [tgChatIdInput, setTgChatIdInput] = useState<string>('');
  const [tgBotConfigured, setTgBotConfigured] = useState<boolean>(false);
  const [isSavingC2C, setIsSavingC2C] = useState<boolean>(false);
  const [isTestingTg, setIsTestingTg] = useState<boolean>(false);
  const [tgTestMsg, setTgTestMsg] = useState<string | null>(null);

  const [isWpkgModalOpen, setIsWpkgModalOpen] = useState<boolean>(false);
  const [editingWpkg, setEditingWpkg] = useState<BridgeWalletPackage | null>(null);
  const [wpkgForm, setWpkgForm] = useState({
    id: '',
    title: '',
    tokens: 500,
    bonusTokens: 50,
    priceTomans: 50000,
    isPopular: false,
  });
  const [isSavingWpkg, setIsSavingWpkg] = useState<boolean>(false);

  const [viewingReceiptOrder, setViewingReceiptOrder] = useState<BridgeCardTransferOrder | null>(null);
  const [rejectingOrderId, setRejectingOrderId] = useState<string | null>(null);
  const [rejectionReasonInput, setRejectionReasonInput] = useState<string>('');
  const [reviewingOrderId, setReviewingOrderId] = useState<string | null>(null);

  // Password Change State
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [isChangingPass, setIsChangingPass] = useState(false);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setNotice({ text, type });
    setTimeout(() => setNotice((prev) => (prev?.text === text ? null : prev)), 4500);
  };

  const copyText = (val: string, id: string) => {
    navigator.clipboard.writeText(val);
    setCopiedId(id);
    setTimeout(() => setCopiedId((p) => (p === id ? null : p)), 2000);
  };

  const handleSaveBrandName = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = brandNameInput.trim();
    if (!clean) {
      showToast('لطفاً نام برند پنل و اپلیکیشن خود را وارد کنید.', 'error');
      return;
    }
    setIsSavingBrand(true);
    try {
      const res = await authFetch('/api/reseller/branding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brandName: clean }),
      });
      const data = await res.json();
      if (data?.success) {
        if (data.reseller) setReseller(data.reseller);
        setBrandNameInput(data.brandName || clean);
        document.title = `پنل ${data.brandName || clean} | مدیریت نمایندگی`;
        showToast(data.message || `نام برند به «${clean}» تغییر یافت.`);
      } else {
        showToast(data?.message || 'خطا در ذخیره نام برند', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'خطا در ذخیره نام برند', 'error');
    } finally {
      setIsSavingBrand(false);
    }
  };

  const fetchOverview = async () => {
    setIsLoading(true);
    try {
      const res = await authFetch('/api/reseller/overview');
      const data = await res.json();
      if (data?.success) {
        setReseller(data.reseller);
        if (data.reseller?.brandName) {
          setBrandNameInput(data.reseller.brandName);
        }
        setUsers(data.users || []);
        setPlans(data.plans || []);
        setWalletPackages(data.walletPackages || []);
        setCardOrders(data.cardOrders || []);
        setServers(data.servers || []);
        setQuotaPackages(data.quotaPackages || []);
        setOrders(data.orders || []);
        setLogs(data.logs || []);
        if (data.paymentInfo) setPaymentInfo(data.paymentInfo);
        if (data.supportInfo?.telegramId !== undefined) {
          setSupportTelegramId(String(data.supportInfo.telegramId || ''));
        }
        if (data.resellerPaymentSettings) {
          setC2cEnabled(data.resellerPaymentSettings.cardToCardEnabled ?? true);
          setC2cCardNumber(data.resellerPaymentSettings.bankCardNumber || '');
          setC2cCardOwner(data.resellerPaymentSettings.bankCardOwner || '');
          setC2cBankName(data.resellerPaymentSettings.bankName || '');
          setTgChatIdInput(data.resellerPaymentSettings.telegramAdminChatId || '');
          setTgBotConfigured(Boolean(data.resellerPaymentSettings.telegramBotConfigured));
        }
        if (data.apkStatus) setApkStatus(data.apkStatus);
        if (data.mainPanelStatus) setMainPanelStatus(data.mainPanelStatus);
        if (!selectedPackId && Array.isArray(data.quotaPackages) && data.quotaPackages.length > 0) {
          setSelectedPackId(data.quotaPackages[0].id);
        }
        if (provInboundId === 0 && Array.isArray(data.servers)) {
          const firstValid = data.servers.find((s: BridgeServerItem) => s.supportsSwitch !== false);
          if (firstValid) setProvInboundId(firstValid.inboundId);
        }
      } else if (data?.message) {
        showToast(data.message, 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'خطا در دریافت اطلاعات پنل نمایندگی', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [apkBuildLogs]);

  const handleUploadBaseApk = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.apk')) {
      setApkError('لطفاً یک فایل معتبر با پسوند .apk انتخاب کنید.');
      return;
    }
    setIsUploadingApk(true);
    setUploadProgress(0);
    setApkError(null);

    const formData = new FormData();
    formData.append('baseApk', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/reseller/upload-base-apk', true);
    const token = getAuthToken();
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
      }
    };

    xhr.onload = () => {
      setIsUploadingApk(false);
      setUploadProgress(null);
      e.target.value = '';
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && data?.success) {
          showToast(data.message || 'فایل base.apk شما با موفقیت آپلود شد.');
          fetchOverview();
        } else {
          setApkError(data?.message || 'خطا در آپلود فایل base.apk');
        }
      } catch {
        setApkError('پاسخ نامعتبر از سرور هنگام آپلود APK');
      }
    };

    xhr.onerror = () => {
      setIsUploadingApk(false);
      setUploadProgress(null);
      e.target.value = '';
      setApkError('خطا در اتصال هنگام آپلود فایل APK.');
    };

    xhr.timeout = 1800000;
    xhr.send(formData);
  };

  const handleBuildResellerApk = async () => {
    setIsBuildingApk(true);
    setBuildProgress(5);
    setApkError(null);
    setApkSuccess(null);
    setApkBuildLogs(['[INIT] Connecting to APK Build Stream...']);

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    const token = getAuthToken();
    const sseUrl = token
      ? `/api/bridge/admin/build-logs?token=${encodeURIComponent(token)}`
      : '/api/bridge/admin/build-logs';
    const es = new EventSource(sseUrl);
    eventSourceRef.current = es;
    es.onmessage = (ev) => {
      if (!ev.data) return;
      const line = String(ev.data);
      setApkBuildLogs((prev) => (prev[prev.length - 1] === line ? prev : [...prev, line]));
      if (line.includes('[STEP 1/4]')) setBuildProgress((p) => Math.max(p, 20));
      else if (line.includes('[STEP 2/4]')) setBuildProgress((p) => Math.max(p, 50));
      else if (line.includes('[STEP 3/4]')) setBuildProgress((p) => Math.max(p, 70));
      else if (line.includes('[STEP 4/4]')) setBuildProgress((p) => Math.max(p, 90));
    };

    const timer = window.setInterval(() => {
      setBuildProgress((p) => (p >= 95 ? 95 : Number(Math.min(95, p + 0.5).toFixed(1))));
    }, 300);

    try {
      const res = await authFetch('/api/reseller/build-apk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serverUrl: apkServerUrl.trim() || window.location.origin,
          brandName: brandNameInput.trim() || reseller?.brandName || session.brandName,
        }),
      });
      const data = await res.json();
      window.clearInterval(timer);
      if (data?.success) {
        setBuildProgress(100);
        setApkSuccess({
          message: data.message,
          downloadUrl: data.downloadUrl,
          fileSize: data.fileSize || 0,
        });
        showToast(data.message);
        fetchOverview();
      } else {
        setBuildProgress(0);
        setApkError(data?.message || 'خطا در ساخت APK اختصاصی نماینده');
      }
    } catch (err: any) {
      window.clearInterval(timer);
      setBuildProgress(0);
      setApkError(err?.message || 'خطا در ارتباط با سرور');
    } finally {
      setIsBuildingApk(false);
      window.setTimeout(() => {
        if (eventSourceRef.current) {
          eventSourceRef.current.close();
          eventSourceRef.current = null;
        }
      }, 600);
    }
  };

  const handleSubmitQuotaOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingOrder(true);
    try {
      const payload =
        selectedPackId === 'custom'
          ? { customGB: Number(customGB), paymentRef, notes: orderNotes }
          : { packageId: selectedPackId, paymentRef, notes: orderNotes };
      const res = await authFetch('/api/reseller/quota/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data?.success) {
        showToast(data.message);
        setPaymentRef('');
        setOrderNotes('');
        fetchOverview();
      } else {
        showToast(data?.message || 'خطا در ثبت سفارش حجم', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'خطا در ارتباط با سرور', 'error');
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  const handleSavePlans = async (updatedList: BridgePlan[]) => {
    setIsSavingPlans(true);
    try {
      const res = await authFetch('/api/reseller/plans/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plans: updatedList }),
      });
      const data = await res.json();
      if (data?.success) {
        setPlans(data.plans || updatedList);
        showToast(data.message || 'پلن‌ها ذخیره شدند.');
      } else {
        showToast(data?.message || 'خطا در ذخیره پلن‌ها', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'خطا در ذخیره پلن‌ها', 'error');
    } finally {
      setIsSavingPlans(false);
    }
  };

  const handlePlanModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planForm.name.trim()) return;
    const item: BridgePlan = {
      id: editingPlan?.id || `${reseller?.id || 'r'}_plan_${Date.now()}`,
      name: planForm.name.trim(),
      periodDays: Math.max(1, Number(planForm.periodDays) || 30),
      trafficGB: Math.max(0.5, Number(planForm.trafficGB) || 10),
      priceTokens: Math.max(0, Number(planForm.priceTokens) || 0),
      priceTomans: Math.max(0, Number(planForm.priceTomans) || 0),
      inboundId: planForm.inboundId > 0 ? Number(planForm.inboundId) : undefined,
      isPopular: Boolean(planForm.isPopular),
      description: planForm.description.trim(),
    };
    const nextList = editingPlan
      ? plans.map((p) => (p.id === editingPlan.id ? item : p))
      : [...plans, item];
    await handleSavePlans(nextList);
    setIsPlanModalOpen(false);
    setEditingPlan(null);
  };

  const handleProvisionUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!provEmail.trim()) {
      showToast('ایمیل یا شناسه کاربر را وارد کنید.', 'error');
      return;
    }
    setIsProvisioning(true);
    setProvConfigUri('');
    try {
      const res = await authFetch('/api/reseller/users/provision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: provEmail.trim(),
          trafficGB: Number(provGB),
          periodDays: Number(provDays),
          inboundId: provInboundId > 0 ? provInboundId : undefined,
        }),
      });
      const data = await res.json();
      if (data?.success) {
        showToast(data.message);
        setProvConfigUri(data.configUri || '');
        setProvEmail('');
        fetchOverview();
      } else {
        showToast(data?.message || 'خطا در فعال‌سازی اشتراک', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'خطا در ارتباط با سرور', 'error');
    } finally {
      setIsProvisioning(false);
    }
  };

  const handleAdjustUserTokens = async (user: BridgeUser, delta: number) => {
    const nextTokens = Math.max(0, (user.tokens || 0) + delta);
    try {
      const res = await authFetch('/api/reseller/users/adjust-tokens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, tokens: nextTokens }),
      });
      const data = await res.json();
      if (data?.success) {
        setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, tokens: nextTokens } : u)));
        showToast('موجودی توکن کاربر بروزرسانی شد.');
      }
    } catch {}
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      const res = await authFetch(`/api/reseller/users/${encodeURIComponent(userId)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data?.success) {
        setUsers((prev) => prev.filter((u) => u.id !== userId));
        showToast('کاربر حذف شد.');
      }
    } catch {}
  };

  const handleSaveResellerPaymentSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingC2C(true);
    setTgTestMsg(null);
    try {
      const res = await authFetch('/api/reseller/payment-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardToCardEnabled: c2cEnabled,
          bankCardNumber: c2cCardNumber.trim(),
          bankCardOwner: c2cCardOwner.trim(),
          bankName: c2cBankName.trim(),
          ...(tgBotTokenInput.trim() ? { telegramBotToken: tgBotTokenInput.trim() } : {}),
          telegramAdminChatId: tgChatIdInput.trim(),
        }),
      });
      const data = await res.json();
      if (data?.success) {
        showToast(data.message || 'تنظیمات کارت به کارت ذخیره شد.');
        if (data.reseller) setReseller(data.reseller);
        if (data.resellerPaymentSettings) {
          setTgBotConfigured(Boolean(data.resellerPaymentSettings.telegramBotConfigured));
        }
        setTgBotTokenInput('');
      } else {
        showToast(data?.message || 'خطا در ذخیره تنظیمات پرداخت', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'خطا در ذخیره تنظیمات پرداخت', 'error');
    } finally {
      setIsSavingC2C(false);
    }
  };

  const handleTestResellerTelegram = async () => {
    setIsTestingTg(true);
    setTgTestMsg(null);
    try {
      const res = await authFetch('/api/reseller/telegram/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(tgBotTokenInput.trim() ? { telegramBotToken: tgBotTokenInput.trim() } : {}),
          telegramAdminChatId: tgChatIdInput.trim(),
          bankCardNumber: c2cCardNumber.trim(),
          bankCardOwner: c2cCardOwner.trim(),
          bankName: c2cBankName.trim(),
          cardToCardEnabled: c2cEnabled,
        }),
      });
      const data = await res.json();
      if (data?.success) {
        setTgBotConfigured(true);
        setTgBotTokenInput('');
        setTgTestMsg(data.message);
        showToast(data.message);
      } else {
        setTgTestMsg(data?.message || 'تست تلگرام ناموفق بود.');
        showToast(data?.message || 'تست تلگرام ناموفق بود.', 'error');
      }
    } catch (err: any) {
      setTgTestMsg(err?.message || 'خطا در تست ربات تلگرام');
      showToast(err?.message || 'خطا در تست ربات تلگرام', 'error');
    } finally {
      setIsTestingTg(false);
    }
  };

  const handleSaveWalletPackages = async (nextPackages: BridgeWalletPackage[]) => {
    setIsSavingWpkg(true);
    try {
      const res = await authFetch('/api/reseller/wallet-packages/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packages: nextPackages }),
      });
      const data = await res.json();
      if (data?.success) {
        setWalletPackages(data.walletPackages || nextPackages);
        showToast(data.message || 'بسته‌های شارژ توکن ذخیره شدند.');
      } else {
        showToast(data?.message || 'خطا در ذخیره بسته‌های توکن', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'خطا در ذخیره بسته‌های توکن', 'error');
    } finally {
      setIsSavingWpkg(false);
    }
  };

  const handleWpkgModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wpkgForm.title.trim()) return;
    const item: BridgeWalletPackage = {
      id: editingWpkg?.id || `${reseller?.id || 'r'}_wpkg_${Date.now()}`,
      title: wpkgForm.title.trim(),
      tokens: Math.max(1, Math.round(Number(wpkgForm.tokens) || 100)),
      bonusTokens: Math.max(0, Math.round(Number(wpkgForm.bonusTokens) || 0)),
      priceTomans: Math.max(0, Math.round(Number(wpkgForm.priceTomans) || 0)),
      isPopular: Boolean(wpkgForm.isPopular),
    };
    const nextList = editingWpkg
      ? walletPackages.map((p) => (p.id === editingWpkg.id ? item : p))
      : [...walletPackages, item];
    await handleSaveWalletPackages(nextList);
    setIsWpkgModalOpen(false);
    setEditingWpkg(null);
  };

  const handleReviewCardOrder = async (orderId: string, action: 'approve' | 'reject', reason?: string) => {
    setReviewingOrderId(orderId);
    try {
      const res = await authFetch('/api/reseller/card-transfer/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          action,
          ...(reason ? { rejectionReason: reason } : {}),
        }),
      });
      const data = await res.json();
      if (data?.success) {
        showToast(data.message || 'وضعیت فیش بروزرسانی شد.');
        if (Array.isArray(data.cardOrders)) {
          setCardOrders(data.cardOrders);
        }
        setRejectingOrderId(null);
        setRejectionReasonInput('');
        fetchOverview();
      } else {
        showToast(data?.message || 'خطا در بررسی فیش واریزی', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'خطا در ارتباط با سرور', 'error');
    } finally {
      setReviewingOrderId(null);
    }
  };

  const handleResendOrderToTelegram = async (orderId: string) => {
    try {
      const res = await authFetch('/api/reseller/card-transfer/resend-telegram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });
      const data = await res.json();
      showToast(data?.message || (data?.success ? 'ارسال شد.' : 'خطا در ارسال'), data?.success ? 'success' : 'error');
    } catch (err: any) {
      showToast(err?.message || 'خطا در ارسال به تلگرام', 'error');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.length < 4) {
      showToast('رمز عبور جدید باید حداقل ۴ کاراکتر باشد.', 'error');
      return;
    }
    if (newPass !== confirmPass) {
      showToast('رمز عبور جدید و تکرار آن مطابقت ندارند.', 'error');
      return;
    }
    setIsChangingPass(true);
    try {
      const res = await authFetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: currPass, newPassword: newPass }),
      });
      const data = await res.json();
      if (data?.success) {
        showToast(data.message);
        setCurrPass('');
        setNewPass('');
        setConfirmPass('');
      } else {
        showToast(data?.message || 'خطا در تغییر رمز عبور', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'خطا در تغییر رمز عبور', 'error');
    } finally {
      setIsChangingPass(false);
    }
  };

  const quotaTotal = reseller?.quotaTotalGB || 0;
  const quotaUsed = reseller?.quotaUsedGB || 0;
  const quotaRem = reseller?.quotaRemainingGB || 0;
  const quotaPercent = quotaTotal > 0 ? Math.min(100, Math.round((quotaUsed / quotaTotal) * 100)) : 0;
  const pendingCardOrdersCount = cardOrders.filter((o) => o.status === 'pending').length;

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return u.email.toLowerCase().includes(q) || (u.name || '').toLowerCase().includes(q);
  });

  const serverOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FE] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Bar Contract (3 zones) */}
      <header className="sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-[#E6EDFF] dark:border-slate-800 shadow-[0_2px_15px_-3px_rgba(0,97,255,0.05)]">
        <div className="flex items-center justify-between gap-4 px-6 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsHamburgerOpen((prev) => !prev)}
              className="px-3 py-2 text-xs font-bold rounded-xl bg-[#EEF4FF] dark:bg-slate-800 text-[#0061FF] dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-slate-700 flex items-center gap-2 cursor-pointer"
              aria-expanded={isHamburgerOpen}
              aria-label="باز کردن منوی گزینه‌ها"
            >
              {isHamburgerOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              <span className="hidden sm:inline">منو</span>
            </button>
            <div className="flex items-center gap-2.5 text-base sm:text-lg font-black text-[#0061FF] dark:text-blue-400 whitespace-nowrap shrink-0">
              <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] flex items-center justify-center text-white shadow-md shadow-blue-500/25">
                <Eye className="w-5 h-5" />
              </span>
              <span>پنل نمایندگی · {reseller?.brandName || session.brandName || session.displayName}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab('settings');
                setIsHamburgerOpen(false);
              }}
              className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-[#0061FF] text-white shadow-md shadow-blue-500/20'
                  : 'bg-[#EEF4FF] dark:bg-slate-800 text-[#0061FF] dark:text-blue-300 hover:bg-blue-100'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>تنظیمات</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('quota');
                setIsHamburgerOpen(false);
              }}
              className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#0061FF] to-[#2B7FFF] hover:from-[#0052D6] hover:to-[#1D68E8] rounded-xl shadow-md shadow-blue-500/20 whitespace-nowrap shrink-0 cursor-pointer"
            >
              + خرید حجم ({quotaRem} GB مانده)
            </button>
          </div>
        </div>

        {isHamburgerOpen && (
          <div className="fixed inset-0 z-50 flex">
            <div
              className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
              onClick={() => setIsHamburgerOpen(false)}
            />
            <div className="relative mr-0 ml-auto w-80 sm:w-[400px] max-w-[90vw] h-full bg-white dark:bg-slate-900 border-l border-[#E6EDFF] dark:border-slate-800 shadow-2xl p-5 flex flex-col gap-5 overflow-y-auto z-10">
              <div className="flex items-center justify-between border-b border-[#E6EDFF] dark:border-slate-800 pb-4">
                <div className="flex items-center gap-2 text-base font-black text-[#0061FF] dark:text-blue-400">
                  <Eye className="w-5 h-5" />
                  <span>منوی نمایندگی</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsHamburgerOpen(false)}
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-col gap-1.5">
                {[
                  { id: 'dashboard', label: 'داشبورد و لیست سرورها', icon: Server },
                  { id: 'apk', label: 'ساخت اپ اختصاصی (APK)', icon: Smartphone },
                  { id: 'quota', label: 'خرید حجم و سوابق', icon: ShoppingBag },
                  {
                    id: 'card-payment',
                    label:
                      pendingCardOrdersCount > 0
                        ? `کارت به کارت و فیش (${pendingCardOrdersCount})`
                        : 'کارت به کارت و شارژ توکن',
                    icon: CreditCard,
                  },
                  { id: 'plans', label: 'پلن‌های فروش اپلیکیشن', icon: Layers },
                  { id: 'users', label: `کاربران و صدور اشتراک (${users.length})`, icon: Users },
                  { id: 'support', label: 'پشتیبانی', icon: MessageCircle },
                  { id: 'settings', label: 'تنظیمات', icon: Settings },
                  { id: 'security', label: 'تغییر رمز عبور', icon: KeyRound },
                ].map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id as ResellerTab);
                        setIsHamburgerOpen(false);
                      }}
                      className={`w-full px-3.5 py-2.5 text-xs font-bold rounded-xl flex items-center gap-2.5 transition-all text-right cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-l from-[#0061FF] to-[#2B7FFF] text-white shadow-md shadow-blue-500/20'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-[#EEF4FF] dark:hover:bg-slate-800 hover:text-[#0061FF]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full lg:w-64 xl:w-72 shrink-0 bg-white dark:bg-slate-900 border-b lg:border-b-0 lg:border-l border-[#E6EDFF] dark:border-slate-800 p-5 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            {/* Reseller Code Box */}
            <div className="p-4 rounded-2xl bg-[#EEF4FF] dark:bg-blue-950/30 border border-[#CFE0FF] dark:border-blue-900/60 space-y-2">
              <div className="text-[11px] font-bold text-[#0061FF] dark:text-blue-300">کد اتصال نمایندگی به اپلیکیشن</div>
              <div className="flex items-center justify-between gap-2 bg-white dark:bg-slate-950 px-3 py-2 rounded-xl border border-blue-200 dark:border-slate-800">
                <span className="font-mono text-sm font-black text-slate-900 dark:text-white tracking-wider" dir="ltr">
                  {reseller?.resellerCode || session.resellerCode || '...'}
                </span>
                <button
                  type="button"
                  onClick={() => copyText(reseller?.resellerCode || session.resellerCode || '', 'rcode_side')}
                  className="text-xs font-bold text-[#0061FF] hover:underline flex items-center gap-1"
                >
                  {copiedId === 'rcode_side' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                این کد هنگام ساخت APK داخل اپلیکیشن شما قرار می‌گیرد تا کاربران فقط از سهمیه حجم شما استفاده کنند.
              </p>
            </div>

            {/* Menu */}
            <div className="space-y-1.5">
              {[
                { id: 'dashboard', label: 'داشبورد و لیست سرورها', icon: Server },
                { id: 'apk', label: 'ساخت اپ اختصاصی (APK)', icon: Smartphone },
                { id: 'quota', label: 'خرید حجم و سوابق', icon: ShoppingBag },
                {
                  id: 'card-payment',
                  label:
                    pendingCardOrdersCount > 0
                      ? `کارت به کارت و فیش (${pendingCardOrdersCount})`
                      : 'کارت به کارت و شارژ توکن',
                  icon: CreditCard,
                },
                { id: 'plans', label: 'پلن‌های فروش اپلیکیشن', icon: Layers },
                { id: 'users', label: `کاربران و صدور اشتراک (${users.length})`, icon: Users },
                { id: 'support', label: 'پشتیبانی', icon: MessageCircle },
                { id: 'settings', label: 'تنظیمات', icon: Settings },
                { id: 'security', label: 'تغییر رمز عبور', icon: KeyRound },
              ].map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id as ResellerTab)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-l from-[#0061FF] to-[#2B7FFF] text-white shadow-md shadow-blue-500/25'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-[#EEF4FF] dark:hover:bg-slate-800/60 hover:text-[#0061FF]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>حساب: <strong className="font-mono text-slate-800 dark:text-slate-200">{session.username}</strong></span>
              <button
                type="button"
                onClick={onToggleDark}
                className="p-2 rounded-lg bg-[#EEF4FF] dark:bg-slate-800 text-[#0061FF] dark:text-blue-300"
                title="تغییر تم"
              >
                {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="w-full py-2.5 px-3 text-xs font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/50 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              خروج از پنل نمایندگی
            </button>
          </div>
        </aside>

        {/* Main Viewport */}
        <main className="flex-1 p-6 lg:p-8 space-y-6 max-w-full overflow-x-hidden">
          {notice && (
            <div
              className={`p-3.5 rounded-xl border flex items-center justify-between text-xs font-medium ${
                notice.type === 'error'
                  ? 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
                  : 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-900 text-[#0061FF] dark:text-blue-300'
              }`}
            >
              <span>{notice.text}</span>
              <button type="button" onClick={() => setNotice(null)} className="mr-4 text-slate-400 hover:text-slate-700">
                ✕
              </button>
            </div>
          )}

          {/* Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                {reseller?.brandName || session.brandName} — پنل مدیریت نمایندگی
              </h1>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
                <span>وضعیت حساب:</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">فعال</span>
                <span aria-hidden="true">·</span>
                <span>تعرفه هر گیگابایت:</span>
                <span className="font-mono font-bold tabular-nums text-slate-800 dark:text-slate-200">
                  {(reseller?.pricePerGBTomans || 2500).toLocaleString('fa-IR')} تومان
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={fetchOverview}
              disabled={isLoading}
              className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 hover:bg-[#EEF4FF] rounded-xl flex items-center gap-2 self-start cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#0061FF] ${isLoading ? 'animate-spin' : ''}`} />
              بروزرسانی اطلاعات
            </button>
          </div>

          {/* 4-Column KPI Strip */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-4 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)]">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] text-white flex items-center justify-center shrink-0">
                  <HardDrive className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">حجم باقی‌مانده قابل فروش</div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5" dir="ltr">
                    {quotaRem} GB
                  </div>
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0061FF] rounded-full transition-all"
                    style={{ width: `${100 - quotaPercent}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-4 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)]">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] text-white flex items-center justify-center shrink-0">
                  <Activity className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">حجم کل / مصرف‌شده</div>
                  <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5" dir="ltr">
                    {quotaUsed} / {quotaTotal} GB
                  </div>
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                درصد مصرف سهمیه: <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{quotaPercent}%</span>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-4 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)]">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] text-white flex items-center justify-center shrink-0">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">کاربران اپلیکیشن شما</div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {users.length}
                  </div>
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                اشتراک فعال: <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{users.filter((u) => u.subscription?.status === 'active').length}</span>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-4 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)]">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] text-white flex items-center justify-center shrink-0">
                  <Server className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">سرورهای متصل پنل اصلی</div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {servers.length}
                  </div>
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                کد اتصال: <span className="font-mono font-bold text-[#0061FF] dark:text-blue-400">{reseller?.resellerCode}</span>
              </div>
            </div>
          </section>

          {/* TAB 1: DASHBOARD & MAIN SERVERS */}
          {activeTab === 'dashboard' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Shield className="w-5 h-5 text-[#0061FF]" />
                  اطلاعات اتصال اپلیکیشن اختصاصی شما
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  اپلیکیشن اندروید اختصاصی شما به صورت خودکار به آدرس سرور پل و کد نمایندگی زیر متصل می‌شود و از سرورها و این‌باندهای پنل اصلی استفاده می‌کند؛ اما مصرف تمام کاربران شما از سهمیه حجم خودتان کسر می‌گردد.
                </p>

                <div className="space-y-3 pt-2">
                  <div>
                    <div className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">آدرس سرور پل (Bridge Server URL)</div>
                    <div className="flex items-center justify-between gap-2 p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-mono text-xs" dir="ltr">
                      <span className="truncate">{serverOrigin}</span>
                      <button type="button" onClick={() => copyText(serverOrigin, 'srv_url')} className="text-[#0061FF] shrink-0">
                        {copiedId === 'srv_url' ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">کد اتصال نمایندگی (Reseller Code)</div>
                    <div className="flex items-center justify-between gap-2 p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-mono text-sm font-black text-[#0061FF]" dir="ltr">
                      <span>{reseller?.resellerCode || session.resellerCode}</span>
                      <button type="button" onClick={() => copyText(reseller?.resellerCode || '', 'r_code_main')} className="text-[#0061FF] shrink-0">
                        {copiedId === 'r_code_main' ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="pt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('apk')}
                    className="px-4 py-2.5 text-xs font-bold text-white bg-[#0061FF] hover:bg-[#0052D6] rounded-xl flex items-center gap-2 cursor-pointer"
                  >
                    <Smartphone className="w-4 h-4" />
                    ساخت اپلیکیشن اختصاصی (APK)
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('quota')}
                    className="px-4 py-2.5 text-xs font-bold text-[#0061FF] bg-[#EEF4FF] dark:bg-slate-800 hover:bg-blue-100 rounded-xl flex items-center gap-2 cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    خرید حجم جدید
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Server className="w-5 h-5 text-[#0061FF]" />
                    این‌باندها و سرورهای فعال پنل اصلی ({servers.length})
                  </h2>
                  <span className="text-xs text-slate-400">آماده سرویس‌دهی در اپلیکیشن شما</span>
                </div>

                {mainPanelStatus?.fromCache && mainPanelStatus.errorMessage && servers.length > 0 && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300">
                    همگام‌سازی لحظه‌ای با پنل اصلی خطا داد ({mainPanelStatus.errorMessage}) — آخرین لیست دریافت‌شده نمایش داده می‌شود.
                  </div>
                )}

                {servers.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-600 dark:text-slate-300 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
                    <div className="font-bold text-slate-800 dark:text-slate-100">
                      {!mainPanelStatus?.configured
                        ? 'هنوز پنل ثنایی (3X-UI) توسط مدیر اصلی به سرور پل متصل نشده است.'
                        : mainPanelStatus.errorMessage
                        ? 'خطا در دریافت این‌باندها از پنل ثنایی اصلی'
                        : mainPanelStatus.allowedFilteredOut
                        ? 'این‌باندهای مجاز تعریف‌شده برای حساب شما در پنل اصلی فعال نیستند.'
                        : mainPanelStatus.totalPanelInbounds > 0 && mainPanelStatus.enabledInbounds === 0
                        ? 'پنل ثنایی متصل است اما همه این‌باندهای آن غیرفعال (Disabled) هستند.'
                        : 'هنوز این‌باند فعالی از سرور اصلی دریافت نشده است.'}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      {!mainPanelStatus?.configured
                        ? 'مدیر اصلی باید یک‌بار وارد پنل مدیریت شود و اتصال پنل ثنایی خود را ثبت یا همگام‌سازی کند تا سرورها اینجا نمایش داده شوند.'
                        : mainPanelStatus.errorMessage
                        ? mainPanelStatus.errorMessage
                        : 'پس از فعال‌سازی این‌باند در پنل اصلی، دکمه بروزرسانی اطلاعات را بزنید.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {servers.map((srv) => (
                      <div
                        key={srv.inboundId}
                        className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {srv.flag} {srv.name}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5" dir="ltr">
                            #{srv.inboundId} · {srv.protocol} · Port {srv.port}
                          </div>
                        </div>
                        <span className="text-[11px] font-mono font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                          {srv.pingMs}ms
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: RESELLER CUSTOM APK BUILDER */}
          {activeTab === 'apk' && (
            <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Smartphone className="w-5 h-5 text-[#0061FF]" />
                    ساخت اپلیکیشن اندروید اختصاصی نمایندگی (White-Label APK)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    فایل اپلیکیشن خام (base.apk) را آپلود کنید (یا از نسخه آماده سرور اصلی استفاده کنید) تا کد نمایندگی و آدرس سرور داخل آن تزریق و امضا شود.
                  </p>
                </div>
                {apkStatus?.hasCustomApk && (
                  <a
                    href={apkStatus.downloadUrl}
                    download
                    className="px-4 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl flex items-center gap-2 shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    دانلود APK اختصاصی ({(apkStatus.customApkSize / (1024 * 1024)).toFixed(1)} MB)
                  </a>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-6 space-y-4">
                  {/* Step 1: Base APK Upload */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-200">۱. فایل اپلیکیشن خام (base.apk)</span>
                      <span className={apkStatus?.canBuildApk ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold'}>
                        {apkStatus?.hasOwnBaseApk
                          ? `آپلود اختصاصی (${(apkStatus.ownBaseApkSize / (1024 * 1024)).toFixed(1)} MB)`
                          : apkStatus?.hasGlobalBaseApk
                          ? 'فایل پایه سرور اصلی آماده است'
                          : 'نیاز به آپلود base.apk'}
                      </span>
                    </div>

                    <label className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl border border-dashed border-[#0061FF]/50 bg-white dark:bg-slate-900 hover:bg-[#EEF4FF] dark:hover:bg-slate-800 text-xs font-bold text-[#0061FF] cursor-pointer transition-colors">
                      <Upload className="w-4 h-4" />
                      <span>{isUploadingApk ? `در حال آپلود... ${uploadProgress ?? 0}%` : 'آپلود فایل base.apk خام (اختیاری اگر سرور دارد)'}</span>
                      <input type="file" accept=".apk" className="hidden" onChange={handleUploadBaseApk} disabled={isUploadingApk} />
                    </label>
                  </div>

                  {/* Step 2: Config Preview */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">۲. نام برند، آدرس سرور و کد نمایندگی تزریقی در اپ</div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">نام برند اختصاصی اپلیکیشن (جایگزین «VPN چشمک»)</label>
                      <input
                        type="text"
                        maxLength={60}
                        value={brandNameInput}
                        onChange={(e) => setBrandNameInput(e.target.value)}
                        placeholder="مثلاً: آسمان VPN"
                        className="w-full px-3 py-2 text-xs font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">آدرس سرور پل (Server URL)</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={apkServerUrl}
                        onChange={(e) => setApkServerUrl(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg"
                      />
                    </div>
                    <pre dir="ltr" className="p-3 rounded-lg bg-slate-900 text-sky-300 text-[11px] font-mono overflow-x-auto">
                      {JSON.stringify(
                        {
                          bridge_server_url: apkServerUrl.trim() || serverOrigin,
                          reseller_code: reseller?.resellerCode || session.resellerCode,
                          brand_name: brandNameInput.trim() || reseller?.brandName || session.brandName,
                        },
                        null,
                        2
                      )}
                    </pre>
                  </div>

                  {apkError && (
                    <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                      {apkError}
                    </div>
                  )}
                  {apkSuccess && (
                    <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300 flex items-center justify-between gap-3">
                      <span>{apkSuccess.message}</span>
                      <a href={apkSuccess.downloadUrl} download className="px-3 py-1.5 bg-emerald-600 text-white font-bold rounded-lg shrink-0">
                        دانلود APK
                      </a>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleBuildResellerApk}
                    disabled={isBuildingApk || !apkStatus?.canBuildApk}
                    className="w-full py-3 px-4 text-xs font-bold text-white bg-gradient-to-r from-[#0061FF] to-[#2B7FFF] hover:from-[#0052D6] hover:to-[#1D68E8] disabled:opacity-50 rounded-xl shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isBuildingApk ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>در حال ساخت و امضای APK اختصاصی ({Math.round(buildProgress)}%)...</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4" />
                        <span>ساخت و دریافت APK اختصاصی با کد {reseller?.resellerCode}</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Live SSE Build Logs */}
                <div className="lg:col-span-6 flex flex-col">
                  <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 text-slate-300 rounded-t-xl border border-b-0 border-slate-800 text-xs font-mono">
                    <span className="flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-sky-400" />
                      APK Build Terminal
                    </span>
                    <span>{Math.round(buildProgress)}%</span>
                  </div>
                  <div
                    ref={terminalRef}
                    dir="ltr"
                    className="flex-1 min-h-[300px] max-h-[380px] p-4 bg-slate-950 text-emerald-400 font-mono text-[11px] rounded-b-xl border border-slate-800 overflow-y-auto space-y-1"
                  >
                    {apkBuildLogs.length === 0 ? (
                      <div className="text-slate-500">Ready. Click build to inject your reseller code & server URL into APK...</div>
                    ) : (
                      apkBuildLogs.map((l, idx) => <div key={idx}>{l}</div>)
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: BUY QUOTA & LEDGER */}
          {activeTab === 'quota' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-5">
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-[#0061FF]" />
                  خرید حجم عمده از پنل اصلی
                </h2>

                {paymentInfo.bankCardNumber && (
                  <div className="p-4 rounded-xl bg-[#EEF4FF] dark:bg-blue-950/30 border border-[#CFE0FF] dark:border-blue-900/60 space-y-2 text-xs">
                    <div className="font-bold text-[#0061FF] dark:text-blue-300 flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4" />
                      مشخصات کارت جهت واریز وجه
                    </div>
                    <div className="flex items-center justify-between font-mono text-sm font-black text-slate-900 dark:text-white" dir="ltr">
                      <span>{paymentInfo.bankCardNumber}</span>
                      <button type="button" onClick={() => copyText(paymentInfo.bankCardNumber, 'bcard')} className="text-xs font-sans text-[#0061FF]">
                        {copiedId === 'bcard' ? 'کپی شد' : 'کپی'}
                      </button>
                    </div>
                    <div className="text-slate-600 dark:text-slate-300">
                      {paymentInfo.bankCardOwner} {paymentInfo.bankName ? `· ${paymentInfo.bankName}` : ''}
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmitQuotaOrder} className="space-y-4">
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">انتخاب بسته حجم:</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {quotaPackages.map((pkg) => (
                        <button
                          key={pkg.id}
                          type="button"
                          onClick={() => setSelectedPackId(pkg.id)}
                          className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
                            selectedPackId === pkg.id
                              ? 'border-[#0061FF] bg-[#EEF4FF] dark:bg-blue-950/40 text-[#0061FF] dark:text-blue-300'
                              : 'border-slate-200 dark:border-slate-800 hover:border-blue-300'
                          }`}
                        >
                          <div className="text-xs font-bold">{pkg.trafficGB} گیگابایت</div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1">
                            {pkg.priceTomans.toLocaleString('fa-IR')} تومان
                          </div>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setSelectedPackId('custom')}
                        className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
                          selectedPackId === 'custom'
                            ? 'border-[#0061FF] bg-[#EEF4FF] dark:bg-blue-950/40 text-[#0061FF] dark:text-blue-300'
                            : 'border-slate-200 dark:border-slate-800 hover:border-blue-300'
                        }`}
                      >
                        <div className="text-xs font-bold">مقدار دلخواه (GB)</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          هر گیگ {(reseller?.pricePerGBTomans || 2500).toLocaleString('fa-IR')} ت
                        </div>
                      </button>
                    </div>
                  </div>

                  {selectedPackId === 'custom' && (
                    <div>
                      <label className="block text-xs font-bold mb-1">حجم درخواستی (گیگابایت):</label>
                      <input
                        type="number"
                        min={10}
                        value={customGB}
                        onChange={(e) => setCustomGB(e.target.value)}
                        className="w-full px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                      />
                      <div className="text-[11px] text-slate-500 mt-1">
                        مبلغ قابل پرداخت: {((Number(customGB) || 0) * (reseller?.pricePerGBTomans || 2500)).toLocaleString('fa-IR')} تومان
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold mb-1">شماره پیگیری / ۴ رقم آخر کارت واریزی:</label>
                    <input
                      type="text"
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      placeholder="مثلاً پیگیری 482910 - بانک ملت"
                      className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">توضیحات (اختیاری):</label>
                    <input
                      type="text"
                      value={orderNotes}
                      onChange={(e) => setOrderNotes(e.target.value)}
                      placeholder="ساعت واریز یا پیام برای مدیر"
                      className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingOrder}
                    className="w-full py-2.5 px-4 text-xs font-bold text-white bg-[#0061FF] hover:bg-[#0052D6] rounded-xl cursor-pointer"
                  >
                    {isSubmittingOrder ? 'در حال ثبت درخواست...' : 'ثبت درخواست خرید حجم'}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 space-y-6">
                {/* Quota Orders */}
                <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">سفارش‌های خرید حجم من</h3>
                  {orders.length === 0 ? (
                    <p className="text-xs text-slate-500">هنوز درخواستی ثبت نشده است.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-right text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                            <th className="py-2.5 px-3">حجم</th>
                            <th className="py-2.5 px-3">مبلغ</th>
                            <th className="py-2.5 px-3">شماره پیگیری</th>
                            <th className="py-2.5 px-3">وضعیت</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {orders.map((ord) => (
                            <tr key={ord.id}>
                              <td className="py-2.5 px-3 font-mono font-bold">{ord.trafficGB} GB</td>
                              <td className="py-2.5 px-3 font-mono">{ord.amountTomans.toLocaleString('fa-IR')} ت</td>
                              <td className="py-2.5 px-3 text-slate-500">{ord.paymentRef || '—'}</td>
                              <td className="py-2.5 px-3 font-bold">
                                {ord.status === 'approved' ? (
                                  <span className="text-emerald-600">تایید و شارژ شد</span>
                                ) : ord.status === 'rejected' ? (
                                  <span className="text-red-600">رد شد ({ord.rejectionReason})</span>
                                ) : (
                                  <span className="text-amber-600">در انتظار تایید مدیر</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Quota Consumption Logs */}
                <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">گردش حساب حجم (شارژ و مصرف اشتراک‌ها)</h3>
                  {logs.length === 0 ? (
                    <p className="text-xs text-slate-500">تراکنشی ثبت نشده است.</p>
                  ) : (
                    <div className="space-y-2 max-h-[300px] overflow-y-auto">
                      {logs.map((lg) => (
                        <div
                          key={lg.id}
                          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <div className="font-semibold text-slate-800 dark:text-slate-200">{lg.description}</div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              {new Date(lg.createdAt).toLocaleDateString('fa-IR')} · {new Date(lg.createdAt).toLocaleTimeString('fa-IR')}
                            </div>
                          </div>
                          <div className="text-left font-mono shrink-0" dir="ltr">
                            <div className={`font-bold ${lg.deltaGB >= 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                              {lg.deltaGB >= 0 ? `+${lg.deltaGB}` : lg.deltaGB} GB
                            </div>
                            <div className="text-[11px] text-slate-400">Bal: {lg.balanceAfterGB} GB</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3.5: RESELLER CARD-TO-CARD, WALLET PACKAGES & RECEIPT APPROVALS */}
          {activeTab === 'card-payment' && (
            <div className="space-y-6">
              {/* Top Grid: Bank Card + Telegram Settings & Wallet Token Packages */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Card & Telegram Bot Settings */}
                <form
                  onSubmit={handleSaveResellerPaymentSettings}
                  className="lg:col-span-6 bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-[#0061FF]" />
                        شماره کارت و درگاه کارت‌به‌کارت اپلیکیشن شما
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        این مشخصات به کاربران اپلیکیشن شما هنگام خرید توکن نمایش داده می‌شود تا پول مستقیماً به حساب شما واریز گردد.
                      </p>
                    </div>
                    <label className="flex items-center gap-2 text-xs font-bold shrink-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={c2cEnabled}
                        onChange={(e) => setC2cEnabled(e.target.checked)}
                        className="w-4 h-4 accent-[#0061FF] rounded"
                      />
                      <span>فعال</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-bold mb-1">شماره کارت بانکی شما (۱۶ رقمی)</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={c2cCardNumber}
                        onChange={(e) => setC2cCardNumber(e.target.value)}
                        placeholder="6037-9975-XXXX-XXXX"
                        className="w-full px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold mb-1">نام صاحب حساب / کارت</label>
                      <input
                        type="text"
                        value={c2cCardOwner}
                        onChange={(e) => setC2cCardOwner(e.target.value)}
                        placeholder="مثلاً علی محمدی"
                        className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">نام بانک</label>
                      <input
                        type="text"
                        value={c2cBankName}
                        onChange={(e) => setC2cBankName(e.target.value)}
                        placeholder="مثلاً ملت"
                        className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <Send className="w-4 h-4 text-[#0061FF]" />
                        ربات تلگرام اختصاصی دریافت و تایید فیش (اختیاری)
                      </span>
                      <span className={`text-[11px] font-bold ${tgBotConfigured ? 'text-emerald-600' : 'text-slate-400'}`}>
                        {tgBotConfigured ? 'متصل و فعال' : 'تنظیم نشده'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold mb-1">Telegram Bot Token</label>
                        <input
                          type="password"
                          dir="ltr"
                          value={tgBotTokenInput}
                          onChange={(e) => setTgBotTokenInput(e.target.value)}
                          placeholder={tgBotConfigured ? 'توکن ذخیره شده (برای تغییر وارد کنید)' : '123456:ABC-DEF...'}
                          className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold mb-1">Telegram Chat ID شما</label>
                        <input
                          type="text"
                          dir="ltr"
                          value={tgChatIdInput}
                          onChange={(e) => setTgChatIdInput(e.target.value)}
                          placeholder="مثلاً 123456789"
                          className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                        />
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800 leading-relaxed">
                      اگر ربات تلگرام اختصاصی ست کنید، تصویر فیش هر کاربر با دکمه‌های تایید/رد به تلگرام خودتان ارسال می‌شود؛ علاوه بر آن همیشه می‌توانید از جدول پایین همین صفحه فیش‌ها را تایید یا رد کنید.
                    </div>
                  </div>

                  {tgTestMsg && (
                    <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200">
                      {tgTestMsg}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={isSavingC2C}
                      className="px-4 py-2.5 text-xs font-bold text-white bg-[#0061FF] hover:bg-[#0052D6] rounded-xl flex items-center gap-1.5 cursor-pointer"
                    >
                      {isSavingC2C ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                      ذخیره تنظیمات کارت و ربات
                    </button>
                    <button
                      type="button"
                      disabled={isTestingTg}
                      onClick={handleTestResellerTelegram}
                      className="px-4 py-2.5 text-xs font-bold text-[#0061FF] bg-[#EEF4FF] dark:bg-slate-800 hover:bg-blue-100 rounded-xl flex items-center gap-1.5 cursor-pointer"
                    >
                      {isTestingTg ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      تست و اتصال ربات تلگرام
                    </button>
                  </div>
                </form>

                {/* Reseller's Token Recharge Wallet Packages */}
                <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Wallet className="w-5 h-5 text-[#0061FF]" />
                        بسته‌های شارژ توکن کاربران شما
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        نرخ و بسته‌های توکنی که کاربران اپلیکیشن شما برای خرید کارت‌به‌کارت مشاهده می‌کنند.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingWpkg(null);
                        setWpkgForm({
                          id: '',
                          title: '',
                          tokens: 500,
                          bonusTokens: 50,
                          priceTomans: 50000,
                          isPopular: false,
                        });
                        setIsWpkgModalOpen(true);
                      }}
                      className="px-3.5 py-2 text-xs font-bold text-white bg-[#0061FF] hover:bg-[#0052D6] rounded-xl flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      افزودن بسته توکن
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto">
                    {walletPackages.map((pkg) => (
                      <div
                        key={pkg.id}
                        className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white">{pkg.title}</div>
                            <div className="text-[11px] font-mono text-amber-600 font-bold mt-0.5">
                              {pkg.tokens.toLocaleString('fa-IR')} توکن
                              {pkg.bonusTokens > 0 ? ` + ${pkg.bonusTokens} هدیه` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingWpkg(pkg);
                                setWpkgForm({
                                  id: pkg.id,
                                  title: pkg.title,
                                  tokens: pkg.tokens,
                                  bonusTokens: pkg.bonusTokens || 0,
                                  priceTomans: pkg.priceTomans,
                                  isPopular: Boolean(pkg.isPopular),
                                });
                                setIsWpkgModalOpen(true);
                              }}
                              className="p-1 text-slate-400 hover:text-[#0061FF]"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            {walletPackages.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleSaveWalletPackages(walletPackages.filter((w) => w.id !== pkg.id))}
                                className="p-1 text-slate-400 hover:text-red-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                          <span className="text-slate-500">مبلغ پرداخت:</span>
                          <span className="font-mono font-bold text-emerald-600">
                            {pkg.priceTomans.toLocaleString('fa-IR')} تومان
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Card-to-Card Receipts Table for This Reseller's App Users */}
              <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl overflow-hidden">
                <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Coins className="w-5 h-5 text-[#0061FF]" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      رسیدهای کارت به کارت ارسالی کاربران شما ({cardOrders.length})
                    </h3>
                    {pendingCardOrdersCount > 0 && (
                      <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                        · {pendingCardOrdersCount} در انتظار تایید
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={fetchOverview}
                    className="text-xs font-bold text-[#0061FF] hover:underline flex items-center gap-1 self-start sm:self-auto"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    بروزرسانی لیست فیش‌ها
                  </button>
                </div>

                {cardOrders.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                    هنوز هیچ کاربری از اپلیکیشن اختصاصی شما فیش کارت‌به‌کارت ارسال نکرده است. وقتی کاربر از صفحه شارژ کیف پول اپلیکیشن فیش بفرستد، اینجا نمایش داده می‌شود.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                          <th className="py-3 px-4">تصویر فیش</th>
                          <th className="py-3 px-4">کاربر و یادداشت</th>
                          <th className="py-3 px-4">توکن و مبلغ</th>
                          <th className="py-3 px-4">زمان ثبت</th>
                          <th className="py-3 px-4">وضعیت</th>
                          <th className="py-3 px-4 text-left">عملیات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {cardOrders.map((ord) => (
                          <tr key={ord.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                            <td className="py-3 px-4">
                              {ord.receiptImageUrl ? (
                                <button
                                  type="button"
                                  onClick={() => setViewingReceiptOrder(ord)}
                                  className="relative group w-14 h-14 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900"
                                >
                                  <img
                                    src={ord.receiptImageUrl}
                                    alt="فیش واریزی"
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                  />
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                    <Eye className="w-4 h-4 text-white" />
                                  </div>
                                </button>
                              ) : (
                                <span className="text-[11px] text-slate-400">بدون تصویر</span>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-bold text-slate-900 dark:text-white">{ord.userName || 'کاربر'}</div>
                              <div className="font-mono text-[11px] text-slate-500" dir="ltr">{ord.userEmail}</div>
                              {ord.userNotes && (
                                <div className="text-[11px] text-[#0061FF] mt-1">توضیح: {ord.userNotes}</div>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-mono font-bold text-amber-600">
                                {ord.tokens.toLocaleString('fa-IR')} توکن
                              </div>
                              <div className="font-mono text-[11px] text-slate-500">
                                {ord.amountTomans.toLocaleString('fa-IR')} تومان
                              </div>
                            </td>
                            <td className="py-3 px-4 text-[11px] font-mono text-slate-500">
                              <div>{new Date(ord.createdAt).toLocaleDateString('fa-IR')}</div>
                              <div>{new Date(ord.createdAt).toLocaleTimeString('fa-IR')}</div>
                            </td>
                            <td className="py-3 px-4 font-bold">
                              {ord.status === 'pending' && (
                                <span className="text-amber-600">در انتظار بررسی</span>
                              )}
                              {ord.status === 'approved' && (
                                <span className="text-emerald-600 flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  تایید و شارژ شد
                                </span>
                              )}
                              {ord.status === 'rejected' && (
                                <div className="text-red-600">
                                  <span className="flex items-center gap-1">
                                    <XCircle className="w-3.5 h-3.5" />
                                    رد شد
                                  </span>
                                  {ord.rejectionReason && (
                                    <div className="text-[10px] text-slate-400 font-normal mt-0.5">{ord.rejectionReason}</div>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 text-left">
                              <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                {ord.status === 'pending' && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={reviewingOrderId === ord.id}
                                      onClick={() => handleReviewCardOrder(ord.id, 'approve')}
                                      className="px-2.5 py-1.5 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg flex items-center gap-1 cursor-pointer"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      تایید و شارژ
                                    </button>
                                    <button
                                      type="button"
                                      disabled={reviewingOrderId === ord.id}
                                      onClick={() => {
                                        setRejectingOrderId(ord.id);
                                        setRejectionReasonInput('');
                                      }}
                                      className="px-2.5 py-1.5 text-[11px] font-bold text-white bg-red-600 hover:bg-red-500 rounded-lg flex items-center gap-1 cursor-pointer"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                      رد فیش
                                    </button>
                                  </>
                                )}
                                {tgBotConfigured && ord.status === 'pending' && (
                                  <button
                                    type="button"
                                    onClick={() => handleResendOrderToTelegram(ord.id)}
                                    className="px-2.5 py-1.5 text-[11px] font-bold text-[#0061FF] bg-[#EEF4FF] dark:bg-slate-800 rounded-lg flex items-center gap-1 cursor-pointer"
                                    title="ارسال به تلگرام شما"
                                  >
                                    <Send className="w-3 h-3" />
                                    تلگرام
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: RESELLER PLANS */}
          {activeTab === 'plans' && (
            <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">پلن‌های فروش نمایش‌داده‌شده در اپلیکیشن شما</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    این پلن‌ها به کاربران اپلیکیشن اختصاصی شما نمایش داده می‌شوند و هنگام خرید، حجم معادل از سهمیه شما کسر می‌گردد.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingPlan(null);
                    setPlanForm({
                      id: '',
                      name: '',
                      periodDays: 30,
                      trafficGB: 10,
                      priceTokens: 1000,
                      priceTomans: 85000,
                      inboundId: 0,
                      isPopular: false,
                      description: '',
                    });
                    setIsPlanModalOpen(true);
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#0061FF] hover:bg-[#0052D6] rounded-xl flex items-center gap-1.5 self-start cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  افزودن پلن جدید
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {plans.map((plan) => (
                  <div key={plan.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">{plan.name}</div>
                        <div className="text-xs text-slate-500 mt-1">
                          {plan.trafficGB} GB · {plan.periodDays} روزه
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPlan(plan);
                            setPlanForm({
                              id: plan.id,
                              name: plan.name,
                              periodDays: plan.periodDays,
                              trafficGB: plan.trafficGB,
                              priceTokens: plan.priceTokens,
                              priceTomans: plan.priceTomans,
                              inboundId: plan.inboundId || 0,
                              isPopular: Boolean(plan.isPopular),
                              description: plan.description || '',
                            });
                            setIsPlanModalOpen(true);
                          }}
                          className="p-1.5 text-slate-400 hover:text-[#0061FF]"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSavePlans(plans.filter((p) => p.id !== plan.id))}
                          className="p-1.5 text-slate-400 hover:text-red-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
                      <span className="font-mono font-bold text-amber-600">{plan.priceTokens} توکن</span>
                      <span className="font-mono font-bold text-emerald-600">{plan.priceTomans.toLocaleString('fa-IR')} تومان</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: USERS & MANUAL SUBSCRIPTION PROVISIONING */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              {/* Provision Form */}
              <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Zap className="w-5 h-5 text-[#0061FF]" />
                  صدور دستی اشتراک جدید از سهمیه حجم شما
                </h2>
                <form onSubmit={handleProvisionUser} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                  <div className="lg:col-span-2">
                    <label className="block text-xs font-bold mb-1">ایمیل یا نام کاربری مشتری</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={provEmail}
                      onChange={(e) => setProvEmail(e.target.value)}
                      placeholder="customer@gmail.com"
                      className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">حجم (GB)</label>
                    <input
                      type="number"
                      min={1}
                      value={provGB}
                      onChange={(e) => setProvGB(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">مدت (روز)</label>
                    <input
                      type="number"
                      min={1}
                      value={provDays}
                      onChange={(e) => setProvDays(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">این‌باند / سرور</label>
                    <select
                      value={provInboundId}
                      onChange={(e) => setProvInboundId(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                    >
                      <option value={0}>انتخاب خودکار بهترین سرور</option>
                      {servers
                        .filter((s) => s.supportsSwitch !== false)
                        .map((s) => (
                          <option key={s.inboundId} value={s.inboundId}>
                            {s.name} ({s.protocol})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2 lg:col-span-5 flex justify-end">
                    <button
                      type="submit"
                      disabled={isProvisioning}
                      className="px-5 py-2.5 text-xs font-bold text-white bg-[#0061FF] hover:bg-[#0052D6] rounded-xl cursor-pointer flex items-center gap-2"
                    >
                      {isProvisioning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                      ساخت اشتراک و کسر از سهمیه ({provGB} GB)
                    </button>
                  </div>
                </form>

                {provConfigUri && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      <span>لینک اتصال ساخته شده (VLESS/VMess):</span>
                      <button type="button" onClick={() => copyText(provConfigUri, 'prov_uri')} className="underline">
                        {copiedId === 'prov_uri' ? 'کپی شد!' : 'کپی لینک'}
                      </button>
                    </div>
                    <div className="font-mono text-[11px] break-all text-slate-700 dark:text-slate-300" dir="ltr">
                      {provConfigUri}
                    </div>
                  </div>
                )}
              </div>

              {/* Users Table */}
              <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    لیست کاربران اپلیکیشن شما ({filteredUsers.length})
                  </h3>
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="جستجوی ایمیل یا نام کاربر..."
                    className="px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl w-full sm:w-64"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <th className="py-3 px-4">ایمیل / شناسه</th>
                        <th className="py-3 px-4">اشتراک و حجم مانده</th>
                        <th className="py-3 px-4">سرور متصل</th>
                        <th className="py-3 px-4">توکن</th>
                        <th className="py-3 px-4 text-left">عملیات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-slate-400">
                            هنوز کاربری از طریق اپلیکیشن شما ثبت‌نام نکرده است.
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((u) => (
                          <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                            <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">{u.email}</td>
                            <td className="py-3 px-4">
                              {u.subscription?.status === 'active' ? (
                                <div>
                                  <span className="text-emerald-600 font-bold">{u.subscription.planName}</span>
                                  <div className="text-[11px] font-mono text-slate-500">
                                    مانده: {formatBytes(u.subscription.trafficRemainingBytes)} · {u.subscription.remainingDays} روز
                                  </div>
                                </div>
                              ) : (
                                <span className="text-slate-400">بدون اشتراک فعال</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                              {u.subscription?.inboundRemark || '—'}
                            </td>
                            <td className="py-3 px-4 font-mono font-bold text-amber-600">{u.tokens}</td>
                            <td className="py-3 px-4 text-left">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleAdjustUserTokens(u, 1000)}
                                  className="px-2 py-1 text-[11px] font-bold bg-[#EEF4FF] text-[#0061FF] rounded-lg"
                                >
                                  +1000 توکن
                                </button>
                                {u.subscription?.configUri && (
                                  <button
                                    type="button"
                                    onClick={() => copyText(u.subscription!.configUri, `u_${u.id}`)}
                                    className="px-2 py-1 text-[11px] font-bold bg-slate-100 dark:bg-slate-800 rounded-lg"
                                  >
                                    {copiedId === `u_${u.id}` ? 'کپی شد' : 'کپی لینک'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUser(u.id)}
                                  className="p-1.5 text-slate-400 hover:text-red-500"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: SUPPORT */}
          {activeTab === 'support' && (() => {
            const cleanTgId = supportTelegramId
              .trim()
              .replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '')
              .replace(/^@+/, '')
              .split(/[/?#]/)[0];
            return (
              <div className="max-w-2xl bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-5">
                <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <span className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-5 h-5" />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">پشتیبانی پنل نمایندگی</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      در صورت نیاز به راهنمایی، شارژ یا پیگیری موارد فنی می‌توانید مستقیماً با پشتیبانی در تلگرام در ارتباط باشید.
                    </p>
                  </div>
                </div>

                {cleanTgId ? (
                  <a
                    href={`https://t.me/${cleanTgId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-l from-sky-50 to-blue-50/70 dark:from-sky-950/40 dark:to-blue-950/30 border border-sky-200 dark:border-sky-800/70 hover:border-[#0061FF] dark:hover:border-sky-500 transition-all shadow-sm hover:shadow-md"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center shadow-md shadow-sky-500/25 shrink-0">
                        <Send className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                          <span>پشتیبانی تلگرام</span>
                          <span
                            dir="ltr"
                            className="px-2 py-0.5 rounded-lg bg-white/90 dark:bg-slate-900/90 border border-sky-200 dark:border-sky-800 text-[11px] font-mono font-bold text-sky-700 dark:text-sky-300"
                          >
                            @{cleanTgId}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                          برای ورود مستقیم به چت تلگرام پشتیبانی کلیک کنید.
                        </p>
                      </div>
                    </div>

                    <span className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0061FF] to-[#2B7FFF] group-hover:from-[#0052D6] group-hover:to-[#1D68E8] text-white text-xs font-bold shadow-md shadow-blue-500/20 shrink-0">
                      <span>شروع گفتگو</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </span>
                  </a>
                ) : (
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center space-y-1.5">
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      پشتیبانی تلگرام هنوز تنظیم نشده است
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      لطفاً از مدیر کل بخواهید آیدی تلگرام پشتیبانی را در بخش تنظیمات پنل مدیریت ثبت کند.
                    </p>
                  </div>
                )}
              </div>
            );
          })()}

          {/* TAB: RESELLER SETTINGS */}
          {activeTab === 'settings' && (
            <div className="max-w-2xl bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <span className="w-10 h-10 rounded-xl bg-[#EEF4FF] dark:bg-blue-950/60 text-[#0061FF] dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Settings className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">تنظیمات پنل و برند اختصاصی</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    نام برند دلخواه خود را تنظیم کنید تا در هدر پنل نمایندگی و تمام متن‌های اپلیکیشن اختصاصی شما (جایگزین «VPN چشمک») نمایش داده شود.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveBrandName} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    نام برند پنل و اپلیکیشن شما (جایگزین «VPN چشمک» در اپ):
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={brandNameInput}
                    onChange={(e) => setBrandNameInput(e.target.value)}
                    placeholder="مثلاً: آسمان VPN یا پارس نت"
                    className="w-full px-4 py-2.5 text-xs font-bold bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl focus:border-[#0061FF] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSavingBrand}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-[#0061FF] to-[#2B7FFF] hover:from-[#0052D6] hover:to-[#1D68E8] rounded-xl shadow-md shadow-blue-500/20 flex items-center gap-2 cursor-pointer"
                >
                  {isSavingBrand ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>ذخیره تنظیمات برند</span>
                </button>
              </form>
            </div>
          )}

          {/* TAB 6: SECURITY */}
          {activeTab === 'security' && (
            <div className="max-w-lg bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#0061FF]" />
                تغییر رمز عبور پنل نمایندگی
              </h2>
              <form onSubmit={handleChangePassword} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold mb-1">رمز عبور فعلی</label>
                  <input
                    type="password"
                    dir="ltr"
                    value={currPass}
                    onChange={(e) => setCurrPass(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">رمز عبور جدید</label>
                  <input
                    type="password"
                    dir="ltr"
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">تکرار رمز عبور جدید</label>
                  <input
                    type="password"
                    dir="ltr"
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isChangingPass}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-[#0061FF] hover:bg-[#0052D6] rounded-xl cursor-pointer"
                >
                  {isChangingPass ? 'در حال ذخیره...' : 'ذخیره رمز عبور جدید'}
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Plan Add/Edit Modal */}
      {isPlanModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsPlanModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingPlan ? 'ویرایش پلن نمایندگی' : 'افزودن پلن اشتراک جدید'}
              </h3>
              <button
                type="button"
                onClick={() => setIsPlanModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg transition-colors"
                aria-label="بستن"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handlePlanModalSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">عنوان پلن</label>
                <input
                  type="text"
                  required
                  value={planForm.name}
                  onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                  placeholder="مثلاً اشتراک ۱ ماهه - ۲۰ گیگ"
                  className="w-full px-3 py-2 text-xs text-slate-900 dark:text-white bg-[#F8FAFF] dark:bg-slate-950 border border-[#E6EDFF] dark:border-slate-800 rounded-xl focus:border-[#0061FF] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">حجم (گیگابایت)</label>
                  <input
                    type="number"
                    min={1}
                    value={planForm.trafficGB}
                    onChange={(e) => setPlanForm({ ...planForm, trafficGB: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs font-mono text-slate-900 dark:text-white bg-[#F8FAFF] dark:bg-slate-950 border border-[#E6EDFF] dark:border-slate-800 rounded-xl focus:border-[#0061FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">مدت (روز)</label>
                  <input
                    type="number"
                    min={1}
                    value={planForm.periodDays}
                    onChange={(e) => setPlanForm({ ...planForm, periodDays: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs font-mono text-slate-900 dark:text-white bg-[#F8FAFF] dark:bg-slate-950 border border-[#E6EDFF] dark:border-slate-800 rounded-xl focus:border-[#0061FF] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">قیمت به توکن</label>
                  <input
                    type="number"
                    min={0}
                    value={planForm.priceTokens}
                    onChange={(e) => setPlanForm({ ...planForm, priceTokens: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs font-mono text-slate-900 dark:text-white bg-[#F8FAFF] dark:bg-slate-950 border border-[#E6EDFF] dark:border-slate-800 rounded-xl focus:border-[#0061FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">قیمت تومانی</label>
                  <input
                    type="number"
                    min={0}
                    value={planForm.priceTomans}
                    onChange={(e) => setPlanForm({ ...planForm, priceTomans: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs font-mono text-slate-900 dark:text-white bg-[#F8FAFF] dark:bg-slate-950 border border-[#E6EDFF] dark:border-slate-800 rounded-xl focus:border-[#0061FF] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">توضیحات</label>
                <input
                  type="text"
                  value={planForm.description}
                  onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
                  className="w-full px-3 py-2 text-xs text-slate-900 dark:text-white bg-[#F8FAFF] dark:bg-slate-950 border border-[#E6EDFF] dark:border-slate-800 rounded-xl focus:border-[#0061FF] focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsPlanModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={isSavingPlans}
                  className="px-5 py-2 text-xs font-bold text-white bg-[#0061FF] hover:bg-[#0052D6] rounded-xl transition-colors cursor-pointer"
                >
                  ذخیره پلن
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Wallet Token Package Add/Edit Modal */}
      {isWpkgModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsWpkgModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingWpkg ? 'ویرایش بسته شارژ توکن' : 'افزودن بسته شارژ توکن جدید'}
              </h3>
              <button
                type="button"
                onClick={() => setIsWpkgModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg transition-colors"
                aria-label="بستن"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleWpkgModalSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">عنوان بسته</label>
                <input
                  type="text"
                  required
                  value={wpkgForm.title}
                  onChange={(e) => setWpkgForm({ ...wpkgForm, title: e.target.value })}
                  placeholder="مثلاً بسته اقتصادی ۵۰۰ توکن"
                  className="w-full px-3 py-2 text-xs text-slate-900 dark:text-white bg-[#F8FAFF] dark:bg-slate-950 border border-[#E6EDFF] dark:border-slate-800 rounded-xl focus:border-[#0061FF] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">تعداد توکن</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={wpkgForm.tokens}
                    onChange={(e) => setWpkgForm({ ...wpkgForm, tokens: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs font-mono text-slate-900 dark:text-white bg-[#F8FAFF] dark:bg-slate-950 border border-[#E6EDFF] dark:border-slate-800 rounded-xl focus:border-[#0061FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">توکن هدیه</label>
                  <input
                    type="number"
                    min={0}
                    value={wpkgForm.bonusTokens}
                    onChange={(e) => setWpkgForm({ ...wpkgForm, bonusTokens: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs font-mono text-slate-900 dark:text-white bg-[#F8FAFF] dark:bg-slate-950 border border-[#E6EDFF] dark:border-slate-800 rounded-xl focus:border-[#0061FF] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">قیمت تومانی (جهت واریز کارت به کارت)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={wpkgForm.priceTomans}
                  onChange={(e) => setWpkgForm({ ...wpkgForm, priceTomans: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-xs font-mono text-slate-900 dark:text-white bg-[#F8FAFF] dark:bg-slate-950 border border-[#E6EDFF] dark:border-slate-800 rounded-xl focus:border-[#0061FF] focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsWpkgModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={isSavingWpkg}
                  className="px-5 py-2 text-xs font-bold text-white bg-[#0061FF] hover:bg-[#0052D6] rounded-xl transition-colors cursor-pointer"
                >
                  ذخیره بسته
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Image Preview Modal */}
      {viewingReceiptOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setViewingReceiptOrder(null)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-2xl my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                تصویر فیش واریزی · {viewingReceiptOrder.userEmail}
              </div>
              <button
                type="button"
                onClick={() => setViewingReceiptOrder(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg transition-colors"
                aria-label="بستن"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {viewingReceiptOrder.receiptImageUrl && (
              <div className="max-h-[60vh] overflow-auto rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center">
                <img
                  src={viewingReceiptOrder.receiptImageUrl}
                  alt="فیش واریزی"
                  className="max-w-full max-h-[58vh] object-contain"
                />
              </div>
            )}
            <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="font-mono font-bold text-amber-600">
                {viewingReceiptOrder.tokens.toLocaleString('fa-IR')} توکن · {viewingReceiptOrder.amountTomans.toLocaleString('fa-IR')} تومان
              </span>
              {viewingReceiptOrder.status === 'pending' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const oid = viewingReceiptOrder.id;
                      setViewingReceiptOrder(null);
                      handleReviewCardOrder(oid, 'approve');
                    }}
                    className="px-3.5 py-1.5 text-xs font-bold text-white bg-emerald-600 rounded-lg"
                  >
                    تایید و شارژ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const oid = viewingReceiptOrder.id;
                      setViewingReceiptOrder(null);
                      setRejectingOrderId(oid);
                      setRejectionReasonInput('');
                    }}
                    className="px-3.5 py-1.5 text-xs font-bold text-white bg-red-600 rounded-lg"
                  >
                    رد فیش
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Receipt Reason Modal */}
      {rejectingOrderId && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => {
            setRejectingOrderId(null);
            setRejectionReasonInput('');
          }}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">رد فیش واریزی</h3>
              <button
                type="button"
                onClick={() => {
                  setRejectingOrderId(null);
                  setRejectionReasonInput('');
                }}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg transition-colors"
                aria-label="بستن"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">علت رد فیش (نمایش به کاربر):</label>
              <input
                type="text"
                value={rejectionReasonInput}
                onChange={(e) => setRejectionReasonInput(e.target.value)}
                placeholder="مثلاً مبلغ واریزی با بسته انتخاب‌شده تطابق ندارد"
                className="w-full px-3.5 py-2 text-xs text-slate-900 dark:text-white bg-[#F8FAFF] dark:bg-slate-950 border border-[#E6EDFF] dark:border-slate-800 rounded-xl focus:border-[#0061FF] focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setRejectingOrderId(null);
                  setRejectionReasonInput('');
                }}
                className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={reviewingOrderId === rejectingOrderId}
                onClick={() =>
                  handleReviewCardOrder(
                    rejectingOrderId,
                    'reject',
                    rejectionReasonInput.trim() || 'رسید ارسالی نامعتبر است یا وجه واریز نشده است.'
                  )
                }
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors cursor-pointer"
              >
                تایید رد فیش
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
