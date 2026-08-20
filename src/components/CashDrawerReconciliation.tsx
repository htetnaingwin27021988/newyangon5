import React, { useState, useEffect } from 'react';
import { Calculator, CheckCircle2, ShieldCheck, AlertTriangle, Coffee, UtensilsCrossed, MoreHorizontal, ArrowRightLeft, DollarSign, Save, RotateCcw, Check } from 'lucide-react';
import { CurrencyType, LanguageMode } from '../types';
import { formatCurrency } from '../utils/formatters';

interface CashDrawerReconciliationProps {
  totalOutflowsC: number;
  currency: CurrencyType;
  language: LanguageMode;
  selectedDate: string;
}

export const CashDrawerReconciliation: React.FC<CashDrawerReconciliationProps> = ({
  totalOutflowsC,
  currency,
  language,
  selectedDate,
}) => {
  // Section 1: Drawer Reconciliation States
  const [openingCash, setOpeningCash] = useState<string>('0');
  const [remainingCash, setRemainingCash] = useState<string>('0'); // ကျန်ငွေ
  const [kpay, setKpay] = useState<string>('0'); // Kpay

  // Section 2: POS System Checking States
  const [coffeeSales, setCoffeeSales] = useState<string>('0'); // ကော်ဖီ
  const [meeshaySales, setMeeshaySales] = useState<string>('0'); // မြီးရှည်
  const [otherSales, setOtherSales] = useState<string>('0'); // အခြား

  // UI state for Save status feedback
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [showSaveToast, setShowSaveToast] = useState<boolean>(false);

  // Storage key based on date
  const storageKey = `cash_reconciliation_${selectedDate}`;

  // Load saved data when selectedDate changes
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        setOpeningCash(parsed.openingCash ?? '0');
        setRemainingCash(parsed.remainingCash ?? '0');
        setKpay(parsed.kpay ?? '0');
        setCoffeeSales(parsed.coffeeSales ?? '0');
        setMeeshaySales(parsed.meeshaySales ?? '0');
        setOtherSales(parsed.otherSales ?? '0');
        setLastSavedTime(parsed.savedAt ?? null);
      } else {
        // Reset to default for unsaved date
        setOpeningCash('0');
        setRemainingCash('0');
        setKpay('0');
        setCoffeeSales('0');
        setMeeshaySales('0');
        setOtherSales('0');
        setLastSavedTime(null);
      }
    } catch (err) {
      console.error('Error loading reconciliation data:', err);
    }
  }, [selectedDate, storageKey]);

  // Handle explicit or auto saving
  const handleSave = (showToast = true) => {
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const record = {
      openingCash,
      remainingCash,
      kpay,
      coffeeSales,
      meeshaySales,
      otherSales,
      savedAt: nowStr,
    };

    try {
      localStorage.setItem(storageKey, JSON.stringify(record));
      setLastSavedTime(nowStr);
      if (showToast) {
        setShowSaveToast(true);
        setTimeout(() => setShowSaveToast(false), 3000);
      }
    } catch (err) {
      console.error('Failed to save reconciliation record:', err);
    }
  };

  // Auto-save on state changes after initial load
  const handleInputChange = (setter: React.Dispatch<React.SetStateAction<string>>, value: string) => {
    setter(value);
  };

  const handleReset = () => {
    if (window.confirm(language === 'my' ? 'ပြန်လည်စတင်ရန် သေချာပါသလား?' : 'Reset reconciliation values for this date?')) {
      setOpeningCash('0');
      setRemainingCash('0');
      setKpay('0');
      setCoffeeSales('0');
      setMeeshaySales('0');
      setOtherSales('0');
      localStorage.removeItem(storageKey);
      setLastSavedTime(null);
    }
  };

  // Parsed Numbers
  const numOpening = parseFloat(openingCash) || 0;
  const numRemaining = parseFloat(remainingCash) || 0;
  const numKpay = parseFloat(kpay) || 0;

  const numCoffee = parseFloat(coffeeSales) || 0;
  const numMeeshay = parseFloat(meeshaySales) || 0;
  const numOther = parseFloat(otherSales) || 0;

  // 1. Expected Closing Cash (ရောင်းရငွေ) = (ကျန်ငွေ + ထွက်ငွေ + Kpay) - စတင်ငွေ
  const expectedClosingCash = (numRemaining + totalOutflowsC + numKpay) - numOpening;

  // POS Sales categories total
  const posCategoriesTotal = numCoffee + numMeeshay + numOther;

  // Requested Total: 1 + 2 + 3 + 4
  const total1234 = expectedClosingCash + numCoffee + numMeeshay + numOther;

  // Difference between POS Sales categories and Expected Closing Cash
  const posVariance = posCategoriesTotal - expectedClosingCash;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl p-5 sm:p-6 mb-8">
      
      {/* Top Main Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-6 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/30">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white tracking-tight">
                {language === 'my'
                  ? 'နေ့စဉ် ငွေသိမ်းသေတ္တာ နှင့် POS တိုက်ဆိုင်စစ်ဆေးခြင်း'
                  : 'Daily Cash Drawer Reconciliation & POS Audit'}
              </h2>
              <span className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded-md font-mono border border-slate-700">
                {selectedDate}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {language === 'my'
                ? 'စတင်ငွေ၊ ထွက်ငွေ၊ ကျန်ငွေ၊ Kpay နှင့် POS စနစ် စာရင်းများကို တိုက်ဆိုင်စစ်ဆေးပါ'
                : 'Reconcile drawer balance, outflows, digital payments & POS system sales'}
            </p>
          </div>
        </div>

        {/* Action Controls & Status */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Save Button */}
          <button
            type="button"
            onClick={() => handleSave(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs rounded-xl shadow-md shadow-emerald-500/20 transition cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{language === 'my' ? 'စာရင်းသိမ်းဆည်းမည် (Save)' : 'Save Record'}</span>
          </button>

          {/* Reset Button */}
          <button
            type="button"
            onClick={handleReset}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-xl border border-slate-700 transition cursor-pointer"
            title={language === 'my' ? 'မူလအတိုင်းပြန်စမည်' : 'Reset values'}
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Status Badge */}
          <div className="text-xs font-semibold ml-1">
            {posVariance === 0 && expectedClosingCash > 0 ? (
              <span className="inline-flex items-center gap-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-3 py-1.5 rounded-full">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>POS Balanced (စစ်ဆေးပြီး)</span>
              </span>
            ) : posVariance !== 0 && posCategoriesTotal > 0 ? (
              <span className="inline-flex items-center gap-1.5 bg-amber-500/10 text-amber-400 border border-amber-500/30 px-3 py-1.5 rounded-full">
                <AlertTriangle className="w-4 h-4" />
                <span>Diff: {formatCurrency(posVariance, currency)}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 bg-slate-800 text-slate-300 border border-slate-700 px-3 py-1.5 rounded-full">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Active Drawer</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Save Notification / Feedback Bar */}
      {(showSaveToast || lastSavedTime) && (
        <div className="mb-4 px-3.5 py-2 bg-slate-950/80 border border-emerald-500/30 rounded-xl flex items-center justify-between text-xs text-emerald-400 animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>
              {language === 'my' 
                ? `နေ့စဉ် ငွေသိမ်းစနစ် စာရင်း သိမ်းဆည်းပြီးပါပြီ (${selectedDate})`
                : `Reconciliation record saved for ${selectedDate}`}
            </span>
          </div>
          {lastSavedTime && (
            <span className="text-[11px] text-slate-400 font-mono">
              Saved at {lastSavedTime}
            </span>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* ==========================================
            SECTION 1: Daily Cash Drawer Reconciliation
           ========================================== */}
        <div className="bg-slate-950/80 border border-slate-800/90 rounded-xl p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-800/80">
              <span className="p-1.5 bg-emerald-500/20 text-emerald-400 rounded-lg">
                <DollarSign className="w-4 h-4" />
              </span>
              <h3 className="text-sm font-bold text-slate-200">
                Daily Cash Drawer Reconciliation
              </h3>
            </div>

            <div className="space-y-3.5 text-xs">
              
              {/* 1. Opening Cash */}
              <div className="flex items-center justify-between gap-3 bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
                <label className="text-slate-300 font-medium">
                  1. Opening Cash (စတင် ငွေ)
                </label>
                <div className="w-36">
                  <input
                    type="number"
                    min="0"
                    value={openingCash}
                    onChange={(e) => handleInputChange(setOpeningCash, e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-right text-slate-100 font-mono font-bold focus:outline-none focus:border-amber-500 text-xs"
                    placeholder="0"
                  />
                </div>
              </div>

              {/* 2. Total Outflows (C) */}
              <div className="flex items-center justify-between gap-3 bg-emerald-950/20 p-2.5 rounded-lg border border-emerald-500/30">
                <div className="flex flex-col">
                  <span className="text-emerald-400 font-semibold">
                    2. Total Outflows (C) (ထွက်ငွေ)
                  </span>
                  <span className="text-[10px] text-emerald-300/70">
                    Auto calculated from vouchers
                  </span>
                </div>
                <div className="text-emerald-400 font-mono font-extrabold text-sm">
                  - {formatCurrency(totalOutflowsC, currency)}
                </div>
              </div>

              {/* 3. ကျန်ငွေ (manual input) */}
              <div className="flex items-center justify-between gap-3 bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
                <label className="text-slate-300 font-medium">
                  3. ကျန်ငွေ (Remaining Cash)
                </label>
                <div className="w-36">
                  <input
                    type="number"
                    min="0"
                    value={remainingCash}
                    onChange={(e) => handleInputChange(setRemainingCash, e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-right text-slate-100 font-mono font-bold focus:outline-none focus:border-amber-500 text-xs"
                    placeholder="0"
                  />
                </div>
              </div>

              {/* 4. Kpay (manual input) */}
              <div className="flex items-center justify-between gap-3 bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
                <label className="text-slate-300 font-medium">
                  4. Kpay (KBZPay / Digital)
                </label>
                <div className="w-36">
                  <input
                    type="number"
                    min="0"
                    value={kpay}
                    onChange={(e) => handleInputChange(setKpay, e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-right text-slate-100 font-mono font-bold focus:outline-none focus:border-amber-500 text-xs"
                    placeholder="0"
                  />
                </div>
              </div>

            </div>
          </div>

          {/* 5. Expected Closing Cash ရောင်းရငွေ (auto calculate) */}
          <div className="mt-4 pt-3 border-t border-slate-800 bg-amber-500/10 border-amber-500/30 p-3 rounded-xl">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-amber-400 block">
                  5. Expected Closing Cash ရောင်းရငွေ
                </span>
                <span className="text-[10px] text-slate-400">
                  Auto calculate: (ကျန်ငွေ + ထွက်ငွေ + Kpay) - စတင်ငွေ
                </span>
              </div>
              <div className="text-right font-mono font-extrabold text-amber-300 text-base sm:text-lg">
                {formatCurrency(expectedClosingCash, currency)}
              </div>
            </div>
          </div>

        </div>

        {/* ==========================================
            SECTION 2: Checking with POS system
           ========================================== */}
        <div className="bg-slate-950/80 border border-slate-800/90 rounded-xl p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-800/80">
              <span className="p-1.5 bg-indigo-500/20 text-indigo-400 rounded-lg">
                <ArrowRightLeft className="w-4 h-4" />
              </span>
              <h3 className="text-sm font-bold text-slate-200">
                Checking with POS system
              </h3>
            </div>

            <div className="space-y-3.5 text-xs">
              
              {/* 1. Expected Closing Cash ရောင်းရငွေ (auto calculate) */}
              <div className="flex items-center justify-between gap-3 bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
                <div>
                  <span className="text-slate-300 font-medium block">
                    1. Expected Closing Cash ရောင်းရငွေ
                  </span>
                  <span className="text-[10px] text-amber-400">
                    Auto from Drawer Calculation (#5)
                  </span>
                </div>
                <div className="text-amber-400 font-mono font-bold text-xs">
                  {formatCurrency(expectedClosingCash, currency)}
                </div>
              </div>

              {/* 2. ကော်ဖီ (manual input) */}
              <div className="flex items-center justify-between gap-3 bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
                <label className="text-slate-300 font-medium flex items-center gap-1.5">
                  <Coffee className="w-3.5 h-3.5 text-amber-400" />
                  <span>2. ကော်ဖီ (Coffee)</span>
                </label>
                <div className="w-36">
                  <input
                    type="number"
                    min="0"
                    value={coffeeSales}
                    onChange={(e) => handleInputChange(setCoffeeSales, e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-right text-slate-100 font-mono font-bold focus:outline-none focus:border-indigo-500 text-xs"
                    placeholder="0"
                  />
                </div>
              </div>

              {/* 3. မြီးရှည် (manual input) */}
              <div className="flex items-center justify-between gap-3 bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
                <label className="text-slate-300 font-medium flex items-center gap-1.5">
                  <UtensilsCrossed className="w-3.5 h-3.5 text-amber-400" />
                  <span>3. မြီးရှည် (Mee Shay)</span>
                </label>
                <div className="w-36">
                  <input
                    type="number"
                    min="0"
                    value={meeshaySales}
                    onChange={(e) => handleInputChange(setMeeshaySales, e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-right text-slate-100 font-mono font-bold focus:outline-none focus:border-indigo-500 text-xs"
                    placeholder="0"
                  />
                </div>
              </div>

              {/* 4. အခြား (manual input) */}
              <div className="flex items-center justify-between gap-3 bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
                <label className="text-slate-300 font-medium flex items-center gap-1.5">
                  <MoreHorizontal className="w-3.5 h-3.5 text-slate-400" />
                  <span>4. အခြား (Other POS)</span>
                </label>
                <div className="w-36">
                  <input
                    type="number"
                    min="0"
                    value={otherSales}
                    onChange={(e) => handleInputChange(setOtherSales, e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-right text-slate-100 font-mono font-bold focus:outline-none focus:border-indigo-500 text-xs"
                    placeholder="0"
                  />
                </div>
              </div>

            </div>
          </div>

          {/* Total : 1+2+3+4 */}
          <div className="mt-4 pt-3 border-t border-slate-800 bg-indigo-500/10 border-indigo-500/30 p-3 rounded-xl space-y-1">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-indigo-300 block">
                  Total : 1+2+3+4
                </span>
                <span className="text-[10px] text-slate-400">
                  Expected Closing Cash + ကော်ဖီ + မြီးရှည် + အခြား
                </span>
              </div>
              <div className="text-right font-mono font-extrabold text-indigo-300 text-base sm:text-lg">
                {formatCurrency(total1234, currency)}
              </div>
            </div>

            {/* POS Categories vs Drawer Revenue Check */}
            {posCategoriesTotal > 0 && (
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                <span className="text-slate-400">POS Item Total (2+3+4):</span>
                <span className="font-mono font-bold text-slate-200">
                  {formatCurrency(posCategoriesTotal, currency)}
                </span>
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
};


