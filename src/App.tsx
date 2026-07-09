import React, { useState, useEffect } from 'react';
import { Settings, Calculator, RefreshCw, Download, Globe, DollarSign, Percent, ArrowRightLeft } from 'lucide-react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { 
  Currency, Language, CalculationMode, Platform, Gateway, CalculatorState
} from './types';

ChartJS.register(ArcElement, Tooltip, Legend);
import { PLATFORM_FEES, GATEWAY_FEES, CURRENCY_SYMBOLS, TRANSLATIONS } from './data';
import { calculateFinancials, exportToCSV } from './utils';
import { AdSensePlaceholder } from './components/AdSense';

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
  marketing: 5
};

export default function App() {
  const [state, setState] = useState<CalculatorState>(initialState);
  
  const t = TRANSLATIONS[state.language];
  const sym = CURRENCY_SYMBOLS[state.currency];
  
  const isRTL = state.language === 'ar';
  
  useEffect(() => {
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    document.documentElement.lang = state.language;
  }, [state.language, isRTL]);

  const handleStateChange = (key: keyof CalculatorState, value: any) => {
    setState(prev => ({ ...prev, [key]: value }));
  };

  const results = calculateFinancials(state);

  const chartData = [
    { name: t.cogs, value: state.cogs, color: '#94a3b8' }, // Slate 400
    { name: t.shipping, value: state.shipping, color: '#fbbf24' }, // Amber 400
    { name: t.marketing, value: state.marketing, color: '#8b5cf6' }, // Violet 500
    { name: t.totalFees, value: results.totalFees, color: '#f43f5e' }, // Rose 500
    { name: t.netProfit, value: Math.max(0, results.netProfit), color: '#34d399' } // Emerald 400
  ];

  return (
    <div className={`min-h-screen bg-slate-950 text-slate-200 font-sans ${isRTL ? 'text-right' : 'text-left'}`}>
      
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

      {/* Header Ad */}
      <div className="max-w-7xl mx-auto px-4 pt-4">
        <AdSensePlaceholder type="Header Responsive" text={t.adHeader} />
      </div>

      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-6 shadow-sm">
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
            className="bg-slate-800 border-none text-slate-200 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-emerald-500 outline-none"
          >
            {CURRENCIES.map(c => <option key={c} value={c}>{c} ({CURRENCY_SYMBOLS[c]})</option>)}
          </select>
          <div className="flex bg-slate-800 rounded-md p-1">
            <button 
              onClick={() => handleStateChange('language', 'en')}
              className={`px-3 py-1 text-xs font-semibold rounded transition ${state.language === 'en' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
            >
              EN
            </button>
            <button 
              onClick={() => handleStateChange('language', 'ar')}
              className={`px-3 py-1 text-xs font-semibold rounded transition ${state.language === 'ar' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
            >
              AR
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 xl:grid-cols-12 gap-8">
        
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
          
          <AdSensePlaceholder type="Sidebar In-Feed" text={t.adSidebar} />
        </div>

        {/* Right Column: Dashboard */}
        <div className="xl:col-span-8 flex flex-col gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl shadow-xl overflow-hidden">
            <div className="p-6 md:p-8 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
              <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                <Settings className="text-emerald-500" size={24}/>
                {t.results}
              </h2>
              <button 
                onClick={() => exportToCSV(results, sym, state.language)}
                className="bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white px-4 py-2 rounded-lg font-semibold text-sm transition flex items-center gap-2 border border-slate-700 shadow-sm"
              >
                <Download size={16} />
                <span className="hidden sm:inline">{t.export}</span>
              </button>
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
          
          <AdSensePlaceholder type="Below Calculator Article" text={t.adArticle} />
          
          {/* SEO Rich Content Area */}
          <article className="bg-slate-900/40 border border-slate-800/50 rounded-xl p-8 prose prose-invert prose-slate max-w-none">
            <h2 className="text-2xl font-bold text-slate-100 mb-4">{t.seoTitle1}</h2>
            <p className="text-slate-400 leading-relaxed mb-8">{t.seoDesc1}</p>
            
            <h2 className="text-2xl font-bold text-slate-100 mb-4">{t.seoTitle2}</h2>
            <p className="text-slate-400 leading-relaxed">{t.seoDesc2}</p>
          </article>
        </div>
      </main>

      {/* Bottom Sticky Ad */}
      <div className="fixed bottom-0 w-full bg-slate-900 border-t border-slate-800 shadow-[0_-4px_15px_rgba(0,0,0,0.3)] z-50">
        <div className="max-w-7xl mx-auto px-4 py-2">
           <AdSensePlaceholder type="Bottom Sticky Anchor" text={t.adBottom} />
        </div>
      </div>
      {/* Spacer for sticky ad */}
      <div className="h-32"></div>

    </div>
  );
}

