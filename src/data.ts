import { Platform, Gateway, FeeStructure } from './types';

// Rough estimates for platform fees. 
// Note: Actual fees vary by category, subscription plan, and specific region.
export const PLATFORM_FEES: Record<Platform, FeeStructure> = {
  'Shopify': { fixedFee: 0.30, percentageFee: 2.9 }, // Assuming basic plan + payments
  'WooCommerce': { fixedFee: 0, percentageFee: 0 }, // Self-hosted, fees rely on gateway
  'Etsy': { fixedFee: 0.20, percentageFee: 6.5 },
  'eBay': { fixedFee: 0.30, percentageFee: 13.25 }, // Varies wildly, average base
  'Amazon FBA': { fixedFee: 0, percentageFee: 15 }, // Referral fee + FBA fees handled separately usually, keeping simplified 15% referral
  'Salla': { fixedFee: 0, percentageFee: 0 }, // Salla Plus/Pro are monthly subscriptions, 0% commission usually
  'Zid': { fixedFee: 0, percentageFee: 0 }, // Similar to Salla
  'Amazon KSA/UAE': { fixedFee: 0, percentageFee: 15 },
  'Noon Seller': { fixedFee: 0, percentageFee: 15 } // Approx depending on category
};

export const GATEWAY_FEES: Record<Gateway, FeeStructure> = {
  'Stripe': { fixedFee: 0.30, percentageFee: 2.9 },
  'PayPal': { fixedFee: 0.49, percentageFee: 3.49 }, // US domestic example
  'Mada': { fixedFee: 0, percentageFee: 1.0 }, // ~1% typical for Mada in KSA
  'Visa/MC': { fixedFee: 1.0, percentageFee: 2.5 }, // KSA/UAE typical local gateway
  'Tabby/Tamara': { fixedFee: 0, percentageFee: 6.0 }, // BNPL typically 5-7%
  'None': { fixedFee: 0, percentageFee: 0 }
};

export const CURRENCY_SYMBOLS: Record<string, string> = {
  'USD': '$',
  'SAR': 'SAR',
  'AED': 'AED',
  'EUR': '€'
};

export const TRANSLATIONS = {
  en: {
    title: 'E-commerce Profit & Pricing Calculator',
    standardMode: 'Standard Profit Mode',
    reverseMode: 'Reverse Pricing Mode',
    platform: 'Platform',
    gateway: 'Payment Gateway',
    currency: 'Currency',
    taxRate: 'Tax / VAT Rate (%)',
    cogs: 'Cost of Goods Sold (COGS)',
    shipping: 'Shipping Cost',
    marketing: 'Marketing / CAC',
    sellingPrice: 'Selling Price',
    targetMargin: 'Target Profit Margin (%)',
    calculate: 'Calculate',
    results: 'Financial Breakdown',
    grossRevenue: 'Gross Revenue',
    netProfit: 'Net Profit',
    totalFees: 'Total Fees & Taxes',
    profitMargin: 'Profit Margin',
    roi: 'ROI',
    platformFees: 'Platform Fees',
    gatewayFees: 'Gateway Fees',
    taxAmount: 'Tax Amount',
    export: 'Export to CSV',
    chartTitle: 'Cost vs Profit Breakdown',
    adHeader: 'Header Responsive Ad',
    adSidebar: 'Sidebar In-Feed Ad',
    adArticle: 'Below-Calculator Ad',
    adBottom: 'Bottom Sticky Ad',
    seoTitle1: 'How to price digital products in 2026',
    seoDesc1: 'Pricing digital products requires understanding platform fees, payment gateways, and perceived value. Our calculator helps you find the sweet spot to ensure profitability.',
    seoTitle2: 'E-commerce fee comparison',
    seoDesc2: 'Comparing fees across Shopify, Amazon FBA, WooCommerce, Salla, and Zid is crucial for regional and global success. Always calculate your net margin after CAC and taxes.',
  },
  ar: {
    title: 'حاسبة أرباح وتسعير التجارة الإلكترونية',
    standardMode: 'وضع الربح القياسي',
    reverseMode: 'وضع التسعير العكسي',
    platform: 'المنصة',
    gateway: 'بوابة الدفع',
    currency: 'العملة',
    taxRate: 'نسبة الضريبة (VAT) %',
    cogs: 'تكلفة البضاعة المباعة (COGS)',
    shipping: 'تكلفة الشحن',
    marketing: 'تكلفة التسويق / الاستحواذ',
    sellingPrice: 'سعر البيع',
    targetMargin: 'هامش الربح المستهدف (%)',
    calculate: 'احسب',
    results: 'التحليل المالي',
    grossRevenue: 'إجمالي الإيرادات',
    netProfit: 'صافي الربح',
    totalFees: 'إجمالي الرسوم والضرائب',
    profitMargin: 'هامش الربح',
    roi: 'العائد على الاستثمار (ROI)',
    platformFees: 'رسوم المنصة',
    gatewayFees: 'رسوم بوابة الدفع',
    taxAmount: 'مبلغ الضريبة',
    export: 'تصدير كـ CSV',
    chartTitle: 'تحليل التكاليف مقابل الربح',
    adHeader: 'إعلان متجاوب في الترويسة',
    adSidebar: 'إعلان شريطي جانبي',
    adArticle: 'إعلان أسفل الحاسبة',
    adBottom: 'إعلان لاصق سفلي',
    seoTitle1: 'كيفية تسعير المنتجات الرقمية في 2026',
    seoDesc1: 'يتطلب تسعير المنتجات الرقمية فهم رسوم المنصات، بوابات الدفع، والقيمة المدركة. تساعدك حاسبتنا في العثور على النقطة المثالية لضمان الربحية.',
    seoTitle2: 'مقارنة رسوم التجارة الإلكترونية',
    seoDesc2: 'مقارنة الرسوم عبر شوبيفاي، أمازون FBA، سلة، وزد تعتبر حاسمة للنجاح الإقليمي والعالمي. احسب دائماً الهامش الصافي بعد تكاليف التسويق والضرائب.',
  }
};
