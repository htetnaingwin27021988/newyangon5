import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Tag,
  Calendar,
  DollarSign,
  Search,
  Download,
  Printer,
  Building2,
  Receipt,
  Layers,
  ArrowUpDown,
  Filter,
  Package,
  FileSpreadsheet
} from 'lucide-react';
import { Voucher, MainCategory, SubCategory, CurrencyType, LanguageMode } from '../types';
import { formatCurrency, exportToCSV } from '../utils/formatters';

interface SubCategoryDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  mainCategory: MainCategory | null;
  subCategory: SubCategory | { id: string; nameEn: string; nameMy: string } | null;
  vouchers: Voucher[];
  currency: CurrencyType;
  language: LanguageMode;
  monthScope: string;
  onPrintVoucher?: (voucher: Voucher) => void;
}

export const SubCategoryDetailModal: React.FC<SubCategoryDetailModalProps> = ({
  isOpen,
  onClose,
  mainCategory,
  subCategory,
  vouchers,
  currency,
  language,
  monthScope,
  onPrintVoucher,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>('date-desc');

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Reset filters when modal opens or subcategory changes
  useEffect(() => {
    if (isOpen) {
      setSearchTerm('');
      setSelectedDeptFilter('ALL');
      setSortBy('date-desc');
    }
  }, [isOpen, subCategory]);

  // Extract unique departments in this subcategory dataset
  const departments = useMemo(() => {
    const set = new Set<string>();
    vouchers.forEach((v) => {
      if (v.department && v.department.trim()) {
        set.add(v.department.trim());
      }
    });
    return Array.from(set).sort();
  }, [vouchers]);

  // Filter and sort vouchers
  const filteredVouchers = useMemo(() => {
    return vouchers
      .filter((v) => {
        // Search filter
        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase();
          const matchVoucherNo = v.voucherNo?.toLowerCase().includes(q);
          const matchPayee = v.payee?.toLowerCase().includes(q);
          const matchItemName = v.itemName?.toLowerCase().includes(q);
          const matchItemCode = v.itemCode?.toLowerCase().includes(q);
          const matchDept = v.department?.toLowerCase().includes(q);
          const matchNotes = v.notes?.toLowerCase().includes(q);
          if (!matchVoucherNo && !matchPayee && !matchItemName && !matchItemCode && !matchDept && !matchNotes) {
            return false;
          }
        }

        // Department filter
        if (selectedDeptFilter !== 'ALL') {
          if ((v.department || '').trim() !== selectedDeptFilter) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'date-desc') {
          return (b.date + (b.time || '')).localeCompare(a.date + (a.time || ''));
        }
        if (sortBy === 'date-asc') {
          return (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''));
        }
        if (sortBy === 'amount-desc') {
          return b.amount - a.amount;
        }
        if (sortBy === 'amount-asc') {
          return a.amount - b.amount;
        }
        return 0;
      });
  }, [vouchers, searchTerm, selectedDeptFilter, sortBy]);

  // Calculated KPI stats
  const totalAmount = useMemo(() => {
    return filteredVouchers.reduce((sum, v) => sum + v.amount, 0);
  }, [filteredVouchers]);

  const totalQuantity = useMemo(() => {
    return filteredVouchers.reduce((sum, v) => sum + (v.quantity || 1), 0);
  }, [filteredVouchers]);

  const avgAmount = useMemo(() => {
    return filteredVouchers.length > 0 ? totalAmount / filteredVouchers.length : 0;
  }, [filteredVouchers, totalAmount]);

  if (!isOpen || !subCategory || !mainCategory) return null;

  const subNameEn = subCategory.nameEn || '';
  const subNameMy = subCategory.nameMy || '';
  const subTitle = subNameMy ? `${subNameMy}${subNameEn && subNameEn !== subNameMy ? ` (${subNameEn})` : ''}` : subNameEn;

  const handleExportCSV = () => {
    const filename = `SubCategory_${subNameEn || subNameMy || 'Detail'}_${monthScope.replace(/[^a-zA-Z0-9]/g, '_')}.csv`;
    exportToCSV(filteredVouchers, filename);
  };

  const handlePrint = () => {
    try {
      window.focus();
      window.print();
    } catch (err) {
      console.error('Print error:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      
      {/* Modal Container */}
      <div 
        className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden text-slate-100 animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-950 flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          <div className="flex items-start gap-3">
            <div className="p-3 bg-amber-500/10 text-amber-400 border border-amber-500/30 rounded-xl mt-0.5 shrink-0">
              <Tag className="w-5 h-5" />
            </div>
            
            <div>
              {/* Category Breadcrumb & Scope */}
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-800 border border-slate-700">
                  <span 
                    className="w-2 h-2 rounded-full shrink-0" 
                    style={{ backgroundColor: mainCategory.color }} 
                  />
                  <span className="text-slate-300">{mainCategory.nameEn} ({mainCategory.nameMy})</span>
                </span>

                <span className="text-slate-600">›</span>

                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  <Calendar className="w-3 h-3 text-indigo-400" />
                  <span>{monthScope}</span>
                </span>
              </div>

              {/* Subcategory Title */}
              <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight flex items-center gap-2">
                <span>{subTitle}</span>
                <span className="text-xs px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30 font-medium">
                  Subcategory Detail List
                </span>
              </h2>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 self-end md:self-auto">
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition cursor-pointer"
              title="Export this subcategory list to CSV"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition cursor-pointer"
              title="Print this detail list"
            >
              <Printer className="w-3.5 h-3.5 text-sky-400" />
              <span>Print</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition cursor-pointer ml-1"
              title="Close modal (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

        </div>

        {/* Modal KPI Banner */}
        <div className="bg-slate-950/60 border-b border-slate-800 p-3 sm:p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          
          <div className="bg-slate-900/90 border border-slate-800 p-2.5 sm:p-3 rounded-xl">
            <p className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              Total Outflow / စုစုပေါင်း
            </p>
            <p className="text-base sm:text-lg font-extrabold text-emerald-400 font-mono mt-0.5">
              {formatCurrency(totalAmount, currency)}
            </p>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 p-2.5 sm:p-3 rounded-xl">
            <p className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              Vouchers / ဘောင်ချာအရေအတွက်
            </p>
            <p className="text-base sm:text-lg font-extrabold text-amber-400 font-mono mt-0.5">
              {filteredVouchers.length} <span className="text-xs font-normal text-slate-400">records</span>
            </p>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 p-2.5 sm:p-3 rounded-xl">
            <p className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              Total Quantity / အရေအတွက်စုစုပေါင်း
            </p>
            <p className="text-base sm:text-lg font-extrabold text-sky-400 font-mono mt-0.5">
              {totalQuantity.toLocaleString()} <span className="text-xs font-normal text-slate-400">units</span>
            </p>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 p-2.5 sm:p-3 rounded-xl">
            <p className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              Avg per Voucher / ပျှမ်းမျှ
            </p>
            <p className="text-base sm:text-lg font-extrabold text-indigo-300 font-mono mt-0.5">
              {formatCurrency(avgAmount, currency)}
            </p>
          </div>

        </div>

        {/* Search, Department Filter & Sorting Toolbar */}
        <div className="p-3 sm:p-4 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          
          {/* Search Box */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search voucher, item, payee, department, notes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs"
              >
                ✕
              </button>
            )}
          </div>

          {/* Department Filter */}
          {departments.length > 0 && (
            <div className="flex items-center bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1">
              <Building2 className="w-3.5 h-3.5 text-indigo-400 mr-1.5" />
              <select
                value={selectedDeptFilter}
                onChange={(e) => setSelectedDeptFilter(e.target.value)}
                className="bg-transparent text-xs text-indigo-300 focus:outline-none cursor-pointer"
              >
                <option value="ALL" className="bg-slate-900 text-slate-200">
                  {language === 'my' ? 'လိုင်း အားလုံး (All Lines)' : 'All Departments'}
                </option>
                {departments.map((dept) => (
                  <option key={dept} value={dept} className="bg-slate-900 text-slate-200">
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Sort By */}
          <div className="flex items-center bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 mr-1.5" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent text-xs text-slate-300 focus:outline-none cursor-pointer"
            >
              <option value="date-desc" className="bg-slate-900 text-slate-200">Date: Newest First</option>
              <option value="date-asc" className="bg-slate-900 text-slate-200">Date: Oldest First</option>
              <option value="amount-desc" className="bg-slate-900 text-slate-200">Amount: Highest First</option>
              <option value="amount-asc" className="bg-slate-900 text-slate-200">Amount: Lowest First</option>
            </select>
          </div>

          {/* Record Count Badge */}
          <div className="text-xs text-slate-400 font-medium">
            Showing <span className="text-white font-bold">{filteredVouchers.length}</span> of {vouchers.length} vouchers
          </div>

        </div>

        {/* Modal Scrollable Table Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-0">
          
          {filteredVouchers.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              <Receipt className="w-10 h-10 text-slate-600 mx-auto mb-2 opacity-50" />
              <p className="font-semibold text-slate-300">No vouchers found in this subcategory</p>
              <p className="text-xs text-slate-500 mt-1">
                {searchTerm || selectedDeptFilter !== 'ALL'
                  ? 'Try clearing your search or filter keywords.'
                  : 'No outflow records match this subcategory for the selected time scope.'}
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-950 text-slate-400 uppercase tracking-wider border-b border-slate-800 z-10">
                <tr>
                  <th className="py-3 px-3.5 font-semibold">Date & Time (ရက်စွဲ)</th>
                  <th className="py-3 px-3 font-semibold">Voucher # (နံပါတ်)</th>
                  <th className="py-3 px-3.5 font-semibold">Item Name / Payee (ပစ္စည်းအမည် / ပေးသူ)</th>
                  <th className="py-3 px-3 font-semibold">Dept / Line (လိုင်း)</th>
                  <th className="py-3 px-3 font-semibold text-center">Qty / UOM (ဦးရေ)</th>
                  <th className="py-3 px-3 font-semibold text-right">Unit Rate (နှုန်း)</th>
                  <th className="py-3 px-4 font-semibold text-right">Amount (ပမာဏ)</th>
                  <th className="py-3 px-3 font-semibold">Source (နေရာ)</th>
                  {onPrintVoucher && <th className="py-3 px-3 font-semibold text-center w-16">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredVouchers.map((v, idx) => {
                  return (
                    <tr key={`${v.id}-${idx}`} className="hover:bg-slate-800/40 transition">
                      {/* Date & Time */}
                      <td className="py-2.5 px-3.5 whitespace-nowrap">
                        <div className="font-medium text-slate-200">{v.date}</div>
                        {v.time && <div className="text-[10px] text-slate-500">{v.time}</div>}
                      </td>

                      {/* Voucher No */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="font-mono font-bold text-slate-300 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                          {v.voucherNo}
                        </span>
                      </td>

                      {/* Item Name / Payee */}
                      <td className="py-2.5 px-3.5">
                        <div className="font-semibold text-slate-100 flex items-center gap-1.5 flex-wrap">
                          {v.itemCode && (
                            <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1 rounded font-mono">
                              #{v.itemCode}
                            </span>
                          )}
                          <span>{v.itemName || v.payee}</span>
                        </div>
                        {v.notes && (
                          <div className="text-[11px] text-slate-400 italic mt-0.5 truncate max-w-xs">
                            {v.notes}
                          </div>
                        )}
                      </td>

                      {/* Department / Usage Line */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {v.department ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                            <Building2 className="w-3 h-3 text-indigo-400" />
                            <span>{v.department}</span>
                          </span>
                        ) : (
                          <span className="text-slate-600">-</span>
                        )}
                      </td>

                      {/* Qty & UOM */}
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <span className="font-mono font-bold text-amber-400">
                          {v.quantity || 1}
                        </span>
                        {v.unit && (
                          <span className="text-[10px] text-slate-400 ml-1">
                            {v.unit}
                          </span>
                        )}
                      </td>

                      {/* Unit Rate */}
                      <td className="py-2.5 px-3 text-right font-mono text-slate-400 whitespace-nowrap">
                        {v.unitPrice && v.unitPrice > 0 ? (
                          <span>{v.unitPrice.toLocaleString()}</span>
                        ) : (
                          <span>-</span>
                        )}
                      </td>

                      {/* Total Outflow Amount */}
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-emerald-400 text-sm whitespace-nowrap">
                        {formatCurrency(v.amount, currency)}
                      </td>

                      {/* Payment Source */}
                      <td className="py-2.5 px-3 whitespace-nowrap text-slate-400 text-[11px]">
                        {v.paymentSource}
                      </td>

                      {/* Action */}
                      {onPrintVoucher && (
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          <button
                            onClick={() => onPrintVoucher(v)}
                            className="p-1 hover:bg-slate-700 text-slate-400 hover:text-sky-400 rounded transition cursor-pointer"
                            title="Print Voucher Receipt"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-3.5 sm:p-4 bg-slate-950 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-400">
            <span>Subcategory Total:</span>
            <span className="text-emerald-400 font-mono font-extrabold text-sm">
              {formatCurrency(totalAmount, currency)}
            </span>
            <span>({filteredVouchers.length} vouchers)</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl border border-slate-700 transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

      </div>

    </div>
  );
};
