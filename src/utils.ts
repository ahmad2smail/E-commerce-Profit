import { CalculatorState, CalculationResult, Platform, Gateway } from './types';
import { PLATFORM_FEES, GATEWAY_FEES } from './data';

export function calculateFinancials(state: CalculatorState): CalculationResult {
  const pFee = { fixedFee: state.platformFeeFixed, percentageFee: state.platformFeePerc };
  const gFee = { fixedFee: state.gatewayFeeFixed, percentageFee: state.gatewayFeePerc };
  
  if (state.mode === 'standard') {
    return calculateStandard(state, pFee, gFee);
  } else {
    return calculateReverse(state, pFee, gFee);
  }
}

function calculateStandard(state: CalculatorState, pFee: any, gFee: any): CalculationResult {
  const price = state.sellingPrice;
  const grossRevenue = price;
  
  // Taxes (applied on the price if inclusive, or exclusive. Let's assume inclusive of VAT for consumer pricing)
  // E.g., if price is 115, and VAT is 15%, tax = price - (price / 1.15)
  const taxMultiplier = 1 + (state.taxRate / 100);
  const basePrice = price / taxMultiplier;
  const taxAmount = price - basePrice;

  // Fees are usually calculated on the total transaction amount (grossRevenue)
  const platformFees = (grossRevenue * (pFee.percentageFee / 100)) + pFee.fixedFee;
  const gatewayFees = (grossRevenue * (gFee.percentageFee / 100)) + gFee.fixedFee;

  const totalFees = platformFees + gatewayFees + taxAmount;
  
  const netProfit = grossRevenue - totalFees - state.cogs - state.shipping - state.marketing;
  
  const profitMargin = grossRevenue > 0 ? (netProfit / grossRevenue) * 100 : 0;
  
  const totalInvestment = state.cogs + state.shipping + state.marketing;
  const roi = totalInvestment > 0 ? (netProfit / totalInvestment) * 100 : 0;

  return {
    sellingPrice: price,
    grossRevenue,
    platformFees,
    gatewayFees,
    taxAmount,
    totalFees,
    netProfit,
    profitMargin,
    roi
  };
}

function calculateReverse(state: CalculatorState, pFee: any, gFee: any): CalculationResult {
  // Target margin means: netProfit / sellingPrice = targetMargin / 100
  // netProfit = sellingPrice - fees - costs
  // sellingPrice - (sellingPrice * pFee% + pFixed) - (sellingPrice * gFee% + gFixed) - (sellingPrice - sellingPrice/taxMult) - costs = sellingPrice * targetMargin%
  // sellingPrice * (1 - pFee% - gFee% - (1 - 1/taxMult) - targetMargin%) = costs + pFixed + gFixed
  
  const costs = state.cogs + state.shipping + state.marketing;
  const fixedFees = pFee.fixedFee + gFee.fixedFee;
  
  const pFeePerc = pFee.percentageFee / 100;
  const gFeePerc = gFee.percentageFee / 100;
  const targetMarginPerc = state.targetMargin / 100;
  const taxMultiplier = 1 + (state.taxRate / 100);
  const taxPerc = 1 - (1 / taxMultiplier);

  const denominator = 1 - pFeePerc - gFeePerc - taxPerc - targetMarginPerc;
  
  let price = 0;
  if (denominator > 0) {
    price = (costs + fixedFees) / denominator;
  }
  
  // Recalculate everything based on the found price to ensure accuracy and populate the result object
  const tempState = { ...state, sellingPrice: price, mode: 'standard' as const };
  return calculateStandard(tempState, pFee, gFee);
}

export function exportToCSV(results: CalculationResult, currency: string, lang: 'en'|'ar') {
  // UTF-8 BOM for Excel compatibility with Arabic
  const BOM = '\uFEFF';
  const csvContent = [
    ['Metric', 'Value'],
    ['Selling Price', `${results.sellingPrice.toFixed(2)} ${currency}`],
    ['Gross Revenue', `${results.grossRevenue.toFixed(2)} ${currency}`],
    ['Platform Fees', `${results.platformFees.toFixed(2)} ${currency}`],
    ['Gateway Fees', `${results.gatewayFees.toFixed(2)} ${currency}`],
    ['Tax Amount', `${results.taxAmount.toFixed(2)} ${currency}`],
    ['Total Fees & Taxes', `${results.totalFees.toFixed(2)} ${currency}`],
    ['Net Profit', `${results.netProfit.toFixed(2)} ${currency}`],
    ['Profit Margin', `${results.profitMargin.toFixed(2)} %`],
    ['ROI', `${results.roi.toFixed(2)} %`],
  ].map(e => e.join(",")).join("\n");

  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `calculator_export_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
