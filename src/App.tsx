import React, { useState, useEffect } from 'react';
import { Settings, Calculator, RefreshCw, Download, Globe, DollarSign, Percent, ArrowRightLeft, Printer, Sun, Moon } from 'lucide-react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { 
  Currency, Language, CalculationMode, Platform, Gateway, CalculatorState, SavedScenario
} from './types';

ChartJS.register(ArcElement, Tooltip, Legend);
import { PLATFORM_FEES, GATEWAY_FEES, CURRENCY_SYMBOLS, TRANSLATIONS } from './data';
import { calculateFinancials, exportToCSV } from './utils';

const PLATFORMS: Platform[] = [
  'Shopify', 'WooCommerce', 'Etsy', 'eBay', 'Amazon FBA', 
  'Salla', 'Zid', 'Amazon KSA/UAE', 'Noon Seller'
];

const GATEWAYS: Gateway[] = [
  'Stripe', 'PayPal', 'Mada', 'Visa/MC', 'Tabby/Tamara', 'None'
];

const CURRENCIES: Currency[] = ['USD', 'SAR', 'AED', 'EUR'];

const initialState: CalculatorState = {
  currency: 'USD',
  language: 'en',
  mode: 'standard',
  platform: 'Shopify',
  gateway: 'Stripe',
  taxRate: 0,
  sellingPrice: 100,
  targetMargin: 20,
  cogs: 30,
  shipping: 10,
  marketing: 5,
  platformFeePerc: PLATFORM_FEES['Shopify'].percentageFee,
  platformFeeFixed: PLATFORM_FEES['Shopify'].fixedFee,
  gatewayFeePerc: GATEWAY_FEES['Stripe'].percentageFee,
  gatewayFeeFixed: GATEWAY_FEES['Stripe'].fixedFee
};

export default function App() {
  const [state, setState] = useState<CalculatorState>(initialState);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showCookieConsent, setShowCookieConsent] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('cookie_consent_accepted');
    if (!consent) {
      setShowCookieConsent(true);
    }
  }, []);

  const acceptCookie = () => {
    localStorage.setItem('cookie_consent_accepted', 'true');
    setShowCookieConsent(false);
  };
  
  const t = TRANSLATIONS[state.language];
  const sym = CURRENCY_SYMBOLS[state.currency];
  
  const isRTL = state.language === 'ar';

  // Theme state: dark / light (normal)
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const stored = localStorage.getItem('calculator_theme');
      return (stored as 'dark' | 'light') || 'dark';
    } catch {
      return 'dark';
    }
  });

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    try {
      localStorage.setItem('calculator_theme', nextTheme);
    } catch {
      // ignore
    }
  };

  // Currency auto-converter state
  const [convFrom, setConvFrom] = useState<Currency>('USD');
  const [convTo, setConvTo] = useState<Currency>('SAR');
  const [exchangeRate, setExchangeRate] = useState<number | null>(null);
  const [isFetchingRates, setIsFetchingRates] = useState(false);
  const [rateFetchError, setRateFetchError] = useState<string | null>(null);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchRates = async () => {
      setIsFetchingRates(true);
      setRateFetchError(null);
      try {
        const res = await fetch(`https://open.er-api.com/v6/latest/${convFrom}`);
        if (!res.ok) throw new Error('Network response was not ok');
        const data = await res.json();
        if (data && data.rates && data.rates[convTo] !== undefined) {
          if (active) {
            setExchangeRate(data.rates[convTo]);
          }
        } else {
          throw new Error('Invalid exchange rate structure');
        }
      } catch (err) {
        if (active) {
          setRateFetchError(t.fetchError);
          setExchangeRate(null);
        }
      } finally {
        if (active) {
          setIsFetchingRates(false);
        }
      }
    };

    fetchRates();
    return () => {
      active = false;
    };
  }, [convFrom, convTo, t.fetchError]);

  const handleConvertCosts = () => {
    if (exchangeRate === null) return;
    
    if (window.confirm(t.convertConfirm)) {
      setState(prev => ({
        ...prev,
        cogs: parseFloat((prev.cogs * exchangeRate).toFixed(2)),
        shipping: parseFloat((prev.shipping * exchangeRate).toFixed(2)),
        marketing: parseFloat((prev.marketing * exchangeRate).toFixed(2)),
        currency: convTo // Switch primary calculator currency to target
      }));
      setShowSuccessMessage(true);
      setTimeout(() => setShowSuccessMessage(false), 4000);
    }
  };
  
  useEffect(() => {
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    document.documentElement.lang = state.language;
  }, [state.language, isRTL]);

  const handleStateChange = (key: keyof CalculatorState, value: any) => {
    setState(prev => {
      const next = { ...prev, [key]: value };
      if (key === 'platform') {
        next.platformFeePerc = PLATFORM_FEES[value as Platform].percentageFee;
        next.platformFeeFixed = PLATFORM_FEES[value as Platform].fixedFee;
      }
      if (key === 'gateway') {
        next.gatewayFeePerc = GATEWAY_FEES[value as Gateway].percentageFee;
        next.gatewayFeeFixed = GATEWAY_FEES[value as Gateway].fixedFee;
      }
      return next;
    });
  };

  // --- Saved Scenarios (Scenario Comparer) ---
  const [scenarios, setScenarios] = useState<SavedScenario[]>(() => {
    try {
      const stored = localStorage.getItem('saved_pricing_scenarios');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });
  const [newScenarioName, setNewScenarioName] = useState('');
  const [compareIdA, setCompareIdA] = useState('');
  const [compareIdB, setCompareIdB] = useState('');
  const [scenarioToast, setScenarioToast] = useState('');

  // --- Break-Even & Projections States ---
  const [monthlyOverhead, setMonthlyOverhead] = useState(500);
  const [targetMonthlyProfit, setTargetMonthlyProfit] = useState(2000);
  const [monthlySales, setMonthlySales] = useState(150);

  const results = calculateFinancials(state);

  const saveScenario = () => {
    const defaultLabel = `${state.platform} - ${state.mode === 'standard' ? sym + ' ' + state.sellingPrice : state.targetMargin + '%'}`;
    const name = newScenarioName.trim() || defaultLabel;
    const newScenario: SavedScenario = {
      id: Date.now().toString(),
      name,
      state,
      results
    };
    const updated = [...scenarios, newScenario];
    setScenarios(updated);
    localStorage.setItem('saved_pricing_scenarios', JSON.stringify(updated));
    setNewScenarioName('');
    
    if (!compareIdA) setCompareIdA(newScenario.id);
    else if (!compareIdB && compareIdA !== newScenario.id) setCompareIdB(newScenario.id);

    setScenarioToast(t.scenarioSaved);
    setTimeout(() => setScenarioToast(''), 3000);
  };

  const deleteScenario = (id: string) => {
    const updated = scenarios.filter(s => s.id !== id);
    setScenarios(updated);
    localStorage.setItem('saved_pricing_scenarios', JSON.stringify(updated));
    if (compareIdA === id) setCompareIdA('');
    if (compareIdB === id) setCompareIdB('');
  };

  const clearAllScenarios = () => {
    setScenarios([]);
    localStorage.removeItem('saved_pricing_scenarios');
    setCompareIdA('');
    setCompareIdB('');
  };

  const loadScenarioToCalculator = (sc: SavedScenario) => {
    setState(sc.state);
  };


  const getPriceForMargin = (targetMarginVal: number) => {
    const pFeePerc = state.platformFeePerc / 100;
    const gFeePerc = state.gatewayFeePerc / 100;
    const targetMarginPerc = targetMarginVal / 100;
    const taxMultiplier = 1 + (state.taxRate / 100);
    const taxPerc = 1 - (1 / taxMultiplier);
    const costs = state.cogs + state.shipping + state.marketing;
    const fixedFees = state.platformFeeFixed + state.gatewayFeeFixed;
    
    const denominator = 1 - pFeePerc - gFeePerc - taxPerc - targetMarginPerc;
    if (denominator > 0) {
      return (costs + fixedFees) / denominator;
    }
    return 0;
  };

  const chartData = [
    { name: t.cogs, value: state.cogs, color: '#94a3b8' }, // Slate 400
    { name: t.shipping, value: state.shipping, color: '#fbbf24' }, // Amber 400
    { name: t.marketing, value: state.marketing, color: '#8b5cf6' }, // Violet 500
    { name: t.totalFees, value: results.totalFees, color: '#f43f5e' }, // Rose 500
    { name: t.netProfit, value: Math.max(0, results.netProfit), color: '#34d399' } // Emerald 400
  ];

  return (
    <div className={`min-h-screen ${theme === 'light' ? 'theme-light bg-slate-50 text-slate-800' : 'bg-slate-950 text-slate-200'} font-sans ${isRTL ? 'text-right' : 'text-left'} transition-colors duration-200`}>
      
      {/* JSON-LD Schema */}
      <script type="application/ld+json">
        {JSON.stringify({
          "@context": "https://schema.org",
          "@type": ["WebApplication", "FinancialProduct"],
          "name": "The Universal E-commerce Profit & Reverse Pricing Calculator",
          "applicationCategory": "BusinessApplication",
          "operatingSystem": "All",
          "description": "Calculate global and regional e-commerce platform fees, net profit, and reverse pricing strategies.",
          "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
          }
        })}
      </script>



      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-6 shadow-sm print:hidden">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center font-bold text-slate-900 shadow-lg">
            <Calculator size={24} />
          </div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-100">
            {t.title}
          </h1>
        </div>
        
        <div className="flex gap-4 items-center">
          <select 
            value={state.currency}
            onChange={(e) => handleStateChange('currency', e.target.value)}
            className="bg-slate-800 border-none text-slate-200 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-emerald-500 outline-none cursor-pointer"
          >
            {CURRENCIES.map(c => <option key={c} value={c}>{c} ({CURRENCY_SYMBOLS[c]})</option>)}
          </select>
          <div className="flex bg-slate-800 rounded-md p-1">
            <button 
              onClick={() => handleStateChange('language', 'en')}
              className={`px-3 py-1 text-xs font-semibold rounded transition ${state.language === 'en' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'} cursor-pointer`}
            >
              EN
            </button>
            <button 
              onClick={() => handleStateChange('language', 'ar')}
              className={`px-3 py-1 text-xs font-semibold rounded transition ${state.language === 'ar' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'} cursor-pointer`}
            >
              AR
            </button>
          </div>
          
          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="flex items-center justify-center p-2 rounded-md bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-750 transition cursor-pointer"
            title={theme === 'dark' ? t.themeLight : t.themeDark}
            aria-label="Toggle Theme"
          >
            {theme === 'dark' ? (
              <Sun size={18} className="text-amber-400" />
            ) : (
              <Moon size={18} className="text-indigo-500" />
            )}
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 xl:grid-cols-12 gap-8 print:hidden">
        
        {/* Left Column: Form */}
        <div className="xl:col-span-4 flex flex-col gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl shadow-xl overflow-hidden">
            {/* Mode Switcher */}
            <div className="flex border-b border-slate-800 bg-slate-900/50">
              <button 
                onClick={() => handleStateChange('mode', 'standard')}
                className={`flex-1 py-4 px-4 text-sm font-semibold transition flex items-center justify-center gap-2
                  ${state.mode === 'standard' ? 'bg-slate-900 text-emerald-400 border-b-2 border-emerald-500' : 'text-slate-500 hover:bg-slate-800'}`}
              >
                <DollarSign size={16} />
                {t.standardMode}
              </button>
              <button 
                onClick={() => handleStateChange('mode', 'reverse')}
                className={`flex-1 py-4 px-4 text-sm font-semibold transition flex items-center justify-center gap-2
                  ${state.mode === 'reverse' ? 'bg-slate-900 text-emerald-400 border-b-2 border-emerald-500' : 'text-slate-500 hover:bg-slate-800'}`}
              >
                <RefreshCw size={16} />
                {t.reverseMode}
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t.platform}</label>
                  <select 
                    value={state.platform}
                    onChange={(e) => handleStateChange('platform', e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500 outline-none"
                  >
                    {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <div className="flex gap-2 mt-2">
                    <div className="relative flex-1">
                      <input 
                        type="number" min="0" step="0.1" 
                        value={state.platformFeePerc}
                        onChange={(e) => handleStateChange('platformFeePerc', parseFloat(e.target.value) || 0)}
                        className={`w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-xs text-slate-300 focus:ring-1 focus:ring-emerald-500 outline-none font-mono ${isRTL ? 'pl-6' : 'pr-6'}`}
                        placeholder={t.percentageFee}
                        title={t.percentageFee}
                      />
                      <span className={`absolute top-1.5 ${isRTL ? 'left-2' : 'right-2'} text-slate-500 text-xs`}>%</span>
                    </div>
                    <div className="relative flex-1">
                      <input 
                        type="number" min="0" step="0.1" 
                        value={state.platformFeeFixed}
                        onChange={(e) => handleStateChange('platformFeeFixed', parseFloat(e.target.value) || 0)}
                        className={`w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-xs text-slate-300 focus:ring-1 focus:ring-emerald-500 outline-none font-mono ${isRTL ? 'pl-6' : 'pr-6'}`}
                        placeholder={t.fixedFee}
                        title={t.fixedFee}
                      />
                      <span className={`absolute top-1.5 ${isRTL ? 'left-2' : 'right-2'} text-slate-500 text-xs`}>{sym}</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t.gateway}</label>
                  <select 
                    value={state.gateway}
                    onChange={(e) => handleStateChange('gateway', e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500 outline-none"
                  >
                    {GATEWAYS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                  <div className="flex gap-2 mt-2">
                    <div className="relative flex-1">
                      <input 
                        type="number" min="0" step="0.1" 
                        value={state.gatewayFeePerc}
                        onChange={(e) => handleStateChange('gatewayFeePerc', parseFloat(e.target.value) || 0)}
                        className={`w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-xs text-slate-300 focus:ring-1 focus:ring-emerald-500 outline-none font-mono ${isRTL ? 'pl-6' : 'pr-6'}`}
                        placeholder={t.percentageFee}
                        title={t.percentageFee}
                      />
                      <span className={`absolute top-1.5 ${isRTL ? 'left-2' : 'right-2'} text-slate-500 text-xs`}>%</span>
                    </div>
                    <div className="relative flex-1">
                      <input 
                        type="number" min="0" step="0.1" 
                        value={state.gatewayFeeFixed}
                        onChange={(e) => handleStateChange('gatewayFeeFixed', parseFloat(e.target.value) || 0)}
                        className={`w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-xs text-slate-300 focus:ring-1 focus:ring-emerald-500 outline-none font-mono ${isRTL ? 'pl-6' : 'pr-6'}`}
                        placeholder={t.fixedFee}
                        title={t.fixedFee}
                      />
                      <span className={`absolute top-1.5 ${isRTL ? 'left-2' : 'right-2'} text-slate-500 text-xs`}>{sym}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t.taxRate}</label>
                <div className="relative">
                  <input 
                    type="number" min="0" step="1"
                    value={state.taxRate}
                    onChange={(e) => handleStateChange('taxRate', parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500 outline-none pr-8 font-mono"
                  />
                  <div className="absolute top-2 right-3 text-slate-500"><Percent size={16}/></div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 space-y-4">
                {state.mode === 'standard' ? (
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-emerald-500 uppercase tracking-wider">{t.sellingPrice}</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2 text-emerald-600 font-medium">{sym}</span>
                      <input 
                        type="number" min="0" step="0.01"
                        value={state.sellingPrice}
                        onChange={(e) => handleStateChange('sellingPrice', parseFloat(e.target.value) || 0)}
                        className={`w-full bg-slate-950 border border-slate-700 rounded py-2 text-lg font-bold text-emerald-400 focus:ring-1 focus:ring-emerald-500 outline-none font-mono ${isRTL ? 'pr-10' : 'pl-10'}`}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-amber-500 uppercase tracking-wider">{t.targetMargin}</label>
                    <div className="relative">
                      <input 
                        type="number" min="0" step="1"
                        value={state.targetMargin}
                        onChange={(e) => handleStateChange('targetMargin', parseFloat(e.target.value) || 0)}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-lg font-bold text-amber-400 focus:ring-1 focus:ring-amber-500 outline-none font-mono"
                      />
                      <div className={`absolute top-3 text-amber-600 ${isRTL ? 'left-3' : 'right-3'}`}><Percent size={18}/></div>
                    </div>
                  </div>
                )}
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t.cogs}</label>
                    <div className="relative">
                      <span className={`absolute top-2 text-slate-500 text-sm ${isRTL ? 'right-2' : 'left-2'}`}>{sym}</span>
                      <input 
                        type="number" min="0" step="0.01"
                        value={state.cogs}
                        onChange={(e) => handleStateChange('cogs', parseFloat(e.target.value) || 0)}
                        className={`w-full bg-slate-950 border border-slate-700 rounded py-2 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500 outline-none font-mono ${isRTL ? 'pr-8' : 'pl-8'}`}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t.shipping}</label>
                    <div className="relative">
                      <span className={`absolute top-2 text-slate-500 text-sm ${isRTL ? 'right-2' : 'left-2'}`}>{sym}</span>
                      <input 
                        type="number" min="0" step="0.01"
                        value={state.shipping}
                        onChange={(e) => handleStateChange('shipping', parseFloat(e.target.value) || 0)}
                        className={`w-full bg-slate-950 border border-slate-700 rounded py-2 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500 outline-none font-mono ${isRTL ? 'pr-8' : 'pl-8'}`}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t.marketing}</label>
                  <div className="relative">
                    <span className={`absolute top-2 text-slate-500 text-sm ${isRTL ? 'right-2' : 'left-2'}`}>{sym}</span>
                    <input 
                      type="number" min="0" step="0.01"
                      value={state.marketing}
                      onChange={(e) => handleStateChange('marketing', parseFloat(e.target.value) || 0)}
                      className={`w-full bg-slate-950 border border-slate-700 rounded py-2 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500 outline-none font-mono ${isRTL ? 'pr-8' : 'pl-8'}`}
                    />
                  </div>
                </div>

              </div>
            </div>
          </div>

          {/* Currency Auto-Converter Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl shadow-xl p-6 space-y-4 print:hidden">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 border-b border-slate-800 pb-3">
              <ArrowRightLeft className="text-emerald-500" size={18} />
              {t.converterTitle}
            </h3>

            {/* Selector Fields */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t.fromCurrency}</label>
                <select 
                  value={convFrom}
                  onChange={(e) => setConvFrom(e.target.value as Currency)}
                  className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500 outline-none"
                >
                  {CURRENCIES.map(c => <option key={c} value={c}>{c} ({CURRENCY_SYMBOLS[c]})</option>)}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t.toCurrency}</label>
                <select 
                  value={convTo}
                  onChange={(e) => setConvTo(e.target.value as Currency)}
                  className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500 outline-none"
                >
                  {CURRENCIES.map(c => <option key={c} value={c}>{c} ({CURRENCY_SYMBOLS[c]})</option>)}
                </select>
              </div>
            </div>

            {/* Display Current Live Rate */}
            <div className="bg-slate-950/60 rounded-lg p-3 border border-slate-800/80 flex flex-col gap-1.5 text-center">
              <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                {t.exchangeRateLabel}
              </div>
              {isFetchingRates ? (
                <div className="text-xs text-emerald-400 font-medium animate-pulse py-1">
                  {t.fetchingRates}
                </div>
              ) : rateFetchError ? (
                <div className="text-xs text-rose-400 font-medium py-1">
                  {rateFetchError}
                </div>
              ) : exchangeRate !== null ? (
                <div className="space-y-1">
                  <div className="text-base font-bold font-mono text-emerald-400">
                    1 {convFrom} = {exchangeRate.toFixed(4)} {convTo}
                  </div>
                  {convFrom !== convTo && (
                    <div className="text-[10px] font-mono text-slate-500">
                      1 {convTo} = {(1 / exchangeRate).toFixed(4)} {convFrom}
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            {/* Apply Action Button */}
            <button
              onClick={handleConvertCosts}
              disabled={exchangeRate === null || isFetchingRates}
              className={`w-full py-2.5 px-4 rounded-lg font-bold text-xs transition flex items-center justify-center gap-2 shadow-md uppercase tracking-wider
                ${(exchangeRate === null || isFetchingRates) 
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                  : 'bg-emerald-600 hover:bg-emerald-500 text-slate-950 cursor-pointer'}`}
            >
              <ArrowRightLeft size={14} />
              {isFetchingRates ? t.converting : t.convertBtn}
            </button>

            {/* Success Toast / Notification */}
            {showSuccessMessage && (
              <div className="text-center text-xs font-bold text-emerald-400 animate-bounce">
                ✓ {t.convertSuccess}
              </div>
            )}

            <div className="text-center text-[9px] text-slate-500 italic">
              {t.rateSource}
            </div>
          </div>

          {/* Smart Pricing Tiers Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl shadow-xl p-6 space-y-4 print:hidden">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 border-b border-slate-800 pb-3">
              <Percent className="text-amber-500" size={18} />
              {t.smartPricing}
            </h3>
            <p className="text-[11px] text-slate-400 leading-normal">
              {t.tierDesc}
            </p>
            <div className="space-y-2.5">
              {[
                { label: t.tierLow, value: 15, color: 'text-indigo-400 border-indigo-950/40 bg-indigo-950/10' },
                { label: t.tierMid, value: 25, color: 'text-emerald-400 border-emerald-950/40 bg-emerald-950/10' },
                { label: t.tierHigh, value: 40, color: 'text-amber-400 border-amber-950/40 bg-amber-950/10' },
                { label: t.tierLuxury, value: 60, color: 'text-rose-400 border-rose-950/40 bg-rose-950/10' }
              ].map(tier => {
                const price = getPriceForMargin(tier.value);
                const disabled = price <= 0;
                return (
                  <div key={tier.value} className={`border rounded-lg p-3 flex items-center justify-between transition gap-2 ${tier.color}`}>
                    <div className="flex flex-col">
                      <span className="text-xs font-bold">{tier.label}</span>
                      <span className="text-[10px] text-slate-400 mt-0.5">
                        {disabled ? 'N/A' : `Margin: ${tier.value}%`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black font-mono">
                        {disabled ? '—' : `${sym} ${price.toFixed(2)}`}
                      </span>
                      {!disabled && (
                        <button
                          onClick={() => {
                            setState(prev => ({
                              ...prev,
                              sellingPrice: parseFloat(price.toFixed(2)),
                              targetMargin: tier.value,
                              mode: 'standard'
                            }));
                          }}
                          className="bg-slate-950/80 hover:bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white text-[10px] font-bold px-2 py-1 rounded transition uppercase cursor-pointer"
                        >
                          {t.applyPrice}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

        {/* Right Column: Dashboard */}
        <div className="xl:col-span-8 flex flex-col gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl shadow-xl overflow-hidden">
            <div className="p-6 md:p-8 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
              <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                <Settings className="text-emerald-500" size={24}/>
                {t.results}
              </h2>
              <div className="flex gap-2">
                <button 
                  onClick={() => window.print()}
                  className="bg-emerald-600 hover:bg-emerald-500 text-slate-950 px-4 py-2 rounded-lg font-bold text-sm transition flex items-center gap-2 shadow-sm cursor-pointer"
                >
                  <Printer size={16} />
                  <span>{t.print}</span>
                </button>
                <button 
                  onClick={() => exportToCSV(results, sym, state.language)}
                  className="bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white px-4 py-2 rounded-lg font-semibold text-sm transition flex items-center gap-2 border border-slate-700 shadow-sm"
                >
                  <Download size={16} />
                  <span className="hidden sm:inline">{t.export}</span>
                </button>
              </div>
            </div>

            <div className="p-6 md:p-8">
              {/* Top Highlights */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col items-center justify-center text-center shadow-inner">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                    {state.mode === 'reverse' ? t.sellingPrice : t.netProfit}
                  </p>
                  <p className="text-3xl font-extrabold text-emerald-400 tracking-tight font-mono">
                    {sym} {state.mode === 'reverse' ? results.sellingPrice.toFixed(2) : results.netProfit.toFixed(2)}
                  </p>
                </div>
                
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col items-center justify-center text-center shadow-inner">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">{t.profitMargin}</p>
                  <p className={`text-3xl font-extrabold tracking-tight font-mono ${results.profitMargin < 0 ? 'text-rose-500' : 'text-amber-400'}`}>
                    {results.profitMargin.toFixed(1)}%
                  </p>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col items-center justify-center text-center shadow-inner">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">{t.roi}</p>
                  <p className={`text-3xl font-extrabold tracking-tight font-mono ${results.roi < 0 ? 'text-rose-500' : 'text-indigo-400'}`}>
                    {results.roi.toFixed(1)}%
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Breakdown List */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-100 uppercase tracking-widest border-b border-slate-800 pb-2">
                    {t.chartTitle}
                  </h3>
                  
                  <div className="flex justify-between items-center py-2">
                    <span className="text-slate-300 font-medium">{t.grossRevenue}</span>
                    <span className="text-lg font-bold text-slate-200 font-mono">{sym} {results.grossRevenue.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center py-2 text-sm">
                    <span className="text-slate-400">{t.platformFees}</span>
                    <span className="font-semibold text-rose-500 font-mono">-{sym} {results.platformFees.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center py-2 text-sm">
                    <span className="text-slate-400">{t.gatewayFees}</span>
                    <span className="font-semibold text-rose-500 font-mono">-{sym} {results.gatewayFees.toFixed(2)}</span>
                  </div>

                  {state.taxRate > 0 && (
                    <div className="flex justify-between items-center py-2 text-sm">
                      <span className="text-slate-400">{t.taxAmount}</span>
                      <span className="font-semibold text-rose-500 font-mono">-{sym} {results.taxAmount.toFixed(2)}</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center py-2 text-sm">
                    <span className="text-slate-400">{t.cogs} + {t.shipping} + {t.marketing}</span>
                    <span className="font-semibold text-amber-500 font-mono">
                      -{sym} {(state.cogs + state.shipping + state.marketing).toFixed(2)}
                    </span>
                  </div>

                  <div className="flex justify-between items-center py-3 border-t-2 border-slate-800 mt-2">
                    <span className="text-slate-100 font-bold">{t.netProfit}</span>
                    <span className={`text-xl font-black font-mono ${results.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-500'}`}>
                      {sym} {results.netProfit.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Chart */}
                <div className="h-64 lg:h-full min-h-[250px] flex items-center justify-center relative">
                  <div className="w-full max-w-[250px] mx-auto">
                    <Doughnut 
                      data={{
                        labels: chartData.filter(d => d.value > 0).map(d => d.name),
                        datasets: [
                          {
                            data: chartData.filter(d => d.value > 0).map(d => d.value),
                            backgroundColor: chartData.filter(d => d.value > 0).map(d => d.color),
                            borderWidth: 0,
                          }
                        ]
                      }}
                      options={{
                        cutout: '70%',
                        plugins: {
                          legend: {
                            position: 'bottom',
                            labels: {
                              color: '#94a3b8',
                              padding: 20,
                              font: {
                                size: 12
                              }
                            }
                          },
                          tooltip: {
                            backgroundColor: '#0f172a',
                            titleColor: '#f1f5f9',
                            bodyColor: '#f1f5f9',
                            borderColor: '#1e293b',
                            borderWidth: 1,
                            padding: 12,
                            displayColors: true,
                            callbacks: {
                              label: function(context) {
                                let label = context.label || '';
                                if (label) {
                                  label += ': ';
                                }
                                if (context.parsed !== null) {
                                  label += sym + ' ' + context.parsed.toFixed(2);
                                }
                                return label;
                              }
                            }
                          }
                        }
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Break-Even & Monthly Projections */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl shadow-xl overflow-hidden print:hidden">
            <div className="p-6 border-b border-slate-800 bg-slate-900/50">
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <RefreshCw className="text-indigo-400" size={20} />
                {t.breakEvenTitle}
              </h2>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Inputs */}
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wide">
                      {t.monthlyOverhead}
                    </label>
                    <div className="relative">
                      <span className={`absolute top-2 text-slate-500 text-sm ${isRTL ? 'right-3' : 'left-3'}`}>{sym}</span>
                      <input
                        type="number"
                        min="0"
                        value={monthlyOverhead}
                        onChange={(e) => setMonthlyOverhead(Math.max(0, parseFloat(e.target.value) || 0))}
                        className={`w-full bg-slate-950 border border-slate-800 rounded py-2 text-sm text-slate-200 focus:ring-1 focus:ring-indigo-500 outline-none font-mono ${isRTL ? 'pr-9' : 'pl-9'}`}
                        placeholder={t.monthlyOverheadPlaceholder}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wide">
                      {t.targetMonthlyProfit}
                    </label>
                    <div className="relative">
                      <span className={`absolute top-2 text-slate-500 text-sm ${isRTL ? 'right-3' : 'left-3'}`}>{sym}</span>
                      <input
                        type="number"
                        min="0"
                        value={targetMonthlyProfit}
                        onChange={(e) => setTargetMonthlyProfit(Math.max(0, parseFloat(e.target.value) || 0))}
                        className={`w-full bg-slate-950 border border-slate-800 rounded py-2 text-sm text-slate-200 focus:ring-1 focus:ring-indigo-500 outline-none font-mono ${isRTL ? 'pr-9' : 'pl-9'}`}
                      />
                    </div>
                  </div>
                </div>

                {/* Outputs Indicators */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-950/40 border border-slate-850 rounded-xl p-4 flex flex-col justify-between">
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider leading-tight">
                        {t.breakEvenQty}
                      </p>
                      <p className="text-[9px] text-slate-500 mt-0.5">{t.breakEvenQtyDesc}</p>
                    </div>
                    <p className="text-2xl font-black text-slate-100 font-mono mt-3">
                      {results.netProfit > 0 
                        ? Math.ceil(monthlyOverhead / results.netProfit).toLocaleString() 
                        : '∞'}{' '}
                      <span className="text-[10px] font-normal text-slate-500">{t.units}</span>
                    </p>
                  </div>

                  <div className="bg-slate-950/40 border border-slate-850 rounded-xl p-4 flex flex-col justify-between">
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider leading-tight">
                        {t.targetQty}
                      </p>
                      <p className="text-[9px] text-slate-500 mt-0.5">{t.targetQtyDesc}</p>
                    </div>
                    <p className="text-2xl font-black text-indigo-400 font-mono mt-3">
                      {results.netProfit > 0 
                        ? Math.ceil((monthlyOverhead + targetMonthlyProfit) / results.netProfit).toLocaleString() 
                        : '∞'}{' '}
                      <span className="text-[10px] font-normal text-slate-500">{t.units}</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Slider Projection */}
              <div className="pt-6 border-t border-slate-800/60 space-y-4">
                <div className="flex justify-between items-center text-sm">
                  <span className="font-bold text-slate-300">{t.monthlySalesSlide}</span>
                  <span className="font-black font-mono text-indigo-400 bg-indigo-950/30 border border-indigo-950 px-2 py-0.5 rounded text-xs font-mono">
                    {monthlySales} {t.units}
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="5000"
                  step="5"
                  value={monthlySales}
                  onChange={(e) => setMonthlySales(parseInt(e.target.value))}
                  className="w-full accent-indigo-500 bg-slate-950 h-2 rounded-lg appearance-none cursor-pointer"
                />

                {/* Projection Result */}
                {(() => {
                  const projectedMonthlyNet = (results.netProfit * monthlySales) - monthlyOverhead;
                  const isLoss = projectedMonthlyNet < 0;
                  return (
                    <div className={`p-4 rounded-xl border flex flex-col md:flex-row justify-between items-center gap-3 ${
                      isLoss 
                        ? 'bg-rose-950/10 border-rose-950 text-rose-300' 
                        : 'bg-emerald-950/10 border-emerald-950 text-emerald-300'
                    }`}>
                      <div className="text-center md:text-left">
                        <span className="text-xs font-bold block uppercase tracking-wide text-slate-400">
                          {t.projectedProfit}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {monthlySales} {t.units} × {sym} {results.netProfit.toFixed(2)} - {sym} {monthlyOverhead}
                        </span>
                      </div>
                      <span className={`text-xl font-black font-mono ${isLoss ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {isLoss ? '-' : ''}{sym} {Math.abs(projectedMonthlyNet).toFixed(2)}
                      </span>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Scenario Comparison Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl shadow-xl overflow-hidden print:hidden">
            <div className="p-6 border-b border-slate-800 bg-slate-900/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <ArrowRightLeft className="text-emerald-400" size={20} />
                  {t.compareScenarios}
                </h2>
              </div>
              {scenarios.length > 0 && (
                <button
                  onClick={clearAllScenarios}
                  className="text-[10px] bg-slate-850 hover:bg-rose-950 text-slate-400 hover:text-rose-300 border border-slate-700 hover:border-rose-900 px-3 py-1.5 rounded font-bold uppercase transition cursor-pointer"
                >
                  {t.clearAll}
                </button>
              )}
            </div>

            <div className="p-6 space-y-6">
              {/* Save Scenario Form */}
              <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800/80 flex flex-col md:flex-row gap-4 items-end">
                <div className="flex-1 space-y-1.5 w-full">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t.scenarioName}</label>
                  <input
                    type="text"
                    value={newScenarioName}
                    onChange={(e) => setNewScenarioName(e.target.value)}
                    placeholder={`${state.platform} - ${state.mode === 'standard' ? sym + ' ' + state.sellingPrice : state.targetMargin + '%'}`}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-xs text-slate-200 focus:ring-1 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <button
                  onClick={saveScenario}
                  className="bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs py-2 px-4 rounded-lg shadow uppercase tracking-wider transition w-full md:w-auto h-9 cursor-pointer"
                >
                  {t.saveScenario}
                </button>
              </div>

              {scenarioToast && (
                <div className="text-xs font-bold text-emerald-400 text-center bg-emerald-950/20 border border-emerald-900 py-1.5 rounded animate-pulse">
                  {scenarioToast}
                </div>
              )}

              {scenarios.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500 italic">
                  {t.noScenarios}
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Saved List Chips */}
                  <div className="flex flex-wrap gap-2">
                    {scenarios.map(sc => (
                      <div key={sc.id} className="bg-slate-950 border border-slate-800 rounded-full pl-3 pr-1 py-1 flex items-center gap-2 text-[10px]">
                        <span className="text-slate-300 font-semibold">{sc.name}</span>
                        <div className="flex gap-1">
                          <button
                            onClick={() => loadScenarioToCalculator(sc)}
                            className="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-2 py-0.5 rounded-full text-[9px] cursor-pointer"
                          >
                            {t.applyPrice}
                          </button>
                          <button
                            onClick={() => deleteScenario(sc.id)}
                            className="text-rose-500 hover:text-rose-400 font-bold px-1 text-[9px] cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Comparer Selectors & Table */}
                  <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/40">
                    <div className="grid grid-cols-3 gap-2 bg-slate-900/40 p-3 border-b border-slate-800">
                      <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider self-center pl-2">
                        {t.metric}
                      </div>
                      <div>
                        <select
                          value={compareIdA}
                          onChange={(e) => setCompareIdA(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded p-1.5 text-xs text-slate-200 outline-none"
                        >
                          <option value="">-- {t.scenarioA} --</option>
                          {scenarios.map(sc => (
                            <option key={sc.id} value={sc.id}>{sc.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <select
                          value={compareIdB}
                          onChange={(e) => setCompareIdB(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded p-1.5 text-xs text-slate-200 outline-none"
                        >
                          <option value="">-- {t.scenarioB} --</option>
                          {scenarios.map(sc => (
                            <option key={sc.id} value={sc.id}>{sc.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Table Rows */}
                    {(() => {
                      const scA = scenarios.find(s => s.id === compareIdA);
                      const scB = scenarios.find(s => s.id === compareIdB);

                      if (!scA && !scB) {
                        return (
                          <div className="text-center py-8 text-xs text-slate-600">
                            Select two scenarios above to compare side-by-side.
                          </div>
                        );
                      }

                      const renderMetricRow = (
                        labelStr: string, 
                        valA: any, 
                        valB: any, 
                        formatType: 'currency' | 'percent' | 'text',
                        higherIsBetter: boolean = true
                      ) => {
                        const styleA = "text-center text-xs font-semibold py-2.5 px-3";
                        const styleB = "text-center text-xs font-semibold py-2.5 px-3";
                        
                        let displayA = valA === undefined ? '—' : valA;
                        let displayB = valB === undefined ? '—' : valB;

                        let isBetterA = false;
                        let isBetterB = false;

                        if (typeof valA === 'number' && typeof valB === 'number') {
                          if (valA !== valB) {
                            if (higherIsBetter) {
                              isBetterA = valA > valB;
                              isBetterB = valB > valA;
                            } else {
                              isBetterA = valA < valB;
                              isBetterB = valB < valA;
                            }
                          }

                          if (formatType === 'currency') {
                            displayA = `${sym} ${valA.toFixed(2)}`;
                            displayB = `${sym} ${valB.toFixed(2)}`;
                          } else if (formatType === 'percent') {
                            displayA = `${valA.toFixed(1)}%`;
                            displayB = `${valB.toFixed(1)}%`;
                          }
                        }

                        return (
                          <div className="grid grid-cols-3 border-b border-slate-800/60 hover:bg-slate-900/20 transition">
                            <div className="text-xs text-slate-400 py-2.5 px-4 font-medium flex items-center">
                              {labelStr}
                            </div>
                            <div className={`${styleA} ${isBetterA ? 'text-emerald-400 bg-emerald-950/10' : 'text-slate-300'}`}>
                              {displayA}
                            </div>
                            <div className={`${styleB} ${isBetterB ? 'text-emerald-400 bg-emerald-950/10' : 'text-slate-300'}`}>
                              {displayB}
                            </div>
                          </div>
                        );
                      };

                      return (
                        <div className="divide-y divide-slate-800/40 font-mono">
                          {renderMetricRow(t.platform, scA?.state.platform, scB?.state.platform, 'text')}
                          {renderMetricRow(t.gateway, scA?.state.gateway, scB?.state.gateway, 'text')}
                          {renderMetricRow(t.sellingPrice, scA?.results.sellingPrice, scB?.results.sellingPrice, 'currency', true)}
                          {renderMetricRow(t.totalFees, scA?.results.totalFees, scB?.results.totalFees, 'currency', false)}
                          {renderMetricRow(t.cogs, scA?.state.cogs, scB?.state.cogs, 'currency', false)}
                          {renderMetricRow(t.netProfit, scA?.results.netProfit, scB?.results.netProfit, 'currency', true)}
                          {renderMetricRow(t.profitMargin, scA?.results.profitMargin, scB?.results.profitMargin, 'percent', true)}
                          {renderMetricRow(t.roi, scA?.results.roi, scB?.results.roi, 'percent', true)}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {/* SEO Rich Content Area */}
          <article className="bg-slate-900/40 border border-slate-800/50 rounded-xl p-8 prose prose-invert prose-slate max-w-none">
            <h2 className="text-2xl font-bold text-slate-100 mb-4">{t.seoTitle1}</h2>
            <p className="text-slate-400 leading-relaxed mb-8">{t.seoDesc1}</p>
            
            <h2 className="text-2xl font-bold text-slate-100 mb-4">{t.seoTitle2}</h2>
            <p className="text-slate-400 leading-relaxed">{t.seoDesc2}</p>
          </article>

          {/* Footer with Compliance Links */}
          <footer className="mt-8 pt-8 border-t border-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div>
              &copy; {new Date().getFullYear()} {t.title}. All rights reserved.
            </div>
            <div className="flex gap-4">
              <button 
                onClick={() => setShowPrivacyModal(true)} 
                className="hover:text-slate-300 transition underline cursor-pointer"
              >
                {t.privacyPolicy}
              </button>
              <button 
                onClick={() => setShowTermsModal(true)} 
                className="hover:text-slate-300 transition underline cursor-pointer"
              >
                {t.termsOfService}
              </button>
            </div>
          </footer>
        </div>
      </main>

      {/* Privacy Policy Modal */}
      {showPrivacyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm print:hidden">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl p-6 md:p-8 flex flex-col gap-6">
            <div className="flex justify-between items-center border-b border-slate-800 pb-4">
              <h3 className="text-xl font-bold text-slate-100">{t.privacyPolicyTitle}</h3>
              <button 
                onClick={() => setShowPrivacyModal(false)}
                className="text-slate-400 hover:text-slate-200 p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
              >
                <span className="sr-only">{t.close}</span>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="text-sm text-slate-300 space-y-6 overflow-y-auto pr-2">
              <p className="leading-relaxed text-slate-400">{t.privacyIntro}</p>
              
              <div>
                <h4 className="font-semibold text-slate-100 mb-2">{t.privacyDataTitle}</h4>
                <p className="leading-relaxed text-slate-400">{t.privacyDataContent}</p>
              </div>

              <div>
                <h4 className="font-semibold text-slate-100 mb-2">{t.privacyCookiesTitle}</h4>
                <p className="leading-relaxed text-slate-400">{t.privacyCookiesContent}</p>
              </div>

              <div>
                <h4 className="font-semibold text-slate-100 mb-2">{t.privacyAdTitle}</h4>
                <p className="leading-relaxed text-slate-400">{t.privacyAdContent}</p>
              </div>
            </div>
            <div className="border-t border-slate-800 pt-4 flex justify-end">
              <button 
                onClick={() => setShowPrivacyModal(false)}
                className="bg-emerald-600 hover:bg-emerald-500 text-slate-900 font-bold text-sm px-6 py-2 rounded-lg transition cursor-pointer"
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Terms of Service Modal */}
      {showTermsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm print:hidden">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl p-6 md:p-8 flex flex-col gap-6">
            <div className="flex justify-between items-center border-b border-slate-800 pb-4">
              <h3 className="text-xl font-bold text-slate-100">{t.termsOfServiceTitle}</h3>
              <button 
                onClick={() => setShowTermsModal(false)}
                className="text-slate-400 hover:text-slate-200 p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
              >
                <span className="sr-only">{t.close}</span>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="text-sm text-slate-300 space-y-6 overflow-y-auto pr-2">
              <p className="leading-relaxed text-slate-400">{t.termsIntro}</p>
              
              <div>
                <h4 className="font-semibold text-slate-100 mb-2">{t.termsUsageTitle}</h4>
                <p className="leading-relaxed text-slate-400">{t.termsUsageContent}</p>
              </div>

              <div>
                <h4 className="font-semibold text-slate-100 mb-2">{t.termsDisclaimerTitle}</h4>
                <p className="leading-relaxed text-slate-400">{t.termsDisclaimerContent}</p>
              </div>

              <div>
                <h4 className="font-semibold text-slate-100 mb-2">{t.termsLiabilityTitle}</h4>
                <p className="leading-relaxed text-slate-400">{t.termsLiabilityContent}</p>
              </div>
            </div>
            <div className="border-t border-slate-800 pt-4 flex justify-end">
              <button 
                onClick={() => setShowTermsModal(false)}
                className="bg-emerald-600 hover:bg-emerald-500 text-slate-900 font-bold text-sm px-6 py-2 rounded-lg transition cursor-pointer"
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cookie Consent Banner */}
      {showCookieConsent && (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md z-50 bg-slate-900/95 border border-slate-800/80 rounded-xl shadow-2xl p-4 backdrop-blur-md print:hidden">
          <div className="flex flex-col gap-3">
            <p className="text-xs text-slate-300 leading-relaxed">
              {t.cookieNotice}
              {' '}
              <button 
                onClick={() => setShowPrivacyModal(true)} 
                className="text-emerald-400 hover:underline inline font-medium cursor-pointer"
              >
                {t.privacyPolicy}
              </button>
              {' & '}
              <button 
                onClick={() => setShowTermsModal(true)} 
                className="text-emerald-400 hover:underline inline font-medium cursor-pointer"
              >
                {t.termsOfService}
              </button>
            </p>
            <div className="flex justify-end gap-2">
              <button 
                onClick={acceptCookie}
                className="bg-emerald-600 hover:bg-emerald-500 text-slate-900 font-bold text-xs px-4 py-2 rounded-lg transition cursor-pointer"
              >
                {t.accept}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Report Summary (Visible only during printing) */}
      <div className="hidden print:block text-slate-900 bg-white p-8 min-h-screen font-sans" dir={isRTL ? 'rtl' : 'ltr'}>
        {/* Report Title & Metadata */}
        <div className="flex justify-between items-start border-b-2 border-slate-900 pb-6">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-950 uppercase tracking-tight">{t.printTitle}</h1>
            <p className="text-xs text-slate-500 mt-2 font-mono">
              {isRTL ? 'تاريخ التقرير: ' : 'Report Date: '}{new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })} | {new Date().toLocaleTimeString()}
            </p>
          </div>
          <div className="text-right">
            <span className="text-sm font-bold border border-slate-900 px-3 py-1 bg-slate-100 uppercase rounded">
              {state.currency}
            </span>
          </div>
        </div>

        {/* Inputs & Assumptions Table */}
        <div className="mt-8">
          <h2 className="text-base font-bold text-slate-950 uppercase tracking-wider border-b border-slate-300 pb-2 mb-4">
            {isRTL ? 'مدخلات وإعدادات الحساب' : 'Calculation Inputs & Configuration'}
          </h2>
          <table className="w-full text-sm text-left border-collapse" dir={isRTL ? 'rtl' : 'ltr'}>
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-bold">
                <th className="py-2 text-slate-700">{isRTL ? 'البيان' : 'Parameter'}</th>
                <th className="py-2 text-right text-slate-700">{isRTL ? 'القيمة' : 'Value'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-2.5 text-slate-600 font-medium">{t.platform}</td>
                <td className="py-2.5 text-right font-semibold text-slate-900">
                  {state.platform} ({state.platformFeePerc}% {isRTL ? 'نسبة' : 'perc'} + {sym} {state.platformFeeFixed} {isRTL ? 'ثابت' : 'fixed'})
                </td>
              </tr>
              <tr>
                <td className="py-2.5 text-slate-600 font-medium">{t.gateway}</td>
                <td className="py-2.5 text-right font-semibold text-slate-900">
                  {state.gateway} ({state.gatewayFeePerc}% {isRTL ? 'نسبة' : 'perc'} + {sym} {state.gatewayFeeFixed} {isRTL ? 'ثابت' : 'fixed'})
                </td>
              </tr>
              <tr>
                <td className="py-2.5 text-slate-600 font-medium">{t.taxRate}</td>
                <td className="py-2.5 text-right font-semibold text-slate-900">{state.taxRate}%</td>
              </tr>
              <tr>
                <td className="py-2.5 text-slate-600 font-medium">{isRTL ? 'طريقة الحساب' : 'Calculation Method'}</td>
                <td className="py-2.5 text-right font-semibold text-slate-900">
                  {state.mode === 'standard' ? t.standardMode : t.reverseMode}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 text-slate-600 font-medium">{t.cogs}</td>
                <td className="py-2.5 text-right font-mono font-semibold text-slate-900">{sym} {state.cogs.toFixed(2)}</td>
              </tr>
              <tr>
                <td className="py-2.5 text-slate-600 font-medium">{t.shipping}</td>
                <td className="py-2.5 text-right font-mono font-semibold text-slate-900">{sym} {state.shipping.toFixed(2)}</td>
              </tr>
              <tr>
                <td className="py-2.5 text-slate-600 font-medium">{t.marketing}</td>
                <td className="py-2.5 text-right font-mono font-semibold text-slate-900">{sym} {state.marketing.toFixed(2)}</td>
              </tr>
              {state.mode === 'standard' ? (
                <tr>
                  <td className="py-2.5 text-emerald-800 font-bold">{t.sellingPrice}</td>
                  <td className="py-2.5 text-right font-mono font-extrabold text-emerald-700">{sym} {state.sellingPrice.toFixed(2)}</td>
                </tr>
              ) : (
                <tr>
                  <td className="py-2.5 text-amber-800 font-bold">{t.targetMargin}</td>
                  <td className="py-2.5 text-right font-semibold text-amber-700">{state.targetMargin}%</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Results Highlight Boxes */}
        <div className="mt-8 grid grid-cols-3 gap-6">
          <div className="border border-slate-950 p-4 rounded text-center bg-slate-50">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t.netProfit}</span>
            <div className="text-xl font-bold font-mono text-slate-950 mt-1">
              {sym} {results.netProfit.toFixed(2)}
            </div>
          </div>
          <div className="border border-slate-950 p-4 rounded text-center bg-slate-50">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t.profitMargin}</span>
            <div className="text-xl font-bold font-mono text-slate-950 mt-1">
              {results.profitMargin.toFixed(1)}%
            </div>
          </div>
          <div className="border border-slate-950 p-4 rounded text-center bg-slate-50">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t.roi}</span>
            <div className="text-xl font-bold font-mono text-slate-950 mt-1">
              {results.roi.toFixed(1)}%
            </div>
          </div>
        </div>

        {/* Financial Breakdown Details */}
        <div className="mt-8">
          <h2 className="text-base font-bold text-slate-950 uppercase tracking-wider border-b border-slate-300 pb-2 mb-4">
            {isRTL ? 'التحليل المالي التفصيلي' : 'Detailed Financial Breakdown'}
          </h2>
          <table className="w-full text-sm border-collapse text-left" dir={isRTL ? 'rtl' : 'ltr'}>
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-bold">
                <th className="py-2 text-slate-700">{isRTL ? 'البند' : 'Line Item'}</th>
                <th className="py-2 text-right text-slate-700">{isRTL ? 'القيمة' : 'Amount'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-2.5 text-slate-600 font-medium">{t.grossRevenue}</td>
                <td className="py-2.5 text-right font-mono font-semibold text-slate-900">{sym} {results.grossRevenue.toFixed(2)}</td>
              </tr>
              <tr>
                <td className="py-2.5 text-slate-600 font-medium">{t.cogs}</td>
                <td className="py-2.5 text-right font-mono text-slate-500">-{sym} {state.cogs.toFixed(2)}</td>
              </tr>
              <tr>
                <td className="py-2.5 text-slate-600 font-medium">{t.shipping}</td>
                <td className="py-2.5 text-right font-mono text-slate-500">-{sym} {state.shipping.toFixed(2)}</td>
              </tr>
              <tr>
                <td className="py-2.5 text-slate-600 font-medium">{t.marketing}</td>
                <td className="py-2.5 text-right font-mono text-slate-500">-{sym} {state.marketing.toFixed(2)}</td>
              </tr>
              <tr>
                <td className="py-2.5 text-slate-600 font-medium">{t.platformFees}</td>
                <td className="py-2.5 text-right font-mono text-rose-700">-{sym} {results.platformFees.toFixed(2)}</td>
              </tr>
              <tr>
                <td className="py-2.5 text-slate-600 font-medium">{t.gatewayFees}</td>
                <td className="py-2.5 text-right font-mono text-rose-700">-{sym} {results.gatewayFees.toFixed(2)}</td>
              </tr>
              {state.taxRate > 0 && (
                <tr>
                  <td className="py-2.5 text-slate-600 font-medium">{t.taxAmount}</td>
                  <td className="py-2.5 text-right font-mono text-rose-700">-{sym} {results.taxAmount.toFixed(2)}</td>
                </tr>
              )}
              <tr className="border-t border-slate-900 font-bold bg-slate-100/50">
                <td className="py-3 text-slate-950 font-extrabold">{t.netProfit}</td>
                <td className={`py-3 text-right font-mono font-black ${results.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {sym} {results.netProfit.toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Disclaimer / Notes section */}
        <div className="mt-12 border-t border-slate-300 pt-6 text-[10px] text-slate-500 leading-relaxed font-sans">
          <p className="font-bold mb-1">{isRTL ? 'إخلاء المسؤولية المالي والتجاري:' : 'Financial & Commercial Disclaimer:'}</p>
          <p>{t.termsDisclaimerContent}</p>
          <p className="mt-4 text-center text-slate-400 font-mono text-[9px]">
            {isRTL 
              ? 'تم الإنشاء بواسطة حاسبة أرباح وتسعير التجارة الإلكترونية | https://ai.studio/build' 
              : 'Generated via E-commerce Profit & Pricing Calculator | https://ai.studio/build'}
          </p>
        </div>
      </div>

    </div>
  );
}

