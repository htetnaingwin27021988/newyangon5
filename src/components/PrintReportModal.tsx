import React, { useEffect } from 'react';
import { X, Printer, Building2 } from 'lucide-react';
import { Voucher, MainCategory, CurrencyType, LanguageMode } from '../types';
import { formatCurrency, getMainCategoryDisplay } from '../utils/formatters';

interface PrintReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  vouchers: Voucher[];
  categories: MainCategory[];
  currency: CurrencyType;
  language: LanguageMode;
  selectedDate: string;
}

export const PrintReportModal: React.FC<PrintReportModalProps> = ({
  isOpen,
  onClose,
  vouchers,
  categories,
  currency,
  language,
  selectedDate,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalOutflowsC = vouchers.reduce((sum, v) => sum + v.amount, 0);

  // Group by category
  const categorySummaryMap: Record<string, { count: number; total: number; color: string }> = {};
  categories.forEach((cat) => {
    categorySummaryMap[cat.nameEn] = { count: 0, total: 0, color: cat.color };
  });

  vouchers.forEach((v) => {
    const mainKey = v.mainCategory || v.category?.split('›')[0]?.trim() || 'Other';
    if (!categorySummaryMap[mainKey]) {
      categorySummaryMap[mainKey] = { count: 0, total: 0, color: '#6B7280' };
    }
    categorySummaryMap[mainKey].count += 1;
    categorySummaryMap[mainKey].total += v.amount;
  });

  const handlePrint = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      window.focus();
      window.print();
    } catch (err) {
      console.error('Print error:', err);
    }
  };

  return (
    <div 
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto cursor-pointer"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden my-8 animate-in fade-in duration-200 cursor-default"
      >
        
        {/* Top bar (Hidden when printing) */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-sky-400" />
            <h2 className="font-bold text-white text-sm">
              Daily Outflows Summary Report / ထွက်ငွေ အစီရင်ခံစာ
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold text-xs px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 shadow transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print Full Report
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white bg-slate-800 rounded-lg transition cursor-pointer"
              title="Close (ESC)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet */}
        <div className="p-8 bg-white text-slate-900 print:p-0 print:m-0" id="printable-report">
          
          {/* Company Header */}
          <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4 mb-6">
            <div>
              <div className="flex items-center gap-2">
                <Building2 className="w-6 h-6 text-slate-900" />
                <h1 className="text-xl font-extrabold uppercase tracking-tight text-slate-900">
                  CASH OUTFLOWS REPORT
                </h1>
              </div>
              <p className="text-xs font-bold text-slate-700 mt-0.5">
                ထွက်ငွေများ နှင့် အမျိုးအစားအလိုက် အစီရင်ခံစာ
              </p>
            </div>
            <div className="text-right text-xs">
              <div className="font-mono font-bold text-slate-900 text-sm">
                DATE: {selectedDate || new Date().toISOString().split('T')[0]}
              </div>
              <div className="text-slate-500 text-[11px] mt-0.5">
                Generated: {new Date().toLocaleTimeString()}
              </div>
            </div>
          </div>

          {/* Section 1: Vouchers Table */}
          <div className="mb-8">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2 pb-1 border-b border-slate-300 flex justify-between">
              <span>Cash Outflows (Payments) / ထွက်ငွေများ</span>
              <span>Total Items: {vouchers.length}</span>
            </h3>

            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 font-bold text-slate-700">
                  <th className="py-2 px-2 text-center w-10">#</th>
                  <th className="py-2 px-2">Voucher No.</th>
                  <th className="py-2 px-2">Category & Subcategory</th>
                  <th className="py-2 px-2">Payee / Description</th>
                  <th className="py-2 px-2 text-right">Amount ($/MMK)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {vouchers.map((v, idx) => {
                  const mainName = v.mainCategory || v.category?.split('›')[0]?.trim() || '';
                  const subName = v.subCategory || v.category?.split('›')[1]?.trim() || '';
                  const mainDisp = getMainCategoryDisplay(mainName, categories, language);

                  return (
                    <tr key={`${v.id}-${idx}`}>
                      <td className="py-2 px-2 text-center font-mono font-bold text-slate-600">{idx + 1}</td>
                      <td className="py-2 px-2 font-mono font-medium text-slate-800">{v.voucherNo}</td>
                      <td className="py-2 px-2 font-medium text-slate-700">
                        <div>{mainDisp.nameEn} ({mainDisp.nameMy})</div>
                        {subName && <div className="text-[11px] text-amber-700 font-semibold">› {subName}</div>}
                      </td>
                      <td className="py-2 px-2 text-slate-800">{v.payee}</td>
                      <td className="py-2 px-2 text-right font-mono font-bold text-slate-900">
                        {formatCurrency(v.amount, currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-200 border-t-2 border-slate-900 font-bold text-sm">
                  <td colSpan={4} className="py-2.5 px-2 text-slate-900 uppercase">
                    Total Cash Outflows (C) / ထွက်ငွေစုစုပေါင်း
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono text-slate-900 text-base">
                    {formatCurrency(totalOutflowsC, currency)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Section 4: Outflows by Category */}
          <div className="mb-8">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2 pb-1 border-b border-slate-300">
              4. Reporting: Outflow by Category / ထွက်ငွေ အမျိုးအစားအလိုက် အစီရင်ခံစာ
            </h3>

            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 font-bold text-slate-700">
                  <th className="py-2 px-2">Category (အမျိုးအစား)</th>
                  <th className="py-2 px-2 text-center">Vouchers</th>
                  <th className="py-2 px-2 text-right">Total Amount ($/MMK)</th>
                  <th className="py-2 px-2 text-right">% Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {Object.entries(categorySummaryMap).map(([catName, data], idx) => {
                  const catDisp = getMainCategoryDisplay(catName, categories, language);
                  const pct = totalOutflowsC > 0 ? (data.total / totalOutflowsC) * 100 : 0;
                  return (
                    <tr key={`${catName}-${idx}`}>
                      <td className="py-2 px-2 font-medium text-slate-800">{catDisp.nameEn} ({catDisp.nameMy})</td>
                      <td className="py-2 px-2 text-center font-mono text-slate-600">{data.count}</td>
                      <td className="py-2 px-2 text-right font-mono font-bold text-slate-900">
                        {formatCurrency(data.total, currency)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono text-slate-600">{pct.toFixed(1)}%</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-900 text-white font-bold text-sm">
                  <td className="py-2.5 px-2 uppercase">Total Outflows (ထွက်ငွေစုစုပေါင်း)</td>
                  <td className="py-2.5 px-2 text-center text-xs text-slate-300">{vouchers.length}</td>
                  <td className="py-2.5 px-2 text-right font-mono text-emerald-400 text-base">
                    {formatCurrency(totalOutflowsC, currency)}
                  </td>
                  <td className="py-2.5 px-2 text-right text-xs">100%</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-8 pt-6 border-t border-slate-300 text-xs">
            <div>
              <div className="h-12 border-b border-slate-400 mb-1" />
              <span className="font-bold text-slate-800 block">Cashier Signature</span>
              <span className="text-[10px] text-slate-500">ငွေကိုင် လက်မှတ်</span>
            </div>
            <div>
              <div className="h-12 border-b border-slate-400 mb-1" />
              <span className="font-bold text-slate-800 block">Manager Approval</span>
              <span className="text-[10px] text-slate-500">မန်နေဂျာ အတည်ပြုချက်</span>
            </div>
          </div>

        </div>

        {/* Bottom Bar (Hidden when printing) */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-end gap-3 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition cursor-pointer flex items-center gap-1.5"
          >
            <X className="w-4 h-4" />
            <span>Close (ပိတ်ရန်)</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-5 py-2 bg-sky-500 hover:bg-sky-600 text-slate-950 text-xs font-bold rounded-xl shadow-lg shadow-sky-500/20 transition cursor-pointer flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            <span>Print Full Report (အစီရင်ခံစာ ပရင့်ထုတ်ရန်)</span>
          </button>
        </div>

      </div>
    </div>
  );
};
