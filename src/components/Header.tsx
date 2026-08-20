import React from 'react';
import { PlusCircle, Download, Printer, Calendar, DollarSign, Globe, RefreshCw, Layers, PieChart, Receipt, Package, BarChart3, Calculator, ChefHat } from 'lucide-react';
import { CurrencyType, LanguageMode } from '../types';

export type ActiveTabType = 'daily' | 'monthly' | 'inventory' | 'analytics' | 'menu-calculator';

interface HeaderProps {
  activeTab: ActiveTabType;
  onTabChange: (tab: ActiveTabType) => void;
  selectedDate: string;
  onDateChange: (date: string) => void;
  currency: CurrencyType;
  onCurrencyChange: (c: CurrencyType) => void;
  language: LanguageMode;
  onLanguageChange: (lang: LanguageMode) => void;
  onOpenNewVoucher: () => void;
  onExportCSV: () => void;
  onPrintReport: () => void;
  onOpenCategories: () => void;
  onResetData: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  selectedDate,
  onDateChange,
  currency,
  onCurrencyChange,
  language,
  onLanguageChange,
  onOpenNewVoucher,
  onExportCSV,
  onPrintReport,
  onOpenCategories,
  onResetData,
}) => {
  return (
    <header className="bg-slate-900 text-white shadow-lg border-b border-slate-800 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          
          {/* Title & Badge */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-slate-950 font-bold shadow-md shadow-emerald-500/20">
              <span className="text-lg">💸</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                  Cash Outflow & Inventory Manager
                </h1>
                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] px-2.5 py-0.5 rounded-full font-medium">
                  {language === 'my' ? 'ထွက်ငွေ နှင့် စာရင်း' : 'Active System'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Daily drawer payments, inventory control, department orders & executive reporting
              </p>
            </div>
          </div>

          {/* Controls / Actions */}
          <div className="flex flex-wrap items-center gap-2">
            
            {/* Date Selector */}
            <div className="flex items-center bg-slate-800 rounded-lg p-1 border border-slate-700 text-xs">
              <Calendar className="w-3.5 h-3.5 text-emerald-400 ml-1.5 mr-1" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => onDateChange(e.target.value)}
                className="bg-transparent text-slate-200 border-none focus:outline-none text-xs px-1 py-0.5 cursor-pointer"
              />
              {selectedDate && (
                <button
                  onClick={() => onDateChange('')}
                  title="Show All Dates"
                  className="text-[10px] text-slate-400 hover:text-white px-1 py-0.5 rounded bg-slate-700 ml-1"
                >
                  All
                </button>
              )}
            </div>

            {/* Currency Toggle */}
            <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700 text-xs">
              <DollarSign className="w-3.5 h-3.5 text-amber-400 ml-1" />
              <button
                onClick={() => onCurrencyChange('MMK')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                  currency === 'MMK'
                    ? 'bg-amber-500 text-slate-950 font-bold shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                MMK (Ks)
              </button>
              <button
                onClick={() => onCurrencyChange('USD')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                  currency === 'USD'
                    ? 'bg-amber-500 text-slate-950 font-bold shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                USD ($)
              </button>
            </div>

            {/* Language Toggle */}
            <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700 text-xs">
              <Globe className="w-3.5 h-3.5 text-indigo-400 ml-1" />
              <button
                onClick={() => onLanguageChange('bilingual')}
                className={`px-2 py-1 rounded text-[11px] transition-colors ${
                  language === 'bilingual' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Dual
              </button>
              <button
                onClick={() => onLanguageChange('my')}
                className={`px-2 py-1 rounded text-[11px] transition-colors ${
                  language === 'my' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                မြန်မာ
              </button>
              <button
                onClick={() => onLanguageChange('en')}
                className={`px-2 py-1 rounded text-[11px] transition-colors ${
                  language === 'en' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                EN
              </button>
            </div>

            {/* Manage Categories */}
            <button
              onClick={onOpenCategories}
              className="p-1.5 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition cursor-pointer"
              title="Manage Expense Categories"
            >
              <Layers className="w-4 h-4" />
            </button>

            {/* Reset / Demo Data */}
            <button
              onClick={onResetData}
              className="p-1.5 text-slate-300 hover:text-amber-400 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition cursor-pointer"
              title="Reset Sample Data"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            {/* Export CSV */}
            <button
              onClick={onExportCSV}
              className="hidden sm:flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1.5 rounded-lg border border-slate-700 transition font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>CSV</span>
            </button>

            {/* Print Report */}
            <button
              onClick={onPrintReport}
              className="hidden sm:flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1.5 rounded-lg border border-slate-700 transition font-medium cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-sky-400" />
              <span>Print</span>
            </button>

            {/* Record Outflow Button */}
            <button
              onClick={onOpenNewVoucher}
              className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-lg shadow-md transition cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{language === 'my' ? 'ထွက်ငွေ စာရင်းထည့်မည်' : 'Record Outflow'}</span>
            </button>
          </div>
        </div>

        {/* Navigation Page Tabs (4 Tabs) - Dedicated Row Below Top Controls */}
        <div className="flex flex-wrap items-center gap-2 mt-3 pt-2.5 border-t border-slate-800">
          
          {/* Tab 1: Daily Vouchers & Cash Reconciliation */}
          <button
            type="button"
            onClick={() => onTabChange('daily')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold text-xs whitespace-nowrap transition cursor-pointer ${
              activeTab === 'daily'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 ring-2 ring-emerald-400/50'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700/60'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>
              {language === 'my' ? 'နေ့စဉ် ထွက်ငွေ စာရင်း' : 'Daily Outflows'}
            </span>
          </button>

          {/* Tab 2: Inventory Control System */}
          <button
            type="button"
            onClick={() => onTabChange('inventory')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold text-xs whitespace-nowrap transition cursor-pointer ${
              activeTab === 'inventory'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 ring-2 ring-emerald-400/50'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700/60'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>
              {language === 'my' ? 'ကုန်ပစ္စည်း ထိန်းချုပ်ရေး (Inventory)' : 'Inventory Control'}
            </span>
          </button>

          {/* Tab 3: Executive Reports & Analytics */}
          <button
            type="button"
            onClick={() => onTabChange('analytics')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold text-xs whitespace-nowrap transition cursor-pointer ${
              activeTab === 'analytics'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 ring-2 ring-emerald-400/50'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700/60'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>
              {language === 'my' ? 'အစီရင်ခံစာများ (Analytics & Reports)' : 'Executive Analytics & Reports'}
            </span>
          </button>

          {/* Tab 4: Monthly Category Breakdown */}
          <button
            type="button"
            onClick={() => onTabChange('monthly')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold text-xs whitespace-nowrap transition cursor-pointer ${
              activeTab === 'monthly'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 ring-2 ring-indigo-400/50'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700/60'
            }`}
          >
            <PieChart className="w-3.5 h-3.5" />
            <span>
              {language === 'my' ? 'လအလိုက် အုပ်စုခွဲ စာရင်း' : 'Monthly Category Summary'}
            </span>
          </button>

          {/* Tab 5: Food Menu Price & Recipe Costing Calculator */}
          <button
            type="button"
            onClick={() => onTabChange('menu-calculator')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold text-xs whitespace-nowrap transition cursor-pointer ${
              activeTab === 'menu-calculator'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20 ring-2 ring-amber-400/50'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700/60'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>
              {language === 'my' ? 'အစားအသောက် ဈေးနှုန်းတွက်စက် (Menu Pricing)' : 'Food Menu Price & COGS Calculator'}
            </span>
          </button>

        </div>
      </div>
    </header>
  );
};
