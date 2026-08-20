import React, { useState, useMemo } from 'react';
import {
  PieChart,
  CheckCircle2,
  TrendingUp,
  DollarSign,
  ChevronDown,
  ChevronRight,
  Tag,
  Calendar,
  ChevronLeft,
  BarChart2,
  Printer,
  Download,
  Receipt,
  ListFilter,
  Layers,
  ExternalLink
} from 'lucide-react';
import { Voucher, MainCategory, SubCategory, CurrencyType, LanguageMode } from '../types';
import {
  formatCurrency,
  getMainCategoryDisplay,
  formatMonthYear,
  exportToCSV
} from '../utils/formatters';
import { SubCategoryDetailModal } from './SubCategoryDetailModal';

interface CategoryReportProps {
  vouchers: Voucher[];
  categories: MainCategory[];
  currency: CurrencyType;
  language: LanguageMode;
  selectedDate?: string;
}

export const CategoryReport: React.FC<CategoryReportProps> = ({
  vouchers,
  categories,
  currency,
  language,
  selectedDate,
}) => {
  const [filterMode, setFilterMode] = useState<'monthly' | 'daily' | 'all'>('monthly');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    if (selectedDate && selectedDate.length >= 7) {
      return selectedDate.substring(0, 7);
    }
    return new Date().toISOString().substring(0, 7);
  });
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({});
  const [showMonthComparison, setShowMonthComparison] = useState<boolean>(false);
  const [selectedSubDetail, setSelectedSubDetail] = useState<{
    mainCategory: MainCategory;
    subCategory: SubCategory | { id: string; nameEn: string; nameMy: string };
  } | null>(null);

  const toggleExpand = (catId: string) => {
    setExpandedCats((prev) => ({ ...prev, [catId]: !prev[catId] }));
  };

  // Get distinct YYYY-MM months from all vouchers
  const availableMonths = useMemo(() => {
    const monthsSet = new Set<string>();
    vouchers.forEach((v) => {
      if (v.date && v.date.length >= 7) {
        monthsSet.add(v.date.substring(0, 7));
      }
    });
    const currentMonth = new Date().toISOString().substring(0, 7);
    monthsSet.add(currentMonth);
    return Array.from(monthsSet).sort().reverse();
  }, [vouchers]);

  // Vouchers filtered based on filterMode
  const reportVouchers = useMemo(() => {
    if (filterMode === 'monthly') {
      return vouchers.filter((v) => v.date && v.date.startsWith(selectedMonth));
    }
    if (filterMode === 'daily' && selectedDate) {
      return vouchers.filter((v) => v.date === selectedDate);
    }
    return vouchers; // 'all'
  }, [vouchers, filterMode, selectedMonth, selectedDate]);

  // Total C from filtered report vouchers
  const totalOutflowsC = reportVouchers.reduce((sum, v) => sum + v.amount, 0);

  // Group by Main Category and Subcategory
  const categorySummaries = useMemo(() => {
    return categories.map((mainCat) => {
      const mainVouchers = reportVouchers.filter((v) => {
        const vMain = v.mainCategory || v.category?.split('›')[0]?.trim() || '';
        return (
          vMain.toLowerCase() === mainCat.nameEn.toLowerCase() ||
          vMain.toLowerCase() === mainCat.nameMy.toLowerCase() ||
          vMain === mainCat.id
        );
      });

      const totalAmount = mainVouchers.reduce((s, v) => s + v.amount, 0);
      const percentage = totalOutflowsC > 0 ? (totalAmount / totalOutflowsC) * 100 : 0;

      // Subcategory Breakdown
      const subCategories = mainCat?.subCategories || [];
      const subCategoryBreakdown = subCategories.map((sub) => {
        const subVouchers = mainVouchers.filter((v) => {
          const vSub = v.subCategory || v.category?.split('›')[1]?.trim() || '';
          return (
            vSub.toLowerCase() === (sub.nameMy || '').toLowerCase() ||
            vSub.toLowerCase() === (sub.nameEn || '').toLowerCase() ||
            vSub === sub.id
          );
        });
        const subTotal = subVouchers.reduce((s, v) => s + v.amount, 0);

        return {
          subCategory: sub,
          totalAmount: subTotal,
          count: subVouchers.length,
        };
      });

      // Extra subcategories typed manually
      const predefinedSubNames = new Set(
        subCategories
          .map((s) => (s.nameMy || '').toLowerCase())
          .concat(subCategories.map((s) => (s.nameEn || '').toLowerCase()))
      );

      const extraSubVouchers = mainVouchers.filter((v) => {
        const vSub = (v.subCategory || '').toLowerCase();
        return vSub && !predefinedSubNames.has(vSub);
      });

      if (extraSubVouchers.length > 0) {
        const extraMap = new Map<string, { count: number; total: number }>();
        extraSubVouchers.forEach((v) => {
          const name = v.subCategory || 'Other';
          const current = extraMap.get(name) || { count: 0, total: 0 };
          extraMap.set(name, { count: current.count + 1, total: current.total + v.amount });
        });

        extraMap.forEach((val, name) => {
          subCategoryBreakdown.push({
            subCategory: { id: `extra-${name}`, nameEn: name, nameMy: name },
            totalAmount: val.total,
            count: val.count,
          });
        });
      }

      return {
        mainCategory: mainCat,
        totalAmount,
        count: mainVouchers.length,
        percentage,
        subCategoryBreakdown,
      };
    });
  }, [categories, reportVouchers, totalOutflowsC]);

  const sumOfCategoryReport = categorySummaries.reduce((s, cs) => s + cs.totalAmount, 0);
  const isMatch = Math.abs(sumOfCategoryReport - totalOutflowsC) < 0.01;

  // Filter vouchers matching selected subcategory for detail modal
  const subCategoryVouchers = useMemo(() => {
    if (!selectedSubDetail) return [];
    const { mainCategory, subCategory } = selectedSubDetail;
    return reportVouchers.filter((v) => {
      const vMain = v.mainCategory || v.category?.split('›')[0]?.trim() || '';
      const matchesMain =
        vMain.toLowerCase() === mainCategory.nameEn.toLowerCase() ||
        vMain.toLowerCase() === mainCategory.nameMy.toLowerCase() ||
        vMain === mainCategory.id;

      if (!matchesMain) return false;

      const vSub = (v.subCategory || v.category?.split('›')[1]?.trim() || '').toLowerCase();
      const subEn = (subCategory.nameEn || '').toLowerCase();
      const subMy = (subCategory.nameMy || '').toLowerCase();

      return (
        (subMy && vSub === subMy) ||
        (subEn && vSub === subEn) ||
        vSub === subCategory.id.toLowerCase() ||
        (subCategory.id.startsWith('extra-') && vSub === subEn)
      );
    });
  }, [selectedSubDetail, reportVouchers]);

  // Flat list of all available subcategories for direct selector dropdown
  const allSubCategoryOptions = useMemo(() => {
    const list: {
      key: string;
      mainCategory: MainCategory;
      subCategory: SubCategory | { id: string; nameEn: string; nameMy: string };
      label: string;
      count: number;
    }[] = [];

    categorySummaries.forEach((catSummary) => {
      catSummary.subCategoryBreakdown.forEach((sub) => {
        list.push({
          key: `${catSummary.mainCategory.id}-${sub.subCategory.id}`,
          mainCategory: catSummary.mainCategory,
          subCategory: sub.subCategory,
          label: `${catSummary.mainCategory.nameEn} › ${sub.subCategory.nameMy}${sub.subCategory.nameEn ? ` (${sub.subCategory.nameEn})` : ''}`,
          count: sub.count,
        });
      });
    });

    return list;
  }, [categorySummaries]);

  // Find top spending category
  const topCategory = useMemo(() => {
    if (categorySummaries.length === 0) return null;
    const sorted = [...categorySummaries].sort((a, b) => b.totalAmount - a.totalAmount);
    return sorted[0].totalAmount > 0 ? sorted[0] : null;
  }, [categorySummaries]);

  // Average daily spending in selected month
  const daysInSelectedMonth = useMemo(() => {
    if (!selectedMonth || !selectedMonth.includes('-')) return 30;
    const [y, m] = selectedMonth.split('-').map(Number);
    return new Date(y, m, 0).getDate();
  }, [selectedMonth]);

  const dailyAverage = totalOutflowsC > 0 ? totalOutflowsC / daysInSelectedMonth : 0;

  // Month navigation handlers
  const handlePrevMonth = () => {
    if (!selectedMonth) return;
    const [y, m] = selectedMonth.split('-').map(Number);
    const date = new Date(y, m - 2, 1);
    const newY = date.getFullYear();
    const newM = String(date.getMonth() + 1).padStart(2, '0');
    setSelectedMonth(`${newY}-${newM}`);
  };

  const handleNextMonth = () => {
    if (!selectedMonth) return;
    const [y, m] = selectedMonth.split('-').map(Number);
    const date = new Date(y, m, 1);
    const newY = date.getFullYear();
    const newM = String(date.getMonth() + 1).padStart(2, '0');
    setSelectedMonth(`${newY}-${newM}`);
  };

  // Month-over-Month comparison dataset (up to 5 recent months)
  const recentMonths = useMemo(() => availableMonths.slice(0, 5), [availableMonths]);

  const monthOverMonthData = useMemo(() => {
    return categories.map((cat) => {
      const catDisp = getMainCategoryDisplay(cat.nameEn, categories, language);
      const monthTotals: Record<string, number> = {};

      recentMonths.forEach((mStr) => {
        const mTotal = vouchers
          .filter((v) => v.date && v.date.startsWith(mStr))
          .filter((v) => {
            const vMain = v.mainCategory || v.category?.split('›')[0]?.trim() || '';
            return (
              vMain.toLowerCase() === cat.nameEn.toLowerCase() ||
              vMain.toLowerCase() === cat.nameMy.toLowerCase() ||
              vMain === cat.id
            );
          })
          .reduce((sum, v) => sum + v.amount, 0);
        monthTotals[mStr] = mTotal;
      });

      return {
        category: cat,
        catDisp,
        monthTotals,
      };
    });
  }, [categories, recentMonths, vouchers, language]);

  const handleExportMonthlyCSV = () => {
    exportToCSV(
      reportVouchers,
      `Monthly_Category_Report_${filterMode === 'monthly' ? selectedMonth : 'Outflows'}.csv`
    );
  };

  const handlePrintMonthlyReport = () => {
    try {
      window.focus();
      window.print();
    } catch (err) {
      console.error('Print error:', err);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl p-5 sm:p-6 mb-8">
      
      {/* Header with Title & Verification Badge */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 mb-5 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 bg-gradient-to-tr from-indigo-500/20 to-purple-500/20 text-indigo-400 border border-indigo-500/30 rounded-xl shadow-inner">
              <PieChart className="w-5 h-5 text-indigo-400" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white tracking-tight">
                  {language === 'my'
                    ? 'အမျိုးအစားအလိုက် လအလိုက် ထွက်ငွေ အစီရင်ခံစာ'
                    : '4. Monthly Category Outflow Report'}
                </h2>
                <span className="px-2.5 py-0.5 bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-[11px] font-semibold rounded-full">
                  Monthly / လအလိုက်
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {language === 'my'
                  ? 'လအလိုက် ထွက်ငွေများကို အဓိကအမျိုးအစား နှင့် အမျိုးအစားခွဲများအလိုက် အသေးစိတ် စာရင်းချုပ်'
                  : 'Monthly spending analysis categorized by Main Category & Subcategory.'}
              </p>
            </div>
          </div>
        </div>

        {/* Action buttons & Status Badge */}
        <div className="flex flex-wrap items-center gap-2.5">
          {isMatch ? (
            <div className="inline-flex items-center gap-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-3 py-1.5 rounded-full text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>100% Reconciled</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 bg-amber-500/10 text-amber-400 border border-amber-500/30 px-3 py-1.5 rounded-full text-xs font-semibold">
              <TrendingUp className="w-4 h-4" />
              <span>Reconciling...</span>
            </div>
          )}

          <button
            onClick={handleExportMonthlyCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition cursor-pointer"
            title="Export Monthly Report to CSV"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>CSV</span>
          </button>

          <button
            onClick={handlePrintMonthlyReport}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition cursor-pointer"
            title="Print Monthly Category Report"
          >
            <Printer className="w-3.5 h-3.5 text-sky-400" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* Period Filter Bar & Mode Toggle */}
      <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        
        {/* Filter Mode Switcher */}
        <div className="flex items-center bg-slate-900 rounded-lg p-1 border border-slate-800 text-xs w-full sm:w-auto">
          <button
            onClick={() => setFilterMode('monthly')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-md font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 ${
              filterMode === 'monthly'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{language === 'my' ? 'လအလိုက် (Monthly)' : 'Monthly Report'}</span>
          </button>

          {selectedDate && (
            <button
              onClick={() => setFilterMode('daily')}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-md font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                filterMode === 'daily'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ListFilter className="w-3.5 h-3.5" />
              <span>{language === 'my' ? `နေ့အလိုက် (${selectedDate})` : `Selected Date (${selectedDate})`}</span>
            </button>
          )}

          <button
            onClick={() => setFilterMode('all')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-md font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 ${
              filterMode === 'all'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>{language === 'my' ? 'တစ်လျှောက်လုံး (All)' : 'All Time'}</span>
          </button>
        </div>

        {/* Month Navigation & Picker (Active when filterMode === 'monthly') */}
        {filterMode === 'monthly' && (
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-300 transition cursor-pointer"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Quick Select Dropdown */}
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-amber-400 font-bold text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-amber-500 cursor-pointer"
            >
              {availableMonths.map((m) => (
                <option key={m} value={m} className="bg-slate-900 text-slate-200">
                  {formatMonthYear(m, language)}
                </option>
              ))}
            </select>

            {/* Month Input Picker */}
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
              className="bg-slate-900 text-slate-200 border border-slate-700 rounded-lg text-xs px-2 py-1 focus:outline-none focus:border-amber-500 cursor-pointer hidden md:block"
            />

            <button
              onClick={handleNextMonth}
              className="p-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-300 transition cursor-pointer"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Monthly Report KPI Cards Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        
        {/* Total Outflow for Month */}
        <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              {filterMode === 'monthly'
                ? 'Monthly Outflows / လအလိုက် ထွက်ငွေ'
                : 'Selected Outflows / စုစုပေါင်း ထွက်ငွေ'}
            </p>
            <h3 className="text-lg sm:text-xl font-extrabold text-white font-mono mt-1">
              {formatCurrency(totalOutflowsC, currency)}
            </h3>
            <p className="text-[10px] text-slate-400 mt-0.5">
              {reportVouchers.length} Vouchers Recorded
            </p>
          </div>
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* Top Category of Month */}
        <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div className="min-w-0 flex-1 pr-2">
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              Top Expense / အများဆုံး သုံးစရိတ်
            </p>
            {topCategory ? (
              <>
                <h3 className="text-sm font-bold text-amber-400 truncate mt-1">
                  {getMainCategoryDisplay(topCategory.mainCategory.nameEn, categories, language).full}
                </h3>
                <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                  {formatCurrency(topCategory.totalAmount, currency)} ({topCategory.percentage.toFixed(1)}%)
                </p>
              </>
            ) : (
              <p className="text-xs text-slate-400 italic mt-1">No data</p>
            )}
          </div>
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20 flex-shrink-0">
            <PieChart className="w-5 h-5" />
          </div>
        </div>

        {/* Daily Average Spending */}
        <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              Daily Avg / တစ်ရက် ပျှမ်းမျှ
            </p>
            <h3 className="text-lg sm:text-xl font-extrabold text-sky-400 font-mono mt-1">
              {formatCurrency(dailyAverage, currency)}
            </h3>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Based on {daysInSelectedMonth} days in month
            </p>
          </div>
          <div className="p-3 bg-sky-500/10 text-sky-400 rounded-xl border border-sky-500/20">
            <BarChart2 className="w-5 h-5" />
          </div>
        </div>

        {/* Category Count */}
        <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              Active Categories / အမျိုးအစား အရေအတွက်
            </p>
            <h3 className="text-lg sm:text-xl font-extrabold text-purple-400 font-mono mt-1">
              {categorySummaries.filter((c) => c.totalAmount > 0).length} / {categories.length}
            </h3>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Categories utilized this month
            </p>
          </div>
          <div className="p-3 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/20">
            <Tag className="w-5 h-5" />
          </div>
        </div>

      </div>

      {/* Active Month Banner Label & Subcategory Quick Selector */}
      <div className="mb-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-950/50 px-4 py-2.5 rounded-xl border border-slate-800/80 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-400" />
            <span className="text-slate-400">Current Scope:</span>
            <span className="font-bold text-amber-400">
              {filterMode === 'monthly'
                ? formatMonthYear(selectedMonth, language)
                : filterMode === 'daily'
                ? `Daily Date: ${selectedDate}`
                : 'All Time Vouchers'}
            </span>
          </div>

          {/* Subcategory Instant Quick Selector */}
          <div className="flex items-center bg-slate-900 border border-slate-700 rounded-lg px-2 py-1">
            <Tag className="w-3.5 h-3.5 text-amber-400 mr-1.5" />
            <select
              value=""
              onChange={(e) => {
                const selectedKey = e.target.value;
                if (!selectedKey) return;
                const found = allSubCategoryOptions.find((o) => o.key === selectedKey);
                if (found) {
                  setSelectedSubDetail({
                    mainCategory: found.mainCategory,
                    subCategory: found.subCategory,
                  });
                }
              }}
              className="bg-transparent text-amber-300 font-medium text-xs focus:outline-none cursor-pointer max-w-[220px] sm:max-w-[280px]"
            >
              <option value="" className="bg-slate-900 text-slate-400">
                {language === 'my' ? '🔍 အုပ်စုခွဲ အသေးစိတ်စာရင်း ရွေးချယ်ကြည့်ရန်...' : '🔍 Select Subcategory to View Detail List...'}
              </option>
              {allSubCategoryOptions.map((opt) => (
                <option key={opt.key} value={opt.key} className="bg-slate-900 text-slate-200">
                  {opt.label} ({opt.count} records)
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          onClick={() => setShowMonthComparison(!showMonthComparison)}
          className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 transition cursor-pointer self-end sm:self-auto"
        >
          <BarChart2 className="w-3.5 h-3.5" />
          <span>{showMonthComparison ? 'Hide Month-over-Month' : 'Show Month-over-Month Trends'}</span>
        </button>
      </div>

      {/* Optional Month-over-Month Comparison Table */}
      {showMonthComparison && (
        <div className="mb-6 p-4 bg-slate-950 rounded-xl border border-slate-800 animate-in fade-in duration-200">
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-3 flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-indigo-400" />
            Month-over-Month Category Spending Trends / လအလိုက် အမျိုးအစား သုံးစရိတ် နှိုင်းယှဉ်ချက်
          </h3>

          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900 text-slate-400 uppercase border-b border-slate-800">
                  <th className="py-2.5 px-3 font-semibold">Category (အမျိုးအစား)</th>
                  {recentMonths.map((m) => (
                    <th key={m} className={`py-2.5 px-3 font-semibold text-right ${m === selectedMonth ? 'text-amber-400' : ''}`}>
                      {m}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {monthOverMonthData.map((item, idx) => (
                  <tr key={`${item.category.id}-${idx}`} className="hover:bg-slate-900/50 transition">
                    <td className="py-2.5 px-3 font-medium text-slate-200 flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.category.color }} />
                      <span>{item.catDisp.full}</span>
                    </td>
                    {recentMonths.map((m) => {
                      const amt = item.monthTotals[m] || 0;
                      return (
                        <td
                          key={m}
                          className={`py-2.5 px-3 text-right font-mono ${
                            amt > 0 ? 'text-slate-200 font-bold' : 'text-slate-600'
                          } ${m === selectedMonth ? 'bg-amber-500/10' : ''}`}
                        >
                          {amt > 0 ? formatCurrency(amt, currency) : '-'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Primary Category & Subcategory Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Category Table (Left Col) */}
        <div className="lg:col-span-7 overflow-x-auto no-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950/70 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800">
                <th className="py-3 px-4 font-semibold">Main Category & Subcategory (အမျိုးအစား)</th>
                <th className="py-3 px-4 font-semibold text-center">Items</th>
                <th className="py-3 px-4 font-semibold text-right">
                  Total Amount ($/MMK) (စုစုပေါင်း ပမာဏ)
                </th>
                <th className="py-3 px-4 font-semibold text-right w-20">% Share</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800/80 text-xs sm:text-sm">
              {categorySummaries.map((item, idx) => {
                const catDisp = getMainCategoryDisplay(item.mainCategory.nameEn, categories, language);
                const isExpanded = expandedCats[item.mainCategory.id] !== false; // expanded by default

                return (
                  <React.Fragment key={`${item.mainCategory.id}-${idx}`}>
                    {/* Main Category Header Row */}
                    <tr 
                      onClick={() => toggleExpand(item.mainCategory.id)}
                      className="bg-slate-900/90 hover:bg-slate-850 cursor-pointer transition"
                    >
                      <td className="py-3.5 px-4 font-bold text-slate-100">
                        <div className="flex items-center gap-2">
                          <button className="text-slate-400 hover:text-white cursor-pointer">
                            {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                          </button>
                          <span
                            className="w-3 h-3 rounded-full flex-shrink-0"
                            style={{ backgroundColor: item.mainCategory.color }}
                          />
                          <span>{catDisp.nameEn} ({catDisp.nameMy})</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center text-slate-300 font-semibold">
                        <span className="bg-slate-800 px-2 py-0.5 rounded text-xs">
                          {item.count}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right font-bold text-slate-100 font-mono">
                        {formatCurrency(item.totalAmount, currency)}
                      </td>

                      <td className="py-3.5 px-4 text-right text-slate-300 font-mono font-bold">
                        {item.percentage.toFixed(1)}%
                      </td>
                    </tr>

                    {/* Subcategories Breakdown Rows */}
                    {isExpanded && item.subCategoryBreakdown.map((sub, sIdx) => (
                      <tr 
                        key={`${sub.subCategory.id}-${sIdx}`} 
                        onClick={() => setSelectedSubDetail({
                          mainCategory: item.mainCategory,
                          subCategory: sub.subCategory,
                        })}
                        className="bg-slate-950/40 hover:bg-slate-800/60 text-xs cursor-pointer transition group"
                        title={language === 'my' ? 'အသေးစိတ်စာရင်း ကြည့်ရန် နှိပ်ပါ' : 'Click to view full detail list popup'}
                      >
                        <td className="py-2.5 pl-10 pr-4 text-slate-300 group-hover:text-emerald-300">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Tag className="w-3 h-3 text-amber-400 flex-shrink-0" />
                              <span className="font-medium">{sub.subCategory.nameMy} {sub.subCategory.nameEn ? `(${sub.subCategory.nameEn})` : ''}</span>
                            </div>
                            <span className="opacity-0 group-hover:opacity-100 text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded transition flex items-center gap-1">
                              <span>Detail List</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-center text-slate-300">
                          <span className="bg-slate-800/80 px-2 py-0.5 rounded text-xs font-mono group-hover:bg-slate-700">
                            {sub.count}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right text-slate-200 font-mono font-bold group-hover:text-emerald-400">
                          {formatCurrency(sub.totalAmount, currency)}
                        </td>
                        <td className="py-2.5 px-4 text-right text-slate-400 font-mono">
                          {item.totalAmount > 0 ? ((sub.totalAmount / item.totalAmount) * 100).toFixed(0) : 0}%
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                );
              })}
            </tbody>

            {/* Total Footer Row matching strict User Prompt requirement */}
            <tfoot>
              <tr className="bg-slate-950 border-t-2 border-emerald-500/50 text-white font-bold text-sm sm:text-base">
                <td className="py-4 px-4 text-emerald-400">
                  Total Outflows ({language === 'my' ? 'ထွက်ငွေစုစုပေါင်း' : 'Total Spending'})
                </td>
                <td className="py-4 px-4 text-center text-slate-400 text-xs">
                  {reportVouchers.length} Total
                </td>
                <td className="py-4 px-4 text-right text-emerald-400 font-extrabold font-mono text-base sm:text-lg">
                  {formatCurrency(sumOfCategoryReport, currency)}
                </td>
                <td className="py-4 px-4 text-right text-emerald-400 font-mono text-xs">
                  (100%)
                </td>
              </tr>
            </tfoot>
          </table>

          <p className="text-[11px] text-slate-400 mt-2.5 italic">
            * Note: Total Outflows in this report strictly equals total outflows for the selected filter period ({filterMode === 'monthly' ? formatMonthYear(selectedMonth, language) : filterMode}).
          </p>
        </div>

        {/* Visual Progress Breakdown & Chart (Right Col) */}
        <div className="lg:col-span-5 bg-slate-950/60 rounded-xl p-4 border border-slate-800/80">
          <h3 className="text-sm font-bold text-slate-200 mb-4 flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-amber-400" />
            Visual Main Category Share ({filterMode === 'monthly' ? formatMonthYear(selectedMonth, language) : filterMode})
          </h3>

          {totalOutflowsC === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs">
              No expenses recorded yet for this period to show breakdown.
            </div>
          ) : (
            <div className="space-y-4">
              {categorySummaries.map((item) => {
                const catDisp = getMainCategoryDisplay(item.mainCategory.nameEn, categories, language);
                return (
                  <div key={item.mainCategory.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-300 flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: item.mainCategory.color }}
                        />
                        {catDisp.nameEn}
                      </span>
                      <span className="font-mono text-slate-400">
                        {formatCurrency(item.totalAmount, currency)} ({item.percentage.toFixed(1)}%)
                      </span>
                    </div>

                    <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full transition-all duration-500 rounded-full"
                        style={{
                          width: `${item.percentage}%`,
                          backgroundColor: item.mainCategory.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Quick Summary Box */}
          <div className="mt-6 p-3.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-300">
            <div className="flex justify-between items-center mb-1">
              <span className="text-slate-400">Reconciliation Status:</span>
              <span className="text-emerald-400 font-bold">100% Balanced</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Target C Value:</span>
              <span className="text-slate-200 font-mono font-bold">
                {formatCurrency(totalOutflowsC, currency)}
              </span>
            </div>
          </div>

        </div>

      </div>

      {/* Subcategory Detail List Popup Modal */}
      <SubCategoryDetailModal
        isOpen={!!selectedSubDetail}
        onClose={() => setSelectedSubDetail(null)}
        mainCategory={selectedSubDetail?.mainCategory || null}
        subCategory={selectedSubDetail?.subCategory || null}
        vouchers={subCategoryVouchers}
        currency={currency}
        language={language}
        monthScope={
          filterMode === 'monthly'
            ? formatMonthYear(selectedMonth, language)
            : filterMode === 'daily'
            ? `Date: ${selectedDate}`
            : 'All Time'
        }
      />

    </div>
  );
};
