import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import {
  BridgePlan,
  BridgeSettings,
  BridgeUser,
  BridgeWalletTransaction,
  BridgeGiftCode,
  BridgePaymentOrder,
  BridgeCardTransferOrder,
  BridgeWalletPackage,
  ResellerAccount,
  PublicResellerAccount,
  ResellerQuotaOrder,
  ResellerQuotaLog,
  ResellerQuotaPackage,
} from './src/types/bridge';

const __storeDir = (() => {
  try {
    return path.dirname(fileURLToPath(import.meta.url));
  } catch {
    return process.cwd();
  }
})();

const STORE_PATH = fs.existsSync(path.resolve(process.cwd(), 'bridge_store.json'))
  ? path.resolve(process.cwd(), 'bridge_store.json')
  : path.resolve(__storeDir, 'bridge_store.json');

const DEFAULT_PLANS: BridgePlan[] = [
  {
    id: 'plan_1m_10gb',
    name: 'اشتراک ۱ ماهه - ۱۰ گیگابایت',
    periodDays: 30,
    trafficGB: 10,
    priceTokens: 1000,
    priceTomans: 85000,
    isPopular: true,
    description: 'مناسب وب‌گردی، اینستاگرام، یوتیوب و تلگرام با آی‌پی ثابت و پینگ پایین',
  },
  {
    id: 'plan_1m_30gb',
    name: 'اشتراک ۱ ماهه - ۳۰ گیگابایت',
    periodDays: 30,
    trafficGB: 30,
    priceTokens: 2500,
    priceTomans: 195000,
    isPopular: false,
    description: 'حجم بالا برای تماشای آنلاین فیلم، استریم و بازی آنلاین',
  },
  {
    id: 'plan_3m_60gb',
    name: 'اشتراک ۳ ماهه - ۶۰ گیگابایت (VIP)',
    periodDays: 90,
    trafficGB: 60,
    priceTokens: 4800,
    priceTomans: 390000,
    isPopular: false,
    description: 'بهترین قیمت به ازای هر گیگابایت با سرور اختصاصی VIP',
  },
  {
    id: 'plan_free_trial',
    name: 'تست اولیه رایگان - ۱ گیگابایت',
    periodDays: 3,
    trafficGB: 1,
    priceTokens: 0,
    priceTomans: 0,
    isPopular: false,
    description: 'تست سرعت و کیفیت اتصال در اپلیکیشن برای کاربران تازه ثبت‌نام شده',
  },
];

export const DEFAULT_RESELLER_QUOTA_PACKAGES: ResellerQuotaPackage[] = [
  { id: 'rpack_100', title: 'بسته ۱۰۰ گیگابایت عمده', trafficGB: 100, priceTomans: 250000, isPopular: false },
  { id: 'rpack_250', title: 'بسته ۲۵۰ گیگابایت عمده', trafficGB: 250, priceTomans: 575000, isPopular: true },
  { id: 'rpack_500', title: 'بسته ۵۰۰ گیگابایت عمده', trafficGB: 500, priceTomans: 1050000, isPopular: false },
  { id: 'rpack_1000', title: 'بسته ۱ ترابایت (۱۰۰۰ GB)', trafficGB: 1000, priceTomans: 1900000, isPopular: false },
];

const DEFAULT_SETTINGS: BridgeSettings = {
  apiKey: 'bridge_secret_key_2026',
  adminUsername: 'admin',
  adminPassword: '',
  defaultInboundId: 1,
  welcomeTokens: 1000,
  freeTrialTrafficGB: 1,
  freeTrialDays: 3,
  sanaeiPanelUrl: '',
  sanaeiWebBasePath: '/',
  sanaeiUsername: '',
  sanaeiPassword: '',
  sanaeiApiToken: '',
  sanaeiTwoFactorCode: '',
  sanaeiSessionCookie: '',
  sanaeiCachedInbounds: [],
  sanaeiLastError: '',
  sanaeiLastSyncAt: 0,
  allowInsecure: true,
  zibalMerchant: '',
  zibalEnabled: true,
  zibalCallbackUrl: '',
  // Card to Card & Telegram Bot Settings
  cardToCardEnabled: true,
  bankCardNumber: '',
  bankCardOwner: '',
  bankName: '',
  telegramBotToken: '',
  telegramAdminChatId: '',
  supportTelegramId: '',
  supportTelegramEnabled: true,
  plans: DEFAULT_PLANS,
  giftCodes: [
    {
      id: 'gift_welcome',
      code: 'WELCOME2026',
      tokens: 1000,
      maxUses: 1000,
      usedCount: 0,
      isExpired: false,
      createdAt: Date.now(),
    },
    {
      id: 'gift_bonus',
      code: 'FREE1000',
      tokens: 1000,
      maxUses: 500,
      usedCount: 0,
      isExpired: false,
      createdAt: Date.now(),
    },
  ],
  resellerDefaultPricePerGB: 2500,
  resellerQuotaPackages: DEFAULT_RESELLER_QUOTA_PACKAGES,
};

export const WALLET_PACKAGES = [
  {
    id: 'pack_100',
    tokens: 100,
    priceTomans: 10000,
    bonusTokens: 0,
    title: 'بسته پایه ۱۰۰ توکن (۱۰ هزار تومان)',
    isPopular: false,
  },
  {
    id: 'pack_1000',
    tokens: 1000,
    priceTomans: 85000,
    bonusTokens: 0,
    title: 'بسته استاندارد ۱۰۰۰ توکن',
    isPopular: false,
  },
  {
    id: 'pack_2500',
    tokens: 2500,
    priceTomans: 195000,
    bonusTokens: 200,
    title: 'بسته نقره‌ای ۲۵۰۰ توکن (+۲۰۰ هدیه)',
    isPopular: true,
  },
  {
    id: 'pack_5000',
    tokens: 5000,
    priceTomans: 380000,
    bonusTokens: 500,
    title: 'بسته طلایی ۵۰۰۰ توکن (+۵۰۰ هدیه)',
    isPopular: false,
  },
];

interface BridgeDatabase {
  settings: BridgeSettings;
  users: Record<string, BridgeUser>;
  transactions?: BridgeWalletTransaction[];
  redeemedCodes?: Record<string, string[]>; // code -> array of userIds
  orders?: Record<string, BridgePaymentOrder>;
  cardOrders?: Record<string, BridgeCardTransferOrder>;
  resellers?: Record<string, ResellerAccount>;
  resellerQuotaOrders?: Record<string, ResellerQuotaOrder>;
  resellerQuotaLogs?: ResellerQuotaLog[];
}

class BridgeStoreManager {
  private data: BridgeDatabase;

  constructor() {
    this.data = this.loadFromDisk();
  }

  private loadFromDisk(): BridgeDatabase {
    try {
      if (fs.existsSync(STORE_PATH)) {
        const raw = fs.readFileSync(STORE_PATH, 'utf-8');
        const parsed = JSON.parse(raw);
        return {
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
          users: parsed.users || {},
          transactions: parsed.transactions || [],
          redeemedCodes: parsed.redeemedCodes || {},
          orders: parsed.orders || {},
          cardOrders: parsed.cardOrders || {},
          resellers: this.normalizeResellers(parsed.resellers || {}),
          resellerQuotaOrders: parsed.resellerQuotaOrders || {},
          resellerQuotaLogs: parsed.resellerQuotaLogs || [],
        };
      }
    } catch (err) {
      console.error('Error loading bridge store:', err);
    }
    return {
      settings: DEFAULT_SETTINGS,
      users: {},
      transactions: [],
      redeemedCodes: {},
      orders: {},
      cardOrders: {},
      resellers: {},
      resellerQuotaOrders: {},
      resellerQuotaLogs: [],
    };
  }


  private saveToDisk() {
    try {
      fs.writeFileSync(STORE_PATH, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Error saving bridge store:', err);
    }
  }

  getSettings(): BridgeSettings {
    return this.data.settings;
  }

  updateSettings(partial: Partial<BridgeSettings>): BridgeSettings {
    this.data.settings = { ...this.data.settings, ...partial };
    this.saveToDisk();
    return this.data.settings;
  }

  getPlans(): BridgePlan[] {
    return this.data.settings.plans || DEFAULT_PLANS;
  }

  getPlanById(planId: string): BridgePlan | undefined {
    return this.getPlans().find((p) => p.id === planId);
  }

  addPlan(plan: BridgePlan): BridgePlan {
    if (!this.data.settings.plans) {
      this.data.settings.plans = [...DEFAULT_PLANS];
    }
    const exists = this.data.settings.plans.find((p) => p.id === plan.id);
    if (exists) {
      Object.assign(exists, plan);
    } else {
      this.data.settings.plans.push(plan);
    }
    this.saveToDisk();
    return plan;
  }

  updatePlan(planId: string, partial: Partial<BridgePlan>): BridgePlan | undefined {
    if (!this.data.settings.plans) {
      this.data.settings.plans = [...DEFAULT_PLANS];
    }
    const plan = this.data.settings.plans.find((p) => p.id === planId);
    if (!plan) return undefined;
    Object.assign(plan, partial);
    this.saveToDisk();
    return plan;
  }

  deletePlan(planId: string): boolean {
    if (!this.data.settings.plans) {
      this.data.settings.plans = [...DEFAULT_PLANS];
    }
    const initialLen = this.data.settings.plans.length;
    this.data.settings.plans = this.data.settings.plans.filter((p) => p.id !== planId);
    if (this.data.settings.plans.length !== initialLen) {
      this.saveToDisk();
      return true;
    }
    return false;
  }

  // --- Wallet Packages CRUD ---
  getWalletPackages(): BridgeWalletPackage[] {
    if (!Array.isArray(this.data.settings.walletPackages)) {
      this.data.settings.walletPackages = [...WALLET_PACKAGES];
    }
    return this.data.settings.walletPackages;
  }

  getWalletPackageById(packageId: string): BridgeWalletPackage | undefined {
    return this.getWalletPackages().find((p) => p.id === packageId);
  }

  addWalletPackage(pkg: BridgeWalletPackage): BridgeWalletPackage {
    const list = this.getWalletPackages();
    const exists = list.find((p) => p.id === pkg.id);
    if (exists) {
      Object.assign(exists, pkg);
    } else {
      list.push(pkg);
    }
    this.data.settings.walletPackages = list;
    this.saveToDisk();
    return pkg;
  }

  updateWalletPackage(packageId: string, partial: Partial<BridgeWalletPackage>): BridgeWalletPackage | undefined {
    const list = this.getWalletPackages();
    const pkg = list.find((p) => p.id === packageId);
    if (!pkg) return undefined;
    Object.assign(pkg, partial);
    this.data.settings.walletPackages = list;
    this.saveToDisk();
    return pkg;
  }

  deleteWalletPackage(packageId: string): boolean {
    const list = this.getWalletPackages();
    const initialLen = list.length;
    this.data.settings.walletPackages = list.filter((p) => p.id !== packageId);
    if (this.data.settings.walletPackages.length !== initialLen) {
      this.saveToDisk();
      return true;
    }
    return false;
  }

  deleteGiftCode(codeOrId: string): boolean {
    if (!this.data.settings.giftCodes) return false;
    const clean = codeOrId.trim().toUpperCase();
    const initialLen = this.data.settings.giftCodes.length;
    this.data.settings.giftCodes = this.data.settings.giftCodes.filter(
      (g) => g.id !== codeOrId && g.code.toUpperCase() !== clean
    );
    if (this.data.settings.giftCodes.length !== initialLen) {
      this.saveToDisk();
      return true;
    }
    return false;
  }

  getAllUsers(): BridgeUser[] {
    return Object.values(this.data.users).sort((a, b) => b.registeredAt - a.registeredAt);
  }

  findUserByIdOrEmail(identifier: string): BridgeUser | undefined {
    if (!identifier) return undefined;
    const clean = identifier.trim().toLowerCase();
    return Object.values(this.data.users).find(
      (u) =>
        u.id === identifier ||
        u.email.toLowerCase() === clean ||
        (u.deviceId && u.deviceId.toLowerCase() === clean)
    );
  }

  createUser(payload: {
    email: string;
    name?: string;
    deviceId?: string;
    initialTokens?: number;
    resellerId?: string;
    resellerCode?: string;
  }): BridgeUser {
    const email = payload.email.trim();
    const existing = this.findUserByIdOrEmail(email);
    if (existing) {
      return existing;
    }

    const id = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = Date.now();
    const initialTokens = payload.initialTokens !== undefined ? payload.initialTokens : this.data.settings.welcomeTokens;

    const newUser: BridgeUser = {
      id,
      email,
      name: payload.name?.trim() || email.split('@')[0] || 'User',
      tokens: initialTokens,
      deviceId: payload.deviceId || '',
      ...(payload.resellerId ? { resellerId: payload.resellerId } : {}),
      ...(payload.resellerCode ? { resellerCode: payload.resellerCode } : {}),
      registeredAt: now,
      lastActiveAt: now,
      subscription: {
        status: 'none',
        planId: '',
        planName: '',
        trafficTotalGB: 0,
        trafficTotalBytes: 0,
        trafficUsedBytes: 0,
        trafficRemainingBytes: 0,
        expiryTime: 0,
        remainingDays: 0,
        clientEmail: '',
        clientUuid: '',
        inboundId: 0,
        inboundRemark: '',
        inboundProtocol: '',
        inboundPort: 0,
        configUri: '',
        subUrl: '',
        subscribedAt: 0,
      },
    };

    this.data.users[id] = newUser;

    // Record welcome bonus transaction
    if (initialTokens > 0) {
      this.addTransaction({
        userId: id,
        type: 'welcome',
        amountTokens: initialTokens,
        description: 'هدیه خوش‌آمدگویی و تست اپلیکیشن',
      });
    }

    this.saveToDisk();
    return newUser;
  }

  updateUser(user: BridgeUser): BridgeUser {
    this.data.users[user.id] = { ...user, lastActiveAt: Date.now() };
    this.saveToDisk();
    return this.data.users[user.id];
  }

  deleteUser(userId: string): boolean {
    if (this.data.users[userId]) {
      delete this.data.users[userId];
      this.saveToDisk();
      return true;
    }
    return false;
  }

  // --- Wallet & Transactions Management ---
  addTransaction(item: { userId: string; type: BridgeWalletTransaction['type']; amountTokens: number; description: string }): BridgeWalletTransaction {
    if (!this.data.transactions) this.data.transactions = [];
    const tx: BridgeWalletTransaction = {
      id: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      userId: item.userId,
      type: item.type,
      amountTokens: item.amountTokens,
      description: item.description,
      createdAt: Date.now(),
    };
    this.data.transactions.unshift(tx);
    // Keep max 1000 transactions
    if (this.data.transactions.length > 1000) {
      this.data.transactions = this.data.transactions.slice(0, 1000);
    }
    this.saveToDisk();
    return tx;
  }

  getTransactions(userId?: string): BridgeWalletTransaction[] {
    const list = this.data.transactions || [];
    if (!userId) return list;
    return list.filter((t) => t.userId === userId);
  }

  adjustUserTokens(userId: string, deltaTokens: number, type: BridgeWalletTransaction['type'], description: string): { success: boolean; user?: BridgeUser; message?: string } {
    const user = this.findUserByIdOrEmail(userId);
    if (!user) {
      return { success: false, message: 'کاربر یافت نشد.' };
    }
    const newBalance = (user.tokens || 0) + deltaTokens;
    if (newBalance < 0) {
      return { success: false, message: 'موجودی توکن کاربر کافی نیست.' };
    }
    user.tokens = newBalance;
    this.updateUser(user);
    this.addTransaction({
      userId: user.id,
      type,
      amountTokens: deltaTokens,
      description,
    });
    return { success: true, user };
  }

  // --- Gift Codes Management ---
  getGiftCodes(): BridgeGiftCode[] {
    return this.data.settings.giftCodes || [];
  }

  createGiftCode(code: string, tokens: number, maxUses = 100): BridgeGiftCode {
    if (!this.data.settings.giftCodes) this.data.settings.giftCodes = [];
    const cleanCode = code.trim().toUpperCase();
    const existing = this.data.settings.giftCodes.find((g) => g.code === cleanCode);
    if (existing) {
      existing.tokens = tokens;
      existing.maxUses = maxUses;
      existing.isExpired = false;
      this.saveToDisk();
      return existing;
    }
    const newGift: BridgeGiftCode = {
      id: `gift_${Date.now()}`,
      code: cleanCode,
      tokens,
      maxUses,
      usedCount: 0,
      isExpired: false,
      createdAt: Date.now(),
    };
    this.data.settings.giftCodes.push(newGift);
    this.saveToDisk();
    return newGift;
  }

  redeemGiftCode(userId: string, rawCode: string): { success: boolean; tokensAdded: number; newTokens: number; message: string } {
    const user = this.findUserByIdOrEmail(userId);
    if (!user) {
      return { success: false, tokensAdded: 0, newTokens: 0, message: 'کاربر یافت نشد.' };
    }
    const code = rawCode.trim().toUpperCase();
    const gifts = this.getGiftCodes();
    const gift = gifts.find((g) => g.code === code);
    if (!gift) {
      return { success: false, tokensAdded: 0, newTokens: user.tokens, message: 'کد هدیه نامعتبر است.' };
    }
    if (gift.isExpired || gift.usedCount >= gift.maxUses) {
      return { success: false, tokensAdded: 0, newTokens: user.tokens, message: 'مهلت یا ظرفیت استفاده از این کد هدیه به پایان رسیده است.' };
    }

    if (!this.data.redeemedCodes) this.data.redeemedCodes = {};
    const usedUsers = this.data.redeemedCodes[code] || [];
    if (usedUsers.includes(user.id)) {
      return { success: false, tokensAdded: 0, newTokens: user.tokens, message: 'شما قبلاً از این کد هدیه استفاده کرده‌اید.' };
    }

    // Apply tokens
    usedUsers.push(user.id);
    this.data.redeemedCodes[code] = usedUsers;
    gift.usedCount += 1;
    if (gift.usedCount >= gift.maxUses) {
      gift.isExpired = true;
    }

    user.tokens = (user.tokens || 0) + gift.tokens;
    this.updateUser(user);
    this.addTransaction({
      userId: user.id,
      type: 'gift_code',
      amountTokens: gift.tokens,
      description: `اعمال کد هدیه ${code}`,
    });

    this.saveToDisk();
    return {
      success: true,
      tokensAdded: gift.tokens,
      newTokens: user.tokens,
      message: `کد هدیه با موفقیت اعمال شد و ${gift.tokens} توکن به حساب شما افزوده گردید!`,
    };
  }

  // --- Payment Orders Management (Zibal IPG) ---
  createPaymentOrder(order: BridgePaymentOrder): BridgePaymentOrder {
    if (!this.data.orders) this.data.orders = {};
    this.data.orders[order.id] = order;
    this.saveToDisk();
    return order;
  }

  getPaymentOrder(orderId: string): BridgePaymentOrder | undefined {
    return this.data.orders ? this.data.orders[orderId] : undefined;
  }

  findOrderByTrackId(trackId: number): BridgePaymentOrder | undefined {
    if (!this.data.orders) return undefined;
    return Object.values(this.data.orders).find((o) => o.trackId === trackId);
  }

  updatePaymentOrder(order: BridgePaymentOrder): BridgePaymentOrder {
    if (!this.data.orders) this.data.orders = {};
    this.data.orders[order.id] = order;
    this.saveToDisk();
    return order;
  }

  getAllPaymentOrders(): BridgePaymentOrder[] {
    if (!this.data.orders) return [];
    return Object.values(this.data.orders).sort((a, b) => b.createdAt - a.createdAt);
  }

  // --- Card to Card Transfer Orders Management ---
  createCardOrder(order: BridgeCardTransferOrder): BridgeCardTransferOrder {
    if (!this.data.cardOrders) this.data.cardOrders = {};
    this.data.cardOrders[order.id] = order;
    this.saveToDisk();
    return order;
  }

  getCardOrder(orderId: string): BridgeCardTransferOrder | undefined {
    return this.data.cardOrders ? this.data.cardOrders[orderId] : undefined;
  }

  updateCardOrder(order: BridgeCardTransferOrder): BridgeCardTransferOrder {
    if (!this.data.cardOrders) this.data.cardOrders = {};
    this.data.cardOrders[order.id] = order;
    this.saveToDisk();
    return order;
  }

  getAllCardOrders(): BridgeCardTransferOrder[] {
    if (!this.data.cardOrders) return [];
    return Object.values(this.data.cardOrders).sort((a, b) => b.createdAt - a.createdAt);
  }

  approveCardOrder(orderId: string): { success: boolean; order?: BridgeCardTransferOrder; user?: BridgeUser; message: string } {
    const order = this.getCardOrder(orderId);
    if (!order) {
      return { success: false, message: 'رسید پرداخت کارت به کارت یافت نشد.' };
    }
    if (order.status === 'approved') {
      return { success: true, order, message: 'این رسید قبلاً تایید و حساب کاربر شارژ شده است.' };
    }

    order.status = 'approved';
    order.reviewedAt = Date.now();
    this.updateCardOrder(order);

    // Credit user tokens
    const adjustResult = this.adjustUserTokens(
      order.userId,
      order.tokens,
      'topup',
      `واریز کارت به کارت (سفارش ${order.id})`
    );

    return {
      success: true,
      order,
      user: adjustResult.user,
      message: `سفارش کارت به کارت تایید شد و ${order.tokens} توکن به حساب کاربر واریز گردید!`,
    };
  }

  rejectCardOrder(orderId: string, reason?: string): { success: boolean; order?: BridgeCardTransferOrder; message: string } {
    const order = this.getCardOrder(orderId);
    if (!order) {
      return { success: false, message: 'سفارش کارت به کارت یافت نشد.' };
    }
    if (order.status === 'approved') {
      return { success: false, message: 'امکان رد سفارشی که قبلاً تایید شده وجود ندارد.' };
    }

    order.status = 'rejected';
    order.rejectionReason = reason || 'رسید ارسالی نامعتبر است یا وجه به حساب واریز نشده است.';
    order.reviewedAt = Date.now();
    this.updateCardOrder(order);

    return {
      success: true,
      order,
      message: 'سفارش کارت به کارت رد شد.',
    };
  }

  // --- Resellers Management ---
  private generateUniqueResellerCode(): string {
    for (let i = 0; i < 20; i++) {
      const code = `RES-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      if (!this.findResellerByCode(code)) {
        return code;
      }
    }
    return `RES-${Date.now().toString(36).toUpperCase()}`;
  }

  toPublicReseller(r: ResellerAccount): PublicResellerAccount {
    const { passwordHash: _ph, ...rest } = r;
    const users = this.getResellerUsers(r.id);
    const activeSubs = users.filter((u) => u.subscription?.status === 'active').length;
    const quotaRemainingGB = Math.max(0, Number(((r.quotaTotalGB || 0) - (r.quotaUsedGB || 0)).toFixed(2)));
    return {
      ...rest,
      quotaRemainingGB,
      usersCount: users.length,
      activeSubscriptionsCount: activeSubs,
    };
  }

  getAllResellers(): PublicResellerAccount[] {
    if (!this.data.resellers) return [];
    return Object.values(this.data.resellers)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((r) => this.toPublicReseller(r));
  }

  /** رکوردهای قدیمی نماینده‌ها را به ساختار فعلی تبدیل می‌کند (بدون از دست رفتن داده) */
  private normalizeResellers(raw: Record<string, any>): Record<string, ResellerAccount> {
    const out: Record<string, ResellerAccount> = {};
    for (const [key, value] of Object.entries(raw || {})) {
      if (!value || typeof value !== 'object') continue;
      const r: any = { ...value };
      const id = r.id || key;
      const code = String(r.resellerCode || r.connectionCode || '').trim().toUpperCase();
      out[key] = {
        ...r,
        id,
        username: String(r.username || '').trim().toLowerCase(),
        passwordHash: String(r.passwordHash || r.password || ''),
        displayName: String(r.displayName || r.name || r.username || '').trim(),
        brandName: String(r.brandName || r.displayName || r.name || r.username || '').trim(),
        resellerCode: code,
        status: r.status === 'suspended' || r.isActive === false ? 'suspended' : 'active',
        quotaTotalGB:
          Number(r.quotaTotalGB) > 0
            ? Number(r.quotaTotalGB)
            : Number(r.totalQuotaBytes) > 0
              ? Number((Number(r.totalQuotaBytes) / 1073741824).toFixed(2))
              : 0,
        quotaUsedGB:
          Number(r.quotaUsedGB) > 0
            ? Number(r.quotaUsedGB)
            : Number(r.usedQuotaBytes) > 0
              ? Number((Number(r.usedQuotaBytes) / 1073741824).toFixed(2))
              : 0,
        pricePerGBTomans: Number(r.pricePerGBTomans) || 0,
        notes: r.notes || '',
        allowedInboundIds: Array.isArray(r.allowedInboundIds) ? r.allowedInboundIds : [],
        plans: Array.isArray(r.plans) ? r.plans : [],
        createdAt: Number(r.createdAt) || Date.now(),
        updatedAt: Number(r.updatedAt) || Number(r.createdAt) || Date.now(),
      } as ResellerAccount;
    }
    return out;
  }

  findResellerById(id: string): ResellerAccount | undefined {
    if (!id || !this.data.resellers) return undefined;
    return this.data.resellers[id];
  }

  findResellerByUsername(username: string): ResellerAccount | undefined {
    if (!username || !this.data.resellers) return undefined;
    const clean = username.trim().toLowerCase();
    return Object.values(this.data.resellers).find((r) =>
      String(r?.username || '').trim().toLowerCase() === clean
    );
  }

  findResellerByCode(code: string): ResellerAccount | undefined {
    if (!code || !this.data.resellers) return undefined;
    const clean = code.trim().toUpperCase();
    return Object.values(this.data.resellers).find((r) =>
      String(r?.resellerCode || (r as any)?.connectionCode || '').trim().toUpperCase() === clean
    );
  }

  createReseller(payload: {
    username: string;
    passwordHash: string;
    displayName: string;
    brandName: string;
    resellerCode?: string;
    quotaTotalGB: number;
    pricePerGBTomans?: number;
    notes?: string;
    allowedInboundIds?: number[];
  }): ResellerAccount {
    if (!this.data.resellers) this.data.resellers = {};
    const now = Date.now();
    const id = `res_${now}_${crypto.randomBytes(2).toString('hex')}`;
    const code = (payload.resellerCode || '').trim().toUpperCase() || this.generateUniqueResellerCode();
    const initialPlans: BridgePlan[] = this.getPlans()
      .filter((p) => p.trafficGB > 0)
      .map((p) => ({ ...p, id: `${id}_${p.id}` }));
    const cleanAllowedIds = Array.isArray(payload.allowedInboundIds)
      ? Array.from(new Set(payload.allowedInboundIds.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n > 0)))
      : [];

    const account: ResellerAccount = {
      id,
      username: payload.username.trim().toLowerCase(),
      passwordHash: payload.passwordHash,
      displayName: payload.displayName.trim(),
      brandName: payload.brandName.trim(),
      resellerCode: code,
      status: 'active',
      quotaTotalGB: Math.max(0, Number(payload.quotaTotalGB) || 0),
      quotaUsedGB: 0,
      pricePerGBTomans:
        payload.pricePerGBTomans !== undefined
          ? Math.max(0, Number(payload.pricePerGBTomans) || 0)
          : this.data.settings.resellerDefaultPricePerGB || 2500,
      notes: payload.notes || '',
      allowedInboundIds: cleanAllowedIds,
      plans: initialPlans,
      createdAt: now,
      updatedAt: now,
    };

    this.data.resellers[id] = account;
    if (account.quotaTotalGB > 0) {
      this.addResellerQuotaLog({
        resellerId: account.id,
        resellerBrandName: account.brandName,
        type: 'admin_grant',
        deltaGB: account.quotaTotalGB,
        balanceAfterGB: account.quotaTotalGB,
        description: `تخصیص اولیه ${account.quotaTotalGB} GB هنگام ساخت حساب نمایندگی`,
      });
    }
    this.saveToDisk();
    return account;
  }

  updateReseller(id: string, patch: Partial<ResellerAccount>): ResellerAccount | undefined {
    if (!this.data.resellers || !this.data.resellers[id]) return undefined;
    this.data.resellers[id] = {
      ...this.data.resellers[id],
      ...patch,
      updatedAt: Date.now(),
    };
    this.saveToDisk();
    return this.data.resellers[id];
  }

  deleteReseller(id: string): boolean {
    if (!this.data.resellers || !this.data.resellers[id]) return false;
    delete this.data.resellers[id];
    this.saveToDisk();
    return true;
  }

  getResellerUsers(resellerId: string): BridgeUser[] {
    return Object.values(this.data.users)
      .filter((u) => u.resellerId === resellerId)
      .sort((a, b) => b.registeredAt - a.registeredAt);
  }

  getResellerPlans(resellerId: string): BridgePlan[] {
    const r = this.findResellerById(resellerId);
    if (!r) return this.getPlans();
    if (Array.isArray(r.plans) && r.plans.length > 0) {
      return r.plans;
    }
    return this.getPlans();
  }

  saveResellerPlans(resellerId: string, plans: BridgePlan[]): BridgePlan[] {
    const r = this.findResellerById(resellerId);
    if (!r) return [];
    r.plans = plans;
    r.updatedAt = Date.now();
    this.saveToDisk();
    return r.plans;
  }

  private addResellerQuotaLog(item: Omit<ResellerQuotaLog, 'id' | 'createdAt'>): ResellerQuotaLog {
    if (!this.data.resellerQuotaLogs) this.data.resellerQuotaLogs = [];
    const entry: ResellerQuotaLog = {
      id: `rlog_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      ...item,
      createdAt: Date.now(),
    };
    this.data.resellerQuotaLogs.unshift(entry);
    if (this.data.resellerQuotaLogs.length > 1000) {
      this.data.resellerQuotaLogs = this.data.resellerQuotaLogs.slice(0, 1000);
    }
    return entry;
  }

  getResellerQuotaLogs(resellerId?: string): ResellerQuotaLog[] {
    const list = this.data.resellerQuotaLogs || [];
    if (!resellerId) return list;
    return list.filter((l) => l.resellerId === resellerId);
  }

  adjustResellerQuota(
    resellerId: string,
    deltaGB: number,
    type: ResellerQuotaLog['type'],
    description: string
  ): { success: boolean; reseller?: PublicResellerAccount; message?: string } {
    const r = this.findResellerById(resellerId);
    if (!r) return { success: false, message: 'حساب نمایندگی یافت نشد.' };
    const nextTotal = Number(((r.quotaTotalGB || 0) + deltaGB).toFixed(2));
    if (nextTotal < (r.quotaUsedGB || 0)) {
      return { success: false, message: 'حجم کل نماینده نمی‌تواند کمتر از حجم مصرف‌شده فعلی باشد.' };
    }
    r.quotaTotalGB = nextTotal;
    r.updatedAt = Date.now();
    const balanceAfter = Math.max(0, Number((r.quotaTotalGB - (r.quotaUsedGB || 0)).toFixed(2)));
    this.addResellerQuotaLog({
      resellerId: r.id,
      resellerBrandName: r.brandName,
      type,
      deltaGB,
      balanceAfterGB: balanceAfter,
      description,
    });
    this.saveToDisk();
    return { success: true, reseller: this.toPublicReseller(r) };
  }

  consumeResellerQuota(
    resellerId: string,
    trafficGB: number,
    userEmail: string,
    planName: string
  ): { success: boolean; reseller?: PublicResellerAccount; message?: string } {
    const r = this.findResellerById(resellerId);
    if (!r) return { success: false, message: 'حساب نمایندگی یافت نشد.' };
    const rem = Math.max(0, Number(((r.quotaTotalGB || 0) - (r.quotaUsedGB || 0)).toFixed(2)));
    if (rem < trafficGB) {
      return { success: false, message: 'حجم باقی‌مانده نمایندگی کافی نیست.' };
    }
    r.quotaUsedGB = Number(((r.quotaUsedGB || 0) + trafficGB).toFixed(2));
    r.updatedAt = Date.now();
    const balanceAfter = Math.max(0, Number((r.quotaTotalGB - r.quotaUsedGB).toFixed(2)));
    this.addResellerQuotaLog({
      resellerId: r.id,
      resellerBrandName: r.brandName,
      type: 'user_purchase',
      deltaGB: -trafficGB,
      balanceAfterGB: balanceAfter,
      description: `فروش اشتراک «${planName}» به کاربر ${userEmail}`,
    });
    this.saveToDisk();
    return { success: true, reseller: this.toPublicReseller(r) };
  }

  getResellerQuotaPackages(): ResellerQuotaPackage[] {
    if (!Array.isArray(this.data.settings.resellerQuotaPackages) || this.data.settings.resellerQuotaPackages.length === 0) {
      this.data.settings.resellerQuotaPackages = [...DEFAULT_RESELLER_QUOTA_PACKAGES];
    }
    return this.data.settings.resellerQuotaPackages;
  }

  setResellerQuotaPackages(packages: ResellerQuotaPackage[], defaultPricePerGB?: number) {
    this.data.settings.resellerQuotaPackages = packages;
    if (defaultPricePerGB !== undefined && Number.isFinite(defaultPricePerGB)) {
      this.data.settings.resellerDefaultPricePerGB = Math.max(0, Number(defaultPricePerGB));
    }
    this.saveToDisk();
  }

  createResellerQuotaOrder(order: ResellerQuotaOrder): ResellerQuotaOrder {
    if (!this.data.resellerQuotaOrders) this.data.resellerQuotaOrders = {};
    this.data.resellerQuotaOrders[order.id] = order;
    this.saveToDisk();
    return order;
  }

  getAllResellerQuotaOrders(): ResellerQuotaOrder[] {
    if (!this.data.resellerQuotaOrders) return [];
    return Object.values(this.data.resellerQuotaOrders).sort((a, b) => b.createdAt - a.createdAt);
  }

  getResellerQuotaOrders(resellerId: string): ResellerQuotaOrder[] {
    return this.getAllResellerQuotaOrders().filter((o) => o.resellerId === resellerId);
  }

  approveResellerQuotaOrder(orderId: string): {
    success: boolean;
    order?: ResellerQuotaOrder;
    reseller?: PublicResellerAccount;
    message: string;
  } {
    const order = this.data.resellerQuotaOrders?.[orderId];
    if (!order) return { success: false, message: 'سفارش حجم نمایندگی یافت نشد.' };
    if (order.status === 'approved') {
      return { success: true, order, message: 'این سفارش قبلاً تایید شده است.' };
    }
    const adj = this.adjustResellerQuota(
      order.resellerId,
      order.trafficGB,
      'order_approved',
      `تایید خرید عمده ${order.trafficGB} GB (سفارش ${order.id})`
    );
    if (!adj.success) {
      return { success: false, message: adj.message || 'خطا در شارژ سهمیه نماینده' };
    }
    order.status = 'approved';
    order.reviewedAt = Date.now();
    this.saveToDisk();
    return {
      success: true,
      order,
      reseller: adj.reseller,
      message: `سفارش تایید شد و ${order.trafficGB} گیگابایت به سهمیه «${order.resellerBrandName}» اضافه گردید.`,
    };
  }

  rejectResellerQuotaOrder(
    orderId: string,
    rejectionReason?: string
  ): { success: boolean; order?: ResellerQuotaOrder; message: string } {
    const order = this.data.resellerQuotaOrders?.[orderId];
    if (!order) return { success: false, message: 'سفارش یافت نشد.' };
    if (order.status === 'approved') {
      return { success: false, message: 'امکان رد سفارش تاییدشده وجود ندارد.' };
    }
    order.status = 'rejected';
    order.rejectionReason = rejectionReason || 'پرداخت تایید نشد.';
    order.reviewedAt = Date.now();
    this.saveToDisk();
    return { success: true, order, message: 'سفارش خرید حجم رد شد.' };
  }
}


export const bridgeStore = new BridgeStoreManager();

