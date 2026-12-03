import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import {
  BridgePlan,
  BridgeSettings,
  BridgeUser,
  BridgeWalletTransaction,
  BridgeGiftCode,
  BridgePaymentOrder,
  BridgeCardTransferOrder,
  BridgeWalletPackage,
  BridgeReseller,
  ResellerQuotaPurchase,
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

const DEFAULT_SETTINGS: BridgeSettings = {
  apiKey: 'bridge_secret_key_2026',
  adminUsername: 'admin',
  adminPassword: 'admin',
  brandName: 'چشمک VPN',
  appBrandName: 'چشمک VPN',
  defaultInboundId: 1,
  welcomeTokens: 1000,
  freeTrialTrafficGB: 1,
  freeTrialDays: 3,
  sanaeiPanelUrl: '',
  sanaeiWebBasePath: '/',
  sanaeiUsername: '',
  sanaeiPassword: '',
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
  resellers?: Record<string, BridgeReseller>;
  resellerQuotaPurchases?: ResellerQuotaPurchase[];
}

class BridgeStoreManager {
  private data: BridgeDatabase;

  constructor() {
    this.data = this.loadFromDisk();
    if (!this.data.settings.authSecret) {
      this.data.settings.authSecret = crypto.randomBytes(32).toString('hex');
      this.saveToDisk();
    }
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
          resellers: parsed.resellers || {},
          resellerQuotaPurchases: parsed.resellerQuotaPurchases || [],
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
      resellerQuotaPurchases: [],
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
      if (payload.resellerId && !existing.resellerId) {
        existing.resellerId = payload.resellerId;
        existing.resellerCode = payload.resellerCode;
        this.saveToDisk();
      }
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
      resellerId: payload.resellerId,
      resellerCode: payload.resellerCode,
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

  // --- Auth Secret ---
  getAuthSecret(): string {
    if (!this.data.settings.authSecret) {
      this.data.settings.authSecret = crypto.randomBytes(32).toString('hex');
      this.saveToDisk();
    }
    return this.data.settings.authSecret;
  }

  // --- Resellers Management ---
  private generateResellerCode(username: string): string {
    const clean = username.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6) || 'RSL';
    const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
    return `RSL-${clean}-${rand}`;
  }

  getAllResellers(): BridgeReseller[] {
    if (!this.data.resellers) return [];
    return Object.values(this.data.resellers).sort((a, b) => b.createdAt - a.createdAt);
  }

  getResellerById(id: string): BridgeReseller | undefined {
    return this.data.resellers ? this.data.resellers[id] : undefined;
  }

  findResellerByUsername(username: string): BridgeReseller | undefined {
    if (!this.data.resellers) return undefined;
    const clean = username.trim().toLowerCase();
    return Object.values(this.data.resellers).find((r) => r.username.toLowerCase() === clean);
  }

  findResellerByConnectionCode(code: string): BridgeReseller | undefined {
    if (!this.data.resellers || !code) return undefined;
    const clean = code.trim();
    return Object.values(this.data.resellers).find(
      (r) => r.connectionCode === clean || r.id === clean
    );
  }

  createReseller(params: {
    username: string;
    password: string;
    name?: string;
    allowedInboundIds: number[];
    initialQuotaGB: number;
  }): BridgeReseller {
    if (!this.data.resellers) this.data.resellers = {};
    const cleanUsername = params.username.trim().toLowerCase();
    if (!cleanUsername) {
      throw new Error('نام کاربری نماینده الزامی است.');
    }
    if (!params.password || params.password.length < 3) {
      throw new Error('رمز عبور نماینده باید حداقل ۳ کاراکتر باشد.');
    }
    if (this.findResellerByUsername(cleanUsername)) {
      throw new Error(`نماینده با نام کاربری «${cleanUsername}» قبلاً ثبت شده است.`);
    }

    const now = Date.now();
    const id = `rsl_${now}_${Math.random().toString(36).substring(2, 6)}`;
    const quotaGB = Math.max(0, Number(params.initialQuotaGB) || 0);
    const quotaBytes = Math.round(quotaGB * 1024 * 1024 * 1024);
    const allowedIds = Array.from(
      new Set(
        (params.allowedInboundIds || [])
          .map((n) => Number(n))
          .filter((n) => Number.isFinite(n) && n > 0)
      )
    );

    const reseller: BridgeReseller = {
      id,
      username: cleanUsername,
      password: params.password,
      name: params.name?.trim() || cleanUsername,
      isActive: true,
      connectionCode: this.generateResellerCode(cleanUsername),
      allowedInboundIds: allowedIds,
      totalQuotaBytes: quotaBytes,
      usedQuotaBytes: 0,
      createdAt: now,
      updatedAt: now,
    };

    this.data.resellers[id] = reseller;

    if (quotaGB > 0) {
      if (!this.data.resellerQuotaPurchases) this.data.resellerQuotaPurchases = [];
      this.data.resellerQuotaPurchases.unshift({
        id: `rqp_${now}_${Math.random().toString(36).substring(2, 6)}`,
        resellerId: id,
        resellerUsername: cleanUsername,
        amountGB: quotaGB,
        amountBytes: quotaBytes,
        type: 'initial',
        status: 'approved',
        note: 'سهمیه اولیه هنگام ایجاد حساب نماینده',
        createdAt: now,
        reviewedAt: now,
      });
    }

    this.saveToDisk();
    return reseller;
  }

  updateReseller(id: string, partial: Partial<BridgeReseller>): BridgeReseller | undefined {
    const existing = this.getResellerById(id);
    if (!existing) return undefined;
    const updated: BridgeReseller = {
      ...existing,
      ...partial,
      id: existing.id,
      updatedAt: Date.now(),
    };
    if (partial.allowedInboundIds) {
      updated.allowedInboundIds = Array.from(
        new Set(
          partial.allowedInboundIds
            .map((n) => Number(n))
            .filter((n) => Number.isFinite(n) && n > 0)
        )
      );
    }
    this.data.resellers![id] = updated;
    this.saveToDisk();
    return updated;
  }

  deleteReseller(id: string): boolean {
    if (this.data.resellers && this.data.resellers[id]) {
      delete this.data.resellers[id];
      this.saveToDisk();
      return true;
    }
    return false;
  }

  regenerateResellerConnectionCode(id: string): BridgeReseller | undefined {
    const existing = this.getResellerById(id);
    if (!existing) return undefined;
    return this.updateReseller(id, {
      connectionCode: this.generateResellerCode(existing.username),
    });
  }

  topupResellerQuota(
    id: string,
    amountGB: number,
    note?: string
  ): { reseller: BridgeReseller; purchase: ResellerQuotaPurchase } | undefined {
    const existing = this.getResellerById(id);
    if (!existing) return undefined;
    const gb = Number(amountGB);
    if (!Number.isFinite(gb) || gb <= 0) {
      throw new Error('مقدار حجم باید بیشتر از صفر باشد.');
    }
    const addBytes = Math.round(gb * 1024 * 1024 * 1024);
    const now = Date.now();
    const updated = this.updateReseller(id, {
      totalQuotaBytes: (existing.totalQuotaBytes || 0) + addBytes,
    })!;

    if (!this.data.resellerQuotaPurchases) this.data.resellerQuotaPurchases = [];
    const purchase: ResellerQuotaPurchase = {
      id: `rqp_${now}_${Math.random().toString(36).substring(2, 6)}`,
      resellerId: id,
      resellerUsername: existing.username,
      amountGB: gb,
      amountBytes: addBytes,
      type: 'admin_topup',
      status: 'approved',
      note: note?.trim() || 'افزایش حجم توسط مدیر کل',
      createdAt: now,
      reviewedAt: now,
    };
    this.data.resellerQuotaPurchases.unshift(purchase);
    this.saveToDisk();
    return { reseller: updated, purchase };
  }

  deductResellerQuota(id: string, bytes: number): BridgeReseller | undefined {
    const existing = this.getResellerById(id);
    if (!existing) return undefined;
    const addUsed = Math.max(0, Number(bytes) || 0);
    return this.updateReseller(id, {
      usedQuotaBytes: (existing.usedQuotaBytes || 0) + addUsed,
    });
  }

  createResellerQuotaRequest(
    resellerId: string,
    amountGB: number,
    note?: string
  ): ResellerQuotaPurchase | undefined {
    const reseller = this.getResellerById(resellerId);
    if (!reseller) return undefined;
    const gb = Number(amountGB);
    if (!Number.isFinite(gb) || gb <= 0) {
      throw new Error('مقدار حجم درخواستی باید بیشتر از صفر باشد.');
    }
    const now = Date.now();
    const purchase: ResellerQuotaPurchase = {
      id: `rqp_${now}_${Math.random().toString(36).substring(2, 6)}`,
      resellerId,
      resellerUsername: reseller.username,
      amountGB: gb,
      amountBytes: Math.round(gb * 1024 * 1024 * 1024),
      type: 'request',
      status: 'pending',
      note: note?.trim() || 'درخواست خرید حجم از پنل نماینده',
      createdAt: now,
    };
    if (!this.data.resellerQuotaPurchases) this.data.resellerQuotaPurchases = [];
    this.data.resellerQuotaPurchases.unshift(purchase);
    this.saveToDisk();
    return purchase;
  }

  reviewResellerQuotaRequest(
    purchaseId: string,
    action: 'approve' | 'reject'
  ): { success: boolean; purchase?: ResellerQuotaPurchase; reseller?: BridgeReseller; message: string } {
    if (!this.data.resellerQuotaPurchases) {
      return { success: false, message: 'درخواست یافت نشد.' };
    }
    const purchase = this.data.resellerQuotaPurchases.find((p) => p.id === purchaseId);
    if (!purchase) {
      return { success: false, message: 'درخواست خرید حجم یافت نشد.' };
    }
    if (purchase.status !== 'pending') {
      return { success: false, message: 'این درخواست قبلاً بررسی شده است.' };
    }

    const now = Date.now();
    if (action === 'approve') {
      const reseller = this.getResellerById(purchase.resellerId);
      if (!reseller) {
        return { success: false, message: 'حساب نماینده یافت نشد.' };
      }
      purchase.status = 'approved';
      purchase.reviewedAt = now;
      const updatedReseller = this.updateReseller(reseller.id, {
        totalQuotaBytes: (reseller.totalQuotaBytes || 0) + purchase.amountBytes,
      })!;
      this.saveToDisk();
      return {
        success: true,
        purchase,
        reseller: updatedReseller,
        message: `درخواست ${purchase.amountGB} گیگابایت تایید و به سهمیه نماینده اضافه شد.`,
      };
    } else {
      purchase.status = 'rejected';
      purchase.reviewedAt = now;
      this.saveToDisk();
      return {
        success: true,
        purchase,
        message: 'درخواست خرید حجم رد شد.',
      };
    }
  }

  getResellerQuotaPurchases(resellerId?: string): ResellerQuotaPurchase[] {
    const list = this.data.resellerQuotaPurchases || [];
    if (!resellerId) return list;
    return list.filter((p) => p.resellerId === resellerId);
  }

  getUsersByReseller(resellerId: string): BridgeUser[] {
    return Object.values(this.data.users)
      .filter((u) => u.resellerId === resellerId)
      .sort((a, b) => b.lastActiveAt - a.lastActiveAt);
  }
}


export const bridgeStore = new BridgeStoreManager();

