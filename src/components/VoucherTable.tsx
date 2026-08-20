import React, { useState, useEffect } from 'react';
import { Search, Filter, Printer, Edit2, Trash2, Plus, ArrowUpDown, FileText, Tag, Layers } from 'lucide-react';
import { Voucher, MainCategory, CurrencyType, LanguageMode } from '../types';
import { formatCurrency, getMainCategoryDisplay } from '../utils/formatters';

interface VoucherTableProps {
  vouchers: Voucher[];
  categories: MainCategory[];
  currency: CurrencyType;
  language: LanguageMode;
  onOpenNewVoucher: () => void;
  onEditVoucher: (voucher: Voucher) => void;
  onDeleteVoucher: (id: string) => void;
  onPrintVoucher: (voucher: Voucher) => void;
}

export const VoucherTable: React.FC<VoucherTableProps> = ({
  vouchers,
  categories,
  currency,
  language,
  onOpenNewVoucher,
  onEditVoucher,
  onDeleteVoucher,
  onPrintVoucher,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMainCatFilter, setSelectedMainCatFilter] = useState<string>('ALL');
  const [selectedSubCatFilter, setSelectedSubCatFilter] = useState<string>('ALL');
  const [sortField, setSortField] = useState<'voucherNo' | 'amount' | 'time'>('time');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Currently selected Main Category object
  const activeMainCat = categories.find(
    (c) => c.nameEn.toLowerCase() === selectedMainCatFilter.toLowerCase() || c.id === selectedMainCatFilter
  );

  // Refresh subcategory filter if category or subcategory is deleted
  useEffect(() => {
    if (selectedMainCatFilter !== 'ALL' && !activeMainCat) {
      setSelectedMainCatFilter('ALL');
      setSelectedSubCatFilter('ALL');
      return;
    }

    if (selectedSubCatFilter !== 'ALL' && activeMainCat) {
      const exists = activeMainCat.subCategories?.some(
        (s) =>
          (s.nameMy || s.nameEn) === selectedSubCatFilter ||
          s.nameEn === selectedSubCatFilter ||
          s.nameMy === selectedSubCatFilter ||
          s.id === selectedSubCatFilter
      );
      if (!exists) {
        setSelectedSubCatFilter('ALL');
      }
    }
  }, [categories, selectedMainCatFilter, selectedSubCatFilter, activeMainCat]);

  // Filter vouchers
  const filteredVouchers = vouchers.filter((v) => {
    const mainCatText = v.mainCategory || v.category || '';
    const subCatText = v.subCategory || '';

    const matchesSearch =
      v.voucherNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.payee.toLowerCase().includes(searchTerm.toLowerCase()) ||
      mainCatText.toLowerCase().includes(searchTerm.toLowerCase()) ||
      subCatText.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (v.approvedBy && v.approvedBy.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesMainCategory =
      selectedMainCatFilter === 'ALL' ||
      mainCatText.toLowerCase().includes(selectedMainCatFilter.toLowerCase()) ||
      (activeMainCat && mainCatText.toLowerCase() === activeMainCat.nameEn.toLowerCase());

    const matchesSubCategory = (() => {
      if (selectedSubCatFilter === 'ALL') return true;
      if (!subCatText) return false;
      if (subCatText.toLowerCase() === selectedSubCatFilter.toLowerCase()) return true;

      // Check against active main category subcategory objects
      if (activeMainCat && activeMainCat.subCategories) {
        const matchedSub = activeMainCat.subCategories.find(
          (s) => s.nameMy.toLowerCase() === selectedSubCatFilter.toLowerCase() ||
                 s.nameEn.toLowerCase() === selectedSubCatFilter.toLowerCase() ||
                 s.id === selectedSubCatFilter
        );
        if (matchedSub) {
          const subLower = subCatText.toLowerCase();
          return (
            subLower === matchedSub.nameMy.toLowerCase() ||
            subLower === matchedSub.nameEn.toLowerCase() ||
            subLower === matchedSub.id.toLowerCase()
          );
        }
      }
      return subCatText.toLowerCase().includes(selectedSubCatFilter.toLowerCase());
    })();

    return matchesSearch && matchesMainCategory && matchesSubCategory;
  });

  // Sort vouchers
  const sortedVouchers = [...filteredVouchers].sort((a, b) => {
    let factor = sortOrder === 'asc' ? 1 : -1;
    if (sortField === 'amount') {
      return (a.amount - b.amount) * factor;
    }
    if (sortField === 'voucherNo') {
      return a.voucherNo.localeCompare(b.voucherNo) * factor;
    }
    return (a.time || '').localeCompare(b.time || '') * factor;
  });

  const totalAmountC = sortedVouchers.reduce((sum, v) => sum + v.amount, 0);

  const toggleSort = (field: 'voucherNo' | 'amount' | 'time') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden mb-8">
      
      {/* Table Header Controls */}
      <div className="p-5 border-b border-slate-800 bg-slate-900/80 backdrop-blur flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              Cash Outflows (Payments) / ထွက်ငွေများ
            </h2>
            <span className="text-xs bg-slate-800 text-slate-300 border border-slate-700 px-2.5 py-0.5 rounded-full font-medium">
              {sortedVouchers.length} Items
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Record any cash paid out from the drawer or petty cash during the day.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search voucher, payee, item..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-200 placeholder-slate-400 focus:outline-none focus:border-emerald-500 transition"
            />
          </div>

          {/* Main Category Filter */}
          <div className="flex items-center bg-slate-800 border border-slate-700 rounded-lg px-2 py-1">
            <Layers className="w-3.5 h-3.5 text-slate-400 mr-1.5" />
            <select
              value={selectedMainCatFilter}
              onChange={(e) => {
                setSelectedMainCatFilter(e.target.value);
                setSelectedSubCatFilter('ALL');
              }}
              className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer max-w-[160px]"
            >
              <option value="ALL" className="bg-slate-900 text-slate-200">
                {language === 'my' ? 'အဓိက အမျိုးအစား အားလုံး' : 'All Main Categories'}
              </option>
              {categories.map((c, idx) => (
                <option key={`${c.id}-${idx}`} value={c.nameEn} className="bg-slate-900 text-slate-200">
                  {c.nameEn} ({c.nameMy})
                </option>
              ))}
            </select>
          </div>

          {/* Subcategory Filter (shown when a main category is selected) */}
          {activeMainCat && activeMainCat.subCategories && activeMainCat.subCategories.length > 0 && (
            <div className="flex items-center bg-slate-800 border border-amber-500/30 rounded-lg px-2 py-1">
              <Tag className="w-3.5 h-3.5 text-amber-400 mr-1.5" />
              <select
                value={selectedSubCatFilter}
                onChange={(e) => setSelectedSubCatFilter(e.target.value)}
                className="bg-transparent text-xs text-amber-300 focus:outline-none cursor-pointer max-w-[150px]"
              >
                <option value="ALL" className="bg-slate-900 text-slate-200">
                  {language === 'my' ? 'အမျိုးအစားခွဲ အားလုံး' : 'All Subcategories'}
                </option>
                {activeMainCat.subCategories.map((sub, sIdx) => (
                  <option key={`${sub.id}-${sIdx}`} value={sub.nameMy || sub.nameEn} className="bg-slate-900 text-slate-200">
                    {sub.nameMy} ({sub.nameEn})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Quick Add Button */}
          <button
            onClick={onOpenNewVoucher}
            className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition shadow cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Record Outflow
          </button>
        </div>
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto no-scrollbar">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-950/60 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800">
              <th className="py-3 px-3 font-semibold text-center w-12">
                # (စဥ်)
              </th>
              <th className="py-3 px-4 font-semibold">
                <button
                  onClick={() => toggleSort('voucherNo')}
                  className="flex items-center gap-1 hover:text-white transition cursor-pointer"
                >
                  Voucher No. (ဘောင်ချာနံပါတ်)
                  <ArrowUpDown className="w-3 h-3 text-slate-500" />
                </button>
              </th>
              <th className="py-3 px-4 font-semibold">
                Category & Subcategory (အမျိုးအစား)
              </th>
              <th className="py-3 px-4 font-semibold">
                Payee/Description (အကြောင်းအရာ)
              </th>
              <th className="py-3 px-4 font-semibold text-right">
                <button
                  onClick={() => toggleSort('amount')}
                  className="flex items-center gap-1 ml-auto hover:text-white transition cursor-pointer"
                >
                  Amount ($/MMK) (ပမာဏ)
                  <ArrowUpDown className="w-3 h-3 text-slate-500" />
                </button>
              </th>
              <th className="py-3 px-4 font-semibold text-center w-28">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-800/60 text-xs sm:text-sm">
            {sortedVouchers.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-400">
                  <div className="max-w-xs mx-auto flex flex-col items-center">
                    <FileText className="w-10 h-10 text-slate-600 mb-2" />
                    <p className="font-semibold text-slate-300">
                      No Cash Outflows Recorded
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Click "Record Outflow" above to create your first voucher entry.
                    </p>
                    <button
                      onClick={onOpenNewVoucher}
                      className="mt-3 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-emerald-500/30 transition cursor-pointer"
                    >
                      + Create Voucher
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              sortedVouchers.map((v, idx) => {
                const mainCatName = v.mainCategory || v.category?.split('›')[0]?.trim() || 'COGS';
                const subCatName = v.subCategory || v.category?.split('›')[1]?.trim() || '';
                const mainDisp = getMainCategoryDisplay(mainCatName, categories, language);

                return (
                  <tr
                    key={`${v.id}-${idx}`}
                    className="hover:bg-slate-800/50 transition-colors group"
                  >
                    {/* Serial Number */}
                    <td className="py-3.5 px-3 text-center font-mono font-bold text-slate-400 text-xs">
                      {idx + 1}
                    </td>

                    {/* Voucher No & Time */}
                    <td className="py-3.5 px-4 font-mono font-medium text-emerald-400">
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-200 group-hover:text-emerald-300 transition">
                          {v.voucherNo}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {v.time || '12:00'} • {v.paymentSource}
                        </span>
                      </div>
                    </td>

                    {/* Main & Sub Category Badges */}
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col gap-1 items-start">
                        {/* Main Category */}
                        <span
                          className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-bold border"
                          style={{
                            backgroundColor: `${mainDisp.color}15`,
                            borderColor: `${mainDisp.color}40`,
                            color: mainDisp.color,
                          }}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full mr-1.5"
                            style={{ backgroundColor: mainDisp.color }}
                          />
                          {mainDisp.nameEn}
                        </span>

                        {/* Sub Category */}
                        {subCatName && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-500/10 border border-amber-500/20 text-amber-300">
                            <Tag className="w-3 h-3 mr-1 text-amber-400" />
                            {subCatName}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Payee / Description & Inventory Attributes */}
                    <td className="py-3.5 px-4 text-slate-200">
                      <div className="flex items-center gap-2 flex-wrap">
                        {v.itemCode && (
                          <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            #{v.itemCode}
                          </span>
                        )}
                        <span className="font-semibold text-slate-200 leading-snug">
                          {v.payee}
                        </span>
                        {v.department && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 font-medium">
                            {v.department}
                          </span>
                        )}
                      </div>

                      {/* Quantity × Rate Calculation breakdown if recorded */}
                      {(v.quantity || v.unitPrice) && (
                        <div className="text-xs text-amber-300 font-mono mt-1 flex items-center gap-2 flex-wrap">
                          <span>
                            {v.quantity ? `${v.quantity} ${v.unit || 'units'}` : ''}
                            {v.quantity && v.unitPrice ? ' × ' : ''}
                            {v.unitPrice ? `${v.unitPrice.toLocaleString()} Ks` : ''}
                          </span>
                          {v.priceChangePercent !== undefined && v.priceChangePercent !== 0 && (
                            <span className={`text-[10px] font-bold px-1 py-0.2 rounded ${
                              v.priceChangePercent > 0 
                                ? 'bg-rose-500/20 text-rose-300' 
                                : 'bg-emerald-500/20 text-emerald-300'
                            }`}>
                              {v.priceChangePercent > 0 ? `+${v.priceChangePercent}%` : `${v.priceChangePercent}%`}
                            </span>
                          )}
                        </div>
                      )}

                      {v.notes && (
                        <div className="text-xs text-slate-400 mt-0.5 line-clamp-1 italic">
                          "{v.notes}"
                        </div>
                      )}
                      {v.approvedBy && (
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Approved by: <span className="text-slate-300 font-medium">{v.approvedBy}</span>
                        </div>
                      )}
                    </td>

                    {/* Amount ($/MMK) */}
                    <td className="py-3.5 px-4 text-right font-semibold text-emerald-400 text-sm">
                      {formatCurrency(v.amount, currency)}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1 opacity-90 group-hover:opacity-100">
                        <button
                          onClick={() => onPrintVoucher(v)}
                          title="Print Receipt Voucher"
                          className="p-1.5 text-slate-400 hover:text-sky-300 hover:bg-slate-800 rounded-md transition cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onEditVoucher(v)}
                          title="Edit Voucher"
                          className="p-1.5 text-slate-400 hover:text-amber-300 hover:bg-slate-800 rounded-md transition cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDeleteVoucher(v.id)}
                          title="Delete Voucher"
                          className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-md transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>

          {/* Table Footer matching Exact User Prompt Format:
              Total Cash Outflows (C) / ထွက်ငွေစုစုပေါင်း */}
          <tfoot>
            <tr className="bg-slate-950 border-t-2 border-emerald-500/50 text-slate-100 font-bold text-sm sm:text-base">
              <td colSpan={3} className="py-4 px-4 text-emerald-400 uppercase tracking-wide">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  Total Cash Outflows (C) / ထွက်ငွေစုစုပေါင်း
                </div>
              </td>
              <td className="py-4 px-4 text-right text-emerald-400 text-base sm:text-lg font-extrabold font-mono">
                {formatCurrency(totalAmountC, currency)}
              </td>
              <td></td>
            </tr>
          </tfoot>

        </table>
      </div>

    </div>
  );
};
