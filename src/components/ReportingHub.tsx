import React, { useState, useMemo } from 'react';
import { 
  BarChart3, PieChart as PieChartIcon, TrendingUp, TrendingDown, 
  Layers, Building2, Calendar, Filter, ArrowUpRight, ArrowDownRight, 
  Package, DollarSign, Download, Printer, Search
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend 
} from 'recharts';
import { Voucher, InventoryItem, MainCategory, CurrencyType, LanguageMode } from '../types';
import { formatCurrency } from '../utils/formatters';
import { getPriceChangeInfo } from '../utils/inventoryUtils';

interface ReportingHubProps {
  vouchers: Voucher[];
  inventoryItems: InventoryItem[];
  categories: MainCategory[];
  currency: CurrencyType;
  language: LanguageMode;
}

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#14b8a6', '#f97316'];

export const ReportingHub: React.FC<ReportingHubProps> = ({
  vouchers,
  inventoryItems,
  categories,
  currency,
  language,
}) => {
  const [activeReportTab, setActiveReportTab] = useState<'price_changes' | 'category_expenses' | 'department_orders' | 'item_quantity'>('price_changes');
  
  // Date period state for quantity tracking (day / month / year)
  const [timeframe, setTimeframe] = useState<'all' | 'day' | 'month' | 'year'>('month');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [itemSearchQuery, setItemSearchQuery] = useState('');

  // 1. PRICE CHANGE ANALYSIS (Which item changed price, increased or decreased)
  const priceChangeData = useMemo(() => {
    const changes: Array<{
      id: string;
      code: string;
      name: string;
      unit: string;
      subCategory: string;
      department: string;
      standardPrice: number;
      latestPrice: number;
      diff: number;
      percentage: number;
      type: 'increase' | 'decrease';
    }> = [];

    inventoryItems.forEach((item) => {
      const p = getPriceChangeInfo(item);
      if (p.hasChange && p.type !== 'unchanged' && p.type !== 'none') {
        changes.push({
          id: item.id,
          code: item.code,
          name: item.name,
          unit: item.unit,
          subCategory: item.subCategory,
          department: item.department || 'General',
          standardPrice: item.standardPrice || 0,
          latestPrice: item.latestPrice || 0,
          diff: p.diff,
          percentage: p.percentage,
          type: p.type as 'increase' | 'decrease',
        });
      }
    });

    // Sort by absolute percentage change descending
    return changes.sort((a, b) => Math.abs(b.percentage) - Math.abs(a.percentage));
  }, [inventoryItems]);

  const priceIncreases = useMemo(() => priceChangeData.filter((i) => i.type === 'increase'), [priceChangeData]);
  const priceDecreases = useMemo(() => priceChangeData.filter((i) => i.type === 'decrease'), [priceChangeData]);

  // 2. CATEGORY EXPENSE RANKING (Which category expenses more)
  const categoryExpenseData = useMemo(() => {
    const catMap = new Map<string, { total: number; count: number; nameMy: string }>();

    // Initialize with all categories
    categories.forEach((c) => {
      catMap.set(c.nameEn, { total: 0, count: 0, nameMy: c.nameMy });
    });

    let grandTotal = 0;
    vouchers.forEach((v) => {
      grandTotal += v.amount;
      const catKey = v.mainCategory || 'Other';
      const existing = catMap.get(catKey) || { total: 0, count: 0, nameMy: catKey };
      existing.total += v.amount;
      existing.count += 1;
      catMap.set(catKey, existing);
    });

    const result = Array.from(catMap.entries()).map(([nameEn, data]) => ({
      nameEn,
      nameMy: data.nameMy,
      total: data.total,
      count: data.count,
      percentage: grandTotal > 0 ? Math.round((data.total / grandTotal) * 1000) / 10 : 0,
    })).sort((a, b) => b.total - a.total);

    return { result, grandTotal };
  }, [vouchers, categories]);

  // 3. DEPARTMENT ORDERING RANKING (Which department orders more)
  const departmentOrderData = useMemo(() => {
    const deptMap = new Map<string, { totalExpense: number; orderCount: number; itemsMap: Map<string, number> }>();

    let grandDeptSpend = 0;
    vouchers.forEach((v) => {
      const deptName = (v.department && v.department.trim()) ? v.department.trim() : 'General / မသတ်မှတ်ရသေး';
      grandDeptSpend += v.amount;

      if (!deptMap.has(deptName)) {
        deptMap.set(deptName, { totalExpense: 0, orderCount: 0, itemsMap: new Map() });
      }

      const entry = deptMap.get(deptName)!;
      entry.totalExpense += v.amount;
      entry.orderCount += 1;

      const itemName = v.itemName || v.payee;
      entry.itemsMap.set(itemName, (entry.itemsMap.get(itemName) || 0) + (v.quantity || 1));
    });

    const result = Array.from(deptMap.entries()).map(([dept, data]) => {
      // Find top item ordered in this department
      let topItem = '-';
      let maxQty = 0;
      data.itemsMap.forEach((qty, item) => {
        if (qty > maxQty) {
          maxQty = qty;
          topItem = `${item} (${qty})`;
        }
      });

      return {
        department: dept,
        totalExpense: data.totalExpense,
        orderCount: data.orderCount,
        topItem,
        percentage: grandDeptSpend > 0 ? Math.round((data.totalExpense / grandDeptSpend) * 1000) / 10 : 0,
      };
    }).sort((a, b) => b.totalExpense - a.totalExpense);

    return { result, grandDeptSpend };
  }, [vouchers]);

  // 4. ITEM QUANTITY ORDERED BY DAY / MONTH / YEAR
  const itemQuantityData = useMemo(() => {
    const filteredVouchers = vouchers.filter((v) => {
      if (timeframe === 'all') return true;
      if (!v.date) return false;

      if (timeframe === 'day') {
        return v.date === selectedDate;
      }
      if (timeframe === 'month') {
        const vMonth = v.date.substring(0, 7); // YYYY-MM
        const sMonth = selectedDate.substring(0, 7);
        return vMonth === sMonth;
      }
      if (timeframe === 'year') {
        const vYear = v.date.substring(0, 4); // YYYY
        const sYear = selectedDate.substring(0, 4);
        return vYear === sYear;
      }
      return true;
    });

    const itemMap = new Map<string, {
      code: string;
      name: string;
      unit: string;
      department: string;
      subCategory: string;
      totalQuantity: number;
      totalSpend: number;
      orderCount: number;
      lastDate: string;
    }>();

    filteredVouchers.forEach((v) => {
      const key = v.itemId || v.itemCode || v.itemName || v.payee;
      const name = v.itemName || v.payee;
      const code = v.itemCode || '-';
      const unit = v.unit || 'ခု';
      const department = v.department || '-';
      const subCategory = v.subCategory || '-';
      const qty = v.quantity || 1;
      const amount = v.amount || 0;

      if (!itemMap.has(key)) {
        itemMap.set(key, {
          code,
          name,
          unit,
          department,
          subCategory,
          totalQuantity: 0,
          totalSpend: 0,
          orderCount: 0,
          lastDate: v.date,
        });
      }

      const rec = itemMap.get(key)!;
      rec.totalQuantity += qty;
      rec.totalSpend += amount;
      rec.orderCount += 1;
      if (v.date > rec.lastDate) rec.lastDate = v.date;
    });

    let list = Array.from(itemMap.values());

    if (itemSearchQuery.trim()) {
      const q = itemSearchQuery.toLowerCase().trim();
      list = list.filter((i) => 
        i.name.toLowerCase().includes(q) || 
        i.code.toLowerCase().includes(q) ||
        i.department.toLowerCase().includes(q)
      );
    }

    return list.sort((a, b) => b.totalQuantity - a.totalQuantity);
  }, [vouchers, timeframe, selectedDate, itemSearchQuery]);

  return (
    <div className="space-y-6">
      
      {/* Header & Sub-Tabs Navigation */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
        
        {/* Title Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 rounded-xl shadow-md shadow-emerald-500/20 font-bold">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                  {language === 'my' ? 'စီးပွားရေးဆိုင်ရာ အစီရင်ခံစာများ (Analytics & Reports)' : 'Executive Reports & Analytics'}
                </h1>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                  Live Analytics
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                {language === 'my' 
                  ? 'ဈေးနှုန်းပြောင်းလဲမှု၊ အသုံးစာရိတ်အများဆုံး အုပ်စု၊ လိုင်းအလိုက် မှာယူမှု နှင့် ပစ္စည်းအရေအတွက် စစ်ဆေးခြင်း' 
                  : 'Comprehensive price fluctuation tracking, category spend rankings, department orders & item volume analytics'}
              </p>
            </div>
          </div>
        </div>

        {/* 4 Dedicated Full-Width Sub-Tabs (Positioned Below Header for Complete Visibility) */}
        <div className="pt-4 border-t border-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            
            {/* Tab 1: Price Fluctuations */}
            <button
              type="button"
              onClick={() => setActiveReportTab('price_changes')}
              className={`p-3.5 rounded-xl border text-left transition-all duration-150 cursor-pointer flex flex-col justify-between ${
                activeReportTab === 'price_changes'
                  ? 'bg-gradient-to-br from-emerald-500 to-teal-500 text-slate-950 border-emerald-400 shadow-lg shadow-emerald-500/20 ring-2 ring-emerald-400/40'
                  : 'bg-slate-950/70 hover:bg-slate-800/80 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className={`p-1.5 rounded-lg ${
                  activeReportTab === 'price_changes' ? 'bg-slate-950/20 text-slate-950' : 'bg-rose-500/10 text-rose-400'
                }`}>
                  <TrendingUp className="w-4 h-4" />
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  activeReportTab === 'price_changes' ? 'bg-slate-950 text-emerald-300' : 'bg-slate-800 text-slate-400'
                }`}>
                  {priceChangeData.length} changes
                </span>
              </div>
              <div>
                <div className={`font-bold text-sm leading-tight ${
                  activeReportTab === 'price_changes' ? 'text-slate-950' : 'text-white'
                }`}>
                  Price Fluctuations
                </div>
                <div className={`text-[11px] mt-0.5 font-medium ${
                  activeReportTab === 'price_changes' ? 'text-slate-900/90' : 'text-slate-400'
                }`}>
                  ဈေးနှုန်း အတက်/အကျ နှိုင်းယှဉ်ချက်
                </div>
              </div>
            </button>

            {/* Tab 2: Category Expenses */}
            <button
              type="button"
              onClick={() => setActiveReportTab('category_expenses')}
              className={`p-3.5 rounded-xl border text-left transition-all duration-150 cursor-pointer flex flex-col justify-between ${
                activeReportTab === 'category_expenses'
                  ? 'bg-gradient-to-br from-emerald-500 to-teal-500 text-slate-950 border-emerald-400 shadow-lg shadow-emerald-500/20 ring-2 ring-emerald-400/40'
                  : 'bg-slate-950/70 hover:bg-slate-800/80 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className={`p-1.5 rounded-lg ${
                  activeReportTab === 'category_expenses' ? 'bg-slate-950/20 text-slate-950' : 'bg-amber-500/10 text-amber-400'
                }`}>
                  <PieChartIcon className="w-4 h-4" />
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  activeReportTab === 'category_expenses' ? 'bg-slate-950 text-emerald-300' : 'bg-slate-800 text-slate-400'
                }`}>
                  {categoryExpenseData.result.filter(c => c.total > 0).length} active
                </span>
              </div>
              <div>
                <div className={`font-bold text-sm leading-tight ${
                  activeReportTab === 'category_expenses' ? 'text-slate-950' : 'text-white'
                }`}>
                  Category Expenses
                </div>
                <div className={`text-[11px] mt-0.5 font-medium ${
                  activeReportTab === 'category_expenses' ? 'text-slate-900/90' : 'text-slate-400'
                }`}>
                  အုပ်စုအလိုက် အသုံးစရိတ်
                </div>
              </div>
            </button>

            {/* Tab 3: Department Orders */}
            <button
              type="button"
              onClick={() => setActiveReportTab('department_orders')}
              className={`p-3.5 rounded-xl border text-left transition-all duration-150 cursor-pointer flex flex-col justify-between ${
                activeReportTab === 'department_orders'
                  ? 'bg-gradient-to-br from-emerald-500 to-teal-500 text-slate-950 border-emerald-400 shadow-lg shadow-emerald-500/20 ring-2 ring-emerald-400/40'
                  : 'bg-slate-950/70 hover:bg-slate-800/80 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className={`p-1.5 rounded-lg ${
                  activeReportTab === 'department_orders' ? 'bg-slate-950/20 text-slate-950' : 'bg-indigo-500/10 text-indigo-400'
                }`}>
                  <Building2 className="w-4 h-4" />
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  activeReportTab === 'department_orders' ? 'bg-slate-950 text-emerald-300' : 'bg-slate-800 text-slate-400'
                }`}>
                  {departmentOrderData.length} lines
                </span>
              </div>
              <div>
                <div className={`font-bold text-sm leading-tight ${
                  activeReportTab === 'department_orders' ? 'text-slate-950' : 'text-white'
                }`}>
                  Department Orders
                </div>
                <div className={`text-[11px] mt-0.5 font-medium ${
                  activeReportTab === 'department_orders' ? 'text-slate-900/90' : 'text-slate-400'
                }`}>
                  ဌာန / လိုင်းအလိုက် မှာယူမှု
                </div>
              </div>
            </button>

            {/* Tab 4: Quantity by Period */}
            <button
              type="button"
              onClick={() => setActiveReportTab('item_quantity')}
              className={`p-3.5 rounded-xl border text-left transition-all duration-150 cursor-pointer flex flex-col justify-between ${
                activeReportTab === 'item_quantity'
                  ? 'bg-gradient-to-br from-emerald-500 to-teal-500 text-slate-950 border-emerald-400 shadow-lg shadow-emerald-500/20 ring-2 ring-emerald-400/40'
                  : 'bg-slate-950/70 hover:bg-slate-800/80 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className={`p-1.5 rounded-lg ${
                  activeReportTab === 'item_quantity' ? 'bg-slate-950/20 text-slate-950' : 'bg-sky-500/10 text-sky-400'
                }`}>
                  <Package className="w-4 h-4" />
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  activeReportTab === 'item_quantity' ? 'bg-slate-950 text-emerald-300' : 'bg-slate-800 text-slate-400'
                }`}>
                  Day / Mo / Yr
                </span>
              </div>
              <div>
                <div className={`font-bold text-sm leading-tight ${
                  activeReportTab === 'item_quantity' ? 'text-slate-950' : 'text-white'
                }`}>
                  Quantity by Period
                </div>
                <div className={`text-[11px] mt-0.5 font-medium ${
                  activeReportTab === 'item_quantity' ? 'text-slate-900/90' : 'text-slate-400'
                }`}>
                  မှာယူမှု အရေအတွက် စစ်ဆေးခြင်း
                </div>
              </div>
            </button>

          </div>
        </div>
      </div>

      {/* 1. PRICE CHANGES VIEW */}
      {activeReportTab === 'price_changes' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Summary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <span className="text-xs text-slate-400 font-medium">Total Tracked Price Changes</span>
              <div className="mt-2 text-2xl font-black text-white font-mono">{priceChangeData.length} Items</div>
              <span className="text-[11px] text-slate-500">From initial standard rate to latest price</span>
            </div>

            <div className="bg-slate-900 border border-rose-500/20 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-rose-400 font-medium">Price Increased (ဈေးတက်သော ပစ္စည်းများ)</span>
                <TrendingUp className="w-4 h-4 text-rose-400" />
              </div>
              <div className="mt-2 text-2xl font-black text-rose-400 font-mono">{priceIncreases.length} Items</div>
              <span className="text-[11px] text-rose-400/80">Highest increase: +{priceIncreases[0]?.percentage || 0}%</span>
            </div>

            <div className="bg-slate-900 border border-emerald-500/20 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-emerald-400 font-medium">Price Decreased (ဈေးကျသော ပစ္စည်းများ)</span>
                <TrendingDown className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="mt-2 text-2xl font-black text-emerald-400 font-mono">{priceDecreases.length} Items</div>
              <span className="text-[11px] text-emerald-400/80">Greatest decrease: {priceDecreases[0]?.percentage || 0}%</span>
            </div>
          </div>

          {/* Price Change Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-white text-sm">
                  Item Price Volatility Index (ဈေးနှုန်း အတက်/အကျ နှိုင်းယှဉ်ချက် စာရင်း)
                </h3>
              </div>
              <span className="text-xs text-slate-400 font-mono">
                {priceChangeData.length} items recorded
              </span>
            </div>

            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-950/60 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                    <th className="py-3 px-4">Code</th>
                    <th className="py-3 px-4">Item Name (အမျိုးအမည်)</th>
                    <th className="py-3 px-3">UOM</th>
                    <th className="py-3 px-4">Category & Subcategory</th>
                    <th className="py-3 px-4 text-right">Standard Rate (မူလနှုန်း)</th>
                    <th className="py-3 px-4 text-right">Latest Rate (လက်ရှိနှုန်း)</th>
                    <th className="py-3 px-4 text-right">Difference (ကွာခြားချက်)</th>
                    <th className="py-3 px-4 text-center">Change % (ရာခိုင်နှုန်း)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {priceChangeData.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4 font-mono font-bold text-emerald-400">{item.code}</td>
                      <td className="py-3 px-4 font-semibold text-slate-100">{item.name}</td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 bg-slate-800 text-amber-300 rounded text-[11px]">
                          {item.unit}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-400">{item.subCategory}</td>
                      <td className="py-3 px-4 text-right font-mono text-slate-400">
                        {item.standardPrice.toLocaleString()} Ks
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-white">
                        {item.latestPrice.toLocaleString()} Ks
                      </td>
                      <td className={`py-3 px-4 text-right font-mono font-bold ${item.type === 'increase' ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {item.diff > 0 ? `+${item.diff.toLocaleString()}` : item.diff.toLocaleString()} Ks
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          item.type === 'increase'
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        }`}>
                          {item.type === 'increase' ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                          <span>{item.percentage > 0 ? `+${item.percentage}%` : `${item.percentage}%`}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* 2. CATEGORY EXPENSES VIEW */}
      {activeReportTab === 'category_expenses' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Pie Chart Card */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col items-center justify-center">
              <h3 className="text-sm font-bold text-white mb-2 self-start flex items-center gap-2">
                <PieChartIcon className="w-4 h-4 text-emerald-400" />
                Expense Share by Category
              </h3>
              
              <div className="w-full h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryExpenseData.result.filter((c) => c.total > 0)}
                      dataKey="total"
                      nameKey="nameEn"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      innerRadius={45}
                      paddingAngle={3}
                    >
                      {categoryExpenseData.result.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(val: number) => [`${formatCurrency(val, currency)}`, 'Amount']}
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="text-center mt-2">
                <span className="text-xs text-slate-400">Total Outflow Expense</span>
                <div className="text-xl font-black text-emerald-400 font-mono">
                  {formatCurrency(categoryExpenseData.grandTotal, currency)}
                </div>
              </div>
            </div>

            {/* Ranked Table */}
            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <h3 className="font-bold text-white text-sm">
                    Category Expense Ranking (အသုံးစာရိတ် အများဆုံး အုပ်စုများ)
                  </h3>
                </div>
              </div>

              <div className="divide-y divide-slate-800/60 p-4 space-y-4">
                {categoryExpenseData.result.map((cat, idx) => (
                  <div key={cat.nameEn} className="space-y-1.5 pt-2 first:pt-0">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center font-mono font-bold text-[10px]">
                          #{idx + 1}
                        </span>
                        <div>
                          <strong className="text-slate-100 text-sm">{cat.nameEn}</strong>
                          <span className="text-slate-400 ml-1.5">({cat.nameMy})</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-mono font-bold text-emerald-400 text-sm">
                          {formatCurrency(cat.total, currency)}
                        </span>
                        <span className="text-slate-400 ml-2 font-mono text-xs">({cat.percentage}%)</span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-500"
                        style={{ 
                          width: `${Math.max(cat.percentage, 2)}%`, 
                          backgroundColor: COLORS[idx % COLORS.length] 
                        }}
                      />
                    </div>

                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>Vouchers Count: {cat.count}</span>
                      <span>Share: {cat.percentage}% of overall outflow</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* 3. DEPARTMENT ORDERS VIEW */}
      {activeReportTab === 'department_orders' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Bar Chart */}
            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-400" />
                Department Expense & Order Volume (လိုင်းအလိုက် အသုံးစာရိတ် ဇယား)
              </h3>

              <div className="w-full h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={departmentOrderData.result} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="department" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <Tooltip 
                      formatter={(val: number) => [`${formatCurrency(val, currency)}`, 'Spend']}
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem' }}
                    />
                    <Bar dataKey="totalExpense" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Department Summary Cards */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-400" />
                Order Volume Leaderboard
              </h3>

              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {departmentOrderData.result.map((dept, idx) => (
                  <div key={dept.department} className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 font-bold text-indigo-300">
                        <span className="w-4 h-4 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-[10px] font-mono">
                          {idx + 1}
                        </span>
                        <span>{dept.department}</span>
                      </div>
                      <span className="font-mono font-bold text-emerald-400">
                        {formatCurrency(dept.totalExpense, currency)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-900">
                      <span>Orders: {dept.orderCount}</span>
                      <span>Top Item: <strong className="text-slate-200">{dept.topItem}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* 4. ITEM QUANTITY BY DAY / MONTH / YEAR */}
      {activeReportTab === 'item_quantity' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Controls: Timeframe Selector (Day / Month / Year) & Search */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              
              {/* Timeframe selector */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1 text-xs">
                  Aggregation Period (ကာလ သတ်မှတ်ခြင်း)
                </label>
                <div className="grid grid-cols-4 gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs">
                  <button
                    type="button"
                    onClick={() => setTimeframe('day')}
                    className={`py-1.5 rounded-lg font-semibold transition ${timeframe === 'day' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'}`}
                  >
                    Day
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimeframe('month')}
                    className={`py-1.5 rounded-lg font-semibold transition ${timeframe === 'month' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'}`}
                  >
                    Month
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimeframe('year')}
                    className={`py-1.5 rounded-lg font-semibold transition ${timeframe === 'year' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'}`}
                  >
                    Year
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimeframe('all')}
                    className={`py-1.5 rounded-lg font-semibold transition ${timeframe === 'all' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'}`}
                  >
                    All Time
                  </button>
                </div>
              </div>

              {/* Date Input */}
              {timeframe !== 'all' && (
                <div>
                  <label className="block text-slate-300 font-semibold mb-1 text-xs flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    Target Date / Period (ရက်စွဲ)
                  </label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>
              )}

              {/* Item Search Filter */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1 text-xs flex items-center gap-1">
                  <Search className="w-3.5 h-3.5 text-slate-400" />
                  Filter Item / Department (ပစ္စည်း / လိုင်း ရှာရန်)
                </label>
                <input
                  type="text"
                  placeholder="e.g. ကြက်သွန်နီ / ပါဆယ်ဘူး / အအေးလိုင်း"
                  value={itemSearchQuery}
                  onChange={(e) => setItemSearchQuery(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>

            </div>
          </div>

          {/* Item Quantities Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-white text-sm">
                  Total Quantities Ordered by Item (ပစ္စည်းအလိုက် မှာယူမှု ပမာဏ စုစုပေါင်း)
                </h3>
              </div>
              <span className="text-xs text-slate-400">
                Period: <strong className="text-emerald-400">{timeframe.toUpperCase()}</strong> ({timeframe === 'day' ? selectedDate : timeframe === 'month' ? selectedDate.slice(0, 7) : timeframe === 'year' ? selectedDate.slice(0, 4) : 'All'})
              </span>
            </div>

            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-950/60 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                    <th className="py-3 px-4">Code</th>
                    <th className="py-3 px-4">Item Name (အမျိုးအမည်)</th>
                    <th className="py-3 px-4 text-center">Total Quantity (စုစုပေါင်း အရေအတွက်)</th>
                    <th className="py-3 px-3">UOM (ယူနစ်)</th>
                    <th className="py-3 px-4">Department (လိုင်း)</th>
                    <th className="py-3 px-4 text-right">Total Outflow Amount (စုစုပေါင်း ကျသင့်ငွေ)</th>
                    <th className="py-3 px-4 text-center">Vouchers Count</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {itemQuantityData.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-500">
                        No orders found for the selected period ({timeframe}).
                      </td>
                    </tr>
                  ) : (
                    itemQuantityData.map((item, idx) => (
                      <tr key={`${item.name}-${idx}`} className="hover:bg-slate-800/40 transition">
                        <td className="py-3 px-4 font-mono font-bold text-emerald-400">{item.code}</td>
                        <td className="py-3 px-4 font-semibold text-slate-100">{item.name}</td>
                        <td className="py-3 px-4 text-center font-mono font-black text-amber-300 text-sm">
                          {item.totalQuantity.toLocaleString()}
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 bg-slate-800 text-slate-300 rounded text-[11px]">
                            {item.unit}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-indigo-300 font-medium">{item.department}</td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-emerald-400">
                          {formatCurrency(item.totalSpend, currency)}
                        </td>
                        <td className="py-3 px-4 text-center font-mono text-slate-400">
                          {item.orderCount} times
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

    </div>
  );
};
