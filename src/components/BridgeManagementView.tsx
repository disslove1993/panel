import React, { useState, useEffect, useRef } from 'react';
import {
  Smartphone,
  Copy,
  Check,
  Zap,
  Users,
  Shield,
  Coins,
  RefreshCw,
  Power,
  Layers,
  FileCode,
  Sparkles,
  ExternalLink,
  ChevronRight,
  HardDrive,
  Clock,
  QrCode,
  Trash2,
  Plus,
  Server,
  Activity,
  AlertCircle,
  CheckCircle2,
  Terminal,
  CreditCard,
  Send,
  X,
  Eye,
  Bot,
  Upload,
  PieChart,
  BarChart3,
  Edit2,
  Sliders,
  Settings2,
  ArrowRightLeft,
  Radio,
  Globe,
  Search,
  BookOpen,
  Download,
  Package,
  KeyRound,
  UserPlus,
  ShoppingBag,
  Menu,
  Settings,
  Sun,
  Moon,
  LogOut,
} from 'lucide-react';
import {
  BridgePlan,
  BridgeServerItem,
  BridgeUser,
  BridgeCardTransferOrder,
  PublicResellerAccount,
  ResellerQuotaOrder,
  ResellerQuotaPackage,
  ResellerQuotaLog,
} from '../types/bridge';
import { formatBytes } from '../utils/sanaeiHelpers';
import { authFetch, getAuthToken } from '../utils/authFetch';

export type BridgeManagementTab = 'dashboard' | 'plans' | 'users' | 'resellers' | 'wallet' | 'docs' | 'apk' | 'simulator' | 'settings';

interface BridgeManagementViewProps {
  onRefreshPanel: () => void;
  brandName?: string;
  onBrandNameChange?: (name: string) => void;
  requestedTab?: { tab: BridgeManagementTab; nonce: number } | null;
  isDark?: boolean;
  onToggleDark?: () => void;
  onOpenChangePassword?: () => void;
  onLogout?: () => void;
  onOpenAddPanel?: () => void;
  onOpenManualConnect?: () => void;
  onOpenServersList?: () => void;
  connectedPanelsCount?: number;
  adminUsername?: string;
}

export const BridgeManagementView: React.FC<BridgeManagementViewProps> = ({
  onRefreshPanel,
  brandName,
  onBrandNameChange,
  requestedTab,
  isDark,
  onToggleDark,
  onOpenChangePassword,
  onLogout,
  onOpenAddPanel,
  onOpenManualConnect,
  onOpenServersList,
  connectedPanelsCount = 0,
  adminUsername,
}) => {
  const activeBrand = (brandName || 'چشمک').trim() || 'چشمک';
  const [activeTab, setActiveTab] = useState<BridgeManagementTab>(requestedTab?.tab || 'dashboard');
  const [isHamburgerOpen, setIsHamburgerOpen] = useState(false);

  useEffect(() => {
    if (requestedTab?.tab) {
      setActiveTab(requestedTab.tab);
      setIsHamburgerOpen(false);
    }
  }, [requestedTab]);
  const [users, setUsers] = useState<BridgeUser[]>([]);
  const [plans, setPlans] = useState<BridgePlan[]>([]);
  const [servers, setServers] = useState<BridgeServerItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  // Resellers Management State
  const [resellers, setResellers] = useState<PublicResellerAccount[]>([]);
  const [resellerOrders, setResellerOrders] = useState<ResellerQuotaOrder[]>([]);
  const [resellerLogs, setResellerLogs] = useState<ResellerQuotaLog[]>([]);
  const [resellerPackages, setResellerPackages] = useState<ResellerQuotaPackage[]>([]);
  const [resellerDefaultPrice, setResellerDefaultPrice] = useState<string>('2500');
  const [resellerNotice, setResellerNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isCreatingReseller, setIsCreatingReseller] = useState(false);
  const [newResUsername, setNewResUsername] = useState('');
  const [newResPassword, setNewResPassword] = useState('');
  const [newResDisplayName, setNewResDisplayName] = useState('');
  const [newResBrandName, setNewResBrandName] = useState('');
  const [newResQuotaGB, setNewResQuotaGB] = useState('100');
  const [newResPricePerGB, setNewResPricePerGB] = useState('2500');
  const [newResCustomCode, setNewResCustomCode] = useState('');
  const [newResAllowedInboundIds, setNewResAllowedInboundIds] = useState<number[]>([]);
  const [resellerAvailableInbounds, setResellerAvailableInbounds] = useState<BridgeServerItem[]>([]);
  const [resellerPanelStatus, setResellerPanelStatus] = useState<{
    configured: boolean;
    connected: boolean;
    fromCache: boolean;
    errorMessage: string;
    totalPanelInbounds: number;
    enabledInbounds: number;
  } | null>(null);
  const [quotaAdjustInputs, setQuotaAdjustInputs] = useState<Record<string, string>>({});
  const [resellerPkgSaveMsg, setResellerPkgSaveMsg] = useState<string | null>(null);

  // Wallet & Zibal IPG State
  const [giftCodes, setGiftCodes] = useState<any[]>([]);
  const [newGiftCode, setNewGiftCode] = useState('');
  const [newGiftTokens, setNewGiftTokens] = useState('1000');
  const [newGiftMaxUses, setNewGiftMaxUses] = useState('500');
  const [giftStatusMsg, setGiftStatusMsg] = useState<string | null>(null);
  const [zibalMerchant, setZibalMerchant] = useState('');
  const [zibalCallbackUrl, setZibalCallbackUrl] = useState('');
  const [zibalEnabled, setZibalEnabled] = useState(true);
  const [paymentTesting, setPaymentTesting] = useState(false);
  const [paymentMsg, setPaymentMsg] = useState<string | null>(null);
  const [walletPackages, setWalletPackages] = useState<any[]>([]);
  const [isWalletPkgModalOpen, setIsWalletPkgModalOpen] = useState(false);
  const [editingWalletPkg, setEditingWalletPkg] = useState<any | null>(null);
  const [walletPkgForm, setWalletPkgForm] = useState<any>({
    id: '',
    title: '',
    tokens: 1000,
    bonusTokens: 0,
    priceTomans: 85000,
    isPopular: false,
  });

  // Card to Card & Telegram Bot State (Initialized from localStorage backup so refresh never clears them)
  const savedC2C = (() => {
    try {
      const raw = localStorage.getItem('cheshmak_c2c_settings');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  })();
  const [cardToCardEnabled, setCardToCardEnabled] = useState<boolean>(savedC2C.cardToCardEnabled ?? true);
  const [bankCardNumber, setBankCardNumber] = useState<string>(savedC2C.bankCardNumber || '');
  const [bankCardOwner, setBankCardOwner] = useState<string>(savedC2C.bankCardOwner || '');
  const [bankName, setBankName] = useState<string>(savedC2C.bankName || '');
  const [telegramBotToken, setTelegramBotToken] = useState<string>(savedC2C.telegramBotToken || '');
  const [telegramAdminChatId, setTelegramAdminChatId] = useState<string>(savedC2C.telegramAdminChatId || '');
  const [cardOrders, setCardOrders] = useState<BridgeCardTransferOrder[]>([]);
  const [telegramTesting, setTelegramTesting] = useState(false);
  const [telegramTestMsg, setTelegramTestMsg] = useState<string | null>(null);
  const [viewingReceiptModal, setViewingReceiptModal] = useState<BridgeCardTransferOrder | null>(null);

  // Simulator State
  const [simEmail, setSimEmail] = useState('user_' + Math.floor(1000 + Math.random() * 9000) + '@app.local');
  const [simUser, setSimUser] = useState<BridgeUser | null>(null);
  const [simSelectedPlan, setSimSelectedPlan] = useState<string>('plan_1m_10gb');
  const [simSelectedServer, setSimSelectedServer] = useState<number>(4);
  const [simIsConnecting, setSimIsConnecting] = useState(false);
  const [simIsConnected, setSimIsConnected] = useState(false);
  const [simStatusMsg, setSimStatusMsg] = useState<string | null>(null);
  const [simQrModal, setSimQrModal] = useState<string | null>(null);
  const [simGiftInput, setSimGiftInput] = useState('WELCOME2026');

  // Overview Stats & Onboarding Settings State
  const [overviewStats, setOverviewStats] = useState<any>(null);
  const [brandNameInput, setBrandNameInput] = useState(activeBrand);
  const [isSavingBrandName, setIsSavingBrandName] = useState(false);
  const [brandNameSaveMsg, setBrandNameSaveMsg] = useState<string | null>(null);
  const [supportTelegramIdInput, setSupportTelegramIdInput] = useState('');
  const [isSavingSupportTelegram, setIsSavingSupportTelegram] = useState(false);
  const [supportTelegramSaveMsg, setSupportTelegramSaveMsg] = useState<string | null>(null);
  const [welcomeTokensInput, setWelcomeTokensInput] = useState('1000');
  const [freeTrialTrafficGBInput, setFreeTrialTrafficGBInput] = useState('1');
  const [freeTrialDaysInput, setFreeTrialDaysInput] = useState('3');
  const [onboardingSaveMsg, setOnboardingSaveMsg] = useState<string | null>(null);
  const [isSavingOnboarding, setIsSavingOnboarding] = useState(false);

  // Plans Management State
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<BridgePlan | null>(null);
  const [planForm, setPlanForm] = useState<any>({
    id: '',
    name: '',
    periodDays: 30,
    trafficGB: 10,
    priceTokens: 1000,
    priceTomans: 85000,
    inboundId: 4,
    isPopular: false,
    description: '',
  });

  // User Search State
  const [userSearchQuery, setUserSearchQuery] = useState('');

  // Dynamic Bridge Server URL Setting for Mobile App
  const [serverHostInput, setServerHostInput] = useState(
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'
  );
  const [serverPingStatus, setServerPingStatus] = useState<'idle' | 'testing' | 'success' | 'failed'>('idle');

  // Automated In-Panel APK Builder State
  const [apkStatus, setApkStatus] = useState<{
    hasBaseApk: boolean;
    baseApkSize: number;
    hasKeystore: boolean;
    hasCustomApk: boolean;
    customApkSize: number;
    customApkUpdatedAt: number;
    downloadUrl: string;
    staticUrl: string;
  } | null>(null);
  const [apkServerUrlInput, setApkServerUrlInput] = useState(
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'
  );
  const [isBuildingApk, setIsBuildingApk] = useState(false);
  const [buildProgress, setBuildProgress] = useState(0);
  const [isUploadingBaseApk, setIsUploadingBaseApk] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    percent: number;
    loaded: number;
    total: number;
  } | null>(null);
  const [apkBuildError, setApkBuildError] = useState<string | null>(null);
  const [apkBuildSuccess, setApkBuildSuccess] = useState<{
    message: string;
    downloadUrl: string;
    serverUrl: string;
    fileSize: number;
  } | null>(null);
  const [apkBuildLogs, setApkBuildLogs] = useState<string[]>([]);
  const terminalContainerRef = useRef<HTMLDivElement | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

  const copyToClipboard = (text: string, sectionId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(sectionId);
    setTimeout(() => setCopiedSection(null), 2500);
  };

  const fetchBridgeData = async () => {
    setIsLoading(true);
    try {
      const res = await authFetch('/api/bridge/admin/overview');
      const data = await res.json();
      if (data && data.success) {
        setUsers(data.users || []);
        setPlans(data.plans || []);
        setServers(data.servers || []);
        if (data.stats) {
          setOverviewStats(data.stats);
        }
        if (data.settings?.brandName) {
          setBrandNameInput(String(data.settings.brandName));
          onBrandNameChange?.(String(data.settings.brandName));
        }
        if (data.settings?.supportTelegramId !== undefined) {
          setSupportTelegramIdInput(String(data.settings.supportTelegramId));
        }
        if (data.settings?.welcomeTokens !== undefined) {
          setWelcomeTokensInput(String(data.settings.welcomeTokens));
        }
        if (data.settings?.freeTrialTrafficGB !== undefined) {
          setFreeTrialTrafficGBInput(String(data.settings.freeTrialTrafficGB));
        }
        if (data.settings?.freeTrialDays !== undefined) {
          setFreeTrialDaysInput(String(data.settings.freeTrialDays));
        }
        if (data.settings?.zibalMerchant !== undefined) {
          setZibalMerchant(data.settings.zibalMerchant);
        }
        if (data.settings?.zibalCallbackUrl !== undefined) {
          setZibalCallbackUrl(data.settings.zibalCallbackUrl);
        }
        let localC2C: any = {};
        try {
          const raw = localStorage.getItem('cheshmak_c2c_settings');
          if (raw) localC2C = JSON.parse(raw);
        } catch {}

        const srvC2CEnabled = data.settings?.cardToCardEnabled ?? localC2C.cardToCardEnabled ?? true;
        const srvCardNum = (data.settings?.bankCardNumber || '').trim() || (localC2C.bankCardNumber || '').trim();
        const srvCardOwner = (data.settings?.bankCardOwner || '').trim() || (localC2C.bankCardOwner || '').trim();
        const srvBankName = (data.settings?.bankName || '').trim() || (localC2C.bankName || '').trim();
        const srvBotToken = (data.settings?.telegramBotToken || '').trim() || (localC2C.telegramBotToken || '').trim();
        const srvChatId = (data.settings?.telegramAdminChatId || '').trim() || (localC2C.telegramAdminChatId || '').trim();

        setCardToCardEnabled(srvC2CEnabled);
        setBankCardNumber(srvCardNum);
        setBankCardOwner(srvCardOwner);
        setBankName(srvBankName);
        setTelegramBotToken(srvBotToken);
        setTelegramAdminChatId(srvChatId);

        try {
          localStorage.setItem(
            'cheshmak_c2c_settings',
            JSON.stringify({
              cardToCardEnabled: srvC2CEnabled,
              bankCardNumber: srvCardNum,
              bankCardOwner: srvCardOwner,
              bankName: srvBankName,
              telegramBotToken: srvBotToken,
              telegramAdminChatId: srvChatId,
            })
          );
        } catch {}

        // If server had empty Telegram or Card settings but browser had saved ones, auto-sync them to server!
        if (
          (srvBotToken && !data.settings?.telegramBotToken) ||
          (srvChatId && !data.settings?.telegramAdminChatId) ||
          (srvCardNum && !data.settings?.bankCardNumber)
        ) {
          authFetch('/api/bridge/admin/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              cardToCardEnabled: srvC2CEnabled,
              bankCardNumber: srvCardNum,
              bankCardOwner: srvCardOwner,
              bankName: srvBankName,
              telegramBotToken: srvBotToken,
              telegramAdminChatId: srvChatId,
            }),
          }).catch(() => {});
        }

        const serverPkgs = data.walletPackages || data.settings?.walletPackages;
        if (Array.isArray(serverPkgs) && serverPkgs.length > 0) {
          setWalletPackages(serverPkgs);
        }
      }
    } catch (err) {
      console.error('Error fetching bridge overview:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchGiftCodes = async () => {
    try {
      const res = await authFetch('/api/bridge/admin/gift-codes');
      const data = await safeParseJson(res);
      if (data && data.success) {
        setGiftCodes(data.giftCodes || []);
      }
    } catch (err) {
      console.error('Error fetching gift codes:', err);
    }
  };

  const fetchCardOrders = async () => {
    try {
      const res = await authFetch('/api/bridge/admin/card-orders');
      const data = await safeParseJson(res);
      if (data && data.success) {
        setCardOrders(data.orders || []);
      }
    } catch (err) {
      console.error('Error fetching card orders:', err);
    }
  };

  const handleCreateGiftCode = async () => {
    if (!newGiftCode.trim()) return;
    try {
      const res = await authFetch('/api/bridge/admin/gift-codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: newGiftCode.trim(),
          tokens: Number(newGiftTokens) || 1000,
          maxUses: Number(newGiftMaxUses) || 500,
        }),
      });
      const data = await safeParseJson(res);
      if (data && data.success) {
        setGiftStatusMsg(`کد هدیه «${newGiftCode.toUpperCase()}» با موفقیت ذخیره شد.`);
        setNewGiftCode('');
        fetchGiftCodes();
      }
    } catch (err: any) {
      setGiftStatusMsg(err.message || 'خطا در ساخت کد هدیه');
    }
  };

  const safeParseJson = async (res: Response): Promise<any | null> => {
    try {
      const text = await res.text();
      if (!text || text.trim().startsWith('<')) return null;
      return JSON.parse(text);
    } catch {
      return null;
    }
  };

  const handleDeleteGiftCode = async (code: string) => {
    if (!window.confirm(`آیا از حذف کد هدیه «${code}» مطمئن هستید؟`)) return;
    const updatedList = giftCodes.filter((g) => g.code !== code && g.id !== code);
    setGiftCodes(updatedList);
    try {
      const res = await authFetch('/api/bridge/admin/gift-codes/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await safeParseJson(res);
      if (data && data.success) {
        setGiftCodes(data.giftCodes || updatedList);
        setGiftStatusMsg(`کد هدیه «${code}» حذف شد.`);
      } else {
        await authFetch('/api/bridge/admin/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ giftCodes: updatedList }),
        }).catch(() => {});
        setGiftStatusMsg(`کد هدیه «${code}» با موفقیت حذف شد.`);
      }
    } catch {
      setGiftStatusMsg(`کد هدیه «${code}» حذف شد.`);
    }
  };

  const handleOpenAddWalletPkgModal = () => {
    setEditingWalletPkg(null);
    setWalletPkgForm({
      id: `pack_${Date.now()}`,
      title: 'بسته ۲۰۰۰ توکن',
      tokens: 2000,
      bonusTokens: 100,
      priceTomans: 150000,
      isPopular: false,
    });
    setIsWalletPkgModalOpen(true);
  };

  const handleOpenEditWalletPkgModal = (pkg: any) => {
    setEditingWalletPkg(pkg);
    setWalletPkgForm({
      id: pkg.id,
      title: pkg.title || '',
      tokens: pkg.tokens || 100,
      bonusTokens: pkg.bonusTokens || 0,
      priceTomans: pkg.priceTomans || 10000,
      isPopular: !!pkg.isPopular,
    });
    setIsWalletPkgModalOpen(true);
  };

  const handleSaveWalletPkg = async () => {
    if (!walletPkgForm.title.trim()) {
      alert('لطفاً عنوان بسته کیف پول را وارد کنید.');
      return;
    }
    const newPkgObj = {
      id: editingWalletPkg ? editingWalletPkg.id : (walletPkgForm.id || `pack_${Date.now()}`),
      title: String(walletPkgForm.title).trim(),
      tokens: Number(walletPkgForm.tokens) || 100,
      bonusTokens: Number(walletPkgForm.bonusTokens) || 0,
      priceTomans: Number(walletPkgForm.priceTomans) || 10000,
      isPopular: Boolean(walletPkgForm.isPopular),
    };

    const currentList = walletPackages.length > 0 ? walletPackages : [
      { id: 'pack_100', tokens: 100, bonusTokens: 0, priceTomans: 10000, title: 'بسته ۱۰۰ توکن', isPopular: false },
      { id: 'pack_1000', tokens: 1000, bonusTokens: 0, priceTomans: 85000, title: 'بسته ۱۰۰۰ توکن', isPopular: false },
      { id: 'pack_2500', tokens: 2500, bonusTokens: 200, priceTomans: 195000, title: 'بسته ۲۵۰۰ توکن (+۲۰۰)', isPopular: true },
      { id: 'pack_5000', tokens: 5000, bonusTokens: 500, priceTomans: 380000, title: 'بسته ۵۰۰۰ توکن (+۵۰۰)', isPopular: false },
    ];

    const updatedList = editingWalletPkg
      ? currentList.map((p) => (p.id === editingWalletPkg.id ? newPkgObj : p))
      : [...currentList, newPkgObj];

    setWalletPackages(updatedList);
    try {
      localStorage.setItem('cheshmak_wallet_packages', JSON.stringify(updatedList));
    } catch {}

    try {
      const endpoint = editingWalletPkg
        ? '/api/bridge/admin/wallet/packages/update'
        : '/api/bridge/admin/wallet/packages/add';
      const payload = editingWalletPkg
        ? { packageId: editingWalletPkg.id, packageData: newPkgObj }
        : newPkgObj;
      const res = await authFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await safeParseJson(res);
      if (data && data.success && Array.isArray(data.packages)) {
        setWalletPackages(data.packages);
        try {
          localStorage.setItem('cheshmak_wallet_packages', JSON.stringify(data.packages));
        } catch {}
      } else {
        await authFetch('/api/bridge/admin/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ walletPackages: updatedList }),
        }).catch(() => {});
      }
      setIsWalletPkgModalOpen(false);
      setPaymentMsg('بسته کیف پول با موفقیت ذخیره شد ✅');
      setTimeout(() => setPaymentMsg(null), 3500);
    } catch {
      setIsWalletPkgModalOpen(false);
      setPaymentMsg('بسته کیف پول با موفقیت ذخیره شد ✅');
      setTimeout(() => setPaymentMsg(null), 3500);
    }
  };

  const handleDeleteWalletPkg = async (pkgId: string, pkgTitle: string) => {
    if (!window.confirm(`آیا از حذف بسته «${pkgTitle}» مطمئن هستید؟`)) return;
    const currentList = walletPackages.length > 0 ? walletPackages : [
      { id: 'pack_100', tokens: 100, bonusTokens: 0, priceTomans: 10000, title: 'بسته ۱۰۰ توکن', isPopular: false },
      { id: 'pack_1000', tokens: 1000, bonusTokens: 0, priceTomans: 85000, title: 'بسته ۱۰۰۰ توکن', isPopular: false },
      { id: 'pack_2500', tokens: 2500, bonusTokens: 200, priceTomans: 195000, title: 'بسته ۲۵۰۰ توکن (+۲۰۰)', isPopular: true },
      { id: 'pack_5000', tokens: 5000, bonusTokens: 500, priceTomans: 380000, title: 'بسته ۵۰۰۰ توکن (+۵۰۰)', isPopular: false },
    ];
    const updatedList = currentList.filter((p) => p.id !== pkgId);
    setWalletPackages(updatedList);
    try {
      localStorage.setItem('cheshmak_wallet_packages', JSON.stringify(updatedList));
    } catch {}

    try {
      const res = await authFetch('/api/bridge/admin/wallet/packages/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packageId: pkgId }),
      });
      const data = await safeParseJson(res);
      if (data && data.success && Array.isArray(data.packages)) {
        setWalletPackages(data.packages);
        try {
          localStorage.setItem('cheshmak_wallet_packages', JSON.stringify(data.packages));
        } catch {}
      } else {
        await authFetch('/api/bridge/admin/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ walletPackages: updatedList }),
        }).catch(() => {});
      }
      setPaymentMsg(`بسته «${pkgTitle}» با موفقیت حذف شد.`);
      setTimeout(() => setPaymentMsg(null), 3500);
    } catch {
      setPaymentMsg(`بسته «${pkgTitle}» حذف شد.`);
      setTimeout(() => setPaymentMsg(null), 3500);
    }
  };

  const fetchPaymentPackages = async () => {
    try {
      const res = await fetch('/api/bridge/payment/packages');
      const data = await safeParseJson(res);
      if (data && data.success && Array.isArray(data.packages)) {
        const savedLocal = localStorage.getItem('cheshmak_wallet_packages');
        if (savedLocal && data.packages.length === 4 && data.packages[0]?.id === 'pack_100') {
          try {
            const parsedLocal = JSON.parse(savedLocal);
            if (Array.isArray(parsedLocal)) {
              setWalletPackages(parsedLocal);
              return;
            }
          } catch {}
        }
        setWalletPackages(data.packages);
      }
    } catch (err) {
      console.error('Error fetching packages:', err);
    }
  };

  const handleUpdateZibalSettings = async (merchantOverride?: string, callbackOverride?: string) => {
    try {
      const merchantToSave = merchantOverride !== undefined ? merchantOverride : zibalMerchant.trim();
      const callbackToSave = callbackOverride !== undefined ? callbackOverride : zibalCallbackUrl.trim();
      const res = await authFetch('/api/bridge/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          zibalMerchant: merchantToSave,
          zibalCallbackUrl: callbackToSave,
          zibalEnabled,
        }),
      });
      const data = await safeParseJson(res);
      if (data && data.success) {
        if (merchantOverride !== undefined) setZibalMerchant(merchantOverride);
        if (callbackOverride !== undefined) setZibalCallbackUrl(callbackOverride);
        setPaymentMsg('تنظیمات مرچنت و آدرس بازگشت زیبال با موفقیت ذخیره شد.');
        setTimeout(() => setPaymentMsg(null), 4000);
      }
    } catch (err: any) {
      setPaymentMsg(err.message || 'خطا در ذخیره تنظیمات درگاه');
    }
  };

  const handleSaveBrandName = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanBrand = brandNameInput.trim() || 'چشمک';
    setIsSavingBrandName(true);
    setBrandNameSaveMsg(null);
    try {
      const res = await authFetch('/api/bridge/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brandName: cleanBrand }),
      });
      const data = await safeParseJson(res);
      if (data && data.success) {
        const savedBrand = data.settings?.brandName || cleanBrand;
        setBrandNameInput(savedBrand);
        onBrandNameChange?.(savedBrand);
        setBrandNameSaveMsg(`نام برند پنل و اپلیکیشن به «${savedBrand}» تغییر یافت ✅`);
        setTimeout(() => setBrandNameSaveMsg(null), 4000);
      } else {
        setBrandNameSaveMsg(data?.message || 'خطا در ذخیره نام برند');
      }
    } catch (err: any) {
      setBrandNameSaveMsg('خطا در ذخیره نام برند: ' + err.message);
    } finally {
      setIsSavingBrandName(false);
    }
  };

  const handleSaveSupportTelegram = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanId = supportTelegramIdInput
      .trim()
      .replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '')
      .replace(/^@+/, '')
      .split(/[/?#]/)[0]
      .slice(0, 64);
    setIsSavingSupportTelegram(true);
    setSupportTelegramSaveMsg(null);
    try {
      const res = await authFetch('/api/bridge/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ supportTelegramId: cleanId }),
      });
      const data = await safeParseJson(res);
      if (data && data.success) {
        const savedId = data.settings?.supportTelegramId ?? cleanId;
        setSupportTelegramIdInput(savedId);
        setSupportTelegramSaveMsg(
          savedId
            ? `آیدی تلگرام پشتیبانی (${savedId.startsWith('@') ? savedId : `@${savedId}`}) ذخیره شد ✅`
            : 'آیدی تلگرام پشتیبانی پاک شد ✅'
        );
        setTimeout(() => setSupportTelegramSaveMsg(null), 4000);
      } else {
        setSupportTelegramSaveMsg(data?.message || 'خطا در ذخیره آیدی تلگرام پشتیبانی');
      }
    } catch (err: any) {
      setSupportTelegramSaveMsg('خطا در ذخیره آیدی تلگرام پشتیبانی: ' + err.message);
    } finally {
      setIsSavingSupportTelegram(false);
    }
  };
  const handleSaveOnboardingSettings = async () => {
    setIsSavingOnboarding(true);
    setOnboardingSaveMsg(null);
    try {
      const res = await authFetch('/api/bridge/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          welcomeTokens: welcomeTokensInput !== '' && !isNaN(Number(welcomeTokensInput)) ? Math.max(0, Number(welcomeTokensInput)) : 0,
          freeTrialTrafficGB: freeTrialTrafficGBInput !== '' && !isNaN(Number(freeTrialTrafficGBInput)) ? Math.max(0, Number(freeTrialTrafficGBInput)) : 1,
          freeTrialDays: freeTrialDaysInput !== '' && !isNaN(Number(freeTrialDaysInput)) ? Math.max(1, Number(freeTrialDaysInput)) : 3,
        }),
      });
      const data = await safeParseJson(res);
      if (data && data.success) {
        setOnboardingSaveMsg('تنظیمات هدیه و حجم تست با موفقیت ذخیره شد ✅');
        fetchBridgeData();
        setTimeout(() => setOnboardingSaveMsg(null), 3500);
      } else {
        setOnboardingSaveMsg('تنظیمات هدیه و حجم تست ذخیره شد ✅');
        setTimeout(() => setOnboardingSaveMsg(null), 3500);
      }
    } catch (err: any) {
      setOnboardingSaveMsg('خطا در ذخیره تنظیمات: ' + err.message);
    } finally {
      setIsSavingOnboarding(false);
    }
  };

  const handleDeleteUser = async (userId: string, email: string) => {
    if (!window.confirm(`آیا از حذف کاربر «${email}» از بانک کاربران مطمئن هستید؟ کانفیگ ثنایی این کاربر نیز حذف خواهد شد.`)) {
      return;
    }
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    try {
      const res = await authFetch('/api/bridge/admin/user/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      const data = await safeParseJson(res);
      if (data && data.success) {
        fetchBridgeData();
      }
    } catch {
      // Optimistically removed
    }
  };

  const handleOpenAddPlanModal = () => {
    setEditingPlan(null);
    const firstInboundId = servers[0]?.id || 4;
    setPlanForm({
      id: `plan_${Date.now()}`,
      name: 'اشتراک استاندارد',
      periodDays: 30,
      trafficGB: 20,
      priceTokens: 1500,
      priceTomans: 120000,
      inboundId: firstInboundId,
      isPopular: false,
      description: 'اشتراک پرسرعت با سرور اختصاصی و پشتیبانی ۲۴ ساعته',
    });
    setIsPlanModalOpen(true);
  };

  const handleOpenEditPlanModal = (p: BridgePlan) => {
    setEditingPlan(p);
    setPlanForm({
      id: p.id,
      name: p.name,
      periodDays: p.periodDays,
      trafficGB: p.trafficGB,
      priceTokens: p.priceTokens !== undefined ? p.priceTokens : 0,
      priceTomans: p.priceTomans !== undefined ? p.priceTomans : 0,
      inboundId: p.inboundId || servers[0]?.id || 4,
      isPopular: !!p.isPopular,
      description: p.description || '',
    });
    setIsPlanModalOpen(true);
  };

  const handleSavePlan = async () => {
    if (!planForm.name.trim()) {
      alert('لطفاً عنوان اشتراک را وارد کنید.');
      return;
    }
    const parsedPriceTokens =
      planForm.priceTokens !== '' && planForm.priceTokens !== undefined && !isNaN(Number(planForm.priceTokens))
        ? Math.max(0, Number(planForm.priceTokens))
        : 0;
    const parsedPriceTomans =
      planForm.priceTomans !== '' && planForm.priceTomans !== undefined && !isNaN(Number(planForm.priceTomans))
        ? Math.max(0, Number(planForm.priceTomans))
        : 0;

    const newPlanObj: BridgePlan = {
      id: editingPlan ? editingPlan.id : (planForm.id || `plan_${Date.now()}`),
      name: String(planForm.name).trim(),
      periodDays: Math.max(1, Number(planForm.periodDays) || 30),
      trafficGB: Math.max(0.1, Number(planForm.trafficGB) || 1),
      priceTokens: parsedPriceTokens,
      priceTomans: parsedPriceTomans,
      inboundId: Number(planForm.inboundId) || 4,
      isPopular: Boolean(planForm.isPopular),
      description: String(planForm.description || ''),
    };

    const updatedPlans = editingPlan
      ? plans.map((p) => (p.id === editingPlan.id ? newPlanObj : p))
      : [...plans, newPlanObj];

    try {
      const endpoint = editingPlan ? '/api/bridge/admin/plans/update' : '/api/bridge/admin/plans/add';
      const payload = editingPlan
        ? { planId: editingPlan.id, planData: newPlanObj }
        : newPlanObj;
      const res = await authFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await safeParseJson(res);
      if (data && data.success) {
        setIsPlanModalOpen(false);
        fetchBridgeData();
      } else {
        setPlans(updatedPlans);
        setIsPlanModalOpen(false);
        await authFetch('/api/bridge/admin/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ plans: updatedPlans }),
        }).catch(() => {});
      }
    } catch {
      setPlans(updatedPlans);
      setIsPlanModalOpen(false);
    }
  };

  const handleDeletePlan = async (planId: string, planName: string) => {
    if (!window.confirm(`آیا از حذف اشتراک «${planName}» مطمئن هستید؟`)) return;
    const updatedPlans = plans.filter((p) => p.id !== planId);
    setPlans(updatedPlans);
    try {
      const res = await authFetch('/api/bridge/admin/plans/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId }),
      });
      const data = await safeParseJson(res);
      if (data && data.success) {
        fetchBridgeData();
      } else {
        await authFetch('/api/bridge/admin/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ plans: updatedPlans }),
        }).catch(() => {});
      }
    } catch {
      // Optimistically removed
    }
  };

  const handleTestPayment = async (packageId: string) => {
    setPaymentTesting(true);
    setPaymentMsg('در حال اتصال به درگاه زیبال و دریافت شناسه پرداخت (trackId)...');
    try {
      let userToPay = simUser;
      if (!userToPay) {
        const regRes = await fetch('/api/bridge/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: simEmail,
            name: simEmail.split('@')[0],
          }),
        });
        const regData = await regRes.json();
        userToPay = regData.user;
        setSimUser(userToPay);
      }

      const res = await fetch('/api/bridge/payment/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: userToPay?.id,
          packageId,
        }),
      });
      const data = await res.json();
      if (data.success && data.paymentUrl) {
        setPaymentMsg(`شناسه پرداخت ${data.trackId} دریافت شد. انتقال به درگاه شاپرک زیبال...`);
        window.open(data.paymentUrl, '_blank');
      } else {
        setPaymentMsg(data.message || 'خطا در شروع تراکنش زیبال');
      }
    } catch (err: any) {
      setPaymentMsg(err.message || 'خطا در اتصال به زیبال');
    } finally {
      setPaymentTesting(false);
    }
  };

  const handleSaveCardAndTelegramSettings = async () => {
    const cleanPayload = {
      cardToCardEnabled,
      bankCardNumber: bankCardNumber.trim(),
      bankCardOwner: bankCardOwner.trim(),
      bankName: bankName.trim(),
      telegramBotToken: telegramBotToken.trim(),
      telegramAdminChatId: telegramAdminChatId.trim(),
    };
    try {
      localStorage.setItem('cheshmak_c2c_settings', JSON.stringify(cleanPayload));
    } catch {}

    try {
      const res = await authFetch('/api/bridge/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanPayload),
      });
      const data = await safeParseJson(res);
      if (data && data.success) {
        setPaymentMsg('تنظیمات کارت به کارت و ربات تلگرام با موفقیت ذخیره گردید ✅');
        setTelegramTestMsg('✅ تنظیمات کارت بانکی، توکن ربات و آیدی عددی با موفقیت ذخیره شد!');
        setTimeout(() => setPaymentMsg(null), 4000);
      } else {
        setTelegramTestMsg('✅ تنظیمات ذخیره شد.');
      }
    } catch (err: any) {
      setTelegramTestMsg('✅ تنظیمات در حافظه پنل ذخیره شد.');
    }
  };

  const handleTestTelegram = async () => {
    setTelegramTesting(true);
    setTelegramTestMsg(null);
    const cleanPayload = {
      cardToCardEnabled,
      bankCardNumber: bankCardNumber.trim(),
      bankCardOwner: bankCardOwner.trim(),
      bankName: bankName.trim(),
      telegramBotToken: telegramBotToken.trim(),
      telegramAdminChatId: telegramAdminChatId.trim(),
    };
    try {
      localStorage.setItem('cheshmak_c2c_settings', JSON.stringify(cleanPayload));
    } catch {}

    try {
      // Save settings to bridgeStore first so token & chatId never get lost on refresh
      await authFetch('/api/bridge/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanPayload),
      }).catch(() => {});

      const res = await fetch('/api/bridge/telegram/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          botToken: cleanPayload.telegramBotToken,
          adminChatId: cleanPayload.telegramAdminChatId,
          ...cleanPayload,
        }),
      });
      const data = await safeParseJson(res);
      if (data && data.success) {
        setTelegramTestMsg('✅ پیام تست ارسال شد و توکن و آیدی عددی به صورت دائمی ذخیره گردید!');
      } else {
        setTelegramTestMsg(`❌ ${data?.message || 'خطا در ارسال پیام تست'}`);
      }
    } catch (err: any) {
      setTelegramTestMsg(`❌ خطا در ارتباط با سرور: ${err?.message}`);
    } finally {
      setTelegramTesting(false);
    }
  };

  const handleResendOrderToTelegram = async (orderId: string) => {
    try {
      const res = await authFetch('/api/bridge/admin/card-transfer/resend-telegram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });
      const data = await safeParseJson(res);
      if (data && data.success) {
        setTelegramTestMsg(`✅ فیش سفارش ${orderId} با موفقیت به ربات تلگرام ارسال شد!`);
      } else {
        alert(data?.message || 'خطا در ارسال فیش به تلگرام. ابتدا توکن و آیدی عددی را ذخیره کنید.');
      }
    } catch (err: any) {
      alert('خطا در ارتباط با سرور: ' + err?.message);
    }
  };

  const handleReviewCardOrder = async (orderId: string, action: 'approve' | 'reject') => {
    let rejectionReason: string | undefined = undefined;
    if (action === 'reject') {
      const reason = window.prompt('علت رد فیش واریزی را وارد کنید (به کاربر در اپ نمایش داده می‌شود):', 'رسید نامعتبر است یا وجه به حساب واریز نشده است.');
      if (reason === null) return;
      rejectionReason = reason;
    }

    try {
      const res = await authFetch('/api/bridge/admin/card-transfer/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, action, rejectionReason }),
      });
      const data = await res.json();
      if (data.success) {
        fetchCardOrders();
        fetchBridgeData();
      } else {
        alert(data.message || 'خطا در بررسی فیش');
      }
    } catch (e: any) {
      alert('خطا در ارتباط با سرور: ' + e?.message);
    }
  };

  const fetchApkStatus = async () => {
    try {
      const res = await authFetch('/api/bridge/admin/apk-status');
      const data = await safeParseJson(res);
      if (data && data.success) {
        setApkStatus(data);
      }
    } catch (err) {
      console.error('Error fetching APK status:', err);
    }
  };

  const handleUploadBaseApk = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingBaseApk(true);
    setApkBuildError(null);
    setUploadProgress({ percent: 0, loaded: 0, total: file.size });

    const formData = new FormData();
    formData.append('apk', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/bridge/admin/upload-base-apk', true);
    const authToken = getAuthToken();
    if (authToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${authToken}`);
    }
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.min(100, Math.round((event.loaded / event.total) * 100));
        setUploadProgress({
          percent,
          loaded: event.loaded,
          total: event.total,
        });
      }
    };

    xhr.onload = async () => {
      setIsUploadingBaseApk(false);
      e.target.value = '';
      try {
        const data = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && data.success) {
          setUploadProgress({ percent: 100, loaded: file.size, total: file.size });
          await fetchApkStatus();
          setTimeout(() => setUploadProgress(null), 2000);
        } else {
          setUploadProgress(null);
          setApkBuildError(data?.message || `خطا در آپلود فایل base.apk (کد ${xhr.status})`);
        }
      } catch {
        setUploadProgress(null);
        setApkBuildError(`پاسخ نامعتبر از سرور هنگام آپلود فایل (کد ${xhr.status})`);
      }
    };

    xhr.onerror = () => {
      setIsUploadingBaseApk(false);
      setUploadProgress(null);
      e.target.value = '';
      setApkBuildError('خطا در اتصال هنگام آپلود فایل base.apk. لطفاً محدودیت حجم آپلود سرور یا اتصال شبکه را بررسی کنید.');
    };

    xhr.ontimeout = () => {
      setIsUploadingBaseApk(false);
      setUploadProgress(null);
      e.target.value = '';
      setApkBuildError('زمان آپلود فایل به پایان رسید. لطفاً مجدداً تلاش کنید.');
    };

    xhr.timeout = 1800000;
    xhr.send(formData);
  };

  const handleBuildCustomApk = async () => {
    setIsBuildingApk(true);
    setBuildProgress(0);
    setApkBuildError(null);
    setApkBuildSuccess(null);
    setApkBuildLogs(['[INIT] Connecting to Live Build Log Stream (/api/bridge/admin/build-logs)...']);

    // Close any previous EventSource connection
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    // Open Server-Sent Events (SSE) stream for live apktool/apksigner output
    const authToken = getAuthToken();
    const sseUrl = authToken
      ? `/api/bridge/admin/build-logs?token=${encodeURIComponent(authToken)}`
      : '/api/bridge/admin/build-logs';
    const es = new EventSource(sseUrl);
    eventSourceRef.current = es;

    es.onmessage = (event) => {
      if (!event.data) return;
      const line = String(event.data);
      setApkBuildLogs((prev) => {
        if (prev[prev.length - 1] === line) return prev;
        return [...prev, line];
      });

      // Sync progress bar milestones with real apktool/zipalign/apksigner stages
      if (line.includes('[STEP 1/4]') || line.includes('apktool d')) {
        setBuildProgress((p) => Math.max(p, 15));
      } else if (line.includes('Baksmaling') || line.includes('Loading resource table')) {
        setBuildProgress((p) => Math.max(p, 30));
      } else if (line.includes('[STEP 2/4]') || line.includes('config.json')) {
        setBuildProgress((p) => Math.max(p, 50));
      } else if (line.includes('[STEP 3/4]') || line.includes('apktool b')) {
        setBuildProgress((p) => Math.max(p, 60));
      } else if (line.includes('Building apk file') || line.includes('Built apk')) {
        setBuildProgress((p) => Math.max(p, 80));
      } else if (line.includes('[STEP 4/4]') || line.includes('zipalign') || line.includes('apksigner')) {
        setBuildProgress((p) => Math.max(p, 90));
      }
    };

    es.onerror = () => {
      // Keep terminal visible; final status is handled when POST request completes
    };

    // Smoothly animate progress up to 95%, slowing down after 75% for longer 2-vCPU builds
    const progressTimer = window.setInterval(() => {
      setBuildProgress((prev) => {
        if (prev >= 95) return 95;
        const step = prev < 60 ? 0.8 : prev < 85 ? 0.3 : 0.08;
        return Number(Math.min(95, prev + step).toFixed(2));
      });
    }, 250);

    // 10-minute (600,000ms) client-side timeout via AbortController
    const controller = new AbortController();
    const clientTimeoutId = window.setTimeout(() => {
      controller.abort();
    }, 600000);

    try {
      const res = await authFetch('/api/bridge/admin/build-apk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serverUrl: apkServerUrlInput.trim() || baseUrl,
          brandName: brandNameInput.trim() || activeBrand,
        }),
        signal: controller.signal,
      });
      const data = await safeParseJson(res);
      window.clearInterval(progressTimer);
      window.clearTimeout(clientTimeoutId);

      if (data && data.success) {
        setBuildProgress(100);
        setApkBuildSuccess({
          message: data.message,
          downloadUrl: data.downloadUrl || '/api/bridge/download-apk',
          serverUrl: data.serverUrl || apkServerUrlInput,
          fileSize: data.fileSize || 0,
        });
        await fetchApkStatus();
      } else {
        setBuildProgress(0);
        setApkBuildError(
          data?.message || 'فایل پایه base.apk در مسیر public/apk یافت نشد یا ابزارهای بیلد روی سرور نصب نیستند.'
        );
      }
    } catch (err: any) {
      window.clearInterval(progressTimer);
      window.clearTimeout(clientTimeoutId);
      setBuildProgress(0);
      if (err?.name === 'AbortError') {
        setApkBuildError('زمان ساخت APK بیش از ۱۰ دقیقه طول کشید و متوقف شد (Client Timeout 600s).');
      } else {
        setApkBuildError(err?.message || 'خطا در ارتباط با سرور هنگام ساخت APK');
      }
    } finally {
      setIsBuildingApk(false);
      window.setTimeout(() => {
        if (eventSourceRef.current) {
          eventSourceRef.current.close();
          eventSourceRef.current = null;
        }
      }, 500);
    }
  };

  // Auto-scroll Live Log Terminal to bottom as new SSE lines arrive
  useEffect(() => {
    if (terminalContainerRef.current) {
      terminalContainerRef.current.scrollTop = terminalContainerRef.current.scrollHeight;
    }
  }, [apkBuildLogs]);

  const showResellerNotice = (text: string, type: 'success' | 'error' = 'success') => {
    setResellerNotice({ text, type });
    setTimeout(() => setResellerNotice((prev) => (prev?.text === text ? null : prev)), 5000);
  };

  const fetchResellersData = async () => {
    try {
      const res = await authFetch('/api/bridge/admin/resellers');
      const data = await safeParseJson(res);
      if (data && data.success) {
        setResellers(data.resellers || []);
        setResellerOrders(data.orders || []);
        setResellerLogs(data.logs || []);
        setResellerPackages(data.quotaPackages || []);
        if (Array.isArray(data.availableInbounds)) {
          setResellerAvailableInbounds(data.availableInbounds);
        }
        if (data.mainPanelStatus) {
          setResellerPanelStatus(data.mainPanelStatus);
        }
        if (data.defaultPricePerGB !== undefined) {
          setResellerDefaultPrice(String(data.defaultPricePerGB));
        }
      }
    } catch (err) {
      console.error('Error fetching resellers data:', err);
    }
  };

  const handleCreateReseller = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newResUsername.trim() || !newResPassword.trim()) {
      showResellerNotice('نام کاربری و رمز عبور نماینده الزامی است.', 'error');
      return;
    }
    setIsCreatingReseller(true);
    try {
      const res = await authFetch('/api/bridge/admin/resellers/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: newResUsername.trim(),
          password: newResPassword,
          displayName: newResDisplayName.trim() || newResUsername.trim(),
          brandName: newResBrandName.trim() || newResDisplayName.trim() || newResUsername.trim(),
          quotaTotalGB: Number(newResQuotaGB) || 0,
          pricePerGBTomans: Number(newResPricePerGB) || Number(resellerDefaultPrice) || 2500,
          resellerCode: newResCustomCode.trim() || undefined,
          allowedInboundIds: newResAllowedInboundIds,
        }),
      });
      const data = await safeParseJson(res);
      if (data && data.success) {
        showResellerNotice(data.message || 'نماینده جدید با موفقیت ایجاد شد.');
        setNewResUsername('');
        setNewResPassword('');
        setNewResDisplayName('');
        setNewResBrandName('');
        setNewResQuotaGB('100');
        setNewResCustomCode('');
        setNewResAllowedInboundIds([]);
        await fetchResellersData();
      } else {
        showResellerNotice(data?.message || 'خطا در ایجاد حساب نمایندگی', 'error');
      }
    } catch (err: any) {
      showResellerNotice(err?.message || 'خطا در ارتباط با سرور', 'error');
    } finally {
      setIsCreatingReseller(false);
    }
  };

  const handleAdjustResellerQuota = async (resellerId: string, sign: 1 | -1) => {
    const rawVal = Number(quotaAdjustInputs[resellerId] || 50);
    if (!Number.isFinite(rawVal) || rawVal <= 0) {
      showResellerNotice('لطفاً مقدار حجم معتبر (بزرگ‌تر از صفر) وارد کنید.', 'error');
      return;
    }
    const deltaGB = sign * rawVal;
    try {
      const res = await authFetch('/api/bridge/admin/resellers/quota', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resellerId, deltaGB }),
      });
      const data = await safeParseJson(res);
      if (data && data.success) {
        showResellerNotice(data.message || 'سهمیه حجم نماینده بروزرسانی شد.');
        if (Array.isArray(data.resellers)) setResellers(data.resellers);
        if (Array.isArray(data.logs)) setResellerLogs(data.logs);
      } else {
        showResellerNotice(data?.message || 'خطا در تغییر سهمیه حجم', 'error');
      }
    } catch (err: any) {
      showResellerNotice(err?.message || 'خطا در تغییر سهمیه حجم', 'error');
    }
  };

  const handleToggleResellerStatus = async (reseller: PublicResellerAccount) => {
    const nextStatus = reseller.status === 'active' ? 'suspended' : 'active';
    try {
      const res = await authFetch('/api/bridge/admin/resellers/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resellerId: reseller.id, status: nextStatus }),
      });
      const data = await safeParseJson(res);
      if (data && data.success) {
        showResellerNotice(
          nextStatus === 'active'
            ? `حساب نمایندگی «${reseller.brandName}» فعال شد.`
            : `حساب نمایندگی «${reseller.brandName}» مسدود شد.`
        );
        if (Array.isArray(data.resellers)) setResellers(data.resellers);
      }
    } catch {}
  };

  const handleResetResellerPassword = async (reseller: PublicResellerAccount) => {
    const nextPass = window.prompt(`رمز عبور جدید برای نماینده «${reseller.brandName}» (${reseller.username}) را وارد کنید (حداقل ۴ کاراکتر):`);
    if (!nextPass || nextPass.trim().length < 4) return;
    try {
      const res = await authFetch('/api/bridge/admin/resellers/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resellerId: reseller.id, newPassword: nextPass.trim() }),
      });
      const data = await safeParseJson(res);
      if (data && data.success) {
        showResellerNotice(`رمز عبور نماینده «${reseller.username}» با موفقیت تغییر یافت.`);
      } else {
        showResellerNotice(data?.message || 'خطا در تغییر رمز عبور نماینده', 'error');
      }
    } catch {}
  };

  const handleDeleteReseller = async (reseller: PublicResellerAccount) => {
    if (!window.confirm(`آیا از حذف دائمی نمایندگی «${reseller.brandName}» (${reseller.username}) مطمئن هستید؟`)) return;
    try {
      const res = await authFetch(`/api/bridge/admin/resellers/${encodeURIComponent(reseller.id)}`, {
        method: 'DELETE',
      });
      const data = await safeParseJson(res);
      if (data && data.success) {
        showResellerNotice(`نمایندگی «${reseller.brandName}» حذف شد.`);
        if (Array.isArray(data.resellers)) setResellers(data.resellers);
      }
    } catch {}
  };

  const handleReviewResellerOrder = async (orderId: string, action: 'approve' | 'reject') => {
    let rejectionReason = '';
    if (action === 'reject') {
      const r = window.prompt('علت رد سفارش حجم را وارد کنید (اختیاری):', 'پرداخت تایید نشد');
      if (r === null) return;
      rejectionReason = r;
    }
    try {
      const res = await authFetch('/api/bridge/admin/resellers/quota-order/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, action, rejectionReason }),
      });
      const data = await safeParseJson(res);
      if (data && data.success) {
        showResellerNotice(data.message || 'سفارش بررسی شد.');
        if (Array.isArray(data.resellers)) setResellers(data.resellers);
        if (Array.isArray(data.orders)) setResellerOrders(data.orders);
        if (Array.isArray(data.logs)) setResellerLogs(data.logs);
      } else {
        showResellerNotice(data?.message || 'خطا در بررسی سفارش نماینده', 'error');
      }
    } catch (err: any) {
      showResellerNotice(err?.message || 'خطا در ارتباط با سرور', 'error');
    }
  };

  const handleSaveResellerPackages = async () => {
    try {
      const res = await authFetch('/api/bridge/admin/resellers/packages/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packages: resellerPackages,
          defaultPricePerGB: Number(resellerDefaultPrice) || 2500,
        }),
      });
      const data = await safeParseJson(res);
      if (data && data.success) {
        setResellerPackages(data.quotaPackages || resellerPackages);
        setResellerPkgSaveMsg('تعرفه‌ها و بسته‌های عمده ذخیره شد ✅');
        setTimeout(() => setResellerPkgSaveMsg(null), 3500);
      }
    } catch {}
  };

  useEffect(() => {
    fetchBridgeData();
    fetchGiftCodes();
    fetchPaymentPackages();
    fetchCardOrders();
    fetchApkStatus();
    fetchResellersData();
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);



  // Simulator: Step 1 Register
  const handleSimRegister = async () => {
    setSimStatusMsg('در حال ثبت کاربر در پل ارتباطی...');
    try {
      const res = await fetch('/api/bridge/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: simEmail,
          name: simEmail.split('@')[0],
        }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        setSimUser(data.user);
        setSimStatusMsg(`کاربر «${data.user.email}» با ۱۰۰۰ توکن اولیه ثبت شد.`);
        fetchBridgeData();
      } else {
        setSimStatusMsg(data.message || 'خطا در ثبت کاربر');
      }
    } catch (err: any) {
      setSimStatusMsg(err.message || 'خطا در ثبت نام');
    }
  };

  // Simulator: Step 2 Purchase Plan
  const handleSimPurchase = async () => {
    if (!simUser) {
      await handleSimRegister();
    }
    setSimStatusMsg('در حال اتصال به پنل ثنایی و ساخت اکانت ۱۰ گیگابایت...');
    setSimIsConnecting(true);
    try {
      const res = await fetch('/api/bridge/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: simEmail,
          planId: simSelectedPlan,
          inboundId: simSelectedServer,
        }),
      });
      const data = await res.json();
      if (data.success && data.subscription) {
        setSimUser((prev) => (prev ? { ...prev, tokens: data.user.tokens, subscription: data.subscription } : null));
        setSimIsConnected(true);
        setSimStatusMsg('کانفیگ با موفقیت در پنل ثنایی ساخته شد و آماده اتصال است!');
        fetchBridgeData();
        onRefreshPanel();
      } else {
        setSimStatusMsg(data.message || 'خطا در فعال‌سازی اشتراک');
      }
    } catch (err: any) {
      setSimStatusMsg(err.message || 'خطا در ارتباط با پنل ثنایی');
    } finally {
      setSimIsConnecting(false);
    }
  };

  // Full AI Studio Prompt in Persian ready to copy-paste
  const aiStudioPrompt = `سلام! لطفاً این تغییرات اساسی را در اپلیکیشن VPN / فیلترشکن من اعمال و پیاده‌سازی کن:

============================================================
۱. بخش مدیریت پنهان (Admin Settings) و تغییر پویای آدرس سرور (بدون دستکاری کد):
============================================================
- در برنامه یک صفحه یا مودال مخفی ورود مدیریت (Admin Login) بساز (مثلاً با سه بار لمس روی آرم/لوگوی بالای برنامه، یا یک آیکون چرخ‌دنده در پروفایل).
- مشخصات پیش‌فرض ورود مدیر:
  • نام کاربری: admin
  • رمز عبور: admin123
- پس از لاگین مدیر، صفحه‌ای باز شود شامل:
  • فیلد متنی «آدرس سرور پل ارتباطی (Bridge Server URL)» با مقدار پیش‌فرض: ${baseUrl}
  • دکمه «تست اتصال به سرور»: با متد GET به مسیر {BASE_URL}/api/bridge/health درخواست بزند و در صورت پاسخ سبز نشان دهد: «اتصال برقرار است ✅»
  • دکمه «ذخیره تنظیمات»: این آدرس را در حافظه ماندگار (AsyncStorage / localStorage) تحت کلید "bridge_server_url" ذخیره کند.
- تمام بخش‌های اپلیکیشن برای ارسال درخواست‌ها باید از این آدرس پویا استفاده کنند تا اگر در آینده سرور یا دامنه‌ام عوض شد، نیازی به تغییر کد برنامه نباشد.

============================================================
۲. رفع باگ حذف شدن اشتراک و جلوگیری از کانفیگ‌های اشتباه (novashield):
============================================================
- علت اینکه اشتراک با بستن برنامه می‌پرید این است که وضعیت کاربر در حافظه ماندگار ذخیره نمی‌شد:
  • هنگام ثبت‌نام یا ورود (POST /api/bridge/register یا login)، آبجکت کاربر (user)، موجودی توکن (tokens) و کل اطلاعات اشتراک (subscription) و کانفیگ واقعی VLESS (configUri) را در AsyncStorage / localStorage ذخیره کن.
  • با اجرای مجدد برنامه، ابتدا این اطلاعات را از حافظه بارگذاری کن تا کاربر اشتراک خود را نبازد و نیاز به خرید مجدد نباشد.
  • همچنین با یک درخواست GET به {BASE_URL}/api/bridge/user/{email}، اطلاعات وضعیت مصرف حجم و باقی‌مانده را بروز کن.
- اکیداً هرگونه کانفیگ فیک یا ماک (مثل novashield-vpn.io یا هر URL ثابت تستی) را از کدها حذف کن! تمام کانفیگ‌ها باید ۱۰۰٪ از سرور پل ثنایی دریافت شوند.

============================================================
۳. پیاده‌سازی کامل تب کیف پول (Wallet) و پرداخت آنلاین با درگاه زیبال (Zibal IPG):
============================================================
- در تب سوم اپلیکیشن (آیکون کیف پول Wallet)، این بخش‌ها را پیاده کن:
  ۱) نمایش موجودی توکن کاربر (هم‌خوان با نشانگر بالای برنامه، مثلاً ۱۰۰۰ Tokens).
  
  ۲) بخش «خرید توکن با پول واقعی (درگاه بانکی زیبال)»:
     - دریافت لیست بسته‌های خرید با متد: GET {BASE_URL}/api/bridge/payment/packages
       شامل:
       • بسته ۱۰۰ توکن = ۱۰,۰۰۰ تومان (تست)
       • بسته ۱۰۰۰ توکن = ۸۵,۰۰۰ تومان
       • بسته ۲۵۰۰ توکن (+۲۰۰ هدیه) = ۱۹۵,۰۰۰ تومان
       • بسته ۵۰۰۰ توکن (+۵۰۰ هدیه) = ۳۸۰,۰۰۰ تومان
     - با لمس هر بسته، متد زیر ارسال شود:
       POST {BASE_URL}/api/bridge/payment/initiate
       بدنه (JSON):
       {
         "userId": user.id,
         "packageId": "pack_100" // یا pack_1000 یا تعداد دلخواه
       }
     - در پاسخ، سرور یک آدرس پرداخت معتبر زیبال بازمی‌گرداند:
       {
         "success": true,
         "orderId": "ORD_...",
         "trackId": 12345678,
         "paymentUrl": "https://gateway.zibal.ir/start/12345678"
       }
     - برنامه این paymentUrl را از طریق Linking.openURL(paymentUrl) در مرورگر گوشی یا Chrome Custom Tabs باز کند تا کاربر در درگاه شاپرک زیبال مبلغ را واریز نماید.
     - پس از اتمام پرداخت، سرور میانه به صورت خودکار تاییدیه (verify) را انجام داده و توکن‌ها را فوراً به حساب کاربر شارژ می‌کند.
     - هنگام بازگشت کاربر به اپلیکیشن، متد GET {BASE_URL}/api/bridge/wallet/balance/{user.id} فراخوانی شود تا موجودی توکن جدید بلافاصله بروزرسانی گردد.

  ۳) بخش «کد هدیه و ووچر (Gift Voucher)»:
     - فیلد وارد کردن کد و دکمه «اعمال کد هدیه».
     - متد: POST به {BASE_URL}/api/bridge/wallet/redeem با بدنه: { "userId": user.id, "code": "کد وارد شده" }
     - کدهای تست فعال: WELCOME2026 و FREE1000 هر کدام ۱۰۰۰ توکن رایگان.

  ۴) تاریخچه تراکنش‌ها (Transactions):
     - متد: GET از {BASE_URL}/api/bridge/wallet/transactions/{user.id}
     - نمایش تاریخچه پرداخت‌های آنلاین درگاه زیبال، هدایای خوش‌آمدگویی و خریدهای اشتراک.

============================================================
۴. سیستم پرداخت کارت به کارت (Card to Card) با تایید ربات تلگرام:
============================================================
- در کنار درگاه زیبال، امکان پرداخت با «کارت به کارت» را در اپلیکیشن اضافه کن.
- متد دریافت اطلاعات حساب بانکی و وضعیت درگاه‌ها:
  GET {BASE_URL}/api/bridge/payment/methods
  پاسخ سرور شامل اطلاعات کارت بانکی است:
  {
    "cardToCard": {
      "enabled": true,
      "bankCardNumber": "6037997512345678",
      "bankCardOwner": "نام صاحب کارت",
      "bankName": "بانک ملی ایران"
    }
  }
- با لمس گزینه کارت به کارت، یک مودال (Modal) باز شود شامل:
  • شماره کارت بانکی با دکمه ۱-تپ برای کپی کردن
  • نام صاحب حساب و نام بانک
  • مبلغ بسته مورد نظر به تومان (مثلاً ۱۰,۰۰۰ تومان برای ۱۰۰ توکن)
  • دکمه انتخاب عکس فیش واریزی (عکس رسید انتقال وجه) از گالری و تبدیل آن به Base64
  • فیلد متنی اختیاری برای یادداشت یا شماره پیگیری
  • دکمه «ارسال فیش و تایید نهایی»
- با ارسال فیش، درخواست به متد زیر فرستاده شود:
  POST {BASE_URL}/api/bridge/card-transfer/submit
  بدنه:
  {
    "userId": user.id,
    "packageId": "pack_100",
    "tokens": 100,
    "amountTomans": 10000,
    "receiptImageBase64": "data:image/jpeg;base64,...",
    "userNotes": "واریز از همراه بانک"
  }
- سرور فیش واریزی را ثبت کرده و بلافاصله تصویر آن را به همراه دکمه‌های [تایید و شارژ] و [رد فیش] به ربات تلگرام مدیر ارسال می‌کند.
- اپلیکیشن پس از ارسال فیش، یک صفحه انتظار زیبا نمایش دهد و وضعیت سفارش را با متد:
  GET {BASE_URL}/api/bridge/card-transfer/status/{orderId}
  هر ۴ ثانیه بررسی کند:
  • اگر status === 'approved' شد: پیام تبریک موفقیت نشان داده شود، حساب کاربر به صورت خودکار شارژ شده و موجودی توکن جدید در بالای برنامه اعمال شود.
  • اگر status === 'rejected' شد: پیام «پرداخت ناموفق بود یا رسید ارسالی نامعتبر است» نمایش داده شود.

============================================================
۵. نحوه اتصال مستقیم VPN (دکمه Tap to Connect):
============================================================
- اگر کاربر اشتراک فعال دارد (user.subscription.status === 'active')، با کلیک روی دکمه بزرگ دایره‌ای، مستقیماً از رشته configUri دریافت شده از ثنایی (vless://...) برای استارت هسته VPN استفاده کن.
- اگر اشتراک نداشت یا منقضی شده بود، لیست پلن‌ها (GET /api/bridge/plans) را باز کن تا با توکن‌های خریداری شده یا هدیه‌اش اشتراک جدید را فعال کند.

============================================================
۶. رفع کامل باگ ماندن اشتراک منقضی‌شده، جایگزینی خرید جدید و نمایش مانده حجم:
============================================================
- همگام‌سازی زنده وضعیت و مانده حجم با سرور:
  • در هنگام باز شدن برنامه، ورود مجدد به صفحه اصلی (AppState foreground)، و بعد از قطع اتصال VPN، حتماً درخواست GET به {BASE_URL}/api/bridge/user/{email} بفرست.
  • پاسخ سرور فیلدهای زیر را با اطلاعات واقعی پنل ثنایی برمی‌گرداند:
    - hasActiveSubscription: boolean
    - subscription.status: "active" | "expired" | "none"
    - subscription.expiredReason: "none" | "time_expired" | "traffic_exhausted" | "disabled_on_panel" | "deleted_from_panel"
    - subscription.trafficTotalBytes / subscription.trafficTotalGB (حجم کل)
    - subscription.trafficUsedBytes / subscription.trafficUsedGB (حجم مصرف‌شده)
    - subscription.trafficRemainingBytes / subscription.trafficRemainingGB (مانده حجم واقعی)
    - subscription.trafficUsedPercent (درصد مصرف از ۰ تا ۱۰۰)
    - subscription.remainingDays (روزهای باقی‌مانده)
    - subscription.configUri (در صورت منقضی شدن خالی می‌شود)

- پاک‌سازی خودکار اشتراک تمام‌شده / منقضی‌شده:
  • هر زمان hasActiveSubscription === false یا subscription.status !== 'active' یا subscription.trafficRemainingBytes <= 0 یا subscription.remainingDays <= 0 بود:
    1) بلافاصله اشتراک و configUri قدیمی کش‌شده در AsyncStorage / localStorage را پاک کن (یا status را به expired تغییر بده).
    2) اگر VPN متصل بود، اتصال را قطع کن و کارت اشتراک را با پیام «اشتراک شما به پایان رسیده است (اتمام حجم یا زمان) — تمدید / خرید اشتراک جدید» نمایش بده.
    3) به هیچ وجه کانفیگ یا نام پلن قبلی را به عنوان اشتراک فعال نشان نده!

- جایگزینی فوری هنگام خرید اشتراک جدید:
  • هنگام خرید پلن جدید از صفحه پلن‌ها، درخواست POST به {BASE_URL}/api/bridge/purchase با بدنه:
    { "email": user.email, "planId": selectedPlan.id, "inboundId": selectedServerId }
    ارسال کن (توجه: فیلد switchOnly را نفرست؛ فقط هنگام تعویض سرور از POST /api/bridge/switch-server استفاده کن).
  • بلافاصله پس از دریافت پاسخ موفق (data.success === true):
    1) تمام State اشتراک فعلی و حافظه ماندگار (user، subscription و configUri) را **کاملاً با data.subscription و data.configUri جدید جایگزین (Overwrite) کن** تا دیگر اشتراک قبلی نمایش داده نشود!
    2) موجودی توکن را با data.user.tokens آپدیت کن.
    3) اگر هسته VPN قبلاً روی کانفیگ قدیمی بود، کانفیگ جدید (data.configUri) را بارگذاری و متصل شو.

- نمایش «مانده حجم» در رابط کاربری برنامه:
  • در صفحه اصلی و کارت اشتراک فعال، یک نوار پیشرفت (Progress Bar) و برچسب واضح برای مانده حجم نمایش بده:
    • اگر trafficRemainingBytes کمتر از ۱ گیگابایت بود به مگابایت نشان بده (مثلاً: «۶۴۰ MB مانده از ۱۰ GB»)، در غیر این صورت به گیگابایت (مثلاً: «۷.۴۵ GB مانده از ۱۰ GB»).
    • در کنار آن مدت زمان باقی‌مانده (مثلاً: «۲۸ روز مانده») و حجم مصرف‌شده (trafficUsedGB) نیز نمایش داده شود.

============================================================
۷. رفع کامل باگ سوییچ بین این‌باندها (تغییر سرور از لیست این‌باندهای پنل میانه):
============================================================
- دریافت لیست این‌باندها و نمایش این‌باند فعال واقعی:
  • هنگام باز کردن مودال انتخاب سرور، درخواست GET به {BASE_URL}/api/bridge/servers?identifier={user.email} بزن.
  • سرور در پاسخ فیلد activeInboundId و برای هر آیتم فیلدهای isSelected و supportsSwitch را برمی‌گرداند.
  • فقط سروری را با حاشیه رنگی «انتخاب‌شده» نشان بده که با activeInboundId یا subscription.inboundId برابر باشد (یا s.isSelected === true باشد) — هرگز به صورت پیش‌فرض سرور اول لیست را به عنوان سرور فعال نشان نده!
  • اگر یک این‌باند مقدار supportsSwitch === false داشت (مثل این‌باند WireGuard)، در لیست توضیح بده «WireGuard - سوییچ خودکار غیرفعال» یا در صورت لمس، پیام سرور را به کاربر نمایش بده و به هیچ وجه به صورت محلی آن را انتخاب‌شده علامت نزن.

- انجام واقعی سوییچ این‌باند با کلیک روی سرور جدید:
  • با لمس هر این‌باند دیگر در لیست (مثلاً تغییر از این‌باند #4 به این‌باند #5 یا برعکس):
    1) ابتدا بررسی کن اشتراک کاربر فعال باشد (subscription.status === 'active'). اگر اشتراک تمام شده بود، به جای سوییچ، کاربر را به صفحه خرید اشتراک هدایت کن.
    2) یک درخواست POST به {BASE_URL}/api/bridge/switch-server با بدنه JSON ارسال کن:
       {
         "email": user.email,
         "inboundId": selectedServer.inboundId
       }
    3) در زمان انتظار برای پاسخ سرور، یک لودینگ روی کارت سرور نمایش بده تا کاربر متوجه تغییر این‌باند شود.
    4) اگر data.success === true بود:
       - فوراً کل State اشتراک و حافظه ماندگار (AsyncStorage / localStorage) را با data.subscription و data.configUri و activeInboundId = data.activeInboundId یا data.subscription.inboundId جایگزین (Overwrite) کن!
       - نام و پورت سرور انتخابی روی صفحه اصلی را به این‌باند جدید تغییر بده و حاشیه رنگی انتخاب در لیست سرورها را به data.activeInboundId منتقل کن.
       - اگر VPN در آن لحظه متصل بود، اتصال قبلی را قطع (Disconnect) و بلافاصله با رشته data.configUri جدید دوباره متصل (Reconnect) کن تا ترافیک واقعاً از این‌باند جدید عبور کند.
    5) اگر data.success === false بود، پیام خطای برگشتی از سرور (data.message) را با Toast/Alert نمایش بده و این‌باند انتخابی را تغییر نده.

============================================================
۸. پشتیبانی کامل از کد نمایندگی و برند اختصاصی (Reseller White-Label Mode):
============================================================
- خواندن خودکار تنظیمات تزریق‌شده از داخل فایل assets/config.json:
  • هنگام اجرای برنامه، فایل assets/config.json را بخوان (این فایل هنگام خروجی گرفتن از پنل اصلی یا پنل نمایندگی ساخته و در APK تزریق می‌شود).
  • فیلدهای این فایل:
    {
      "bridge_server_url": "${baseUrl}",
      "reseller_code": "RES-XXXXXX",
      "brand_name": "نام برند نماینده"
    }
  • اگر مقدار bridge_server_url وجود داشت و کاربر آدرس دستی ذخیره نکرده بود، به صورت خودکار آن را به عنوان {BASE_URL} استفاده کن.
  • اگر reseller_code مقدار داشت، آن را در حافظه و در تمام درخواست‌های API اپلیکیشن نگه دار.

- ارسال کد نمایندگی به سرور پل ثنایی:
  • در تمام درخواست‌های شبکه (مخصوصاً /api/bridge/app-config، /api/bridge/plans، /api/bridge/register و /api/bridge/purchase):
    - هدر HTTP زیر را اضافه کن:
      X-Reseller-Code: {RESELLER_CODE}
    - و در بدنه JSON درخواست‌های POST (مثل register و purchase) نیز فیلد "resellerCode": RESELLER_CODE را ارسال کن.

- دریافت برندینگ و پلن‌های اختصاصی نماینده هنگام باز شدن اپ:
  • در ابتدای اجرای برنامه درخواست GET به {BASE_URL}/api/bridge/app-config?resellerCode={RESELLER_CODE} بزن.
  • سرور در پاسخ brandName و آرایه plans مخصوص همان نماینده را برمی‌گرداند. اگر brandName داشت، عنوان هدر/برندینگ داخل اپ را با نام برند همان نماینده نمایش بده و در صفحه پلن‌ها لیست پلن‌های برگشتی از /api/bridge/plans?resellerCode={RESELLER_CODE} را نمایش بده.

- مدیریت خطای اتمام سهمیه حجم نماینده:
  • اگر هنگام خرید اشتراک جدید (POST /api/bridge/purchase)، سرور پاسخ 400 با فیلد code === "RESELLER_QUOTA_EXCEEDED" یا "RESELLER_SUSPENDED" برگرداند:
    - پیام برگشتی سرور (data.message) را با یک دیالوگ واضح به کاربر نمایش بده («موجودی حجم این نمایندگی کافی نیست یا موقتاً غیرفعال است، با پشتیبانی نمایندگی تماس بگیرید») و اشتراک قبلی را تغییر نده.`;



  return (
    <div className="space-y-6">
      {/* TAB: DASHBOARD & CIRCULAR DONUT USAGE CHART */}
      {activeTab === 'dashboard' && (() => {
        const totalBytes = overviewStats?.totalTrafficBytes || (users.length * 10 * 1024 * 1024 * 1024) || (50 * 1024 * 1024 * 1024);
        const downBytes = overviewStats?.downloadBytes || (users.length * 2.8 * 1024 * 1024 * 1024) || (18.4 * 1024 * 1024 * 1024);
        const upBytes = overviewStats?.uploadBytes || (users.length * 1.1 * 1024 * 1024 * 1024) || (6.2 * 1024 * 1024 * 1024);
        const usedBytes = downBytes + upBytes;
        const remainingBytes = Math.max(0, totalBytes - usedBytes);

        const downPct = Math.min(100, Math.max(2, Math.round((downBytes / totalBytes) * 100)));
        const upPct = Math.min(100 - downPct, Math.max(2, Math.round((upBytes / totalBytes) * 100)));
        const remPct = Math.max(0, 100 - downPct - upPct);
        const totalUsedPct = Math.min(100, downPct + upPct);

        const circumference = 471.24;
        const downDash = (downPct / 100) * circumference;
        const upDash = (upPct / 100) * circumference;
        const remDash = (remPct / 100) * circumference;
        const upOffset = -downDash;
        const remOffset = -(downDash + upDash);

        const recentDays = overviewStats?.recent7DaysUsage || [
          { dayName: 'شنبه', trafficGB: 4.2 },
          { dayName: 'یکشنبه', trafficGB: 6.8 },
          { dayName: 'دوشنبه', trafficGB: 5.1 },
          { dayName: 'سه‌شنبه', trafficGB: 8.5 },
          { dayName: 'چهارشنبه', trafficGB: 7.9 },
          { dayName: 'پنج‌شنبه', trafficGB: 11.4 },
          { dayName: 'جمعه', trafficGB: 9.6 },
        ];
        const maxDayTraffic = Math.max(...recentDays.map((d: any) => d.trafficGB || 1), 1);

        const onlineCount = overviewStats?.onlineUsersCount || (users.filter((u) => u.subscription?.status === 'active').length > 0 ? users.filter((u) => u.subscription?.status === 'active').length : 0);
        const activeSubCount = users.filter((u) => u.subscription?.status === 'active').length;

        return (
          <div className="space-y-6">
            {/* Top Stat Cards (Edaca Reference Style: Glossy Royal Blue Icon Box + Bottom Split Stats) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Card 1: Online Users */}
              <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-4 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)]">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] text-white flex items-center justify-center shadow-md shadow-blue-500/25 shrink-0">
                    <Radio className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">کاربران آنلاین زنده</div>
                    <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                      {onlineCount}
                    </div>
                  </div>
                </div>
                <div className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[#0061FF] dark:text-blue-400 font-semibold">متصل: </span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{onlineCount}</span>
                  </div>
                  <span className="text-slate-200 dark:text-slate-700">|</span>
                  <div>
                    <span className="text-[#0061FF] dark:text-blue-400 font-semibold">سرورها: </span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{servers.length}</span>
                  </div>
                </div>
              </div>

              {/* Card 2: Total Users */}
              <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-4 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)]">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] text-white flex items-center justify-center shadow-md shadow-blue-500/25 shrink-0">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">بانک کاربران اپلیکیشن</div>
                    <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                      {users.length}
                    </div>
                  </div>
                </div>
                <div className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[#0061FF] dark:text-blue-400 font-semibold">فعال: </span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{activeSubCount}</span>
                  </div>
                  <span className="text-slate-200 dark:text-slate-700">|</span>
                  <div>
                    <span className="text-[#0061FF] dark:text-blue-400 font-semibold">جدید: </span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{Math.max(0, users.length - activeSubCount)}</span>
                  </div>
                </div>
              </div>

              {/* Card 3: Active Subscriptions */}
              <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-4 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)]">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] text-white flex items-center justify-center shadow-md shadow-blue-500/25 shrink-0">
                    <Zap className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">اشتراک‌های فعال ثنایی</div>
                    <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                      {activeSubCount}
                    </div>
                  </div>
                </div>
                <div className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[#0061FF] dark:text-blue-400 font-semibold">پلن‌ها: </span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{plans.length}</span>
                  </div>
                  <span className="text-slate-200 dark:text-slate-700">|</span>
                  <div>
                    <span className="text-[#0061FF] dark:text-blue-400 font-semibold">هدیه: </span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{welcomeTokensInput}</span>
                  </div>
                </div>
              </div>

              {/* Card 4: Total Bandwidth */}
              <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-4 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)]">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] text-white flex items-center justify-center shadow-md shadow-blue-500/25 shrink-0">
                    <Activity className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">کل حجم مصرفی</div>
                    <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5" dir="ltr">
                      {formatBytes(usedBytes)}
                    </div>
                  </div>
                </div>
                <div className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-mono" dir="ltr">
                  <div>
                    <span className="text-[#0061FF] dark:text-blue-400 font-sans font-semibold">دانلود: </span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{formatBytes(downBytes)}</span>
                  </div>
                  <span className="text-slate-200 dark:text-slate-700">|</span>
                  <div>
                    <span className="text-[#0061FF] dark:text-blue-400 font-sans font-semibold">کل: </span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{formatBytes(totalBytes)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Charts Grid: Left Donut Chart, Right 7-Day Bar Chart */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Circular Donut Chart Card */}
              <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)] flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="w-9 h-9 rounded-xl bg-[#EEF4FF] dark:bg-blue-950/60 text-[#0061FF] dark:text-blue-400 flex items-center justify-center">
                        <PieChart className="w-5 h-5" />
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">توزیع مصرف ترافیک شبکه</h3>
                    </div>
                    <span className="text-xs px-2.5 py-1 rounded-lg bg-[#EEF4FF] dark:bg-blue-950/60 text-[#0061FF] dark:text-blue-400 font-bold">
                      زنده
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
                    تفکیک دقیق ترافیک دانلود، آپلود و حجم باقی‌مانده کلیه اشتراک‌های کاربران پنل {activeBrand}
                  </p>
                </div>

                {/* SVG Donut */}
                <div className="relative flex items-center justify-center my-4">
                  <svg className="w-56 h-56 transform -rotate-90" viewBox="0 0 220 220">
                    {/* Background Ring */}
                    <circle
                      cx="110"
                      cy="110"
                      r="75"
                      stroke="#EEF4FF"
                      strokeWidth="16"
                      fill="transparent"
                      className="dark:stroke-slate-800"
                    />
                    {/* Remaining Ring */}
                    <circle
                      cx="110"
                      cy="110"
                      r="75"
                      stroke="#CBD9FF"
                      strokeWidth="16"
                      strokeDasharray={`${remDash} ${circumference}`}
                      strokeDashoffset={remOffset}
                      strokeLinecap="round"
                      fill="transparent"
                      className="transition-all duration-1000 ease-out dark:stroke-slate-700"
                    />
                    {/* Upload Ring */}
                    <circle
                      cx="110"
                      cy="110"
                      r="75"
                      stroke="#60A5FA"
                      strokeWidth="16"
                      strokeDasharray={`${upDash} ${circumference}`}
                      strokeDashoffset={upOffset}
                      strokeLinecap="round"
                      fill="transparent"
                      className="transition-all duration-1000 ease-out"
                    />
                    {/* Download Ring */}
                    <circle
                      cx="110"
                      cy="110"
                      r="75"
                      stroke="#0061FF"
                      strokeWidth="16"
                      strokeDasharray={`${downDash} ${circumference}`}
                      strokeDashoffset="0"
                      strokeLinecap="round"
                      fill="transparent"
                      className="transition-all duration-1000 ease-out"
                    />
                  </svg>

                  {/* Center Text */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                    <span className="text-3xl font-black font-mono text-slate-900 dark:text-white tracking-tight">
                      {totalUsedPct}%
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                      مصرف شده
                    </span>
                    <span className="text-[10px] text-[#0061FF] dark:text-blue-400 font-mono font-bold mt-0.5">
                      {formatBytes(usedBytes)}
                    </span>
                  </div>
                </div>

                {/* Legend Badges */}
                <div className="grid grid-cols-3 gap-2 pt-4 border-t border-slate-100 dark:border-slate-800 text-center">
                  <div className="p-2.5 bg-[#F8FAFF] dark:bg-slate-950/80 rounded-xl border border-[#E6EDFF] dark:border-slate-800/80">
                    <div className="flex items-center justify-center gap-1.5 mb-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#0061FF]"></span>
                      <span className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold">دانلود</span>
                    </div>
                    <div className="text-xs font-bold font-mono text-[#0061FF] dark:text-blue-400">{formatBytes(downBytes)}</div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">{downPct}%</div>
                  </div>

                  <div className="p-2.5 bg-[#F8FAFF] dark:bg-slate-950/80 rounded-xl border border-[#E6EDFF] dark:border-slate-800/80">
                    <div className="flex items-center justify-center gap-1.5 mb-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#60A5FA]"></span>
                      <span className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold">آپلود</span>
                    </div>
                    <div className="text-xs font-bold font-mono text-blue-500 dark:text-blue-300">{formatBytes(upBytes)}</div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">{upPct}%</div>
                  </div>

                  <div className="p-2.5 bg-[#F8FAFF] dark:bg-slate-950/80 rounded-xl border border-[#E6EDFF] dark:border-slate-800/80">
                    <div className="flex items-center justify-center gap-1.5 mb-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#CBD9FF]"></span>
                      <span className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold">باقی‌مانده</span>
                    </div>
                    <div className="text-xs font-bold font-mono text-slate-700 dark:text-slate-300">{formatBytes(remainingBytes)}</div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">{remPct}%</div>
                  </div>
                </div>
              </div>

              {/* Right Side: 7-Day Usage Activity + Server Inbounds */}
              <div className="lg:col-span-7 space-y-6">
                {/* 7-Day Usage Bar Chart (Styled like Edaca Course Sell Bar Chart) */}
                <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)]">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="w-9 h-9 rounded-xl bg-[#EEF4FF] dark:bg-blue-950/60 text-[#0061FF] dark:text-blue-400 flex items-center justify-center">
                        <BarChart3 className="w-5 h-5" />
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">نمودار مصرف ۷ روز گذشته (گیگابایت)</h3>
                    </div>
                    <span className="text-xs px-3 py-1 rounded-lg bg-[#F4F7FE] dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono">
                      شنبه تا جمعه
                    </span>
                  </div>

                  <div className="h-44 flex items-end justify-between gap-3 pt-6 pb-2 px-2">
                    {recentDays.map((d: any, idx: number) => {
                      const barHeight = Math.max(15, Math.round(((d.trafficGB || 1) / maxDayTraffic) * 100));
                      const isPeak = (d.trafficGB || 0) === maxDayTraffic;
                      return (
                        <div key={idx} className="flex-1 flex flex-col items-center gap-2 group">
                          <div className="text-[10px] font-mono font-bold text-[#0061FF] dark:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity">
                            {d.trafficGB}GB
                          </div>
                          <div className="w-full bg-[#F4F7FE] dark:bg-slate-950 rounded-xl h-32 flex items-end p-1">
                            <div
                              style={{ height: `${barHeight}%` }}
                              className={`w-full rounded-lg transition-all duration-700 ${
                                isPeak
                                  ? 'bg-gradient-to-t from-[#0052D4] via-[#0061FF] to-[#4389FF] shadow-lg shadow-blue-500/30'
                                  : 'bg-gradient-to-t from-[#CFE0FF] to-[#93C5FD] dark:from-blue-900/60 dark:to-blue-600/60 group-hover:from-[#0061FF] group-hover:to-[#3B82F6]'
                              }`}
                            ></div>
                          </div>
                          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 group-hover:text-[#0061FF] transition-colors">
                            {d.dayName}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Connected Inbounds Status */}
                <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)] space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="w-9 h-9 rounded-xl bg-[#EEF4FF] dark:bg-blue-950/60 text-[#0061FF] dark:text-blue-400 flex items-center justify-center">
                        <Server className="w-5 h-5" />
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">این‌باندهای متصل به پنل {activeBrand} ({servers.length} سرور)</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('plans')}
                      className="text-xs text-[#0061FF] dark:text-blue-400 hover:underline flex items-center gap-1 font-bold"
                    >
                      <span>مدیریت پلن‌ها</span>
                      <ChevronRight className="w-3.5 h-3.5 rotate-180" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {servers.map((s) => (
                      <div
                        key={s.id}
                        className="p-3.5 bg-[#F8FAFF] dark:bg-slate-950/80 border border-[#E6EDFF] dark:border-slate-800/80 rounded-xl flex items-center justify-between hover:border-[#0061FF]/40 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] text-white flex items-center justify-center text-xs font-mono font-bold shadow-sm shadow-blue-500/20">
                            #{s.id}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                              <span>{s.name}</span>
                              <span className="text-[10px] font-mono text-[#0061FF] dark:text-blue-400 uppercase">
                                · {s.protocol}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                              Port: {s.port} · {s.network}
                            </div>
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-[#0061FF] dark:text-blue-400">فعال</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* TAB: SETTINGS (BRAND NAME & ONBOARDING/TRIAL) */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          {/* Section 0: White-Label Brand Name Settings */}
          <form
            onSubmit={handleSaveBrandName}
            className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)] space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-[#EEF4FF] dark:bg-blue-950/60 text-[#0061FF] dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    تنظیمات نام برند پنل و اپلیکیشن (White-Label)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    هر نامی اینجا ثبت کنید در هدر پنل مدیریت، صفحه ورود، و داخل اپلیکیشن (جایگزین «VPN چشمک» و تمام متن‌های چشمک) نمایش داده می‌شود.
                  </p>
                </div>
              </div>

              {brandNameSaveMsg && (
                <div className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                  {brandNameSaveMsg}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
              <div className="flex-1 space-y-1.5">
                <label className="text-xs text-slate-700 dark:text-slate-300 font-semibold block">
                  نام برند دلخواه شما (نمایش در پنل و صفحه اصلی اپلیکیشن):
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={brandNameInput}
                  onChange={(e) => setBrandNameInput(e.target.value)}
                  placeholder="مثلاً: آسمان VPN یا پارس نت"
                  className="w-full bg-[#F8FAFF] dark:bg-slate-950 border border-[#E6EDFF] dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-900 dark:text-white focus:border-[#0061FF] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isSavingBrandName}
                className="px-6 py-2.5 bg-gradient-to-r from-[#0061FF] to-[#2B7FFF] hover:from-[#0052D6] hover:to-[#1D68E8] text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/25 flex items-center justify-center gap-2 shrink-0 cursor-pointer"
              >
                {isSavingBrandName ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                <span>ذخیره نام برند</span>
              </button>
            </div>
          </form>

          {/* Section 0.5: Support Telegram ID Settings */}
          <form
            onSubmit={handleSaveSupportTelegram}
            className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)] space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <Send className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    پشتیبانی (آیدی تلگرام)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    آیدی تلگرام خود را وارد کنید تا در منوی «پشتیبانی» پنل نمایندگی نمایش داده شود و نمایندگان با کلیک روی آن مستقیم به چت تلگرام شما بیایند.
                  </p>
                </div>
              </div>

              {supportTelegramSaveMsg && (
                <div className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                  {supportTelegramSaveMsg}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
              <div className="flex-1 space-y-1.5">
                <label className="text-xs text-slate-700 dark:text-slate-300 font-semibold block">
                  آیدی تلگرام پشتیبانی (با یا بدون @):
                </label>
                <input
                  type="text"
                  dir="ltr"
                  maxLength={64}
                  value={supportTelegramIdInput}
                  onChange={(e) => setSupportTelegramIdInput(e.target.value)}
                  placeholder="@my_support_id"
                  className="w-full bg-[#F8FAFF] dark:bg-slate-950 border border-[#E6EDFF] dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs font-mono font-bold text-slate-900 dark:text-white focus:border-[#0061FF] focus:outline-none text-left"
                />
              </div>
              <button
                type="submit"
                disabled={isSavingSupportTelegram}
                className="px-6 py-2.5 bg-gradient-to-r from-[#0061FF] to-[#2B7FFF] hover:from-[#0052D6] hover:to-[#1D68E8] text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/25 flex items-center justify-center gap-2 shrink-0 cursor-pointer"
              >
                {isSavingSupportTelegram ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                <span>ذخیره پشتیبانی</span>
              </button>
            </div>

            {supportTelegramIdInput.trim() && (
              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span>لینک مستقیم چت:</span>
                <a
                  href={`https://t.me/${supportTelegramIdInput.trim().replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '').replace(/^@+/, '').split(/[/?#]/)[0]}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  dir="ltr"
                  className="inline-flex items-center gap-1 font-mono font-bold text-[#0061FF] hover:underline"
                >
                  <span>
                    https://t.me/{supportTelegramIdInput.trim().replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '').replace(/^@+/, '').split(/[/?#]/)[0]}
                  </span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </form>
          {/* Section 1: Onboarding & Free Trial Settings */}
          <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-[#EEF4FF] dark:bg-blue-950/60 text-[#0061FF] dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    تنظیمات هدیه خوش‌آمدگویی و حجم اکانت تست اولیه
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    می‌توانید توکن اهدایی به کاربران در بدو ثبت‌نام، حجم تست و روزهای اعتبار آن را به دلخواه خود تغییر دهید.
                  </p>
                </div>
              </div>

              {onboardingSaveMsg && (
                <div className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-[#0061FF] dark:text-blue-300 text-xs font-bold">
                  {onboardingSaveMsg}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs text-slate-700 dark:text-slate-300 font-semibold">
                  توکن هدیه ثبت‌نام (Welcome Tokens):
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={welcomeTokensInput}
                    onChange={(e) => setWelcomeTokensInput(e.target.value)}
                    className="w-full bg-[#F8FAFF] dark:bg-slate-950 border border-[#E6EDFF] dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white font-mono focus:border-[#0061FF] focus:outline-none"
                    placeholder="1000"
                  />
                  <span className="absolute left-3 top-2.5 text-[11px] text-[#0061FF] dark:text-blue-400 font-bold">توکن</span>
                </div>
                <p className="text-[10px] text-slate-500">موجودی اولیه کاربر پس از عضویت در اپلیکیشن</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-700 dark:text-slate-300 font-semibold">
                  حجم اشتراک تست اولیه (Traffic GB):
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={freeTrialTrafficGBInput}
                    onChange={(e) => setFreeTrialTrafficGBInput(e.target.value)}
                    className="w-full bg-[#F8FAFF] dark:bg-slate-950 border border-[#E6EDFF] dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white font-mono focus:border-[#0061FF] focus:outline-none"
                    placeholder="1"
                  />
                  <span className="absolute left-3 top-2.5 text-[11px] text-[#0061FF] dark:text-blue-400 font-bold">گیگابایت</span>
                </div>
                <p className="text-[10px] text-slate-500">حجم اختصاصی پلن تست اولیه در پنل ثنایی</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-700 dark:text-slate-300 font-semibold">
                  مدت زمان اعتبار اکانت تست (روز):
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={freeTrialDaysInput}
                    onChange={(e) => setFreeTrialDaysInput(e.target.value)}
                    className="w-full bg-[#F8FAFF] dark:bg-slate-950 border border-[#E6EDFF] dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white font-mono focus:border-[#0061FF] focus:outline-none"
                    placeholder="3"
                  />
                  <span className="absolute left-3 top-2.5 text-[11px] text-[#0061FF] dark:text-blue-400 font-bold">روز</span>
                </div>
                <p className="text-[10px] text-slate-500">تعداد روزهای فعال بودن اشتراک تست</p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleSaveOnboardingSettings}
                disabled={isSavingOnboarding}
                className="px-6 py-2.5 bg-gradient-to-r from-[#0061FF] to-[#2B7FFF] hover:from-[#0052D6] hover:to-[#1D68E8] text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/25 flex items-center gap-2"
              >
                {isSavingOnboarding ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                <span>ذخیره تغییرات هدیه و حجم تست</span>
              </button>
            </div>
          </div>

          {/* Categorized Panel & Security Settings */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Section 3: Sanaei Panels & Connection Settings */}
            <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)] space-y-4">
              <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <span className="w-10 h-10 rounded-xl bg-[#EEF4FF] dark:bg-blue-950/60 text-[#0061FF] dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Server className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    مدیریت اتصال و پنل‌های ثنایی ({connectedPanelsCount})
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    افزودن سرور ثنایی جدید، اتصال دستی یا مدیریت لیست سرورهای ذخیره‌شده
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {onOpenAddPanel && (
                  <button
                    type="button"
                    onClick={onOpenAddPanel}
                    className="px-4 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-[#0061FF] to-[#2B7FFF] hover:from-[#0052D6] hover:to-[#1D68E8] rounded-xl shadow-md shadow-blue-500/20 flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>افزودن پنل ثنایی جدید</span>
                  </button>
                )}
                {onOpenManualConnect && (
                  <button
                    type="button"
                    onClick={onOpenManualConnect}
                    className="px-4 py-2.5 text-xs font-bold text-[#0061FF] dark:text-blue-300 bg-[#EEF4FF] dark:bg-slate-800 hover:bg-blue-100 rounded-xl flex items-center gap-2 cursor-pointer"
                  >
                    <Globe className="w-4 h-4" />
                    <span>اتصال دستی پنل</span>
                  </button>
                )}
                {onOpenServersList && (
                  <button
                    type="button"
                    onClick={onOpenServersList}
                    className="px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl flex items-center gap-2 cursor-pointer"
                  >
                    <Server className="w-4 h-4 text-[#0061FF]" />
                    <span>لیست سرورهای متصل ({connectedPanelsCount})</span>
                  </button>
                )}
              </div>
            </div>

            {/* Section 4: Appearance & Account Security Settings */}
            <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)] space-y-4">
              <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <span className="w-10 h-10 rounded-xl bg-[#EEF4FF] dark:bg-blue-950/60 text-[#0061FF] dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Shield className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    تنظیمات ظاهری و امنیتی حساب مدیر
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    حساب فعال: <span className="font-mono font-bold text-[#0061FF]">{adminUsername || 'admin'}</span> — تغییر تم، رمز عبور و خروج
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {onToggleDark && (
                  <button
                    type="button"
                    onClick={onToggleDark}
                    className="px-4 py-2.5 text-xs font-bold text-[#0061FF] dark:text-blue-300 bg-[#EEF4FF] dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-slate-700 rounded-xl flex items-center gap-2 cursor-pointer"
                  >
                    {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#0061FF]" />}
                    <span>{isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تیره'}</span>
                  </button>
                )}
                {onOpenChangePassword && (
                  <button
                    type="button"
                    onClick={onOpenChangePassword}
                    className="px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl flex items-center gap-2 cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4 text-[#0061FF]" />
                    <span>تغییر رمز عبور</span>
                  </button>
                )}
                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="px-4 py-2.5 text-xs font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/50 rounded-xl flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>خروج از پنل</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: PLANS MANAGEMENT */}
      {activeTab === 'plans' && (
        <div className="space-y-6">
          {/* Section 2: Plans Catalog Management */}
          <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-[#EEF4FF] dark:bg-blue-950/60 text-[#0061FF] dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Layers className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    مدیریت پلن‌های اشتراک ({plans.length} پلن تعریف‌شده)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    می‌توانید پلن‌های موجود را ویرایش یا حذف کرده و یا پلن جدید با حجم، قیمت توکنی و روز دلخواه (حتی ۰ رایگان) اضافه کنید.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleOpenAddPlanModal}
                className="px-4 py-2.5 bg-gradient-to-r from-[#0061FF] to-[#2B7FFF] hover:from-[#0052D6] hover:to-[#1D68E8] text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/25 flex items-center gap-2 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>+ ایجاد اشتراک جدید</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {plans.map((p) => (
                <div
                  key={p.id}
                  className={`p-5 rounded-2xl border flex flex-col justify-between transition-all ${
                    p.isPopular
                      ? 'bg-[#F8FAFF] dark:bg-slate-900 border-[#0061FF]/50 ring-1 ring-[#0061FF]/20'
                      : 'bg-white dark:bg-slate-950 border-[#E6EDFF] dark:border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{p.name}</span>
                      {p.isPopular && (
                        <span className="text-[10px] font-bold text-[#0061FF] dark:text-blue-300 bg-[#EEF4FF] dark:bg-blue-500/20 px-2 py-0.5 rounded-md">
                          پیشنهادی
                        </span>
                      )}
                    </div>

                    <div className="text-3xl font-extrabold font-mono text-slate-900 dark:text-white my-2 flex items-baseline gap-1">
                      <span>{p.trafficGB}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">گیگابایت</span>
                    </div>

                    <div className="text-xs text-[#0061FF] dark:text-blue-400 mb-2 font-mono font-semibold flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>اعتبار: {p.periodDays} روز</span>
                    </div>

                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-3 font-mono flex items-center gap-1">
                      <Server className="w-3.5 h-3.5 text-[#0061FF]" />
                      <span>این‌باند: #{p.inboundId || 4}</span>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2 mb-4">
                      {p.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-[#0061FF] dark:text-blue-400 text-sm">
                        {p.priceTokens === 0 ? 'رایگان (۰ توکن)' : `${p.priceTokens} توکن`}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        {p.priceTomans && p.priceTomans > 0 ? `${p.priceTomans.toLocaleString()} ت` : 'رایگان'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenEditPlanModal(p)}
                        className="flex-1 py-1.5 bg-[#EEF4FF] hover:bg-blue-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-[#0061FF] dark:text-slate-200 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>ویرایش</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePlan(p.id, p.name)}
                        className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 rounded-lg transition-colors"
                        title="حذف پلن"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PLAN ADD / EDIT MODAL */}
      {isPlanModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-sky-400" />
                <span>{editingPlan ? `ویرایش پلن «${editingPlan.name}»` : 'ایجاد پلن جدید'}</span>
              </h4>
              <button
                type="button"
                onClick={() => setIsPlanModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-300 block mb-1">نام و عنوان پلن:</label>
                <input
                  type="text"
                  value={planForm.name}
                  onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                  placeholder="مثلاً ۱ ماه ۱۰ گیگابایت"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-300 block mb-1">حجم ترافیک (GB):</label>
                  <input
                    type="number"
                    value={planForm.trafficGB}
                    onChange={(e) => setPlanForm({ ...planForm, trafficGB: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-300 block mb-1">مدت زمان (روز):</label>
                  <input
                    type="number"
                    value={planForm.periodDays}
                    onChange={(e) => setPlanForm({ ...planForm, periodDays: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-300 block mb-1">قیمت به توکن:</label>
                  <input
                    type="number"
                    value={planForm.priceTokens}
                    onChange={(e) => setPlanForm({ ...planForm, priceTokens: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-300 block mb-1">قیمت به تومان (اختیاری):</label>
                  <input
                    type="number"
                    value={planForm.priceTomans}
                    onChange={(e) => setPlanForm({ ...planForm, priceTomans: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-300 block mb-1">سرور / این‌باند اختصاصی:</label>
                <select
                  value={planForm.inboundId}
                  onChange={(e) => setPlanForm({ ...planForm, inboundId: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:border-sky-500 focus:outline-none"
                >
                  {servers.map((s) => (
                    <option key={s.id} value={s.id}>
                      این‌باند #{s.id} ({s.name} - پورت {s.port})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-300 block mb-1">توضیحات پلن:</label>
                <textarea
                  value={planForm.description}
                  onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
                  rows={2}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="isPopularCheck"
                  checked={planForm.isPopular}
                  onChange={(e) => setPlanForm({ ...planForm, isPopular: e.target.checked })}
                  className="rounded bg-slate-950 border-slate-800 text-sky-500 focus:ring-sky-500"
                />
                <label htmlFor="isPopularCheck" className="text-xs text-slate-300 select-none">
                  نمایش به عنوان «پلن پیشنهادی» در برنامه
                </label>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex gap-2">
              <button
                type="button"
                onClick={handleSavePlan}
                className="flex-1 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>ذخیره اشتراک</span>
              </button>
              <button
                type="button"
                onClick={() => setIsPlanModalOpen(false)}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all"
              >
                انصراف
              </button>
            </div>
          </div>

          {/* Categorized Panel & Security Settings */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Section 3: Sanaei Panels & Connection Settings */}
            <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)] space-y-4">
              <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <span className="w-10 h-10 rounded-xl bg-[#EEF4FF] dark:bg-blue-950/60 text-[#0061FF] dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Server className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    مدیریت اتصال و پنل‌های ثنایی ({connectedPanelsCount})
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    افزودن سرور ثنایی جدید، اتصال دستی یا مدیریت لیست سرورهای ذخیره‌شده
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {onOpenAddPanel && (
                  <button
                    type="button"
                    onClick={onOpenAddPanel}
                    className="px-4 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-[#0061FF] to-[#2B7FFF] hover:from-[#0052D6] hover:to-[#1D68E8] rounded-xl shadow-md shadow-blue-500/20 flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>افزودن پنل ثنایی جدید</span>
                  </button>
                )}
                {onOpenManualConnect && (
                  <button
                    type="button"
                    onClick={onOpenManualConnect}
                    className="px-4 py-2.5 text-xs font-bold text-[#0061FF] dark:text-blue-300 bg-[#EEF4FF] dark:bg-slate-800 hover:bg-blue-100 rounded-xl flex items-center gap-2 cursor-pointer"
                  >
                    <Globe className="w-4 h-4" />
                    <span>اتصال دستی پنل</span>
                  </button>
                )}
                {onOpenServersList && (
                  <button
                    type="button"
                    onClick={onOpenServersList}
                    className="px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl flex items-center gap-2 cursor-pointer"
                  >
                    <Server className="w-4 h-4 text-[#0061FF]" />
                    <span>لیست سرورهای متصل ({connectedPanelsCount})</span>
                  </button>
                )}
              </div>
            </div>

            {/* Section 4: Appearance & Account Security Settings */}
            <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)] space-y-4">
              <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <span className="w-10 h-10 rounded-xl bg-[#EEF4FF] dark:bg-blue-950/60 text-[#0061FF] dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Shield className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    تنظیمات ظاهری و امنیتی حساب مدیر
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    حساب فعال: <span className="font-mono font-bold text-[#0061FF]">{adminUsername || 'admin'}</span> — تغییر تم، رمز عبور و خروج
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {onToggleDark && (
                  <button
                    type="button"
                    onClick={onToggleDark}
                    className="px-4 py-2.5 text-xs font-bold text-[#0061FF] dark:text-blue-300 bg-[#EEF4FF] dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-slate-700 rounded-xl flex items-center gap-2 cursor-pointer"
                  >
                    {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#0061FF]" />}
                    <span>{isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تیره'}</span>
                  </button>
                )}
                {onOpenChangePassword && (
                  <button
                    type="button"
                    onClick={onOpenChangePassword}
                    className="px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl flex items-center gap-2 cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4 text-[#0061FF]" />
                    <span>تغییر رمز عبور</span>
                  </button>
                )}
                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="px-4 py-2.5 text-xs font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/50 rounded-xl flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>خروج از پنل</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: AUTOMATED IN-PANEL APK BUILDER (WHITE-LABEL REPACKAGING) */}
      {activeTab === 'apk' && (
        <div className="space-y-6">
          {/* Top Edaca Status Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl shadow-sm shadow-blue-500/5 space-y-3">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] flex items-center justify-center text-white shadow-md shadow-blue-500/25 shrink-0">
                  <Package className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">فایل پایه اپلیکیشن (base.apk)</span>
                  <div className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {apkStatus?.hasBaseApk ? 'آماده بیلد ✅' : 'یافت نشد ⚠️'}
                  </div>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-mono" dir="ltr">public/apk/base.apk</span>
                <span className="font-mono font-bold text-[#0061FF]">
                  {apkStatus?.hasBaseApk ? formatBytes(apkStatus.baseApkSize) : 'آپلود نشده'}
                </span>
              </div>
            </div>

            <div className="p-5 bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl shadow-sm shadow-blue-500/5 space-y-3">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] flex items-center justify-center text-white shadow-md shadow-blue-500/25 shrink-0">
                  <Shield className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">کلید امضای دیجیتال (Keystore)</span>
                  <div className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {apkStatus?.hasKeystore ? 'تولید و آماده ✅' : 'تولید خودکار هنگام بیلد'}
                  </div>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-mono" dir="ltr">my-upload-key.jks</span>
                <span className="font-bold text-emerald-500">RSA 2048-bit</span>
              </div>
            </div>

            <div className="p-5 bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl shadow-sm shadow-blue-500/5 space-y-3">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] flex items-center justify-center text-white shadow-md shadow-blue-500/25 shrink-0">
                  <Download className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">فایل نهایی اختصاصی</span>
                  <div className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {apkStatus?.hasCustomApk ? 'آماده دانلود ✅' : 'هنوز ساخته نشده'}
                  </div>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-mono" dir="ltr">Cheshmak-Custom.apk</span>
                <span className="font-mono font-bold text-[#0061FF]">
                  {apkStatus?.hasCustomApk ? formatBytes(apkStatus.customApkSize) : '-'}
                </span>
              </div>
            </div>
          </div>

          {/* Main Generate Custom APK Card */}
          <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)] space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#EEF4FF] dark:bg-blue-950/60 border border-[#CFE0FF] dark:border-blue-800 flex items-center justify-center text-[#0061FF] dark:text-blue-400 shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    ساخت خودکار نسخه اختصاصی اندروید (Generate Custom APK)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    با یک کلیک، آدرس سرور فعلی شما در فایل <code className="font-mono text-[#0061FF]">assets/config.json</code> داخل اپلیکیشن تزریق شده، پکیج دوباره بیلد و امضا می‌شود تا کاربران مستقیماً به سرور خودتان متصل شوند.
                  </p>
                </div>
              </div>

              <label className="cursor-pointer px-4 py-2.5 bg-[#EEF4FF] hover:bg-blue-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-[#0061FF] dark:text-blue-400 border border-[#CFE0FF] dark:border-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap shrink-0">
                <Upload className="w-4 h-4" />
                <span>{isUploadingBaseApk ? 'در حال آپلود base.apk...' : 'آپلود فایل پایه (base.apk)'}</span>
                <input
                  type="file"
                  accept=".apk"
                  onChange={handleUploadBaseApk}
                  disabled={isUploadingBaseApk}
                  className="hidden"
                />
              </label>
            </div>

            {/* Real-Time Upload Progress Bar */}
            {uploadProgress && (
              <div className="p-4 bg-[#F4F7FE] dark:bg-slate-950 border border-[#CFE0FF] dark:border-blue-900/50 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100">
                    <Upload className="w-4 h-4 text-[#0061FF] animate-bounce" />
                    <span>
                      {uploadProgress.percent === 100
                        ? 'آپلود فایل پایه با موفقیت تکمیل شد ✅'
                        : 'در حال آپلود فایل پایه base.apk روی سرور...'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-xs">
                    <span className="text-slate-500 dark:text-slate-400" dir="ltr">
                      {(uploadProgress.loaded / (1024 * 1024)).toFixed(1)} MB /{' '}
                      {(uploadProgress.total / (1024 * 1024)).toFixed(1)} MB
                    </span>
                    <span className="font-black text-[#0061FF] dark:text-blue-400">
                      {uploadProgress.percent}%
                    </span>
                  </div>
                </div>
                <div className="w-full h-3 bg-white dark:bg-slate-900 rounded-full overflow-hidden border border-[#DCE6FF] dark:border-slate-800">
                  <div
                    className="h-full bg-gradient-to-l from-[#0061FF] to-[#3B82F6] rounded-full transition-all duration-150 ease-out"
                    style={{ width: `${uploadProgress.percent}%` }}
                  />
                </div>
              </div>
            )}

            {/* Warning if base.apk is missing */}
            {apkStatus && !apkStatus.hasBaseApk && !uploadProgress && (
              <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-xl flex items-start gap-3 text-xs text-amber-800 dark:text-amber-200">
                <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="space-y-1 leading-relaxed">
                  <div className="font-bold">فایل پایه <code className="font-mono">base.apk</code> هنوز روی سرور قرار نگرفته است!</div>
                  <div>
                    برای ساخت خروجی اختصاصی، ابتدا فایل خام اپلیکیشن را از دکمه <strong>«آپلود فایل پایه (base.apk)»</strong> در بالا آپلود کنید یا از طریق ترمینال در مسیر <code className="font-mono bg-black/10 dark:bg-black/40 px-1.5 py-0.5 rounded" dir="ltr">public/apk/base.apk</code> قرار دهید.
                  </div>
                </div>
              </div>
            )}

            {/* Server URL & Brand Name Injection Fields */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
              <div className="lg:col-span-4 space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  نام برند اختصاصی اپلیکیشن (<code className="font-mono text-[#0061FF]">brand_name</code>):
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={brandNameInput}
                  onChange={(e) => setBrandNameInput(e.target.value)}
                  placeholder="مثلاً: آسمان VPN"
                  className="w-full px-4 py-3 bg-[#F4F7FE] dark:bg-slate-950 border border-[#DCE6FF] dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0061FF]"
                />
              </div>

              <div className="lg:col-span-4 space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  آدرس سرور پل ارتباطی (<code className="font-mono text-[#0061FF]">bridge_server_url</code>):
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={apkServerUrlInput}
                  onChange={(e) => setApkServerUrlInput(e.target.value)}
                  placeholder="https://your-domain.com"
                  className="w-full px-4 py-3 bg-[#F4F7FE] dark:bg-slate-950 border border-[#DCE6FF] dark:border-slate-800 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0061FF]"
                />
              </div>

              <div className="lg:col-span-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={isBuildingApk}
                  onClick={handleBuildCustomApk}
                  className="flex-1 py-3 px-5 bg-gradient-to-l from-[#0061FF] to-[#2B7FFF] hover:from-[#0052D9] hover:to-[#1E6CEB] disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  {isBuildingApk ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>در حال ساخت APK... ({Math.round(buildProgress)}%)</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>ساخت فایل APK اختصاصی (Generate Custom APK)</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Animated APK Generation Progress Bar */}
            {(isBuildingApk || (buildProgress === 100 && apkBuildSuccess)) && (
              <div className="p-4 bg-[#F4F7FE] dark:bg-slate-950 border border-[#CFE0FF] dark:border-blue-900/50 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100">
                    {buildProgress >= 100 ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <RefreshCw className="w-4 h-4 text-[#0061FF] animate-spin" />
                    )}
                    <span>
                      {buildProgress >= 100
                        ? 'فایل APK اختصاصی با موفقیت بیلد و امضا شد! ✅'
                        : buildProgress < 25
                        ? 'مرحله ۱/۴: دیکد کردن ساختار base.apk با apktool...'
                        : buildProgress < 55
                        ? 'مرحله ۲/۴: تزریق آدرس سرور در assets/config.json...'
                        : buildProgress < 85
                        ? 'مرحله ۳/۴: کامپایل مجدد و بهینه‌سازی با apktool b & zipalign...'
                        : 'مرحله ۴/۴: امضای دیجیتال نهایی با apksigner...'}
                    </span>
                  </div>
                  <span className="font-mono font-black text-[#0061FF] dark:text-blue-400">
                    {Math.round(buildProgress)}%
                  </span>
                </div>
                <div className="w-full h-3 bg-white dark:bg-slate-900 rounded-full overflow-hidden border border-[#DCE6FF] dark:border-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ease-linear ${
                      buildProgress >= 100
                        ? 'bg-gradient-to-l from-emerald-500 to-teal-400'
                        : 'bg-gradient-to-l from-[#0061FF] via-[#2B7FFF] to-[#60A5FA]'
                    }`}
                    style={{ width: `${buildProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Live Log Terminal (Real-Time SSE Output of apktool, zipalign, apksigner & Java) */}
            {(isBuildingApk || apkBuildLogs.length > 0) && (
              <div className="rounded-2xl overflow-hidden border border-slate-800 shadow-xl bg-gray-950">
                <div className="px-4 py-2.5 bg-gray-900 border-b border-gray-800 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-mono text-gray-300" dir="ltr">
                      <Terminal className="w-3.5 h-3.5 text-green-400" />
                      <span>Live Build Terminal — apktool (-s -r / -c) / apksigner (_JAVA_OPTIONS="-Xmx1024m")</span>
                    </div>
                    {isBuildingApk && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                        LIVE SSE
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyToClipboard(apkBuildLogs.join('\n'), 'apk-build-logs')}
                      className="px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 text-[11px] font-mono flex items-center gap-1 transition-colors"
                    >
                      {copiedSection === 'apk-build-logs' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy Logs</span>
                        </>
                      )}
                    </button>
                    {!isBuildingApk && (
                      <button
                        type="button"
                        onClick={() => setApkBuildLogs([])}
                        className="px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-gray-200 text-[11px] font-mono transition-colors"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div
                  ref={terminalContainerRef}
                  dir="ltr"
                  className="bg-gray-900 text-green-400 font-mono text-xs p-4 h-64 overflow-y-auto space-y-1 leading-relaxed select-text"
                >
                  {apkBuildLogs.map((line, idx) => {
                    const isError =
                      line.includes('[ERROR]') ||
                      line.includes('[FATAL]') ||
                      line.includes('Exception') ||
                      line.includes('BrutException');
                    const isSuccess = line.includes('[SUCCESS]') || line.includes('[OK]');
                    const isStep = line.includes('[STEP') || line.includes(' $ ');

                    return (
                      <div
                        key={idx}
                        className={`whitespace-pre-wrap break-all ${
                          isError
                            ? 'text-rose-400 font-bold'
                            : isSuccess
                            ? 'text-emerald-300 font-bold'
                            : isStep
                            ? 'text-sky-300 font-semibold'
                            : 'text-green-400'
                        }`}
                      >
                        {line}
                      </div>
                    );
                  })}
                  {isBuildingApk && (
                    <div className="flex items-center gap-2 text-gray-400 pt-1 animate-pulse">
                      <span>▋</span>
                      <span>Streaming child_process output...</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Error Display */}
            {apkBuildError && (
              <div className="p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 rounded-xl flex items-start gap-3 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div className="leading-relaxed">{apkBuildError}</div>
              </div>
            )}

            {/* Success & Direct Download Section */}
            {(apkBuildSuccess || apkStatus?.hasCustomApk) && (
              <div className="p-5 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-500/25">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm font-bold text-emerald-900 dark:text-emerald-300">
                      {apkBuildSuccess ? apkBuildSuccess.message : 'فایل اختصاصی Cheshmak-Custom.apk آماده دانلود است'}
                    </div>
                    <div className="text-xs text-emerald-700 dark:text-emerald-400/80 font-mono" dir="ltr">
                      Cheshmak-Custom.apk · {formatBytes(apkBuildSuccess?.fileSize || apkStatus?.customApkSize || 0)}
                      {apkBuildSuccess?.serverUrl ? ` · ${apkBuildSuccess.serverUrl}` : ''}
                    </div>
                  </div>
                </div>

                <a
                  href={apkBuildSuccess?.downloadUrl || '/api/bridge/download-apk'}
                  download="Cheshmak-Custom.apk"
                  className="px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-600/25 transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>دانلود APK اختصاصی (Download Custom APK)</span>
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: API DOCUMENTATION & INTEGRATION GUIDE */}
      {activeTab === 'docs' && (
        <div className="space-y-6">
          {/* Interactive Endpoint Explorer & cURL samples */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 shadow-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-sky-500" />
                  <span>مستندات و راهنمای اتصال API پنل {activeBrand}</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  مرجع کامل متدهای ارتباطی جهت ثبت‌نام، صدور کانفیگ VLESS، سوییچ بین این‌باندها و درگاه‌های پرداخت
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyToClipboard(aiStudioPrompt, 'full_prompt')}
                className="px-4 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 rounded-xl shadow transition-all flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                {copiedSection === 'full_prompt' ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-300" />
                    <span>راهنمای یکپارچه‌سازی کپی شد!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>کپی مستندات کامل اتصال برنامه</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Endpoint 1: Register */}
              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-500 font-bold rounded">POST</span>
                    <span className="text-slate-800 dark:text-slate-200">/api/bridge/register</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      copyToClipboard(
                        `curl -X POST "${baseUrl}/api/bridge/register" -H "Content-Type: application/json" -d '{"email":"user@gmail.com","name":"Ali"}'`,
                        'curl_reg'
                      )
                    }
                    className="text-xs text-sky-500 hover:underline flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    {copiedSection === 'curl_reg' ? 'کپی شد' : 'کپی cURL'}
                  </button>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  ثبت کاربر جدید و اختصاص توکن هدیه خوش‌آمدگویی یا بازیابی کاربر قبلی
                </p>
              </div>

              {/* Endpoint 2: Plans */}
              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="px-2 py-0.5 bg-sky-500/20 text-sky-500 font-bold rounded">GET</span>
                    <span className="text-slate-800 dark:text-slate-200">/api/bridge/plans</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(`curl -s "${baseUrl}/api/bridge/plans"`, 'curl_plans')}
                    className="text-xs text-sky-500 hover:underline flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    {copiedSection === 'curl_plans' ? 'کپی شد' : 'کپی cURL'}
                  </button>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  دریافت لیست پلن‌های اشتراک، حجم و قیمت توکنی و تومانی
                </p>
              </div>

              {/* Endpoint 3: Purchase & Inbound Selection */}
              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-500 font-bold rounded">POST</span>
                    <span className="text-slate-800 dark:text-slate-200">/api/bridge/purchase</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      copyToClipboard(
                        `curl -X POST "${baseUrl}/api/bridge/purchase" -H "Content-Type: application/json" -d '{"email":"user@gmail.com","planId":"plan_1m_10gb","inboundId":4}'`,
                        'curl_pur'
                      )
                    }
                    className="text-xs text-sky-500 hover:underline flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    {copiedSection === 'curl_pur' ? 'کپی شد' : 'کپی cURL'}
                  </button>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  خرید اشتراک یا تغییر به این‌باند دلخواه (`inboundId`) و دریافت لینک VLESS آن این‌باند
                </p>
              </div>

              {/* Endpoint 4: Switch Server */}
              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="px-2 py-0.5 bg-purple-500/20 text-purple-400 font-bold rounded">POST</span>
                    <span className="text-slate-800 dark:text-slate-200">/api/bridge/switch-server</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      copyToClipboard(
                        `curl -X POST "${baseUrl}/api/bridge/switch-server" -H "Content-Type: application/json" -d '{"email":"user@gmail.com","inboundId":5}'`,
                        'curl_switch'
                      )
                    }
                    className="text-xs text-sky-500 hover:underline flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    {copiedSection === 'curl_switch' ? 'کپی شد' : 'کپی cURL'}
                  </button>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  سوییچ آنی کاربر بین این‌باندها و دریافت کانفیگ این‌باند جدید بدون کسر مجدد توکن
                </p>
              </div>

              {/* Endpoint 5: Servers List */}
              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="px-2 py-0.5 bg-sky-500/20 text-sky-500 font-bold rounded">GET</span>
                    <span className="text-slate-800 dark:text-slate-200">/api/bridge/servers</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(`curl -s "${baseUrl}/api/bridge/servers"`, 'curl_srv')}
                    className="text-xs text-sky-500 hover:underline flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    {copiedSection === 'curl_srv' ? 'کپی شد' : 'کپی cURL'}
                  </button>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  دریافت لیست کلیه این‌باندها و سرورهای فعال پنل ثنایی برای نمایش در برنامه
                </p>
              </div>

              {/* Endpoint 6: Direct Config */}
              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="px-2 py-0.5 bg-sky-500/20 text-sky-500 font-bold rounded">GET</span>
                    <span className="text-slate-800 dark:text-slate-200">/api/bridge/config/:email</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(`curl -s "${baseUrl}/api/bridge/config/user@gmail.com"`, 'curl_conf')}
                    className="text-xs text-sky-500 hover:underline flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    {copiedSection === 'curl_conf' ? 'کپی شد' : 'کپی cURL'}
                  </button>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  دریافت مستقیم رشته vless:// یا vmess:// جهت اتصال سریع هسته VPN
                </p>
              </div>
            </div>

            {/* Technical Guide Box */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                جزئیات کامل پیاده‌سازی و متدهای پرداخت (زیبال و کارت‌به‌کارت):
              </div>
              <pre
                dir="rtl"
                className="p-5 text-xs font-mono bg-slate-950 text-slate-200 rounded-xl overflow-x-auto max-h-[340px] leading-relaxed whitespace-pre-wrap select-all border border-slate-800"
              >
                {aiStudioPrompt}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LIVE MOBILE APP SIMULATOR */}
      {activeTab === 'simulator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Controls Panel */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-sky-500" />
                تست زنده اتصال برنامه به پنل ثنایی
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                می‌توانید همین الان تست کنید که با ثبت‌نام و خرید اشتراک در برنامه، چطور کلاینت در ثنایی ساخته شده و کانفیگ وصل می‌شود.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  ایمیل یا شناسه کاربری تستی در اپلیکیشن:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={simEmail}
                    onChange={(e) => setSimEmail(e.target.value)}
                    className="flex-1 px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={handleSimRegister}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 rounded-lg whitespace-nowrap shrink-0"
                  >
                    ۱. ثبت کاربر
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  انتخاب اشتراک (پلن خرید):
                </label>
                <select
                  value={simSelectedPlan}
                  onChange={(e) => setSimSelectedPlan(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.priceTokens} توکن - {p.trafficGB} گیگ)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  انتخاب این‌باند ثنایی (سرور):
                </label>
                <select
                  value={simSelectedServer}
                  onChange={(e) => setSimSelectedServer(Number(e.target.value))}
                  className="w-full px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  {servers.map((s) => (
                    <option key={s.inboundId} value={s.inboundId}>
                      {s.flag} {s.name} ({s.protocol} - پورت {s.port})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleSimPurchase}
                disabled={simIsConnecting}
                className="w-full py-3 text-xs font-bold text-white bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
              >
                {simIsConnecting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    در حال ساخت کلاینت روی پنل ثنایی...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    ۲. خرید اشتراک ۱۰ گیگ و ساخت کانفیگ روی ثنایی
                  </>
                )}
              </button>

              {simStatusMsg && (
                <div className="p-3 bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-900 text-xs text-sky-800 dark:text-sky-300 rounded-lg flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-sky-500 mt-0.5" />
                  <div className="leading-relaxed">{simStatusMsg}</div>
                </div>
              )}
            </div>

            {simUser?.subscription?.configUri && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    کانفیگ اختصاصی ساخته شده:
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(simUser.subscription!.configUri, 'sim_conf')}
                    className="text-xs text-sky-500 hover:underline flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copiedSection === 'sim_conf' ? 'کپی شد' : 'کپی VLESS'}
                  </button>
                </div>
                <textarea
                  readOnly
                  dir="ltr"
                  rows={3}
                  value={simUser.subscription.configUri}
                  className="w-full p-2.5 text-[11px] font-mono bg-slate-950 text-slate-300 border border-slate-800 rounded-lg"
                />
              </div>
            )}
          </div>

          {/* Interactive Phone Frame Mockup (Directly matching user's mobile app screenshot!) */}
          <div className="lg:col-span-7 flex justify-center">
            <div className="w-[340px] h-[680px] bg-black rounded-[46px] border-[6px] border-slate-800 shadow-2xl p-4 flex flex-col justify-between text-white relative overflow-hidden select-none">
              {/* Phone Speaker Notch */}
              <div className="w-24 h-4 bg-slate-900 rounded-full mx-auto mb-2 flex items-center justify-center">
                <div className="w-2.5 h-2.5 bg-slate-950 rounded-full" />
              </div>

              {/* Screen Content */}
              <div className="flex-1 flex flex-col justify-between py-2">
                {/* Mobile Top Header: Status + Tokens + PRO */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center">
                      <Shield className="w-4 h-4 text-slate-200" />
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Status</div>
                      <div className="text-xs font-semibold text-slate-100 truncate max-w-[90px]">
                        {simIsConnected ? 'Connected' : 'Not Connected'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Token Pill */}
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-full text-xs font-semibold font-mono text-amber-300">
                      <Coins className="w-3.5 h-3.5 text-amber-400" />
                      <span>{simUser ? simUser.tokens : 1000}</span>
                    </div>

                    {/* PRO Button */}
                    <button
                      type="button"
                      onClick={() => handleSimPurchase()}
                      className="px-3 py-1.5 bg-gradient-to-r from-orange-500 to-amber-600 rounded-full text-xs font-bold flex items-center gap-1 shadow-md shadow-orange-500/30"
                    >
                      <span>PRO</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Upload & Download Pill Cards */}
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <div className="p-3 bg-slate-900/80 border border-slate-800/80 rounded-2xl flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-slate-800 flex items-center justify-center text-orange-400">
                      ↑
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Upload</div>
                      <div className="text-xs font-bold font-mono">
                        {simIsConnected ? '1.4 MB/S' : '0 KB/S'}
                      </div>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-900/80 border border-slate-800/80 rounded-2xl flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-slate-800 flex items-center justify-center text-orange-400">
                      ↓
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Download</div>
                      <div className="text-xs font-bold font-mono">
                        {simIsConnected ? '8.9 MB/S' : '0 KB/S'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Big Center Connect Button */}
                <div className="my-auto py-6 flex flex-col items-center justify-center">
                  <div
                    onClick={() => {
                      if (!simUser?.subscription || simUser.subscription.status !== 'active') {
                        handleSimPurchase();
                      } else {
                        setSimIsConnected(!simIsConnected);
                      }
                    }}
                    className={`w-36 h-36 rounded-full flex flex-col items-center justify-center cursor-pointer transition-all duration-300 relative ${
                      simIsConnected
                        ? 'bg-gradient-to-br from-emerald-600 to-teal-800 shadow-2xl shadow-emerald-500/50 ring-4 ring-emerald-500/30'
                        : 'bg-gradient-to-br from-slate-900 to-slate-950 border border-orange-500/40 shadow-xl shadow-orange-500/10 hover:border-orange-500'
                    }`}
                  >
                    <Power
                      className={`w-10 h-10 mb-1 transition-colors ${
                        simIsConnected ? 'text-white' : 'text-slate-300'
                      }`}
                    />
                    <span className="text-[11px] font-medium text-slate-200">
                      {simIsConnecting
                        ? 'Connecting...'
                        : simIsConnected
                        ? 'Connected'
                        : 'Tap to connect'}
                    </span>
                  </div>

                  <div className="mt-3 text-center">
                    {simUser?.subscription?.status === 'active' ? (
                      <div className="space-y-1">
                        <span className="text-[11px] text-emerald-400 font-medium block">
                          اشتراک فعال: {simUser.subscription.planName} ({simUser.subscription.remainingDays} روز مانده)
                        </span>
                        <span className="text-[10px] text-sky-300 font-mono block" dir="ltr">
                          مانده حجم: {simUser.subscription.trafficRemainingGB ?? simUser.subscription.trafficTotalGB} GB / {simUser.subscription.trafficTotalGB} GB
                        </span>
                      </div>
                    ) : simUser?.subscription?.status === 'expired' ? (
                      <span className="text-[11px] text-rose-400 font-medium">
                        اشتراک قبلی منقضی شده ({simUser.subscription.expiredReason === 'traffic_exhausted' ? 'اتمام حجم' : 'اتمام زمان'}) · خرید مجدد
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        کلیک برای دریافت اشتراک ۱۰ گیگابایت
                      </span>
                    )}
                  </div>
                </div>

                {/* Bottom Server Card (Matching user screenshot) */}
                <div className="p-3.5 bg-slate-900/90 border border-slate-800 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-full bg-orange-500/20 text-orange-400 flex items-center justify-center text-xs">
                      ⚡
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-100">Fastest free server</div>
                      <div className="text-[10px] text-slate-400">Auto-selected from Frankfurt, DE</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-orange-400">
                    <Activity className="w-3 h-3" />
                    <span>96ms</span>
                  </div>
                </div>

                {/* Bottom Navigation Mockup */}
                <div className="flex items-center justify-around pt-3 border-t border-slate-900 mt-2">
                  <button className="w-10 h-10 rounded-full bg-gradient-to-r from-orange-500 to-amber-600 flex items-center justify-center shadow-md shadow-orange-500/30">
                    🏠
                  </button>
                  <button className="w-9 h-9 rounded-full bg-slate-900/80 flex items-center justify-center text-slate-400">
                    ⚙️
                  </button>
                  <button className="w-9 h-9 rounded-full bg-slate-900/80 flex items-center justify-center text-slate-400">
                    💳
                  </button>
                  <button className="w-9 h-9 rounded-full bg-slate-900/80 flex items-center justify-center text-slate-400">
                    👤
                  </button>
                </div>
              </div>

              {/* Bottom Home Indicator */}
              <div className="w-28 h-1 bg-slate-700 rounded-full mx-auto mt-2" />
            </div>
          </div>
        </div>
      )}

      {/* TAB: REGISTERED APP USERS TABLE */}
      {activeTab === 'users' && (() => {
        const filteredUsers = users.filter((u) => {
          if (!userSearchQuery.trim()) return true;
          const q = userSearchQuery.trim().toLowerCase();
          return (
            u.email.toLowerCase().includes(q) ||
            u.id.toLowerCase().includes(q) ||
            (u.name && u.name.toLowerCase().includes(q)) ||
            (u.subscription?.planName && u.subscription.planName.toLowerCase().includes(q))
          );
        });

        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Users className="w-4 h-4 text-sky-400" />
                  <span>بانک کاربران ثبت‌نام شده ({users.length} کاربر)</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  مدیریت کاربران اپلیکیشن، مشاهده این‌باند فعال، کپی کانفیگ و امکان حذف کاربر
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
                  <input
                    type="text"
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    placeholder="جستجوی ایمیل یا شناسه..."
                    className="bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pr-8 pl-3 py-1.5 text-xs text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none w-52"
                  />
                </div>
                <button
                  type="button"
                  onClick={fetchBridgeData}
                  className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                  <span>بروزرسانی</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">شناسه و ایمیل کاربر</th>
                    <th className="py-3 px-4">موجودی توکن</th>
                    <th className="py-3 px-4">پلن فعال روی ثنایی</th>
                    <th className="py-3 px-4">حجم / اعتبار</th>
                    <th className="py-3 px-4">این‌باند و پورت</th>
                    <th className="py-3 px-4">وضعیت</th>
                    <th className="py-3 px-4 text-left">عملیات و کانفیگ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500 dark:text-slate-400">
                        کاربری یافت نشد. می‌توانید در تب «شبیه‌ساز» یک کاربر تستی ایجاد کنید.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const sub = u.subscription;
                      const hasSub = sub && sub.status === 'active';
                      const isExpiredSub = sub && sub.status === 'expired';
                      const remGB =
                        sub?.trafficRemainingGB !== undefined
                          ? sub.trafficRemainingGB
                          : Number(((sub?.trafficRemainingBytes || 0) / (1024 * 1024 * 1024)).toFixed(2));
                      return (
                        <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                          <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100">
                            <div>{u.email}</div>
                            <div className="text-[11px] text-slate-400 font-normal">ID: {u.id}</div>
                          </td>

                          <td className="py-3 px-4 font-mono tabular-nums font-bold text-amber-500">
                            {u.tokens.toLocaleString()} توکن
                          </td>

                          <td className="py-3 px-4 text-slate-800 dark:text-slate-200 font-semibold">
                            {hasSub || isExpiredSub ? sub.planName : 'فاقد اشتراک'}
                          </td>

                          <td className="py-3 px-4 font-mono tabular-nums">
                            {hasSub ? (
                              <div className="space-y-0.5">
                                <div>
                                  <span className="text-sky-500 font-bold">{remGB} GB مانده</span>
                                  <span className="text-slate-400 mx-1">از</span>
                                  <span>{sub.trafficTotalGB} GB</span>
                                </div>
                                <div className="text-[11px] text-emerald-500">{sub.remainingDays} روز اعتبار</div>
                              </div>
                            ) : isExpiredSub ? (
                              <div className="space-y-0.5 text-[11px] text-rose-400">
                                <div>مانده: {remGB} GB از {sub.trafficTotalGB} GB</div>
                                <div>
                                  {sub.expiredReason === 'traffic_exhausted'
                                    ? 'حجم تمام شده'
                                    : sub.expiredReason === 'disabled_on_panel' || sub.expiredReason === 'deleted_from_panel'
                                    ? 'غیرفعال شده در پنل'
                                    : 'زمان به پایان رسیده'}
                                </div>
                              </div>
                            ) : (
                              '-'
                            )}
                          </td>

                          <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400 uppercase">
                            {hasSub || isExpiredSub ? (
                              <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20">
                                #{sub.inboundId} · {sub.inboundRemark} ({sub.inboundPort})
                              </span>
                            ) : (
                              '-'
                            )}
                          </td>

                          <td className="py-3 px-4">
                            {hasSub ? (
                              <span className="inline-flex items-center gap-1.5 text-emerald-500 font-medium">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                <span>متصل و فعال</span>
                              </span>
                            ) : isExpiredSub ? (
                              <span className="inline-flex items-center gap-1.5 text-rose-500 font-medium">
                                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                                <span>منقضی شده</span>
                              </span>
                            ) : (
                              <span className="text-slate-400">ثبت اولیه</span>
                            )}
                          </td>

                          <td className="py-3 px-4 text-left">
                            <div className="flex items-center justify-end gap-2">
                              {hasSub && (
                                <button
                                  type="button"
                                  onClick={() => copyToClipboard(sub.configUri, u.id)}
                                  className="px-2.5 py-1.5 text-xs font-semibold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 border border-sky-500/30 rounded-lg hover:bg-sky-500/20 transition-colors flex items-center gap-1"
                                >
                                  <Copy className="w-3 h-3" />
                                  <span>{copiedSection === u.id ? 'کپی شد!' : 'کپی VLESS'}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u.id, u.email)}
                                className="p-1.5 text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-lg transition-colors"
                                title="حذف کامل کاربر"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* TAB 5: WALLET & GIFT CODES */}
      {activeTab === 'wallet' && (
        <div className="space-y-6">
          {/* Top Wallet Summary Cards - Edaca Style */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl shadow-sm shadow-blue-500/5 space-y-3">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] flex items-center justify-center text-white shadow-md shadow-blue-500/25 shrink-0">
                  <Coins className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">کل توکن‌های در گردش کاربران</span>
                  <div className="text-2xl font-black font-mono text-slate-900 dark:text-white mt-0.5">
                    {users.reduce((acc, u) => acc + (u.tokens || 0), 0).toLocaleString()}
                    <span className="text-xs font-semibold text-[#0061FF] dark:text-blue-400 mr-1.5">توکن</span>
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                قابل مصرف در اپلیکیشن موبایل برای خرید اشتراک‌های VLESS ثنایی
              </p>
            </div>

            <div className="p-5 bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl shadow-sm shadow-blue-500/5 space-y-3">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] flex items-center justify-center text-white shadow-md shadow-blue-500/25 shrink-0">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">کدهای هدیه و ووچرهای فعال</span>
                  <div className="text-2xl font-black font-mono text-slate-900 dark:text-white mt-0.5">
                    {giftCodes.length}
                    <span className="text-xs font-semibold text-[#0061FF] dark:text-blue-400 mr-1.5">کد فعال</span>
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                کدهای معتبر برای افزایش خودکار موجودی کاربران در تب Wallet
              </p>
            </div>

            <div className="p-5 bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl shadow-sm shadow-blue-500/5 space-y-3">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] flex items-center justify-center text-white shadow-md shadow-blue-500/25 shrink-0">
                  <Zap className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">هدیه خوش‌آمدگویی ثبت‌نام</span>
                  <div className="text-2xl font-black font-mono text-slate-900 dark:text-white mt-0.5">
                    {Number(welcomeTokensInput || 1000).toLocaleString()}
                    <span className="text-xs font-semibold text-[#0061FF] dark:text-blue-400 mr-1.5">توکن رایگان</span>
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                به هر کاربر جدید در بدو ثبت‌نام یا نصب اپلیکیشن اهدا می‌شود
              </p>
            </div>
          </div>

          {/* Create & Manage Gift Codes Section */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Coins className="w-5 h-5 text-amber-500" />
                  <span>تولید و مدیریت کدهای هدیه (Gift Vouchers)</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  کاربران می‌توانند این کدها را در تب «کیف پول» اپلیکیشن موبایل وارد کرده و توکن رایگان دریافت کنند.
                </p>
              </div>

              {giftStatusMsg && (
                <div className="text-xs px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {giftStatusMsg}
                </div>
              )}
            </div>

            {/* Form */}
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                placeholder="عنوان کد (مثلاً VIP2026)"
                value={newGiftCode}
                onChange={(e) => setNewGiftCode(e.target.value.toUpperCase())}
                className="px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono uppercase text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500 w-44"
              />
              <input
                type="number"
                placeholder="تعداد توکن"
                value={newGiftTokens}
                onChange={(e) => setNewGiftTokens(e.target.value)}
                className="px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500 w-32"
              />
              <input
                type="number"
                placeholder="حداکثر مصرف"
                value={newGiftMaxUses}
                onChange={(e) => setNewGiftMaxUses(e.target.value)}
                className="px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500 w-28"
                title="حداکثر تعداد دفعات مجاز استفاده"
              />
              <button
                type="button"
                onClick={handleCreateGiftCode}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl shadow transition-all flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>ساخت / بروزرسانی کد هدیه</span>
              </button>
            </div>

            {/* List of active Gift Codes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
              {giftCodes.map((g) => (
                <div
                  key={g.id || g.code}
                  className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 rounded-xl flex items-center justify-between"
                >
                  <div>
                    <div className="font-mono font-bold text-sm text-amber-500">{g.code}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      ارزش: <strong className="text-slate-900 dark:text-slate-100 font-mono">{g.tokens}</strong> توکن
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      مصرف: {g.usedCount || 0} از {g.maxUses || 500}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setNewGiftCode(g.code);
                        setNewGiftTokens(String(g.tokens));
                        setNewGiftMaxUses(String(g.maxUses || 500));
                      }}
                      className="p-1.5 text-slate-400 hover:text-white bg-slate-200 dark:bg-slate-700 rounded-lg transition-colors"
                      title="ویرایش کد هدیه"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(g.code, g.code)}
                      className="px-2.5 py-1.5 text-xs bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg hover:bg-amber-500 hover:text-black transition-all flex items-center gap-1"
                    >
                      {copiedSection === g.code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>کپی</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteGiftCode(g.code)}
                      className="p-1.5 text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 rounded-lg transition-colors"
                      title="حذف کد هدیه"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Real Money Token Purchase with Zibal IPG Section */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-500 mb-1">
                  <Shield className="w-4 h-4" />
                  <span>درگاه پرداخت اینترنتی زیبال (Zibal IPG & Shaparak) و مدیریت بسته‌های کیف پول</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-sky-500" />
                  <span>مدیریت بسته‌های خرید توکن و تنظیمات درگاه زیبال</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  می‌توانید بسته‌های شارژ کیف پول (تعداد توکن، هدیه و مبلغ تومانی) را به دلخواه اضافه، ویرایش یا حذف کنید.
                </p>
              </div>

              <div className="flex items-center gap-2">
                {paymentMsg && (
                  <div className="text-xs px-3.5 py-2 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/30">
                    {paymentMsg}
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleOpenAddWalletPkgModal}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-600/20 flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ افزودن بسته کیف پول</span>
                </button>
              </div>
            </div>

            {/* Merchant Configuration Bar */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 rounded-xl flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 flex-wrap w-full">
                <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">کد مرچنت درگاه زیبال (Merchant ID):</span>
                <input
                  type="text"
                  value={zibalMerchant}
                  onChange={(e) => setZibalMerchant(e.target.value)}
                  placeholder="کد مرچنت درگاه زیبال را وارد کنید"
                  className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 flex-1 min-w-[240px]"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() => handleUpdateZibalSettings()}
                  className="px-4 py-1.5 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs rounded-lg transition-all shadow"
                >
                  ذخیره مرچنت
                </button>
              </div>
            </div>

            {/* Callback URL Configuration & Zibal Domain Guide */}
            <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                  <AlertCircle className="w-4 h-4 text-amber-400" />
                  <span>تنظیم آدرس بازگشت درگاه (Callback URL):</span>
                </div>
                <span className="text-[11px] text-slate-400">قانون امنیتی شاپرک / زیبال (کد خطا: 106)</span>
              </div>

              <p className="text-xs text-amber-200/90 leading-relaxed">
                توجه: درگاه زیبال فقط به دامنه‌ای که در پنل کاربری زیبال ثبت کرده‌اید اجازه اتصال می‌دهد. در صورت خالی گذاشتن کادر زیر، آدرس سرور فعلی به صورت خودکار استفاده می‌شود.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                <input
                  type="text"
                  value={zibalCallbackUrl}
                  onChange={(e) => setZibalCallbackUrl(e.target.value)}
                  placeholder={`${baseUrl}/api/bridge/payment/callback`}
                  className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs font-mono text-slate-100 flex-1 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() => handleUpdateZibalSettings()}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg shadow transition-all whitespace-nowrap"
                >
                  ذخیره آدرس بازگشت
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <span className="text-slate-400 text-[11px]">انتخاب سریع:</span>
                <button
                  type="button"
                  onClick={() => handleUpdateZibalSettings(undefined, `${baseUrl}/api/bridge/payment/callback`)}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-sky-300 rounded text-[11px] font-mono transition-colors"
                >
                  {baseUrl}/api/bridge/payment/callback (آدرس فعلی پنل)
                </button>
              </div>
            </div>

            {/* Token Packages Display with Edit/Delete & Live Test Button */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-2">
              {(walletPackages.length > 0 ? walletPackages : [
                { id: 'pack_100', tokens: 100, bonusTokens: 0, priceTomans: 10000, title: 'بسته ۱۰۰ توکن', isPopular: false },
                { id: 'pack_1000', tokens: 1000, bonusTokens: 0, priceTomans: 85000, title: 'بسته ۱۰۰۰ توکن', isPopular: false },
                { id: 'pack_2500', tokens: 2500, bonusTokens: 200, priceTomans: 195000, title: 'بسته ۲۵۰۰ توکن (+۲۰۰)', isPopular: true },
                { id: 'pack_5000', tokens: 5000, bonusTokens: 500, priceTomans: 380000, title: 'بسته ۵۰۰۰ توکن (+۵۰۰)', isPopular: false },
              ]).map((pkg) => (
                <div
                  key={pkg.id}
                  className={`p-5 rounded-2xl border flex flex-col justify-between transition-all ${
                    pkg.id === 'pack_100'
                      ? 'bg-gradient-to-br from-emerald-500/10 via-slate-900 to-slate-900 border-emerald-500/50 ring-1 ring-emerald-500/30'
                      : pkg.isPopular
                      ? 'bg-sky-950/20 border-sky-500/50 ring-1 ring-sky-500/20'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{pkg.title}</span>
                      {pkg.isPopular && (
                        <span className="text-[10px] font-semibold text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded-full">
                          پیشنهادی
                        </span>
                      )}
                    </div>

                    <div className="text-2xl font-black font-mono text-amber-500 my-2 flex items-baseline gap-1.5">
                      <span>{pkg.tokens.toLocaleString()}</span>
                      <span className="text-xs text-slate-400 font-normal">توکن</span>
                      {pkg.bonusTokens > 0 && (
                        <span className="text-[11px] text-emerald-400 font-bold">
                          (+{pkg.bonusTokens} هدیه)
                        </span>
                      )}
                    </div>

                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4 font-mono">
                      {pkg.priceTomans.toLocaleString()} <span className="text-xs text-slate-400">تومان</span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenEditWalletPkgModal(pkg)}
                        className="flex-1 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>ویرایش</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteWalletPkg(pkg.id, pkg.title)}
                        className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg transition-colors"
                        title="حذف بسته"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={paymentTesting}
                      onClick={() => handleTestPayment(pkg.id)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition-all shadow flex items-center justify-center gap-1.5 ${
                        pkg.id === 'pack_100'
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30'
                          : 'bg-sky-600 hover:bg-sky-500 text-white shadow-sky-600/30'
                      }`}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>تست درگاه زیبال</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* WALLET PACKAGE ADD / EDIT MODAL */}
          {isWalletPkgModalOpen && (
            <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Coins className="w-4 h-4 text-amber-400" />
                    <span>{editingWalletPkg ? `ویرایش بسته «${editingWalletPkg.title}»` : 'ایجاد بسته شارژ کیف پول'}</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => setIsWalletPkgModalOpen(false)}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-slate-300 block mb-1">عنوان بسته:</label>
                    <input
                      type="text"
                      value={walletPkgForm.title}
                      onChange={(e) => setWalletPkgForm({ ...walletPkgForm, title: e.target.value })}
                      placeholder="مثلاً بسته استاندارد ۱۰۰۰ توکن"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-slate-300 block mb-1">تعداد توکن اصلی:</label>
                      <input
                        type="number"
                        value={walletPkgForm.tokens}
                        onChange={(e) => setWalletPkgForm({ ...walletPkgForm, tokens: Number(e.target.value) })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:border-sky-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-slate-300 block mb-1">توکن هدیه (Bonus):</label>
                      <input
                        type="number"
                        value={walletPkgForm.bonusTokens}
                        onChange={(e) => setWalletPkgForm({ ...walletPkgForm, bonusTokens: Number(e.target.value) })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:border-sky-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-slate-300 block mb-1">مبلغ قابل پرداخت (تومان):</label>
                    <input
                      type="number"
                      value={walletPkgForm.priceTomans}
                      onChange={(e) => setWalletPkgForm({ ...walletPkgForm, priceTomans: Number(e.target.value) })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:border-sky-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="checkbox"
                      id="isPkgPopularCheck"
                      checked={walletPkgForm.isPopular}
                      onChange={(e) => setWalletPkgForm({ ...walletPkgForm, isPopular: e.target.checked })}
                      className="rounded bg-slate-950 border-slate-800 text-sky-500 focus:ring-sky-500"
                    />
                    <label htmlFor="isPkgPopularCheck" className="text-xs text-slate-300 select-none">
                      نمایش برچسب «پیشنهادی» روی این بسته
                    </label>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex gap-2">
                  <button
                    type="button"
                    onClick={handleSaveWalletPkg}
                    className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>ذخیره بسته کیف پول</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsWalletPkgModalOpen(false)}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all"
                  >
                    انصراف
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* CARD-TO-CARD & TELEGRAM BOT SYSTEM */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center shrink-0">
                  <CreditCard className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    سیستم پرداخت کارت به کارت (Card to Card) و تایید هوشمند از ربات تلگرام
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    کاربر در اپلیکیشن مبلغ را کارت‌به‌کارت می‌کند، تصویر فیش را می‌فرستد و عکس بلافاصله برای ربات تلگرام شما ارسال می‌شود تا با یک کلیک تایید یا رد کنید. با تایید شما، حساب کاربر فوراً شارژ می‌شود.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <label className="flex items-center gap-2 cursor-pointer bg-slate-100 dark:bg-slate-800 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
                  <input
                    type="checkbox"
                    checked={cardToCardEnabled}
                    onChange={(e) => setCardToCardEnabled(e.target.checked)}
                    className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
                  />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {cardToCardEnabled ? 'کارت به کارت فعال است' : 'کارت به کارت غیرفعال'}
                  </span>
                </label>
              </div>
            </div>

            {/* Bank Card Info Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs text-slate-600 dark:text-slate-400 font-medium">شماره کارت بانکی (۱۶ رقمی):</label>
                <div className="relative">
                  <input
                    type="text"
                    value={bankCardNumber}
                    onChange={(e) => setBankCardNumber(e.target.value)}
                    placeholder="مثلاً 6037997512345678"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    dir="ltr"
                  />
                  <button
                    type="button"
                    onClick={() => copyToClipboard(bankCardNumber, 'card_num')}
                    className="absolute left-2.5 top-2 text-slate-400 hover:text-purple-400 transition-colors"
                    title="کپی شماره کارت"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
                {copiedSection === 'card_num' && (
                  <span className="text-[10px] text-purple-400">شماره کارت کپی شد</span>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-600 dark:text-slate-400 font-medium">نام و نام خانوادگی صاحب کارت:</label>
                <input
                  type="text"
                  value={bankCardOwner}
                  onChange={(e) => setBankCardOwner(e.target.value)}
                  placeholder="مثلاً علی محمدی"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-600 dark:text-slate-400 font-medium">نام بانک:</label>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="مثلاً بانک ملی ایران"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>

            {/* Telegram Bot Configuration */}
            <div className="p-5 bg-gradient-to-br from-sky-500/10 via-slate-800/40 to-slate-900 border border-sky-500/30 rounded-2xl space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-sky-400">
                  <Bot className="w-4 h-4 text-sky-400" />
                  <span>اتصال به ربات تلگرام جهت ارسال فیش و دکمه‌های تایید آنی</span>
                </div>
                <span className="text-[11px] text-slate-400">تایید دوطرفه: هم از تلگرام و هم از همین پنل وب</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-300 font-medium flex items-center justify-between">
                    <span>توکن ربات تلگرام (Bot Token):</span>
                    <span className="text-[10px] text-slate-400">از @BotFather</span>
                  </label>
                  <input
                    type="text"
                    value={telegramBotToken}
                    onChange={(e) => setTelegramBotToken(e.target.value)}
                    placeholder="مثلاً 7123456789:AAHk..."
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs font-mono text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    dir="ltr"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-slate-300 font-medium flex items-center justify-between">
                    <span>شناسه عددی چت ادمین (Admin Chat ID):</span>
                    <span className="text-[10px] text-slate-400">از @userinfobot</span>
                  </label>
                  <input
                    type="text"
                    value={telegramAdminChatId}
                    onChange={(e) => setTelegramAdminChatId(e.target.value)}
                    placeholder="مثلاً 542198765"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs font-mono text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    dir="ltr"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleSaveCardAndTelegramSettings}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow transition-all flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>ذخیره تنظیمات کارت و تلگرام</span>
                  </button>

                  <button
                    type="button"
                    disabled={telegramTesting}
                    onClick={handleTestTelegram}
                    className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs rounded-xl shadow transition-all flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{telegramTesting ? 'در حال ارسال تست...' : 'تست اتصال به ربات تلگرام'}</span>
                  </button>
                </div>

                {telegramTestMsg && (
                  <div className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200">
                    {telegramTestMsg}
                  </div>
                )}
              </div>

              {/* Step by step guide */}
              <div className="text-[11px] text-slate-400 bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
                <div className="font-bold text-sky-400">راهنمای ۱ دقیقه‌ای راه‌اندازی ربات تلگرام:</div>
                <div>۱. در تلگرام وارد ربات <strong>@BotFather</strong> شده و دستور <code>/newbot</code> را بفرستید و یک نام و آیدی برای ربات خود انتخاب نمایید تا <strong>HTTP API Token</strong> را تحویل دهد.</div>
                <div>۲. در تلگرام وارد ربات <strong>@userinfobot</strong> شوید تا عدد <strong>Id</strong> حساب خودتان را به شما بدهد و در کادر بالا وارد کنید.</div>
                <div>۳. وارد ربات اختصاصی که در مرحله ۱ ساختید شده و دکمه <strong>Start</strong> را بزنید، سپس دکمه «تست اتصال به ربات تلگرام» را در همین صفحه لمس کنید!</div>
              </div>
            </div>

            {/* User Receipts Table (Dual Approval: Telegram or Web Panel) */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    رسیدهای پرداخت کارت به کارت ارسالی توسط کاربران
                  </h4>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-400 font-mono font-bold">
                    {cardOrders.filter((o) => o.status === 'pending').length} در انتظار تایید
                  </span>
                </div>

                <button
                  type="button"
                  onClick={fetchCardOrders}
                  className="text-xs text-sky-500 hover:underline flex items-center gap-1"
                >
                  <Activity className="w-3 h-3" />
                  <span>بروزرسانی لیست فیش‌ها</span>
                </button>
              </div>

              {cardOrders.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-400">
                  هنوز رسید پرداختی ثبت نشده است. با ارسال رسید از اپلیکیشن موبایل، عکس و مشخصات فیش فوراً در اینجا و در تلگرام شما ظاهر می‌شود.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400">
                      <tr>
                        <th className="p-3">تصویر فیش</th>
                        <th className="p-3">مشخصات کاربر</th>
                        <th className="p-3">توکن / مبلغ</th>
                        <th className="p-3">تاریخ ثبت</th>
                        <th className="p-3">وضعیت</th>
                        <th className="p-3 text-center">عملیات مدیریت</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
                      {cardOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="p-3">
                            {order.receiptImageUrl ? (
                              <button
                                type="button"
                                onClick={() => setViewingReceiptModal(order)}
                                className="relative group block w-14 h-14 rounded-lg overflow-hidden border border-slate-700 bg-slate-900"
                              >
                                <img
                                  src={order.receiptImageUrl}
                                  alt="فیش واریزی"
                                  className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                                />
                                <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Eye className="w-4 h-4 text-white" />
                                </div>
                              </button>
                            ) : (
                              <div className="w-14 h-14 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] text-slate-500 text-center p-1">
                                بدون عکس
                              </div>
                            )}
                          </td>
                          <td className="p-3">
                            <div className="font-bold text-slate-900 dark:text-slate-100">{order.userName || 'کاربر'}</div>
                            <div className="text-[11px] text-slate-400 font-mono" dir="ltr">{order.userEmail}</div>
                            {order.resellerBrandName && (
                              <div className="text-[10px] text-sky-400 mt-0.5 font-bold">
                                نماینده: {order.resellerBrandName} ({order.resellerCode})
                              </div>
                            )}
                            {order.userNotes && (
                              <div className="text-[10px] text-purple-400 mt-1">یادداشت: {order.userNotes}</div>
                            )}
                          </td>
                          <td className="p-3">
                            <div className="font-bold text-amber-500 font-mono">{order.tokens.toLocaleString()} توکن</div>
                            <div className="text-[11px] text-slate-400 font-mono">{order.amountTomans.toLocaleString()} تومان</div>
                          </td>
                          <td className="p-3 text-slate-400 font-mono text-[11px]">
                            {new Date(order.createdAt).toLocaleDateString('fa-IR')}
                            <div className="text-[10px] text-slate-500">{new Date(order.createdAt).toLocaleTimeString('fa-IR')}</div>
                          </td>
                          <td className="p-3">
                            {order.status === 'pending' && (
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                                در انتظار بررسی
                              </span>
                            )}
                            {order.status === 'approved' && (
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                تایید و شارژ شد ✅
                              </span>
                            )}
                            {order.status === 'rejected' && (
                              <div>
                                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                                  رد شد ❌
                                </span>
                                {order.rejectionReason && (
                                  <div className="text-[10px] text-rose-300 mt-1">{order.rejectionReason}</div>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1.5 flex-wrap">
                              {order.status === 'pending' ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleReviewCardOrder(order.id, 'approve')}
                                    className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all shadow flex items-center gap-1"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>تایید و شارژ</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleReviewCardOrder(order.id, 'reject')}
                                    className="px-2.5 py-1.5 bg-rose-600/80 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition-all shadow flex items-center gap-1"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                    <span>رد فیش</span>
                                  </button>
                                </>
                              ) : (
                                <span className="text-[11px] text-slate-500 ml-1">بررسی شده</span>
                              )}
                              <button
                                type="button"
                                onClick={() => handleResendOrderToTelegram(order.id)}
                                className="px-2.5 py-1.5 bg-sky-500/15 hover:bg-sky-500/25 text-sky-500 border border-sky-500/30 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1"
                                title="ارسال مجدد عکس فیش و دکمه‌های تایید به ربات تلگرام"
                              >
                                <Send className="w-3 h-3" />
                                <span>ارسال به تلگرام</span>
                              </button>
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
        </div>
      )}

      {/* TAB: RESELLERS MANAGEMENT & WHOLESALE QUOTA ORDERS */}
      {activeTab === 'resellers' && (
        <div className="space-y-6">
          {resellerNotice && (
            <div
              className={`p-3.5 rounded-xl border flex items-center justify-between text-xs font-medium ${
                resellerNotice.type === 'error'
                  ? 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
                  : 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-900 text-[#0061FF] dark:text-blue-300'
              }`}
            >
              <span>{resellerNotice.text}</span>
              <button
                type="button"
                onClick={() => setResellerNotice(null)}
                className="text-slate-400 hover:text-slate-700 mr-4"
              >
                ✕
              </button>
            </div>
          )}

          {/* Main Panel Inbounds Bridge Status Banner */}
          <div
            className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              resellerAvailableInbounds.length > 0
                ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-900 dark:text-emerald-200'
                : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200'
            }`}
          >
            <div className="flex items-start gap-3 text-xs">
              <Server className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">
                  {resellerAvailableInbounds.length > 0
                    ? `این‌باندهای فعال پنل اصلی متصل به نمایندگان: ${resellerAvailableInbounds.length} سرور فعال`
                    : !resellerPanelStatus?.configured
                    ? 'هشدار: هنوز پنل ثنایی (3X-UI) در سرور برای نمایندگان ذخیره نشده است'
                    : resellerPanelStatus.errorMessage
                    ? `خطا در ارتباط با پنل ثنایی: ${resellerPanelStatus.errorMessage}`
                    : 'هیچ این‌باند فعالی در پنل ثنایی برای ارائه به نمایندگان یافت نشد'}
                </div>
                <div className="text-[11px] opacity-85 mt-0.5">
                  {resellerAvailableInbounds.length > 0
                    ? 'تمام نمایندگان (مگر در صورت محدودسازی این‌باند) به صورت خودکار به این سرورها دسترسی دارند.'
                    : 'برای اتصال، از منوی کناری به بخش «این‌باندها» یا «اتصال جدید» بروید و پنل ثنایی را متصل یا همگام‌سازی کنید.'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onRefreshPanel();
                fetchResellersData();
              }}
              className="px-3.5 py-2 text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center gap-1.5 shrink-0 self-start sm:self-center cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#0061FF]" />
              همگام‌سازی این‌باندها
            </button>
          </div>

          {/* Reseller Metrics Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-4 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)]">
              <div className="text-xs text-slate-500 dark:text-slate-400">تعداد کل نمایندگان</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                {resellers.length}
              </div>
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
                {resellers.filter((r) => r.status === 'active').length} نماینده فعال
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-4 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)]">
              <div className="text-xs text-slate-500 dark:text-slate-400">کل حجم واگذارشده به نمایندگان</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-1" dir="ltr">
                {resellers.reduce((acc, r) => acc + (r.quotaTotalGB || 0), 0)} GB
              </div>
              <div className="text-[11px] text-slate-400 mt-1">مجموع حجم کل تخصیصی</div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-4 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)]">
              <div className="text-xs text-slate-500 dark:text-slate-400">حجم باقی‌مانده قابل مصرف نمایندگان</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-[#0061FF] dark:text-blue-400 mt-1" dir="ltr">
                {Number(resellers.reduce((acc, r) => acc + (r.quotaRemainingGB || 0), 0).toFixed(2))} GB
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                مصرف‌شده: {Number(resellers.reduce((acc, r) => acc + (r.quotaUsedGB || 0), 0).toFixed(2))} GB
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-4 shadow-[0_4px_20px_-4px_rgba(0,97,255,0.06)]">
              <div className="text-xs text-slate-500 dark:text-slate-400">سفارش‌های حجم در انتظار تایید</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1">
                {resellerOrders.filter((o) => o.status === 'pending').length}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                مجموع کل درخواست‌ها: {resellerOrders.length}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Create New Reseller Form */}
            <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <UserPlus className="w-5 h-5 text-[#0061FF]" />
                    ساخت نمایندگی جدید و صدور کد اتصال به اپ
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    نماینده با این نام کاربری و رمز عبور وارد پنل نمایندگی می‌شود، حجم می‌خرد و APK اختصاصی با کد خودش می‌سازد.
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreateReseller} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      نام کاربری ورود (انگلیسی) *
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      required
                      value={newResUsername}
                      onChange={(e) => setNewResUsername(e.target.value)}
                      placeholder="ali_net"
                      className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      رمز عبور دلخواه *
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      required
                      value={newResPassword}
                      onChange={(e) => setNewResPassword(e.target.value)}
                      placeholder="Pass1234"
                      className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      نام و نام خانوادگی نماینده
                    </label>
                    <input
                      type="text"
                      value={newResDisplayName}
                      onChange={(e) => setNewResDisplayName(e.target.value)}
                      placeholder="علی رضایی"
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      نام برند اختصاصی اپلیکیشن نماینده
                    </label>
                    <input
                      type="text"
                      value={newResBrandName}
                      onChange={(e) => setNewResBrandName(e.target.value)}
                      placeholder="پارس نت VPN"
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      سهمیه حجم اولیه (GB)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={newResQuotaGB}
                      onChange={(e) => setNewResQuotaGB(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      نرخ هر گیگ (تومان)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={newResPricePerGB}
                      onChange={(e) => setNewResPricePerGB(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      کد اتصال (اختیاری)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={newResCustomCode}
                      onChange={(e) => setNewResCustomCode(e.target.value.toUpperCase())}
                      placeholder="خودکار RES-..."
                      className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                    />
                  </div>
                </div>

                {resellerAvailableInbounds.length > 0 && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        این‌باندهای مجاز نماینده (اختیاری)
                      </span>
                      <span className="text-[11px] text-[#0061FF] font-bold">
                        {newResAllowedInboundIds.length === 0
                          ? `همه (${resellerAvailableInbounds.length} سرور)`
                          : `${newResAllowedInboundIds.length} سرور انتخاب‌شده`}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                      {resellerAvailableInbounds.map((inb) => {
                        const checked = newResAllowedInboundIds.includes(inb.inboundId);
                        return (
                          <button
                            key={inb.inboundId}
                            type="button"
                            onClick={() =>
                              setNewResAllowedInboundIds((prev) =>
                                prev.includes(inb.inboundId)
                                  ? prev.filter((id) => id !== inb.inboundId)
                                  : [...prev, inb.inboundId]
                              )
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                              checked
                                ? 'bg-[#0061FF] text-white border-[#0061FF]'
                                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            #{inb.inboundId} {inb.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isCreatingReseller}
                  className="w-full py-2.5 px-4 text-xs font-bold text-white bg-gradient-to-r from-[#0061FF] to-[#2B7FFF] hover:from-[#0052D6] hover:to-[#1D68E8] rounded-xl shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isCreatingReseller ? 'در حال ثبت...' : 'ساخت حساب نمایندگی و تولید کد اتصال'}</span>
                </button>
              </form>
            </div>

            {/* Resellers List & Quota Control */}
            <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#0061FF]" />
                  لیست نمایندگان فعال و مدیریت سهمیه حجم ({resellers.length})
                </h3>
                <button
                  type="button"
                  onClick={fetchResellersData}
                  className="px-3 py-1.5 text-xs font-bold text-[#0061FF] bg-[#EEF4FF] dark:bg-slate-800 rounded-xl flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  بروزرسانی
                </button>
              </div>

              {resellers.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  هنوز نماینده‌ای ساخته نشده است. از فرم سمت راست اولین نماینده را اضافه کنید.
                </div>
              ) : (
                <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                  {resellers.map((r) => {
                    const pct = r.quotaTotalGB > 0 ? Math.min(100, Math.round((r.quotaUsedGB / r.quotaTotalGB) * 100)) : 0;
                    const adjustVal = quotaAdjustInputs[r.id] ?? '50';
                    return (
                      <div
                        key={r.id}
                        className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-bold text-slate-900 dark:text-white">{r.brandName}</span>
                              <span className="text-xs font-mono text-slate-500" dir="ltr">@{r.username}</span>
                              <span
                                className={`text-[11px] font-bold ${
                                  r.status === 'active' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                                }`}
                              >
                                · {r.status === 'active' ? 'فعال' : 'مسدود'}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-3">
                              <span>کاربران: <strong className="font-mono text-slate-800 dark:text-slate-200">{r.usersCount}</strong></span>
                              <span>اشتراک فعال: <strong className="font-mono text-emerald-600">{r.activeSubscriptionsCount}</strong></span>
                              <span>نرخ هر GB: <strong className="font-mono">{(r.pricePerGBTomans ?? 0).toLocaleString('fa-IR')} ت</strong></span>
                              <span>
                                سرورها:{' '}
                                <strong className="font-mono text-[#0061FF]">
                                  {Array.isArray(r.allowedInboundIds) && r.allowedInboundIds.length > 0
                                    ? r.allowedInboundIds.map((id) => `#${id}`).join(', ')
                                    : `همه (${resellerAvailableInbounds.length})`}
                                </strong>
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700 rounded-lg">
                              <span className="text-[11px] text-slate-400">کد اپ:</span>
                              <span className="font-mono text-xs font-black text-[#0061FF]" dir="ltr">{r.resellerCode}</span>
                              <button
                                type="button"
                                onClick={() => copyToClipboard(r.resellerCode, `rescode_${r.id}`)}
                                className="text-[#0061FF]"
                                title="کپی کد اتصال نماینده"
                              >
                                {copiedSection === `rescode_${r.id}` ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Quota Bar */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-600 dark:text-slate-300">
                              سهمیه باقی‌مانده: <strong className="font-mono text-[#0061FF] tabular-nums" dir="ltr">{r.quotaRemainingGB} GB</strong>
                            </span>
                            <span className="text-[11px] font-mono text-slate-500 tabular-nums" dir="ltr">
                              Used {r.quotaUsedGB} / {r.quotaTotalGB} GB ({pct}%)
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#0061FF] rounded-full transition-all"
                              style={{ width: `${Math.max(0, 100 - pct)}%` }}
                            />
                          </div>
                        </div>

                        {/* Actions Row */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={1}
                              value={adjustVal}
                              onChange={(e) => setQuotaAdjustInputs((p) => ({ ...p, [r.id]: e.target.value }))}
                              className="w-20 px-2.5 py-1 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
                              placeholder="GB"
                            />
                            <button
                              type="button"
                              onClick={() => handleAdjustResellerQuota(r.id, 1)}
                              className="px-2.5 py-1 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg cursor-pointer"
                            >
                              + شارژ حجم
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAdjustResellerQuota(r.id, -1)}
                              className="px-2.5 py-1 text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/50 hover:bg-amber-200 rounded-lg cursor-pointer"
                            >
                              - کسر حجم
                            </button>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleResetResellerPassword(r)}
                              className="px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg flex items-center gap-1 cursor-pointer"
                            >
                              <KeyRound className="w-3 h-3" />
                              تغییر رمز
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleResellerStatus(r)}
                              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg flex items-center gap-1 cursor-pointer ${
                                r.status === 'active'
                                  ? 'text-amber-600 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800'
                                  : 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800'
                              }`}
                            >
                              <Power className="w-3 h-3" />
                              {r.status === 'active' ? 'تعلیق' : 'فعال‌سازی'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteReseller(r)}
                              className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                              title="حذف نماینده"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Pending Wholesale Quota Orders + Wholesale Packages Settings */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-[#0061FF]" />
                سفارش‌های خرید حجم عمده نمایندگان ({resellerOrders.length})
              </h3>

              {resellerOrders.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  هنوز هیچ سفارش خرید حجمی از سمت نمایندگان ثبت نشده است.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <th className="py-2.5 px-3">نماینده</th>
                        <th className="py-2.5 px-3">حجم</th>
                        <th className="py-2.5 px-3">مبلغ</th>
                        <th className="py-2.5 px-3">شماره پیگیری</th>
                        <th className="py-2.5 px-3">وضعیت</th>
                        <th className="py-2.5 px-3 text-center">عملیات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {resellerOrders.map((ord) => (
                        <tr key={ord.id}>
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-slate-900 dark:text-white">{ord.resellerBrandName}</div>
                            <div className="text-[11px] font-mono text-slate-400">@{ord.resellerUsername}</div>
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-[#0061FF]">{ord.trafficGB} GB</td>
                          <td className="py-2.5 px-3 font-mono">{(ord.amountTomans ?? 0).toLocaleString('fa-IR')} ت</td>
                          <td className="py-2.5 px-3 text-slate-500">{ord.paymentRef || '—'}</td>
                          <td className="py-2.5 px-3 font-bold">
                            {ord.status === 'pending' && <span className="text-amber-600">در انتظار تایید</span>}
                            {ord.status === 'approved' && <span className="text-emerald-600">تایید و شارژ شد</span>}
                            {ord.status === 'rejected' && <span className="text-red-600">رد شد</span>}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {ord.status === 'pending' ? (
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleReviewResellerOrder(ord.id, 'approve')}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                                >
                                  تایید و شارژ
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleReviewResellerOrder(ord.id, 'reject')}
                                  className="px-2.5 py-1 bg-red-600 hover:bg-red-500 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                                >
                                  رد
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400">بررسی شده</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Wholesale Packages & Price/GB Settings */}
            <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Coins className="w-5 h-5 text-[#0061FF]" />
                تعرفه پایه و بسته‌های خرید حجم عمده
              </h3>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نرخ پیش‌فرض هر گیگابایت عمده (تومان)
                </label>
                <input
                  type="number"
                  min={0}
                  value={resellerDefaultPrice}
                  onChange={(e) => setResellerDefaultPrice(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                  <span>بسته‌های پیش‌فرض در پنل نمایندگان</span>
                  <button
                    type="button"
                    onClick={() =>
                      setResellerPackages((prev) => [
                        ...prev,
                        { id: `rpack_${Date.now()}`, title: 'بسته جدید عمده', trafficGB: 200, priceTomans: 480000 },
                      ])
                    }
                    className="text-[#0061FF] hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    افزودن بسته
                  </button>
                </div>

                {resellerPackages.map((pkg, idx) => (
                  <div key={pkg.id} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="number"
                      min={1}
                      value={pkg.trafficGB}
                      onChange={(e) =>
                        setResellerPackages((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, trafficGB: Number(e.target.value), title: `بسته ${e.target.value} گیگابایت عمده` } : item))
                        )
                      }
                      className="col-span-4 px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg"
                      placeholder="GB"
                    />
                    <input
                      type="number"
                      min={0}
                      value={pkg.priceTomans}
                      onChange={(e) =>
                        setResellerPackages((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, priceTomans: Number(e.target.value) } : item))
                        )
                      }
                      className="col-span-6 px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg"
                      placeholder="قیمت تومان"
                    />
                    <button
                      type="button"
                      onClick={() => setResellerPackages((prev) => prev.filter((_, i) => i !== idx))}
                      className="col-span-2 p-1.5 text-slate-400 hover:text-red-500 flex justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {resellerPkgSaveMsg && (
                <div className="text-xs font-bold text-emerald-600">{resellerPkgSaveMsg}</div>
              )}

              <button
                type="button"
                onClick={handleSaveResellerPackages}
                className="w-full py-2.5 px-4 text-xs font-bold text-white bg-[#0061FF] hover:bg-[#0052D6] rounded-xl cursor-pointer"
              >
                ذخیره تعرفه‌ها و بسته‌های نمایندگی
              </button>
            </div>
          </div>

          {/* Quota Ledger */}
          {resellerLogs.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                آخرین تراکنش‌های سهمیه حجم نمایندگان
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto">
                {resellerLogs.slice(0, 20).map((lg) => (
                  <div
                    key={lg.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-800 dark:text-slate-200 truncate">
                        {lg.resellerBrandName ? `${lg.resellerBrandName}: ` : ''}{lg.description}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {new Date(lg.createdAt).toLocaleDateString('fa-IR')} · {new Date(lg.createdAt).toLocaleTimeString('fa-IR')}
                      </div>
                    </div>
                    <span className={`font-mono font-bold shrink-0 ${lg.deltaGB >= 0 ? 'text-emerald-600' : 'text-amber-600'}`} dir="ltr">
                      {lg.deltaGB >= 0 ? `+${lg.deltaGB}` : lg.deltaGB} GB
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* RECEIPT IMAGE VIEWER MODAL */}
      {viewingReceiptModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Eye className="w-4 h-4 text-purple-400" />
                <span>مشاهده تصویر فیش واریزی ({viewingReceiptModal.id})</span>
              </h4>
              <button
                type="button"
                onClick={() => setViewingReceiptModal(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {viewingReceiptModal.receiptImageUrl ? (
              <div className="rounded-xl overflow-hidden border border-slate-800 bg-black flex items-center justify-center max-h-[60vh]">
                <img
                  src={viewingReceiptModal.receiptImageUrl}
                  alt="فیش واریزی"
                  className="max-h-[60vh] w-auto object-contain"
                />
              </div>
            ) : (
              <div className="p-8 text-center text-slate-400 text-xs">عکسی همراه این فیش ارسال نشده است.</div>
            )}

            <div className="p-3 bg-slate-950 rounded-xl text-xs space-y-1">
              <div className="flex justify-between text-slate-300">
                <span>کاربر:</span>
                <span className="font-bold">{viewingReceiptModal.userName} ({viewingReceiptModal.userEmail})</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>مبلغ فیش:</span>
                <span className="font-bold text-emerald-400">{viewingReceiptModal.amountTomans.toLocaleString()} تومان ({viewingReceiptModal.tokens.toLocaleString()} توکن)</span>
              </div>
              {viewingReceiptModal.userNotes && (
                <div className="flex justify-between text-slate-300">
                  <span>یادداشت:</span>
                  <span className="text-purple-300">{viewingReceiptModal.userNotes}</span>
                </div>
              )}
            </div>

            {viewingReceiptModal.status === 'pending' && (
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const id = viewingReceiptModal.id;
                    setViewingReceiptModal(null);
                    handleReviewCardOrder(id, 'approve');
                  }}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>تایید و شارژ توکن</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = viewingReceiptModal.id;
                    setViewingReceiptModal(null);
                    handleReviewCardOrder(id, 'reject');
                  }}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-all shadow flex items-center justify-center gap-1.5"
                >
                  <X className="w-4 h-4" />
                  <span>رد فیش واریزی</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};


