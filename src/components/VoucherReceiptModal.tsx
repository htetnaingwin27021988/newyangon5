import React, { useEffect } from 'react';
import { X, Printer, CheckCircle, Building2 } from 'lucide-react';
import { Voucher, MainCategory, CurrencyType, LanguageMode } from '../types';
import { formatCurrency, getMainCategoryDisplay } from '../utils/formatters';

interface VoucherReceiptModalProps {
  voucher: Voucher | null;
  categories: MainCategory[];
  currency: CurrencyType;
  language: LanguageMode;
  onClose: () => void;
}

export const VoucherReceiptModal: React.FC<VoucherReceiptModalProps> = ({
  voucher,
  categories,
  currency,
  language,
  onClose,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (voucher) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [voucher, onClose]);

  if (!voucher) return null;

  const mainName = voucher.mainCategory || voucher.category?.split('›')[0]?.trim() || '';
  const subName = voucher.subCategory || voucher.category?.split('›')[1]?.trim() || '';
  const mainDisp = getMainCategoryDisplay(mainName, categories, language);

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
        className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden my-8 animate-in fade-in zoom-in duration-200 cursor-default"
      >
        
        {/* Header Controls (Hidden when printing) */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-emerald-400" />
            <span className="font-bold text-white text-sm">
              Payment Voucher Receipt / ငွေထုတ် ဘောင်ချာ
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 shadow transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print Receipt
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

        {/* Printable Receipt Paper Container */}
        <div className="p-6 sm:p-8 bg-white text-slate-900 print:p-0 print:m-0 print:bg-white" id="printable-receipt">
          
          {/* Header */}
          <div className="text-center pb-4 border-b-2 border-slate-900 mb-6">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Building2 className="w-6 h-6 text-slate-900" />
              <h1 className="text-xl font-extrabold uppercase tracking-wide text-slate-900">
                PAYMENT VOUCHER
              </h1>
            </div>
            <h2 className="text-sm font-bold text-slate-700">
              ငွေထုတ်ပေးချေမှု ဘောင်ချာ
            </h2>
            <p className="text-[11px] text-slate-500 mt-1">
              Cash Outflow Register • Petty Cash System
            </p>
          </div>

          {/* Meta Grid */}
          <div className="grid grid-cols-2 gap-4 text-xs mb-6 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Voucher No.</span>
              <span className="font-mono font-bold text-slate-900 text-sm">{voucher.voucherNo}</span>
            </div>
            <div className="text-right">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Date & Time</span>
              <span className="font-semibold text-slate-900">{voucher.date} ({voucher.time || '12:00'})</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Main Category</span>
              <span className="font-bold text-emerald-700">{mainDisp.nameEn} ({mainDisp.nameMy})</span>
            </div>
            <div className="text-right">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Subcategory</span>
              <span className="font-bold text-amber-700">{subName || 'General'}</span>
            </div>
          </div>

          {/* Body Info */}
          <div className="space-y-4 mb-6 text-xs sm:text-sm">
            <div className="border-b border-slate-200 pb-3">
              <span className="text-slate-500 text-xs block mb-0.5">Item / Paid To (ပစ္စည်း / ပေးချေသူ):</span>
              <div className="flex items-center gap-2">
                {voucher.itemCode && (
                  <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-800">
                    #{voucher.itemCode}
                  </span>
                )}
                <span className="font-bold text-slate-900 text-base">{voucher.payee}</span>
                {voucher.department && (
                  <span className="text-xs px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-medium">
                    {voucher.department}
                  </span>
                )}
              </div>
            </div>

            {(voucher.quantity || voucher.unitPrice) && (
              <div className="border-b border-slate-200 pb-3 flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-500 block mb-0.5">Quantity & Unit Rate (အရေအတွက် နှင့် နှုန်း):</span>
                  <span className="font-mono font-bold text-slate-800">
                    {voucher.quantity || 1} {voucher.unit || 'units'} @ {voucher.unitPrice?.toLocaleString() || '-'} Ks
                  </span>
                </div>
                {voucher.priceChangePercent !== undefined && voucher.priceChangePercent !== 0 && (
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                    voucher.priceChangePercent > 0 ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {voucher.priceChangePercent > 0 ? `Price +${voucher.priceChangePercent}%` : `Price ${voucher.priceChangePercent}%`}
                  </span>
                )}
              </div>
            )}

            {voucher.notes && (
              <div className="border-b border-slate-200 pb-3">
                <span className="text-slate-500 text-xs block mb-0.5">Description / Purpose (အကြောင်းအရာ):</span>
                <span className="text-slate-800 font-medium">{voucher.notes}</span>
              </div>
            )}

            {/* Big Amount Box */}
            <div className="bg-slate-900 text-white p-4 rounded-xl flex items-center justify-between mt-4">
              <div>
                <span className="text-[10px] text-slate-400 block uppercase font-bold">
                  Amount Paid (ထွက်ငွေ ပမာဏ)
                </span>
                <span className="text-xs text-emerald-400 font-semibold">
                  Source: {voucher.paymentSource}
                </span>
              </div>
              <div className="text-right">
                <span className="text-2xl font-black font-mono text-emerald-400">
                  {formatCurrency(voucher.amount, currency)}
                </span>
              </div>
            </div>
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-3 gap-2 pt-8 text-[11px] text-center border-t border-slate-300 mt-8">
            <div>
              <div className="h-10 border-b border-slate-400 mb-1" />
              <span className="font-bold text-slate-700 block">Prepared By</span>
              <span className="text-[10px] text-slate-500">ရေးသွင်းသူ</span>
            </div>
            <div>
              <div className="h-10 border-b border-slate-400 mb-1 flex items-end justify-center pb-1">
                <span className="font-medium text-slate-900 text-[10px]">{voucher.approvedBy || 'Manager'}</span>
              </div>
              <span className="font-bold text-slate-700 block">Approved By</span>
              <span className="text-[10px] text-slate-500">ခွင့်ပြုသူ</span>
            </div>
            <div>
              <div className="h-10 border-b border-slate-400 mb-1" />
              <span className="font-bold text-slate-700 block">Received By</span>
              <span className="text-[10px] text-slate-500">ငွေလက်ခံသူ</span>
            </div>
          </div>

          {/* Footer Note */}
          <div className="text-center text-[10px] text-slate-400 mt-6 pt-2 border-t border-slate-100 flex items-center justify-center gap-1">
            <CheckCircle className="w-3 h-3 text-emerald-600" />
            Official Cash Outflow Record • System Verified
          </div>

        </div>

        {/* Bottom Action Bar (Hidden when printing) */}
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
            className="px-5 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-bold rounded-xl shadow-lg shadow-emerald-500/20 transition cursor-pointer flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            <span>Print Receipt (ဘောင်ချာ ပရင့်ထုတ်ရန်)</span>
          </button>
        </div>

      </div>
    </div>
  );
};
