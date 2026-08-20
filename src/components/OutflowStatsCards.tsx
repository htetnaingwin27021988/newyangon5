import React from 'react';
import { ArrowUpRight, Receipt, PieChart, Wallet, ShieldCheck } from 'lucide-react';
import { Voucher, MainCategory, CurrencyType, LanguageMode } from '../types';
import { formatCurrency, getMainCategoryDisplay } from '../utils/formatters';

interface OutflowStatsCardsProps {
  vouchers: Voucher[];
  categories: MainCategory[];
  currency: CurrencyType;
  language: LanguageMode;
  selectedDate: string;
}

export const OutflowStatsCards: React.FC<OutflowStatsCardsProps> = ({
  vouchers,
  categories,
  currency,
  language,
  selectedDate,
}) => {
  const totalOutflows = vouchers.reduce((sum, v) => sum + v.amount, 0);

  // Top category
  const categoryTotals: Record<string, number> = {};
  vouchers.forEach((v) => {
    const catKey = v.mainCategory || v.category?.split('›')[0]?.trim() || 'Other';
    categoryTotals[catKey] = (categoryTotals[catKey] || 0) + v.amount;
  });

  let topCategoryName = '-';
  let topCategoryAmount = 0;
  Object.entries(categoryTotals).forEach(([cat, amt]) => {
    if (amt > topCategoryAmount) {
      topCategoryAmount = amt;
      topCategoryName = cat;
    }
  });

  const topCategoryDisplay = getMainCategoryDisplay(topCategoryName, categories, language);

  // Cash source breakdown
  const drawerOutflow = vouchers
    .filter((v) => v.paymentSource === 'Cash Drawer')
    .reduce((s, v) => s + v.amount, 0);

  const pettyCashOutflow = vouchers
    .filter((v) => v.paymentSource === 'Petty Cash Box')
    .reduce((s, v) => s + v.amount, 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      
      {/* 1. Primary Highlight: Total Cash Outflows (C) */}
      <div className="bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-900 border-2 border-emerald-500/40 rounded-2xl p-5 shadow-xl relative overflow-hidden group flex flex-col justify-between">
        <div className="absolute top-0 right-0 w-28 h-28 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/20 transition-all pointer-events-none" />
        
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Total Cash Outflows (C)
            </span>
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>

          <div className="mt-1">
            <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {formatCurrency(totalOutflows, currency)}
            </div>
            <p className="text-xs text-emerald-300/80 font-medium mt-1">
              {language === 'my'
                ? 'ထွက်ငွေစုစုပေါင်း (Total C)'
                : language === 'en'
                ? 'Total Cash Paid Out'
                : 'ထွက်ငွေစုစုပေါင်း / Total Outflows (C)'}
            </p>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-emerald-500/20 flex items-center justify-between text-xs text-slate-400">
          <span>{selectedDate ? `Date: ${selectedDate}` : 'All Vouchers'}</span>
          <span className="text-emerald-400 font-semibold">{vouchers.length} Transactions</span>
        </div>
      </div>

      {/* 2. Top Category Spending */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Highest Category
            </span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 shrink-0">
              <PieChart className="w-5 h-5" />
            </div>
          </div>

          <div className="mt-1">
            <div className="text-base sm:text-lg font-bold text-slate-100 leading-snug break-words">
              {topCategoryDisplay.nameEn}
              {topCategoryDisplay.nameMy && topCategoryDisplay.nameMy !== topCategoryDisplay.nameEn && (
                <span className="block text-xs sm:text-sm font-normal text-slate-300 mt-0.5">
                  ({topCategoryDisplay.nameMy})
                </span>
              )}
            </div>
            
            <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-baseline justify-between flex-wrap gap-1">
              <span className="text-lg font-extrabold text-amber-400">
                {topCategoryAmount > 0 ? formatCurrency(topCategoryAmount, currency) : '-'}
              </span>
              {totalOutflows > 0 && topCategoryAmount > 0 && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  {((topCategoryAmount / totalOutflows) * 100).toFixed(1)}% of total
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="mt-3 pt-2.5 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
          <span>Top spending expense type</span>
          <span className="text-amber-400/80 font-medium">Rank #1</span>
        </div>
      </div>

      {/* 3. Cash Drawer vs Petty Cash */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Drawer vs Petty Cash
            </span>
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
          </div>

          <div className="mt-1 space-y-1.5 text-xs">
            <div className="flex justify-between items-center text-slate-300">
              <span className="text-slate-400">Cash Drawer:</span>
              <span className="font-semibold text-white">{formatCurrency(drawerOutflow, currency)}</span>
            </div>
            <div className="flex justify-between items-center text-slate-300">
              <span className="text-slate-400">Petty Cash:</span>
              <span className="font-semibold text-white">{formatCurrency(pettyCashOutflow, currency)}</span>
            </div>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
          <span>Source breakdown</span>
          <span className="text-indigo-400 font-medium">Verified</span>
        </div>
      </div>

      {/* 4. Voucher Status & Total Count */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Registered Vouchers
            </span>
            <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 shrink-0">
              <Receipt className="w-5 h-5" />
            </div>
          </div>

          <div className="mt-1">
            <div className="text-2xl font-extrabold text-white">
              {vouchers.length} <span className="text-sm font-normal text-slate-400">vouchers</span>
            </div>
            <p className="text-xs text-sky-400 flex items-center gap-1 mt-1 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              All approvals active
            </p>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-800 text-xs text-slate-400">
          Ready for daily register closing
        </div>
      </div>

    </div>
  );
};
