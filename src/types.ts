export type Currency = 'USD' | 'SAR' | 'AED' | 'EUR';
export type Language = 'en' | 'ar';
export type CalculationMode = 'standard' | 'reverse';

export type Platform =
  | 'Shopify'
  | 'WooCommerce'
  | 'Etsy'
  | 'eBay'
  | 'Amazon FBA'
  | 'Salla'
  | 'Zid'
  | 'Amazon KSA/UAE'
  | 'Noon Seller';

export type Gateway = 'Stripe' | 'PayPal' | 'Mada' | 'Visa/MC' | 'Tabby/Tamara' | 'None';

export interface FeeStructure {
  fixedFee: number;
  percentageFee: number;
}

export interface CalculatorState {
  currency: Currency;
  language: Language;
  mode: CalculationMode;
  platform: Platform;
  gateway: Gateway;
  taxRate: number; // 0, 5, 15, or custom

  // Inputs
  sellingPrice: number; // For Standard mode
  targetMargin: number; // For Reverse mode (percentage)
  cogs: number;
  shipping: number;
  marketing: number;
  platformFeePerc: number;
  platformFeeFixed: number;
  gatewayFeePerc: number;
  gatewayFeeFixed: number;
}

export interface CalculationResult {
  sellingPrice: number;
  grossRevenue: number;
  platformFees: number;
  gatewayFees: number;
  taxAmount: number;
  totalFees: number;
  netProfit: number;
  profitMargin: number; // Percentage
  roi: number; // Percentage
}

export interface SavedScenario {
  id: string;
  name: string;
  state: CalculatorState;
  results: CalculationResult;
}

