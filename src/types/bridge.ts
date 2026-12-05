export interface BridgeWalletTransaction {
  id: string;
  userId: string;
  type: 'welcome' | 'gift_code' | 'topup' | 'purchase' | 'admin_adjust';
  amountTokens: number;
  description: string;
  createdAt: number;
}

export interface BridgeGiftCode {
  id: string;
  code: string;
  tokens: number;
  maxUses: number;
  usedCount: number;
  isExpired: boolean;
  createdAt: number;
}

export interface BridgePlan {
  id: string;
  name: string;
  periodDays: number;
  trafficGB: number;
  priceTokens: number;
  priceTomans: number;
  inboundId?: number;
  isPopular?: boolean;
  description: string;
}

export interface BridgeUserSubscription {
  status: 'none' | 'active' | 'expired';
  planId: string;
  planName: string;
  trafficTotalGB: number;
  trafficTotalBytes: number;
  trafficUsedBytes: number;
  trafficRemainingBytes: number;
  trafficUsedGB?: number;
  trafficRemainingGB?: number;
  trafficUsedPercent?: number;
  expiryTime: number; // Unix timestamp in ms
  remainingDays: number;
  isExpired?: boolean;
  expiredReason?: 'none' | 'time_expired' | 'traffic_exhausted' | 'disabled_on_panel' | 'deleted_from_panel';
  lastSyncedAt?: number;
  clientEmail: string;
  clientUuid: string;
  inboundId: number;
  inboundRemark: string;
  inboundProtocol: string;
  inboundPort: number;
  configUri: string; // The vless:// or vmess:// or trojan:// URI for VPN connection
  subUrl: string; // Subscription URL for v2rayNG / Streisand
  subscribedAt: number;
}

export interface BridgeUser {
  id: string;
  email: string;
  name: string;
  tokens: number; // Balance (e.g. 1000 Tokens shown in mobile app header)
  deviceId?: string;
  resellerId?: string;
  resellerCode?: string;
  registeredAt: number;
  lastActiveAt: number;
  subscription?: BridgeUserSubscription;
}

export interface BridgeServerItem {
  id: number;
  inboundId: number;
  name: string;
  location: string;
  countryCode: string;
  flag: string;
  protocol: string;
  network: string;
  security: string;
  port: number;
  pingMs: number;
  isPro: boolean;
  isOnline: boolean;
  supportsSwitch?: boolean;
}

export interface BridgeWalletPackage {
  id: string;
  tokens: number;
  priceTomans: number;
  bonusTokens: number;
  title: string;
  isPopular?: boolean;
}

export interface BridgePaymentOrder {
  id: string; // e.g. ord_12345
  userId: string;
  userEmail: string;
  tokens: number;
  amountTomans: number;
  amountRials: number;
  trackId?: number;
  status: 'pending' | 'paid' | 'failed';
  refNumber?: string | number;
  cardNumber?: string;
  paidAt?: number;
  createdAt: number;
}

export interface BridgeCardTransferOrder {
  id: string; // e.g. c2c_12345
  userId: string;
  userEmail: string;
  userName: string;
  tokens: number;
  amountTomans: number;
  receiptImageBase64?: string;
  receiptImageUrl?: string;
  userNotes?: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  reviewedAt?: number;
  telegramMessageId?: number;
  resellerId?: string;
  resellerCode?: string;
  resellerBrandName?: string;
  createdAt: number;
}

export interface ResellerQuotaPackage {
  id: string;
  title: string;
  trafficGB: number;
  priceTomans: number;
  isPopular?: boolean;
}

export interface ResellerAccount {
  id: string;
  username: string;
  passwordHash: string;
  displayName: string;
  brandName: string;
  resellerCode: string;
  status: 'active' | 'suspended';
  quotaTotalGB: number;
  quotaUsedGB: number;
  pricePerGBTomans: number;
  notes?: string;
  allowedInboundIds?: number[];
  plans: BridgePlan[];
  cardToCardEnabled?: boolean;
  bankCardNumber?: string;
  bankCardOwner?: string;
  bankName?: string;
  telegramBotToken?: string;
  telegramAdminChatId?: string;
  walletPackages?: BridgeWalletPackage[];
  hasCustomBaseApk?: boolean;
  customApkBuiltAt?: number;
  customApkSize?: number;
  createdAt: number;
  updatedAt: number;
}

export interface PublicResellerAccount extends Omit<ResellerAccount, 'passwordHash' | 'telegramBotToken'> {
  quotaRemainingGB: number;
  usersCount: number;
  activeSubscriptionsCount: number;
  telegramBotConfigured?: boolean;
}

export interface ResellerQuotaOrder {
  id: string;
  resellerId: string;
  resellerUsername: string;
  resellerBrandName: string;
  trafficGB: number;
  amountTomans: number;
  paymentRef?: string;
  notes?: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  createdAt: number;
  reviewedAt?: number;
}

export interface ResellerQuotaLog {
  id: string;
  resellerId: string;
  resellerBrandName?: string;
  type: 'admin_grant' | 'admin_deduct' | 'order_approved' | 'user_purchase';
  deltaGB: number;
  balanceAfterGB: number;
  description: string;
  createdAt: number;
}

export interface PanelAuthSession {
  token?: string;
  role: 'admin' | 'reseller';
  username: string;
  displayName: string;
  resellerId?: string;
  resellerCode?: string;
  brandName?: string;
}

/** نشست کاربر وارد‌شده (مدیر اصلی یا نماینده) */
export interface AuthSessionUser extends PanelAuthSession {
  id?: string;
  name?: string;
}

export interface BridgeSettings {
  apiKey: string;
  brandName?: string;
  adminUsername?: string;
  adminPasswordHash?: string;
  adminPassword?: string;
  defaultInboundId: number;
  welcomeTokens: number;
  freeTrialTrafficGB?: number;
  freeTrialDays?: number;
  sanaeiPanelUrl: string;
  sanaeiWebBasePath: string;
  sanaeiUsername: string;
  sanaeiPassword: string;
  sanaeiApiToken?: string;
  sanaeiTwoFactorCode?: string;
  sanaeiSessionCookie?: string;
  sanaeiCachedInbounds?: any[];
  sanaeiLastError?: string;
  sanaeiLastSyncAt?: number;
  allowInsecure: boolean;
  plans: BridgePlan[];
  walletPackages?: BridgeWalletPackage[];
  giftCodes?: BridgeGiftCode[];
  zibalMerchant: string;
  zibalEnabled: boolean;
  zibalCallbackUrl?: string;
  // Card to Card & Telegram Settings
  cardToCardEnabled: boolean;
  bankCardNumber: string;
  bankCardOwner: string;
  bankName: string;
  telegramBotToken: string;
  telegramAdminChatId: string;
  supportTelegramId?: string;
  supportTelegramEnabled?: boolean;
  // Reseller Wholesale Settings
  resellerDefaultPricePerGB?: number;
  resellerQuotaPackages?: ResellerQuotaPackage[];
}



