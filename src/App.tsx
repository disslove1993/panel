import React, { useState, useEffect, useMemo } from 'react';
import {
  Server,
  Plus,
  RefreshCw,
  Search,
  ChevronDown,
  ChevronLeft,
  UserPlus,
  Copy,
  Check,
  Link2,
  Code2,
  RotateCcw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Sun,
  Moon,
  Trash2,
  Edit3,
  ArrowUpDown,
  ShieldCheck,
  HardDrive,
  Users,
  Network,
  Globe,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  Smartphone,
  Sparkles,
  LayoutGrid,
  LogOut,
  KeyRound,
  Menu,
  Settings,
  MessageCircle,
  X,
} from 'lucide-react';
import { SanaeiClient, SanaeiInbound, SanaeiPanelProfile } from './types/sanaei';
import { PanelAuthSession } from './types/bridge';
import {
  buildClientConfigUri,
  createDemoSanaeiProfile,
  formatBytes,
  formatExpiryStatus,
} from './utils/sanaeiHelpers';
import {
  authFetch,
  installAuthenticatedFetchInterceptor,
  setAuthToken,
  setUnauthorizedHandler,
} from './utils/authFetch';
import { PanelConnectionModal } from './components/PanelConnectionModal';
import { AddClientModal } from './components/AddClientModal';
import { ClientConfigModal } from './components/ClientConfigModal';
import { InboundDetailsModal } from './components/InboundDetailsModal';
import { BridgeManagementView, BridgeManagementTab } from './components/BridgeManagementView';
import { SupportTelegramSection } from './components/SupportTelegramSection';
import { LoginView } from './components/LoginView';
import { ResellerPortalView } from './components/ResellerPortalView';

installAuthenticatedFetchInterceptor();

const STORAGE_KEY = 'cheshmak_panel_profiles_v2';
const ACTIVE_ID_KEY = 'cheshmak_panel_active_id_v2';

const EMPTY_PROFILE_PLACEHOLDER: SanaeiPanelProfile = {
  id: 'none',
  name: 'هیچ پنل ثنایی متصل نشده است',
  panelUrl: '—',
  webBasePath: '/',
  username: '—',
  allowInsecure: true,
  mode: 'live',
  hostname: '—',
  lastSyncAt: 0,
  inbounds: [],
  onlineEmails: [],
};

type ActiveSection = 'inbounds' | 'bridge' | 'clients' | 'servers' | 'manual-connect' | 'support';

export default function App() {
  const [authLoading, setAuthLoading] = useState(true);
  const [authStatus, setAuthStatus] = useState<{ needsSetup: boolean; defaultAdminUsername: string; brandName: string }>({
    needsSetup: false,
    defaultAdminUsername: 'admin',
    brandName: 'چشمک',
  });
  const [authSession, setAuthSession] = useState<PanelAuthSession | null>(null);
  const [isMainHamburgerOpen, setIsMainHamburgerOpen] = useState(false);
  const [bridgeTabRequest, setBridgeTabRequest] = useState<{ tab: BridgeManagementTab; nonce: number } | null>(null);
  const [isAdminPassModalOpen, setIsAdminPassModalOpen] = useState(false);
  const [adminCurrPass, setAdminCurrPass] = useState('');
  const [adminNewPass, setAdminNewPass] = useState('');
  const [adminConfirmPass, setAdminConfirmPass] = useState('');
  const [isChangingAdminPass, setIsChangingAdminPass] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(false);
  const [profiles, setProfiles] = useState<SanaeiPanelProfile[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [activeProfileId, setActiveProfileId] = useState<string>(() => {
    try {
      return localStorage.getItem(ACTIVE_ID_KEY) || '';
    } catch {
      return '';
    }
  });

  const [activeSection, setActiveSection] = useState<ActiveSection>('inbounds');

  // Filtering & search states for Inbounds
  const [searchQuery, setSearchQuery] = useState('');
  const [protocolFilter, setProtocolFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'disabled'>('all');
  const [expandedInboundIds, setExpandedInboundIds] = useState<number[]>([1]);

  // Modals state
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<SanaeiPanelProfile | null>(null);
  const [addClientInbound, setAddClientInbound] = useState<SanaeiInbound | null>(null);
  const [selectedClientModal, setSelectedClientModal] = useState<{
    inbound: SanaeiInbound;
    client: SanaeiClient;
  } | null>(null);
  const [inspectInbound, setInspectInbound] = useState<SanaeiInbound | null>(null);

  // Sync & Toast Notification state
  const [isSyncing, setIsSyncing] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Inline Manual Connect form state (for the dedicated 'manual-connect' tab)
  const [inlineName, setInlineName] = useState('');
  const [inlineUrl, setInlineUrl] = useState('');
  const [inlineBasePath, setInlineBasePath] = useState('/');
  const [inlineUser, setInlineUser] = useState('');
  const [inlinePass, setInlinePass] = useState('');
  const [inlineCookie, setInlineCookie] = useState('');
  const [inlineAllowInsecure, setInlineAllowInsecure] = useState(true);
  const [inlineShowPass, setInlineShowPass] = useState(false);
  const [inlineLoading, setInlineLoading] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  // Bootstrap authentication session before unlocking Admin or Reseller UI
  useEffect(() => {
    installAuthenticatedFetchInterceptor();
    setUnauthorizedHandler(() => {
      setAuthToken('');
      setAuthSession(null);
    });
    let mounted = true;
    (async () => {
      try {
        const res = await authFetch('/api/auth/status');
        const data = await res.json();
        if (!mounted) return;
        setAuthStatus({
          needsSetup: Boolean(data?.needsSetup),
          defaultAdminUsername: data?.defaultAdminUsername || 'admin',
          brandName: (data?.brandName || 'چشمک').trim() || 'چشمک',
        });
        if (data?.authenticated && data?.session) {
          const meRes = await authFetch('/api/auth/me');
          const meData = await meRes.json();
          if (!mounted) return;
          if (meData?.authenticated && meData?.session) {
            setAuthToken(meData.session.token || '');
            setAuthSession(meData.session);
          }
        }
      } catch {
        // Ignore network errors on initial check; LoginView will allow retry
      } finally {
        if (mounted) setAuthLoading(false);
      }
    })();
    return () => {
      mounted = false;
      setUnauthorizedHandler(null);
    };
  }, []);

  const syncProfileToServerBridge = async (prof: SanaeiPanelProfile) => {
    if (!prof || prof.mode !== 'live' || !prof.panelUrl || prof.panelUrl === '—') return;
    try {
      await authFetch('/api/bridge/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sanaeiPanelUrl: prof.panelUrl,
          sanaeiWebBasePath: prof.webBasePath || '/',
          sanaeiUsername: prof.username && prof.username !== 'api-token' ? prof.username : '',
          sanaeiPassword: prof.password || '',
          sanaeiApiToken: prof.apiToken || '',
          sanaeiTwoFactorCode: prof.twoFactorCode || '',
          sanaeiSessionCookie: prof.sessionCookie || '',
          sanaeiCachedInbounds: Array.isArray(prof.inbounds) ? prof.inbounds : [],
          allowInsecure: prof.allowInsecure ?? true,
        }),
      });
    } catch {
      // ignore background bridge sync errors
    }
  };

  // Only sync saved Sanaei panel after authenticated as Main Admin
  useEffect(() => {
    if (!authSession || authSession.role !== 'admin') return;
    authFetch('/api/bridge/admin/overview')
      .then((r) => r.json())
      .then((overview) => {
        const s = overview?.settings;
        const hasServerCreds = Boolean(
          s &&
            s.sanaeiPanelUrl &&
            s.sanaeiPanelUrl.trim() &&
            (s.sanaeiUsername || s.sanaeiApiToken || s.sanaeiSessionCookie)
        );

        if (hasServerCreds) {
          const alreadyExists = profiles.some((p) => p.panelUrl === s.sanaeiPanelUrl);
          if (!alreadyExists) {
            authFetch('/api/sanaei/connect', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                panelUrl: s.sanaeiPanelUrl,
                webBasePath: s.sanaeiWebBasePath || '/',
                username: s.sanaeiUsername || '',
                password: s.sanaeiPassword || '',
                apiToken: s.sanaeiApiToken || '',
                twoFactorCode: s.sanaeiTwoFactorCode || '',
                sessionCookie: s.sanaeiSessionCookie || '',
                allowInsecure: s.allowInsecure ?? true,
              }),
            })
              .then((r) => r.json())
              .then((data) => {
                if (data && data.success && Array.isArray(data.inbounds)) {
                  const serverProfile: SanaeiPanelProfile = {
                    id: 'panel-server-saved',
                    name: `پنل ثنایی (${data.hostname || 'سرور اصلی'})`,
                    panelUrl: s.sanaeiPanelUrl,
                    webBasePath: s.sanaeiWebBasePath || '/',
                    username: s.sanaeiUsername || 'api-token',
                    password: s.sanaeiPassword || '',
                    apiToken: s.sanaeiApiToken || '',
                    twoFactorCode: s.sanaeiTwoFactorCode || '',
                    sessionCookie: data.sessionCookie || s.sanaeiSessionCookie || '',
                    allowInsecure: s.allowInsecure ?? true,
                    mode: 'live',
                    hostname: data.hostname || 'localhost',
                    lastSyncAt: Date.now(),
                    inbounds: data.inbounds,
                    onlineEmails: data.onlines || [],
                  };
                  setProfiles((prev) => [serverProfile, ...prev.filter((p) => p.id !== 'panel-server-saved')]);
                  setActiveProfileId('panel-server-saved');
                  if (data.inbounds.length > 0) {
                    setExpandedInboundIds(data.inbounds.map((i: SanaeiInbound) => i.id));
                  }
                }
              })
              .catch(() => {});
          }
        } else {
          // Server bridge store has no Sanaei panel saved yet, but browser localStorage already has a live profile: push it to server!
          const localLive =
            profiles.find((p) => p.id === activeProfileId && p.mode === 'live') ||
            profiles.find((p) => p.mode === 'live');
          if (localLive) {
            syncProfileToServerBridge(localLive);
          }
        }
      })
      .catch(() => {});
  }, [authSession]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
    } catch {
      // ignore quota error
    }
  }, [profiles]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_ID_KEY, activeProfileId);
    } catch {
      // ignore
    }
  }, [activeProfileId]);

  const showNotice = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const activeProfile = useMemo(() => {
    return profiles.find((p) => p.id === activeProfileId) || profiles[0] || EMPTY_PROFILE_PLACEHOLDER;
  }, [profiles, activeProfileId]);

  const handleSaveProfile = (newProf: SanaeiPanelProfile) => {
    setProfiles((prev) => {
      const exists = prev.some((p) => p.id === newProf.id);
      if (exists) {
        return prev.map((p) => (p.id === newProf.id ? newProf : p));
      }
      return [newProf, ...prev];
    });
    setActiveProfileId(newProf.id);
    if (newProf.mode === 'live') {
      syncProfileToServerBridge(newProf);
    }
    if (newProf.inbounds.length > 0) {
      setExpandedInboundIds([newProf.inbounds[0].id]);
    }
    setActiveSection('inbounds');
    showNotice(`پنل «${newProf.name}» با ${newProf.inbounds.length} این‌باند متصل و بارگذاری شد.`);
  };

  const handleDeleteProfile = (id: string) => {
    const next = profiles.filter((p) => p.id !== id);
    setProfiles(next);
    if (next.length > 0) {
      if (activeProfile.id === id) {
        setActiveProfileId(next[0].id);
        if (next[0].mode === 'live') {
          syncProfileToServerBridge(next[0]);
        }
      }
    } else {
      setActiveProfileId('');
      authFetch('/api/bridge/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sanaeiPanelUrl: '',
          sanaeiUsername: '',
          sanaeiPassword: '',
        }),
      }).catch(() => {});
    }
    showNotice('پنل انتخاب‌شده از لیست حذف گردید.');
  };

  const handleRefreshActivePanel = async () => {
    if (profiles.length === 0 || activeProfile.id === 'none') {
      setEditingProfile(null);
      setIsConnectModalOpen(true);
      return;
    }
    if (activeProfile.mode !== 'live') {
      const updated = { ...activeProfile, lastSyncAt: Date.now() };
      setProfiles((prev) => prev.map((p) => (p.id === activeProfile.id ? updated : p)));
      showNotice('اطلاعات این‌باندهای پنل بروزرسانی شد.');
      return;
    }

    setIsSyncing(true);
    try {
      const res = await authFetch('/api/sanaei/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          panelUrl: activeProfile.panelUrl,
          webBasePath: activeProfile.webBasePath,
          username: activeProfile.username === 'api-token' ? '' : activeProfile.username,
          password: activeProfile.password,
          apiToken: activeProfile.apiToken,
          twoFactorCode: activeProfile.twoFactorCode,
          sessionCookie: activeProfile.sessionCookie,
          allowInsecure: activeProfile.allowInsecure,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'خطا در همگام‌سازی با پنل ثنایی.');
      }

      const updated: SanaeiPanelProfile = {
        ...activeProfile,
        sessionCookie: data.sessionCookie || activeProfile.sessionCookie,
        inbounds: data.inbounds || [],
        onlineEmails: data.onlines || [],
        lastSyncAt: Date.now(),
      };
      setProfiles((prev) => prev.map((p) => (p.id === activeProfile.id ? updated : p)));
      showNotice(`همگام‌سازی انجام شد: ${updated.inbounds.length} این‌باند از سرور ثنایی دریافت گردید.`);
    } catch (err: any) {
      showNotice(err?.message || 'خطا در دریافت مجدد این‌باندها', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleInlineManualConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setInlineError(null);

    if (!inlineUrl.trim()) {
      setInlineError('وارد کردن آدرس پنل ثنایی (همراه با پورت) الزامی است.');
      return;
    }
    if (!inlineCookie.trim() && (!inlineUser.trim() || !inlinePass.trim())) {
      setInlineError('نام کاربری و رمز عبور پنل ثنایی را وارد کنید.');
      return;
    }

    setInlineLoading(true);
    try {
      const response = await authFetch('/api/sanaei/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          panelUrl: inlineUrl.trim(),
          webBasePath: inlineBasePath.trim(),
          username: inlineUser.trim(),
          password: inlinePass,
          sessionCookie: inlineCookie.trim(),
          allowInsecure: inlineAllowInsecure,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'اتصال به پنل ثنایی ناموفق بود.');
      }

      const created: SanaeiPanelProfile = {
        id: `panel-${Date.now()}`,
        name: inlineName.trim() || `پنل ثنایی (${data.hostname})`,
        panelUrl: inlineUrl.trim(),
        webBasePath: inlineBasePath.trim(),
        username: inlineUser.trim(),
        password: inlinePass,
        sessionCookie: data.sessionCookie || inlineCookie.trim(),
        allowInsecure: inlineAllowInsecure,
        mode: 'live',
        hostname: data.hostname || 'localhost',
        lastSyncAt: Date.now(),
        inbounds: data.inbounds || [],
        onlineEmails: data.onlines || [],
      };

      handleSaveProfile(created);
      setInlineName('');
      setInlineUrl('');
      setInlineBasePath('');
      setInlineUser('');
      setInlinePass('');
      setInlineCookie('');
    } catch (err: any) {
      setInlineError(err?.message || 'خطا در اتصال به پنل ثنایی');
    } finally {
      setInlineLoading(false);
    }
  };

  const toggleInboundExpand = (id: number) => {
    setExpandedInboundIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleInboundStatus = (inboundId: number) => {
    const updatedInbounds = activeProfile.inbounds.map((inb) =>
      inb.id === inboundId ? { ...inb, enable: !inb.enable } : inb
    );
    setProfiles((prev) =>
      prev.map((p) => (p.id === activeProfile.id ? { ...p, inbounds: updatedInbounds } : p))
    );
    const target = activeProfile.inbounds.find((i) => i.id === inboundId);
    if (target) {
      showNotice(
        `وضعیت این‌باند «${target.remark}» به ${!target.enable ? 'فعال' : 'غیرفعال'} تغییر یافت.`
      );
    }
  };

  const handleResetClientTraffic = async (inbound: SanaeiInbound, client: SanaeiClient) => {
    if (activeProfile.mode === 'live') {
      try {
        const res = await authFetch('/api/sanaei/reset-client-traffic', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            connection: {
              panelUrl: activeProfile.panelUrl,
              webBasePath: activeProfile.webBasePath,
              username: activeProfile.username,
              password: activeProfile.password,
              twoFactorCode: activeProfile.twoFactorCode,
              sessionCookie: activeProfile.sessionCookie,
              allowInsecure: activeProfile.allowInsecure,
            },
            inboundId: inbound.id,
            email: client.email,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'خطا در ریست ترافیک کاربر.');
        }
        setProfiles((prev) =>
          prev.map((p) => (p.id === activeProfile.id ? { ...p, inbounds: data.inbounds } : p))
        );
        showNotice(data.message);
      } catch (err: any) {
        showNotice(err?.message || 'خطا در صفر کردن ترافیک روی پنل ثنایی', 'error');
      }
    } else {
      const updatedInbounds = activeProfile.inbounds.map((inb) =>
        inb.id === inbound.id
          ? {
              ...inb,
              clients: inb.clients.map((c) =>
                c.email === client.email ? { ...c, up: 0, down: 0 } : c
              ),
            }
          : inb
      );
      setProfiles((prev) =>
        prev.map((p) => (p.id === activeProfile.id ? { ...p, inbounds: updatedInbounds } : p))
      );
      showNotice(`ترافیک مصرفی کاربر «${client.email}» صفر شد.`);
    }
  };

  const handleToggleClientEnable = (inboundId: number, email: string) => {
    const updatedInbounds = activeProfile.inbounds.map((inb) =>
      inb.id === inboundId
        ? {
            ...inb,
            clients: inb.clients.map((c) =>
              c.email === email ? { ...c, enable: !c.enable } : c
            ),
          }
        : inb
    );
    setProfiles((prev) =>
      prev.map((p) => (p.id === activeProfile.id ? { ...p, inbounds: updatedInbounds } : p))
    );
  };

  const handleQuickCopyUri = (inbound: SanaeiInbound, client: SanaeiClient) => {
    const uri = buildClientConfigUri(inbound, client, activeProfile.hostname);
    navigator.clipboard.writeText(uri);
    const key = `${inbound.id}-${client.email}`;
    setCopiedId(key);
    setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 2000);
    showNotice(`لینک اتصال کاربر «${client.email}» در کلیپ‌بورد کپی شد.`);
  };

  // Filtered Inbounds
  const filteredInbounds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeProfile.inbounds.filter((inb) => {
      if (protocolFilter !== 'all' && inb.protocol !== protocolFilter) {
        return false;
      }
      if (statusFilter === 'active' && !inb.enable) return false;
      if (statusFilter === 'disabled' && inb.enable) return false;

      if (!q) return true;
      const matchesInbound =
        inb.remark.toLowerCase().includes(q) ||
        String(inb.port).includes(q) ||
        inb.protocol.toLowerCase().includes(q) ||
        inb.network.toLowerCase().includes(q) ||
        inb.security.toLowerCase().includes(q);
      const matchesClient = inb.clients.some(
        (c) => c.email.toLowerCase().includes(q) || c.id.toLowerCase().includes(q)
      );
      return matchesInbound || matchesClient;
    });
  }, [activeProfile.inbounds, searchQuery, protocolFilter, statusFilter]);

  // Aggregate KPI Metrics
  const stats = useMemo(() => {
    const totalInbounds = activeProfile.inbounds.length;
    const activeInbounds = activeProfile.inbounds.filter((i) => i.enable).length;
    let totalClients = 0;
    let enabledClients = 0;
    let totalUp = 0;
    let totalDown = 0;

    for (const inb of activeProfile.inbounds) {
      totalUp += inb.up || 0;
      totalDown += inb.down || 0;
      totalClients += inb.clients.length;
      enabledClients += inb.clients.filter((c) => c.enable).length;
    }

    return {
      totalInbounds,
      activeInbounds,
      totalClients,
      enabledClients,
      totalUp,
      totalDown,
      totalTraffic: totalUp + totalDown,
    };
  }, [activeProfile.inbounds]);

  // Flattened Clients list for the 'clients' section
  const allClientsFlattened = useMemo(() => {
    const list: { inbound: SanaeiInbound; client: SanaeiClient }[] = [];
    const q = searchQuery.trim().toLowerCase();
    for (const inb of activeProfile.inbounds) {
      for (const client of inb.clients) {
        if (
          !q ||
          client.email.toLowerCase().includes(q) ||
          client.id.toLowerCase().includes(q) ||
          inb.remark.toLowerCase().includes(q) ||
          String(inb.port).includes(q)
        ) {
          list.push({ inbound: inb, client });
        }
      }
    }
    return list;
  }, [activeProfile.inbounds, searchQuery]);

  const getInboundEndpointHint = (inb: SanaeiInbound): string => {
    const stream = inb.streamSettings || {};
    if (inb.security === 'reality') {
      const sni = stream.realitySettings?.serverNames?.[0] || '';
      return sni ? `SNI: ${sni}` : 'Reality Vision';
    }
    if (inb.network === 'ws') {
      const path = stream.wsSettings?.path || '/';
      return `WS Path: ${path}`;
    }
    if (inb.network === 'grpc') {
      const svc = stream.grpcSettings?.serviceName || '';
      return svc ? `gRPC: ${svc}` : 'gRPC Stream';
    }
    if (inb.security === 'tls') {
      const sni = stream.tlsSettings?.serverName || '';
      return sni ? `TLS: ${sni}` : 'TLS Secured';
    }
    return `Tag: ${inb.tag}`;
  };

  const handleAuthenticated = (session: PanelAuthSession) => {
    setAuthToken(session.token || '');
    setAuthSession(session);
    setAuthStatus((prev) => ({ ...prev, needsSetup: false }));
  };

  const handleLogout = async () => {
    try {
      await authFetch('/api/auth/logout', { method: 'POST' });
    } catch {}
    setAuthToken('');
    setAuthSession(null);
    try {
      const res = await authFetch('/api/auth/status');
      const data = await res.json();
      setAuthStatus({
        needsSetup: Boolean(data?.needsSetup),
        defaultAdminUsername: data?.defaultAdminUsername || 'admin',
        brandName: (data?.brandName || 'چشمک').trim() || 'چشمک',
      });
    } catch {}
  };

  const handleChangeAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adminNewPass.length < 4) {
      showNotice('رمز عبور جدید باید حداقل ۴ کاراکتر باشد.', 'error');
      return;
    }
    if (adminNewPass !== adminConfirmPass) {
      showNotice('رمز عبور جدید و تکرار آن مطابقت ندارند.', 'error');
      return;
    }
    setIsChangingAdminPass(true);
    try {
      const res = await authFetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: adminCurrPass, newPassword: adminNewPass }),
      });
      const data = await res.json();
      if (data?.success) {
        showNotice(data.message || 'رمز عبور مدیر اصلی با موفقیت تغییر یافت.');
        setIsAdminPassModalOpen(false);
        setAdminCurrPass('');
        setAdminNewPass('');
        setAdminConfirmPass('');
      } else {
        showNotice(data?.message || 'خطا در تغییر رمز عبور', 'error');
      }
    } catch (err: any) {
      showNotice(err?.message || 'خطا در ارتباط با سرور', 'error');
    } finally {
      setIsChangingAdminPass(false);
    }
  };

  const activeBrandName = (authSession?.brandName || authStatus.brandName || 'چشمک').trim() || 'چشمک';

  useEffect(() => {
    document.title = `پنل ${activeBrandName} | مدیریت پیشرفته ثنایی و پل ارتباطی`;
  }, [activeBrandName]);

  const handleBrandNameChange = (newBrand: string) => {
    const clean = (newBrand || '').trim() || 'چشمک';
    setAuthStatus((prev) => ({ ...prev, brandName: clean }));
    setAuthSession((prev) => (prev ? { ...prev, brandName: clean } : prev));
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F4F7FE] dark:bg-slate-950 text-slate-700 dark:text-slate-300 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#0061FF]" />
        <div className="text-xs font-bold">در حال بررسی وضعیت احراز هویت پنل {activeBrandName}...</div>
      </div>
    );
  }

  if (!authSession) {
    return (
      <LoginView
        needsSetup={authStatus.needsSetup}
        defaultAdminUsername={authStatus.defaultAdminUsername}
        brandName={activeBrandName}
        isDark={isDark}
        onToggleDark={() => setIsDark(!isDark)}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  if (authSession.role === 'reseller') {
    return (
      <ResellerPortalView
        session={authSession}
        isDark={isDark}
        onToggleDark={() => setIsDark(!isDark)}
        onLogout={handleLogout}
      />
    );
  }

  const openBridgeTab = (tab: BridgeManagementTab) => {
    setActiveSection('bridge');
    setBridgeTabRequest({ tab, nonce: Date.now() });
    setIsMainHamburgerOpen(false);
  };

  const activeSectionLabel = (() => {
    if (activeSection === 'inbounds') return 'این‌باندها و داشبورد';
    if (activeSection === 'manual-connect') return 'اتصال دستی پنل';
    if (activeSection === 'clients') return 'همه کاربران';
    if (activeSection === 'servers') return 'سرورهای ذخیره شده';
    if (activeSection === 'support') return 'پشتیبانی تلگرام';
    if (activeSection === 'bridge') {
      const t = bridgeTabRequest?.tab || 'dashboard';
      const map: Record<BridgeManagementTab, string> = {
        dashboard: 'آمار و گزارش اپلیکیشن',
        plans: 'مدیریت پلن‌ها',
        users: 'کاربران اپلیکیشن',
        resellers: 'مدیریت نمایندگان',
        wallet: 'کیف پول و پرداخت',
        docs: 'مستندات API',
        apk: 'ساخت APK اختصاصی',
        simulator: 'شبیه‌ساز اپلیکیشن',
        settings: 'تنظیمات پنل و برند',
      };
      return map[t] || 'مدیریت اپلیکیشن';
    }
    return 'داشبورد';
  })();

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-[#F4F7FE] via-[#F6F9FF] to-[#EEF3FC] text-slate-900 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 dark:text-slate-100">
      {/* AAA Glassmorphic Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl border-b border-slate-200/70 dark:border-slate-800/80 shadow-[0_4px_24px_-6px_rgba(15,23,42,0.06)]">
        <div className="w-full flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 py-3">
          {/* Zone 1: Hamburger Button + Brand Title + Active Section Pill */}
          <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => setIsMainHamburgerOpen((prev) => !prev)}
              className="px-3 py-2 text-xs font-bold rounded-xl bg-[#EEF4FF] dark:bg-slate-800 text-[#0061FF] dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-slate-700 border border-[#CFE0FF]/70 dark:border-slate-700 flex items-center gap-2 cursor-pointer transition-all shrink-0"
              aria-expanded={isMainHamburgerOpen}
              aria-label="باز کردن منوی اصلی"
            >
              {isMainHamburgerOpen ? <X className="w-4 h-4 sm:w-5 sm:h-5" /> : <Menu className="w-4 h-4 sm:w-5 sm:h-5" />}
              <span>منو</span>
            </button>
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                setActiveSection('inbounds');
                setIsMainHamburgerOpen(false);
              }}
              className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 flex items-center gap-2.5"
            >
              <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] flex items-center justify-center text-white shadow-md shadow-blue-500/25">
                <Eye className="w-5 h-5" />
              </span>
              <span className="bg-gradient-to-l from-[#0061FF] to-[#2563EB] dark:from-blue-400 dark:to-sky-300 bg-clip-text text-transparent">
                پنل {activeBrandName}
              </span>
            </a>
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100/80 dark:bg-slate-800/80 text-[11px] font-bold text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0061FF]" />
              {activeSectionLabel}
            </span>
          </div>

          {/* Zone 2: Quick Top Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsDark(!isDark)}
              className="p-2 rounded-xl bg-slate-100/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              title={isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تیره'}
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#0061FF]" />}
            </button>
            <button
              type="button"
              onClick={() => openBridgeTab('settings')}
              className={`px-3 sm:px-3.5 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'bridge' && bridgeTabRequest?.tab === 'settings'
                  ? 'bg-[#0061FF] text-white shadow-md shadow-blue-500/25'
                  : 'bg-[#EEF4FF] dark:bg-slate-800 text-[#0061FF] dark:text-blue-300 hover:bg-blue-100 border border-[#CFE0FF]/70 dark:border-slate-700'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">تنظیمات</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingProfile(null);
                setIsConnectModalOpen(true);
                setIsMainHamburgerOpen(false);
              }}
              className="px-3 sm:px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#0061FF] to-[#2B7FFF] hover:from-[#0052D6] hover:to-[#1D68E8] rounded-xl shadow-md shadow-blue-500/25 transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">اتصال پنل جدید</span>
              <span className="sm:hidden">اتصال</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Side Hamburger Drawer (Outside header so backdrop-blur doesn't trap fixed positioning) */}
      {isMainHamburgerOpen && (
        <div className="fixed inset-0 z-50">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            onClick={() => setIsMainHamburgerOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 w-80 sm:w-[380px] max-w-[90vw] bg-white dark:bg-slate-900 border-l border-[#E6EDFF] dark:border-slate-800 shadow-2xl flex flex-col justify-between overflow-y-auto z-10">
              <div className="p-5 space-y-6">
                {/* Drawer Header */}
                <div className="flex items-center justify-between border-b border-[#E6EDFF] dark:border-slate-800 pb-4">
                  <div className="flex items-center gap-2.5 text-base font-black text-[#0061FF] dark:text-blue-400">
                    <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] flex items-center justify-center text-white">
                      <Eye className="w-4 h-4" />
                    </span>
                    <span>منوی پنل {activeBrandName}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsMainHamburgerOpen(false)}
                    className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                    aria-label="بستن منو"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Clean Vertical Grouped Panel Options */}
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-400 dark:text-slate-500 px-1">مدیریت سرور و کاربران</div>
                    <div className="flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSection('inbounds');
                          setIsMainHamburgerOpen(false);
                        }}
                        className={`w-full px-3.5 py-2.5 text-xs font-bold rounded-xl flex items-center justify-between cursor-pointer transition-all ${
                          activeSection === 'inbounds'
                            ? 'bg-gradient-to-l from-[#0061FF] to-[#2B7FFF] text-white shadow-md shadow-blue-500/20'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-[#EEF4FF] dark:hover:bg-slate-800 hover:text-[#0061FF]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <LayoutGrid className="w-4 h-4 shrink-0" />
                          <span>داشبورد و این‌باندها</span>
                        </span>
                        <span className="text-[11px] font-mono opacity-80">{stats.totalInbounds}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSection('clients');
                          setIsMainHamburgerOpen(false);
                        }}
                        className={`w-full px-3.5 py-2.5 text-xs font-bold rounded-xl flex items-center justify-between cursor-pointer transition-all ${
                          activeSection === 'clients'
                            ? 'bg-gradient-to-l from-[#0061FF] to-[#2B7FFF] text-white shadow-md shadow-blue-500/20'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-[#EEF4FF] dark:hover:bg-slate-800 hover:text-[#0061FF]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Users className="w-4 h-4 shrink-0" />
                          <span>همه کاربران (Clients)</span>
                        </span>
                        <span className="text-[11px] font-mono opacity-80">{stats.totalClients}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSection('servers');
                          setIsMainHamburgerOpen(false);
                        }}
                        className={`w-full px-3.5 py-2.5 text-xs font-bold rounded-xl flex items-center justify-between cursor-pointer transition-all ${
                          activeSection === 'servers'
                            ? 'bg-gradient-to-l from-[#0061FF] to-[#2B7FFF] text-white shadow-md shadow-blue-500/20'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-[#EEF4FF] dark:hover:bg-slate-800 hover:text-[#0061FF]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Server className="w-4 h-4 shrink-0" />
                          <span>سرورهای ذخیره شده</span>
                        </span>
                        <span className="text-[11px] font-mono opacity-80">{profiles.length}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSection('manual-connect');
                          setIsMainHamburgerOpen(false);
                        }}
                        className={`w-full px-3.5 py-2.5 text-xs font-bold rounded-xl flex items-center gap-2.5 cursor-pointer transition-all ${
                          activeSection === 'manual-connect'
                            ? 'bg-gradient-to-l from-[#0061FF] to-[#2B7FFF] text-white shadow-md shadow-blue-500/20'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-[#EEF4FF] dark:hover:bg-slate-800 hover:text-[#0061FF]'
                        }`}
                      >
                        <Globe className="w-4 h-4 shrink-0" />
                        <span>اتصال دستی پنل ثنایی</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="text-[11px] font-bold text-slate-400 dark:text-slate-500 px-1">اپلیکیشن و فروش</div>
                    <div className="flex flex-col gap-1">
                      {[
                        { tab: 'dashboard' as BridgeManagementTab, label: 'آمار و گزارش اپلیکیشن', icon: Smartphone },
                        { tab: 'plans' as BridgeManagementTab, label: 'پلن‌های اشتراک', icon: Sparkles },
                        { tab: 'users' as BridgeManagementTab, label: 'کاربران اپلیکیشن', icon: Users },
                        { tab: 'resellers' as BridgeManagementTab, label: 'مدیریت نمایندگان', icon: UserPlus },
                        { tab: 'wallet' as BridgeManagementTab, label: 'کیف پول و پرداخت', icon: ShieldCheck },
                        { tab: 'apk' as BridgeManagementTab, label: 'ساخت APK اختصاصی', icon: Smartphone },
                        { tab: 'docs' as BridgeManagementTab, label: 'مستندات API', icon: Code2 },
                      ].map((item) => {
                        const Icon = item.icon;
                        const isActive = activeSection === 'bridge' && bridgeTabRequest?.tab === item.tab;
                        return (
                          <button
                            key={item.tab}
                            type="button"
                            onClick={() => openBridgeTab(item.tab)}
                            className={`w-full px-3.5 py-2.5 text-xs font-bold rounded-xl flex items-center gap-2.5 cursor-pointer transition-all ${
                              isActive
                                ? 'bg-gradient-to-l from-[#0061FF] to-[#2B7FFF] text-white shadow-md shadow-blue-500/20'
                                : 'text-slate-700 dark:text-slate-200 hover:bg-[#EEF4FF] dark:hover:bg-slate-800 hover:text-[#0061FF]'
                            }`}
                          >
                            <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#0061FF]'}`} />
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => openBridgeTab('settings')}
                      className={`w-full px-3.5 py-2.5 text-xs font-bold rounded-xl flex items-center gap-2.5 cursor-pointer transition-all ${
                        activeSection === 'bridge' && bridgeTabRequest?.tab === 'settings'
                          ? 'bg-gradient-to-l from-[#0061FF] to-[#2B7FFF] text-white shadow-md shadow-blue-500/20'
                          : 'bg-[#EEF4FF] dark:bg-blue-950/40 text-[#0061FF] dark:text-blue-300 border border-[#CFE0FF] dark:border-blue-800 hover:bg-blue-100'
                      }`}
                    >
                      <Settings className="w-4 h-4 shrink-0" />
                      <span>تنظیمات</span>
                    </button>
                  </div>

                  <div className="space-y-1.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="text-[11px] font-bold text-slate-400 dark:text-slate-500 px-1">ارتباط و پشتیبانی</div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSection('support');
                        setIsMainHamburgerOpen(false);
                      }}
                      className={`w-full px-3.5 py-2.5 text-xs font-bold rounded-xl flex items-center justify-between cursor-pointer transition-all ${
                        activeSection === 'support'
                          ? 'bg-gradient-to-l from-[#229ED9] to-[#0061FF] text-white shadow-md shadow-sky-500/20'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-[#E8F6FD] dark:hover:bg-slate-800 hover:text-[#1B8DC2]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <MessageCircle className="w-4 h-4 shrink-0" />
                        <span>پشتیبانی تلگرام</span>
                      </span>
                      <ChevronLeft className="w-3.5 h-3.5 opacity-70" />
                    </button>
                  </div>
                </div>

                {/* Connected Sanaei Panels (Moved from Sidebar into Menu) */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      پنل‌های ثنایی متصل ({profiles.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProfile(null);
                        setIsConnectModalOpen(true);
                        setIsMainHamburgerOpen(false);
                      }}
                      className="text-xs font-bold text-[#0061FF] dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      افزودن پنل
                    </button>
                  </div>

                  <div className="space-y-2">
                    {profiles.length === 0 ? (
                      <div className="p-4 rounded-2xl bg-[#F8FAFF] dark:bg-slate-950/50 border border-dashed border-[#CBD9FF] dark:border-slate-800 text-center space-y-2.5">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          هنوز هیچ پنل ثنایی ثبت نشده است
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProfile(null);
                            setIsConnectModalOpen(true);
                            setIsMainHamburgerOpen(false);
                          }}
                          className="w-full py-2 px-3 bg-gradient-to-r from-[#0061FF] to-[#2B7FFF] hover:from-[#0052D6] hover:to-[#1D68E8] text-white rounded-xl text-xs font-bold shadow-sm shadow-blue-500/20 transition-all"
                        >
                          + اتصال اولین پنل ثنایی
                        </button>
                      </div>
                    ) : (
                      profiles.map((prof) => {
                        const isSelected = prof.id === activeProfile.id;
                        return (
                          <div
                            key={prof.id}
                            onClick={() => {
                              setActiveProfileId(prof.id);
                              if (prof.mode === 'live') {
                                syncProfileToServerBridge(prof);
                              }
                              if (prof.inbounds.length > 0) {
                                setExpandedInboundIds([prof.inbounds[0].id]);
                              }
                              setIsMainHamburgerOpen(false);
                            }}
                            className={`p-3 rounded-xl border cursor-pointer transition-all ${
                              isSelected
                                ? 'bg-[#EEF4FF] dark:bg-blue-950/40 border-[#0061FF]/40 dark:border-blue-500/50 text-slate-900 dark:text-white'
                                : 'bg-slate-50/70 dark:bg-slate-950/40 border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-300 dark:hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-xs font-bold truncate">{prof.name}</span>
                              <span className="text-[11px] font-mono tabular-nums text-[#0061FF] dark:text-blue-400 font-bold shrink-0">
                                {prof.inbounds.length} این‌باند
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono" dir="ltr">
                              <span className="truncate">{prof.hostname}</span>
                              <span>{prof.mode === 'live' ? 'API' : prof.mode === 'json' ? 'JSON' : 'Demo'}</span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="p-5 border-t border-slate-100 dark:border-slate-800 space-y-3 bg-slate-50/60 dark:bg-slate-950/40">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsDark(!isDark)}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-[#0061FF] dark:text-blue-300 bg-[#EEF4FF] dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-[#0061FF]" />}
                    <span>{isDark ? 'حالت روشن' : 'حالت تیره'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAdminPassModalOpen(true);
                      setIsMainHamburgerOpen(false);
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#0061FF]" />
                    <span>تغییر رمز</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMainHamburgerOpen(false);
                      handleLogout();
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/50 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>خروج</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  پنل {activeBrandName} نسخه ۴.۰ — مدیر کل (<span className="font-mono">{authSession.username}</span>)
                </p>
              </div>
            </div>
          </div>
        )}

      {/* Main Workspace Canvas: Full-Width Main Content Viewport */}
      <div className="flex-1 flex flex-col">

        {/* Main Content Viewport */}
        <main
          className={
            activeSection === 'support'
              ? 'flex-1 w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-5 overflow-x-hidden space-y-4'
              : 'flex-1 w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-7 overflow-x-hidden space-y-6'
          }
        >
          {/* Notification Banner */}
          {toast && (
            <div
              className={`p-3.5 rounded-xl border flex items-center justify-between text-xs font-medium ${
                toast.type === 'error'
                  ? 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
                  : 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-900 text-[#0061FF] dark:text-blue-300'
              }`}
            >
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 mr-4"
              >
                ✕
              </button>
            </div>
          )}

          {/* Active Server Context Header Bar */}
          {activeSection !== 'bridge' && (
            <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-[0_8px_30px_-10px_rgba(15,23,42,0.06)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    {activeProfile.mode === 'live' ? 'API زنده' : activeProfile.mode === 'json' ? 'JSON دستی' : 'دمو'}
                  </span>
                  <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100">
                    {activeProfile.name}
                  </h1>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>پنل {activeBrandName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md text-[11px]" dir="ltr">
                    {activeProfile.panelUrl}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleRefreshActivePanel}
                  disabled={isSyncing}
                  className="px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 hover:bg-[#EEF4FF] hover:text-[#0061FF] dark:hover:bg-slate-800 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-[#0061FF] ${isSyncing ? 'animate-spin' : ''}`} />
                  {isSyncing ? 'در حال دریافت...' : 'بروزرسانی این‌باندها'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingProfile(activeProfile);
                    setIsConnectModalOpen(true);
                  }}
                  className="px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 hover:bg-[#EEF4FF] hover:text-[#0061FF] dark:hover:bg-slate-800 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#0061FF]" />
                  ویرایش اتصال
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSection('manual-connect')}
                  className="px-3.5 py-2 text-xs font-bold text-[#0061FF] dark:text-blue-400 bg-[#EEF4FF] dark:bg-blue-950/40 border border-[#CFE0FF] dark:border-blue-900/60 hover:bg-blue-100 dark:hover:bg-blue-950/70 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  اتصال دستی پنل
                </button>
              </div>
            </div>
          )}

          {/* 4-Column KPI Summary Strip (Only on Sanaei server views) */}
          {activeSection !== 'bridge' && (
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* Card 1: Inbounds */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-500/10 transition-all duration-200">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0061FF] to-[#3B82F6] text-white flex items-center justify-center shadow-md shadow-blue-500/25 shrink-0">
                  <Network className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">کل این‌باندهای پنل</div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {stats.totalInbounds}
                  </div>
                </div>
              </div>
              <div className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[#0061FF] dark:text-blue-400 font-semibold">فعال: </span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{stats.activeInbounds}</span>
                </div>
                <span className="text-slate-200 dark:text-slate-700">|</span>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 font-semibold">غیرفعال: </span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{stats.totalInbounds - stats.activeInbounds}</span>
                </div>
              </div>
            </div>

            {/* Card 2: Clients */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/10 transition-all duration-200">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-500 text-white flex items-center justify-center shadow-md shadow-indigo-500/25 shrink-0">
                  <UserPlus className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">مجموع کاربران (Clients)</div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {stats.totalClients}
                  </div>
                </div>
              </div>
              <div className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <div>
                  <span className="text-indigo-600 dark:text-indigo-400 font-semibold">فعال: </span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{stats.enabledClients}</span>
                </div>
                <span className="text-slate-200 dark:text-slate-700">|</span>
                <div>
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">آنلاین: </span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{activeProfile.onlineEmails.length}</span>
                </div>
              </div>
            </div>

            {/* Card 3: Traffic */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 hover:shadow-lg hover:shadow-emerald-500/10 transition-all duration-200">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/25 shrink-0">
                  <HardDrive className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">کل ترافیک مصرفی</div>
                  <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5" dir="ltr">
                    {formatBytes(stats.totalTraffic)}
                  </div>
                </div>
              </div>
              <div className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-mono" dir="ltr">
                <div>
                  <span className="text-emerald-600 dark:text-emerald-400 font-sans font-semibold">دانلود: </span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{formatBytes(stats.totalDown)}</span>
                </div>
                <span className="text-slate-200 dark:text-slate-700">|</span>
                <div>
                  <span className="text-teal-600 dark:text-teal-400 font-sans font-semibold">آپلود: </span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{formatBytes(stats.totalUp)}</span>
                </div>
              </div>
            </div>

            {/* Card 4: Server Core */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 hover:shadow-lg hover:shadow-sky-500/10 transition-all duration-200">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-cyan-600 text-white flex items-center justify-center shadow-md shadow-sky-500/25 shrink-0">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">هسته سرور ثنایی</div>
                  <div className="text-base font-extrabold font-mono text-slate-900 dark:text-white truncate mt-0.5" dir="ltr">
                    {activeProfile.hostname}
                  </div>
                </div>
              </div>
              <div className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <div>
                  <span className="text-sky-600 dark:text-sky-400 font-semibold">ادمین: </span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{activeProfile.username}</span>
                </div>
                <span className="text-slate-200 dark:text-slate-700">|</span>
                <div>
                  <span className="text-sky-600 dark:text-sky-400 font-semibold">نسخه: </span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">v4.0</span>
                </div>
              </div>
            </div>
          </section>
          )}

          {/* SECTION 1: INBOUNDS LIST & EXPANDABLE CLIENTS */}
          {activeSection === 'inbounds' && (
            <section className="space-y-4">
              {/* Filter & Search Bar */}
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                {/* Search input */}
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="جستجو بر اساس نام این‌باند، پورت، پروتکل یا ایمیل کاربر..."
                    className="w-full pr-10 pl-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                </div>

                {/* Interactive Segmented Protocol & Status Filters */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 rounded-lg">
                    {[
                      { id: 'all', label: 'همه پروتکل‌ها' },
                      { id: 'vless', label: 'VLESS' },
                      { id: 'wireguard', label: 'WireGuard' },
                      { id: 'vmess', label: 'VMess' },
                      { id: 'trojan', label: 'Trojan' },
                      { id: 'shadowsocks', label: 'Shadowsocks' },
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setProtocolFilter(item.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                          protocolFilter === item.id
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 rounded-lg">
                    {[
                      { id: 'all', label: 'همه' },
                      { id: 'active', label: 'فعال' },
                      { id: 'disabled', label: 'غیرفعال' },
                    ].map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setStatusFilter(st.id as 'all' | 'active' | 'disabled')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                          statusFilter === st.id
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (expandedInboundIds.length === filteredInbounds.length) {
                        setExpandedInboundIds([]);
                      } else {
                        setExpandedInboundIds(filteredInbounds.map((i) => i.id));
                      }
                    }}
                    className="px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5" />
                    {expandedInboundIds.length === filteredInbounds.length
                      ? 'بستن زیرمجموعه‌ها'
                      : 'باز کردن همه کاربران'}
                  </button>
                </div>
              </div>

              {/* Inbounds Data Table */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        <th className="py-3.5 px-4">شناسه و نام این‌باند (Remark)</th>
                        <th className="py-3.5 px-4">پروتکل · شبکه · امنیت</th>
                        <th className="py-3.5 px-4 text-left">پورت</th>
                        <th className="py-3.5 px-4">کاربران</th>
                        <th className="py-3.5 px-4">مصرف ترافیک (آپلود / دانلود / کل)</th>
                        <th className="py-3.5 px-4">اعتبار زمانی</th>
                        <th className="py-3.5 px-4">وضعیت</th>
                        <th className="py-3.5 px-4 text-left">عملیات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                      {filteredInbounds.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-12 px-6 text-center">
                            <div className="max-w-md mx-auto space-y-3">
                              <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                {profiles.length === 0
                                  ? 'هنوز هیچ پنل ثنایی (3X-UI) به سیستم متصل نشده است'
                                  : 'هیچ این‌باندی با فیلترهای فعلی یافت نشد'}
                              </div>
                              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                {profiles.length === 0
                                  ? 'برای راه‌اندازی، روی دکمه زیر کلیک کنید و آدرس، نام کاربری و رمز عبور پنل ثنایی سرور خود را وارد نمایید تا این‌باندها و پل ارتباطی اپلیکیشن به صورت خودکار فعال شوند.'
                                  : 'می‌توانید فیلترهای جستجو را پاک کنید یا از طریق دکمه زیر، اطلاعات یک پنل ثنایی جدید را به صورت دستی وارد نمایید.'}
                              </p>
                              <div className="flex items-center justify-center gap-3 pt-2">
                                {profiles.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSearchQuery('');
                                      setProtocolFilter('all');
                                      setStatusFilter('all');
                                    }}
                                    className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg"
                                  >
                                    نمایش همه این‌باندها
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingProfile(null);
                                    setIsConnectModalOpen(true);
                                  }}
                                  className="px-5 py-2.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded-lg shadow-sm"
                                >
                                  + اتصال پنل ثنایی جدید
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        filteredInbounds.map((inbound) => {
                          const isExpanded = expandedInboundIds.includes(inbound.id);
                          const usedTraffic = (inbound.up || 0) + (inbound.down || 0);
                          const usagePercent =
                            inbound.total > 0
                              ? Math.min(100, Math.round((usedTraffic / inbound.total) * 100))
                              : 0;
                          const expiry = formatExpiryStatus(inbound.expiryTime);

                          return (
                            <React.Fragment key={inbound.id}>
                              {/* Main Inbound Row */}
                              <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                                <td className="py-3.5 px-4">
                                  <div className="flex items-center gap-2.5">
                                    <button
                                      type="button"
                                      onClick={() => toggleInboundExpand(inbound.id)}
                                      className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded transition-colors"
                                      title="مشاهده کاربران زیرمجموعه"
                                    >
                                      {isExpanded ? (
                                        <ChevronDown className="w-4 h-4 text-sky-500" />
                                      ) : (
                                        <ChevronLeft className="w-4 h-4" />
                                      )}
                                    </button>
                                    <div>
                                      <button
                                        type="button"
                                        onClick={() => toggleInboundExpand(inbound.id)}
                                        className="font-bold text-slate-900 dark:text-slate-100 hover:text-sky-600 dark:hover:text-sky-400 text-right flex items-center gap-1.5"
                                      >
                                        <span className="font-mono tabular-nums text-slate-400">
                                          #{inbound.id}
                                        </span>
                                        <span>{inbound.remark}</span>
                                      </button>
                                      <div className="text-[11px] font-mono text-slate-400 dark:text-slate-500 mt-0.5" dir="ltr">
                                        {getInboundEndpointHint(inbound)}
                                      </div>
                                    </div>
                                  </div>
                                </td>

                                {/* Unboxed clean metadata with · separators (Zero-Pill Discipline) */}
                                <td className="py-3.5 px-4">
                                  <div className="flex items-center gap-1.5 font-mono text-xs uppercase text-slate-800 dark:text-slate-200">
                                    <span className="font-semibold text-sky-600 dark:text-sky-400">
                                      {inbound.protocol}
                                    </span>
                                    <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                                      ·
                                    </span>
                                    <span>{inbound.network}</span>
                                    <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                                      ·
                                    </span>
                                    <span className="text-slate-500 dark:text-slate-400">
                                      {inbound.security}
                                    </span>
                                  </div>
                                </td>

                                <td className="py-3.5 px-4 text-left font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                                  {inbound.port}
                                </td>

                                <td className="py-3.5 px-4">
                                  <button
                                    type="button"
                                    onClick={() => toggleInboundExpand(inbound.id)}
                                    className="font-mono tabular-nums text-slate-700 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400 underline underline-offset-4 decoration-slate-300 dark:decoration-slate-700"
                                  >
                                    {inbound.clients.length} کاربر
                                  </button>
                                </td>

                                <td className="py-3.5 px-4 min-w-[210px]">
                                  <div className="flex items-center justify-between font-mono tabular-nums text-slate-800 dark:text-slate-200 mb-1" dir="ltr">
                                    <span className="font-semibold">{formatBytes(usedTraffic)}</span>
                                    <span className="text-slate-400">
                                      / {inbound.total > 0 ? formatBytes(inbound.total) : 'نامحدود'}
                                    </span>
                                  </div>
                                  <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                    <div
                                      className="h-full bg-sky-600 dark:bg-sky-500 rounded-full transition-all"
                                      style={{ width: `${inbound.total > 0 ? usagePercent : 25}%` }}
                                    />
                                  </div>
                                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400 mt-1" dir="ltr">
                                    <span>↓ {formatBytes(inbound.down)}</span>
                                    <span>↑ {formatBytes(inbound.up)}</span>
                                  </div>
                                </td>

                                <td className="py-3.5 px-4">
                                  <div className="font-medium text-slate-800 dark:text-slate-200">
                                    {expiry.label}
                                  </div>
                                  <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                                    {expiry.subLabel}
                                  </div>
                                </td>

                                <td className="py-3.5 px-4">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleInboundStatus(inbound.id)}
                                    className="flex items-center gap-1.5 text-xs font-medium hover:opacity-80 transition-opacity"
                                  >
                                    {inbound.enable ? (
                                      <>
                                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                        <span className="text-emerald-700 dark:text-emerald-400">فعال</span>
                                      </>
                                    ) : (
                                      <>
                                        <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                                        <span className="text-red-700 dark:text-red-400">غیرفعال</span>
                                      </>
                                    )}
                                  </button>
                                </td>

                                <td className="py-3.5 px-4 text-left">
                                  <div className="flex items-center justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setAddClientInbound(inbound)}
                                      className="px-2.5 py-1.5 text-xs font-medium text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/50 rounded-md transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
                                      title="افزودن کاربر جدید به این این‌باند"
                                    >
                                      <UserPlus className="w-3.5 h-3.5" />
                                      <span>+ کاربر</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setInspectInbound(inbound)}
                                      className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
                                      title="مشاهده تنظیمات فنی و کپی دسته‌ای لینک‌ها"
                                    >
                                      <Code2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </td>
                              </tr>

                              {/* Expanded Clients Sub-Table */}
                              {isExpanded && (
                                <tr className="bg-slate-50/70 dark:bg-slate-950/60">
                                  <td colSpan={8} className="p-0">
                                    <div className="px-6 py-4 border-t border-slate-200/70 dark:border-slate-800/80">
                                      <div className="flex items-center justify-between mb-3">
                                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                          کاربران زیرمجموعه این‌باند «{inbound.remark}» ({inbound.clients.length} کاربر)
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => setAddClientInbound(inbound)}
                                          className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
                                        >
                                          <UserPlus className="w-3.5 h-3.5" />
                                          افزودن کاربر جدید به این‌باند #{inbound.id}
                                        </button>
                                      </div>

                                      {inbound.clients.length === 0 ? (
                                        <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                                          هیچ کاربری در این این‌باند ثبت نشده است.
                                        </div>
                                      ) : (
                                        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
                                          <table className="w-full text-right border-collapse text-xs">
                                            <thead>
                                              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/40">
                                                <th className="py-2.5 px-3.5">نام کاربری (Email)</th>
                                                <th className="py-2.5 px-3.5">شناسه (UUID / Password)</th>
                                                <th className="py-2.5 px-3.5">مصرف کاربر / سقف مجاز</th>
                                                <th className="py-2.5 px-3.5">تاریخ انقضا</th>
                                                <th className="py-2.5 px-3.5">وضعیت</th>
                                                <th className="py-2.5 px-3.5 text-left">لینک اتصال و عملیات</th>
                                              </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                              {inbound.clients.map((client) => {
                                                const clientUsed = (client.up || 0) + (client.down || 0);
                                                const clientExpiry = formatExpiryStatus(client.expiryTime);
                                                const isOnline = activeProfile.onlineEmails.includes(client.email);
                                                const copyKey = `${inbound.id}-${client.email}`;

                                                return (
                                                  <tr
                                                    key={client.email + client.id}
                                                    className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
                                                  >
                                                    <td className="py-2.5 px-3.5 font-mono font-semibold text-slate-900 dark:text-slate-100">
                                                      <div className="flex items-center gap-2">
                                                        <span>{client.email}</span>
                                                        {isOnline && (
                                                          <span className="text-[11px] font-sans font-normal text-emerald-600 dark:text-emerald-400">
                                                            · آنلاین
                                                          </span>
                                                        )}
                                                      </div>
                                                    </td>

                                                    <td className="py-2.5 px-3.5 font-mono text-slate-500 dark:text-slate-400" dir="ltr">
                                                      <span className="truncate inline-block max-w-[180px] align-bottom">
                                                        {client.id}
                                                      </span>
                                                    </td>

                                                    <td className="py-2.5 px-3.5 font-mono tabular-nums" dir="ltr">
                                                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                                                        {formatBytes(clientUsed)}
                                                      </span>
                                                      <span className="text-slate-400">
                                                        {' '}
                                                        / {client.totalGB > 0 ? formatBytes(client.totalGB) : '∞'}
                                                      </span>
                                                    </td>

                                                    <td className="py-2.5 px-3.5">
                                                      <div className="flex items-center gap-1.5">
                                                        {clientExpiry.state === 'expired' && (
                                                          <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                                                        )}
                                                        <span
                                                          className={
                                                            clientExpiry.state === 'expired'
                                                              ? 'text-red-600 dark:text-red-400 font-medium'
                                                              : clientExpiry.state === 'warning'
                                                              ? 'text-amber-600 dark:text-amber-400 font-medium'
                                                              : 'text-slate-700 dark:text-slate-300'
                                                          }
                                                        >
                                                          {clientExpiry.label}
                                                        </span>
                                                        <span className="text-[11px] font-mono text-slate-400">
                                                          ({clientExpiry.subLabel})
                                                        </span>
                                                      </div>
                                                    </td>

                                                    <td className="py-2.5 px-3.5">
                                                      <button
                                                        type="button"
                                                        onClick={() =>
                                                          handleToggleClientEnable(inbound.id, client.email)
                                                        }
                                                        className="text-xs font-medium flex items-center gap-1"
                                                      >
                                                        {client.enable ? (
                                                          <>
                                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                                            <span className="text-emerald-600 dark:text-emerald-400">
                                                              فعال
                                                            </span>
                                                          </>
                                                        ) : (
                                                          <>
                                                            <XCircle className="w-3.5 h-3.5 text-red-500" />
                                                            <span className="text-red-600 dark:text-red-400">
                                                              مسدود
                                                            </span>
                                                          </>
                                                        )}
                                                      </button>
                                                    </td>

                                                    <td className="py-2.5 px-3.5 text-left">
                                                      <div className="flex items-center justify-end gap-2">
                                                        <button
                                                          type="button"
                                                          onClick={() => handleQuickCopyUri(inbound, client)}
                                                          className="px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
                                                        >
                                                          {copiedId === copyKey ? (
                                                            <>
                                                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                                                              <span>کپی شد</span>
                                                            </>
                                                          ) : (
                                                            <>
                                                              <Copy className="w-3.5 h-3.5" />
                                                              <span>کپی کانفیگ</span>
                                                            </>
                                                          )}
                                                        </button>

                                                        <button
                                                          type="button"
                                                          onClick={() =>
                                                            setSelectedClientModal({ inbound, client })
                                                          }
                                                          className="px-2.5 py-1 text-xs font-medium text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/50 rounded transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
                                                        >
                                                          <Link2 className="w-3.5 h-3.5" />
                                                          <span>لینک و اشتراک</span>
                                                        </button>

                                                        <button
                                                          type="button"
                                                          onClick={() =>
                                                            handleResetClientTraffic(inbound, client)
                                                          }
                                                          className="p-1 text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 rounded transition-colors"
                                                          title="صفر کردن ترافیک مصرفی کاربر"
                                                        >
                                                          <RotateCcw className="w-3.5 h-3.5" />
                                                        </button>
                                                      </div>
                                                    </td>
                                                  </tr>
                                                );
                                              })}
                                            </tbody>
                                          </table>
                                        </div>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* SECTION 2: MANUAL CONNECTION INLINE WORKSPACE */}
          {activeSection === 'manual-connect' && (
            <section className="max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 lg:p-8 space-y-6">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  ورود دستی اطلاعات پنل ثنایی (3x-ui / MHSanaei)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  مشخصات ورود به پنل ثنایی خود را در فرم زیر وارد کنید تا سرور به صورت مستقیم لاگین کرده و تمام این‌باندها، پورت‌ها و کاربران موجود در پنل شما را دریافت و نمایش دهد.
                </p>
              </div>

              <form onSubmit={handleInlineManualConnect} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      نام دلخواه پنل / سرور
                    </label>
                    <input
                      type="text"
                      value={inlineName}
                      onChange={(e) => setInlineName(e.target.value)}
                      placeholder="مثلاً: سرور فنلاند پنل ثنایی"
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      مسیر مخفی پنل (WebBasePath - در صورت وجود)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={inlineBasePath}
                      onChange={(e) => setInlineBasePath(e.target.value)}
                      placeholder="/panel-secret/"
                      className="w-full px-3.5 py-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    آدرس کامل پنل ثنایی (IP یا دامنه به همراه پورت) *
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    required
                    value={inlineUrl}
                    onChange={(e) => setInlineUrl(e.target.value)}
                    placeholder="https://185.141.x.x:2053/mysecretpath"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      نام کاربری پنل ثنایی (Username) *
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={inlineUser}
                      onChange={(e) => setInlineUser(e.target.value)}
                      placeholder="admin"
                      className="w-full px-3.5 py-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      رمز عبور پنل ثنایی (Password) *
                    </label>
                    <div className="relative">
                      <input
                        type={inlineShowPass ? 'text' : 'password'}
                        dir="ltr"
                        value={inlinePass}
                        onChange={(e) => setInlinePass(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                      />
                      <button
                        type="button"
                        onClick={() => setInlineShowPass(!inlineShowPass)}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      >
                        {inlineShowPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    کوکی نشست دستی (اختیاری - فقط در صورتی که بخواهید بدون رمز و با کوکی `3x-ui` متصل شوید)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={inlineCookie}
                    onChange={(e) => setInlineCookie(e.target.value)}
                    placeholder="3x-ui=..."
                    className="w-full px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="pt-1">
                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={inlineAllowInsecure}
                      onChange={(e) => setInlineAllowInsecure(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                    />
                    <span className="text-xs text-slate-700 dark:text-slate-300">
                      نادیده گرفتن خطای گواهی SSL خودامضا (Self-Signed Certificate)
                    </span>
                  </label>
                </div>

                {inlineError && (
                  <div className="p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-lg text-xs text-red-700 dark:text-red-300 leading-relaxed">
                    {inlineError}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProfile(null);
                      setIsConnectModalOpen(true);
                    }}
                    className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline"
                  >
                    آیا می‌خواهید به جای اتصال مستقیم، فایل JSON این‌باندهای پنل را وارد کنید؟ اینجا کلیک کنید
                  </button>

                  <button
                    type="submit"
                    disabled={inlineLoading}
                    className="px-6 py-2.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 disabled:opacity-60 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    {inlineLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        در حال اتصال به پنل ثنایی...
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        اتصال به پنل ثنایی و نمایش این‌باندها
                      </>
                    )}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* SECTION 3: ALL CLIENTS DIRECTORY */}
          {activeSection === 'clients' && (
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="جستجوی کاربر بر اساس ایمیل، UUID یا نام این‌باند..."
                    className="w-full pr-10 pl-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  نمایش <span className="font-mono font-bold text-slate-900 dark:text-white">{allClientsFlattened.length}</span> کاربر در کل این‌باندها
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 font-semibold text-slate-500 dark:text-slate-400">
                        <th className="py-3.5 px-4">نام کاربری (Email)</th>
                        <th className="py-3.5 px-4">این‌باند مربوطه</th>
                        <th className="py-3.5 px-4">پروتکل · پورت</th>
                        <th className="py-3.5 px-4">مصرف / حجم کل</th>
                        <th className="py-3.5 px-4">اعتبار زمانی</th>
                        <th className="py-3.5 px-4">وضعیت</th>
                        <th className="py-3.5 px-4 text-left">دریافت کانفیگ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {allClientsFlattened.map(({ inbound, client }) => {
                        const used = (client.up || 0) + (client.down || 0);
                        const exp = formatExpiryStatus(client.expiryTime);
                        return (
                          <tr
                            key={`${inbound.id}-${client.email}`}
                            className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
                          >
                            <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100">
                              {client.email}
                            </td>
                            <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                              #{inbound.id} · {inbound.remark}
                            </td>
                            <td className="py-3 px-4 font-mono uppercase text-slate-600 dark:text-slate-400">
                              {inbound.protocol} · {inbound.port}
                            </td>
                            <td className="py-3 px-4 font-mono tabular-nums" dir="ltr">
                              <span className="font-semibold text-slate-900 dark:text-slate-100">
                                {formatBytes(used)}
                              </span>
                              <span className="text-slate-400">
                                {' '}
                                / {client.totalGB > 0 ? formatBytes(client.totalGB) : '∞'}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              {exp.label} <span className="text-slate-400 font-mono">({exp.subLabel})</span>
                            </td>
                            <td className="py-3 px-4">
                              {client.enable ? (
                                <span className="text-emerald-600 dark:text-emerald-400 font-medium">فعال</span>
                              ) : (
                                <span className="text-red-600 dark:text-red-400 font-medium">غیرفعال</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-left">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleQuickCopyUri(inbound, client)}
                                  className="px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors"
                                >
                                  کپی لینک
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedClientModal({ inbound, client })}
                                  className="px-2.5 py-1 text-xs font-medium text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/50 rounded transition-colors"
                                >
                                  جزئیات
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* SECTION 4: SAVED SERVERS MANAGER */}
          {activeSection === 'servers' && (
            <section className="space-y-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    لیست پنل‌های ثنایی ذخیره شده
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProfile(null);
                      setIsConnectModalOpen(true);
                    }}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded-lg transition-colors"
                  >
                    + افزودن پنل جدید
                  </button>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {profiles.length === 0 ? (
                    <div className="p-8 text-center space-y-3">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        هیچ پنل ثنایی در سیستم ذخیره نشده است.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProfile(null);
                          setIsConnectModalOpen(true);
                        }}
                        className="px-4 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded-lg transition-colors"
                      >
                        + اتصال اولین پنل ثنایی
                      </button>
                    </div>
                  ) : (
                    profiles.map((prof) => (
                      <div
                        key={prof.id}
                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 dark:hover:bg-slate-800/20 transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2.5">
                            <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                              {prof.name}
                            </span>
                            {prof.id === activeProfile.id && (
                              <span className="text-xs font-semibold text-sky-600 dark:text-sky-400">
                                · پنل فعال فعلی
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono" dir="ltr">
                            <span>{prof.panelUrl}</span>
                            <span>·</span>
                            <span>User: {prof.username}</span>
                            <span>·</span>
                            <span>{prof.inbounds.length} Inbounds</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          {prof.id !== activeProfile.id && (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveProfileId(prof.id);
                                if (prof.mode === 'live') {
                                  syncProfileToServerBridge(prof);
                                }
                                setActiveSection('inbounds');
                              }}
                              className="px-3.5 py-1.5 text-xs font-semibold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50 rounded-lg hover:bg-sky-100 transition-colors"
                            >
                              انتخاب و مشاهده این‌باندها
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProfile(prof);
                              setIsConnectModalOpen(true);
                            }}
                            className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            ویرایش اتصال
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProfile(prof.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg transition-colors"
                            title="حذف پنل"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          )}

          {/* SECTION 5: MOBILE APP BRIDGE (USERS, SIMULATOR, PROMPT & API DOCS) */}
          {activeSection === 'support' && <SupportTelegramSection />}

          {activeSection === 'bridge' && (
            <BridgeManagementView
              onRefreshPanel={handleRefreshActivePanel}
              brandName={activeBrandName}
              onBrandNameChange={handleBrandNameChange}
              requestedTab={bridgeTabRequest}
              isDark={isDark}
              onToggleDark={() => setIsDark(!isDark)}
              onOpenChangePassword={() => setIsAdminPassModalOpen(true)}
              onLogout={handleLogout}
              onOpenAddPanel={() => {
                setEditingProfile(null);
                setIsConnectModalOpen(true);
              }}
              onOpenManualConnect={() => setActiveSection('manual-connect')}
              onOpenServersList={() => setActiveSection('servers')}
              connectedPanelsCount={profiles.length}
              adminUsername={authSession.username}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <PanelConnectionModal
        isOpen={isConnectModalOpen}
        onClose={() => {
          setIsConnectModalOpen(false);
          setEditingProfile(null);
        }}
        onSaveProfile={handleSaveProfile}
        initialProfile={editingProfile}
      />

      <AddClientModal
        isOpen={Boolean(addClientInbound)}
        onClose={() => setAddClientInbound(null)}
        inbound={addClientInbound}
        activeProfile={activeProfile}
        onClientAdded={(updatedInbounds, msg) => {
          setProfiles((prev) =>
            prev.map((p) => (p.id === activeProfile.id ? { ...p, inbounds: updatedInbounds } : p))
          );
          if (addClientInbound && !expandedInboundIds.includes(addClientInbound.id)) {
            setExpandedInboundIds((prev) => [...prev, addClientInbound.id]);
          }
          showNotice(msg);
        }}
      />

      <ClientConfigModal
        isOpen={Boolean(selectedClientModal)}
        onClose={() => setSelectedClientModal(null)}
        inbound={selectedClientModal?.inbound || null}
        client={selectedClientModal?.client || null}
        profile={activeProfile}
      />

      <InboundDetailsModal
        isOpen={Boolean(inspectInbound)}
        onClose={() => setInspectInbound(null)}
        inbound={inspectInbound}
        profile={activeProfile}
      />

      {isAdminPassModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsAdminPassModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-[#E6EDFF] dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#0061FF] dark:text-blue-400" />
                <span>تغییر رمز عبور مدیر اصلی</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsAdminPassModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg transition-colors"
                aria-label="بستن"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleChangeAdminPassword} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">رمز عبور فعلی</label>
                <input
                  type="password"
                  dir="ltr"
                  required
                  value={adminCurrPass}
                  onChange={(e) => setAdminCurrPass(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs font-mono text-slate-900 dark:text-white bg-[#F8FAFF] dark:bg-slate-950 border border-[#E6EDFF] dark:border-slate-800 rounded-xl focus:border-[#0061FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">رمز عبور جدید</label>
                <input
                  type="password"
                  dir="ltr"
                  required
                  value={adminNewPass}
                  onChange={(e) => setAdminNewPass(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs font-mono text-slate-900 dark:text-white bg-[#F8FAFF] dark:bg-slate-950 border border-[#E6EDFF] dark:border-slate-800 rounded-xl focus:border-[#0061FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">تکرار رمز عبور جدید</label>
                <input
                  type="password"
                  dir="ltr"
                  required
                  value={adminConfirmPass}
                  onChange={(e) => setAdminConfirmPass(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs font-mono text-slate-900 dark:text-white bg-[#F8FAFF] dark:bg-slate-950 border border-[#E6EDFF] dark:border-slate-800 rounded-xl focus:border-[#0061FF] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAdminPassModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={isChangingAdminPass}
                  className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#0061FF] to-[#2B7FFF] hover:from-[#0052D6] hover:to-[#1D68E8] rounded-xl shadow-md shadow-blue-500/25 cursor-pointer"
                >
                  {isChangingAdminPass ? 'در حال ذخیره...' : 'ذخیره رمز جدید'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
