import React, { useState, useMemo } from 'react';
import { 
  Package, Search, Plus, Edit2, Trash2, RotateCcw, Download, 
  TrendingUp, TrendingDown, Layers, Building2, Tag, Check, X, 
  AlertTriangle, Filter, ArrowUpDown, Calculator, Scale, ArrowRight, Sparkles, RefreshCw,
  UploadCloud
} from 'lucide-react';
import { InventoryItem, MainCategory, CurrencyType, LanguageMode } from '../types';
import { formatCurrency } from '../utils/formatters';
import { getPriceChangeInfo, getUniqueDepartments } from '../utils/inventoryUtils';
import { COMMON_UOM_PRESETS, UomPreset, calculateBasePrice, calculatePackPrice, formatUomConversionDetail, inferDefaultUomConversion } from '../utils/uomUtils';
import { getAllDepartments } from '../utils/departmentUtils';
import { InventoryCsvUploadModal } from './InventoryCsvUploadModal';
import { DepartmentSelect } from './DepartmentSelect';

interface InventoryManagerProps {
  items: InventoryItem[];
  categories: MainCategory[];
  currency: CurrencyType;
  language: LanguageMode;
  onSaveItem: (item: InventoryItem) => void;
  onDeleteItem: (id: string) => void;
  onResetDefault: () => void;
  onImportItems?: (items: InventoryItem[], mode: 'merge' | 'append' | 'replace') => void;
}

export const InventoryManager: React.FC<InventoryManagerProps> = ({
  items,
  categories,
  currency,
  language,
  onSaveItem,
  onDeleteItem,
  onResetDefault,
  onImportItems,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('ALL');
  const [selectedPriceFilter, setSelectedPriceFilter] = useState<'ALL' | 'INCREASED' | 'DECREASED' | 'UNCHANGED'>('ALL');
  const [sortField, setSortField] = useState<'code' | 'name' | 'latestPrice' | 'priceChange' | 'basePrice'>('code');
  const [sortAsc, setSortAsc] = useState(true);

  // Edit / Add modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);

  // CSV Import Modal state
  const [isCsvUploadModalOpen, setIsCsvUploadModalOpen] = useState(false);

  // Quick UOM Converter Tool modal state
  const [isUomCalcModalOpen, setIsUomCalcModalOpen] = useState(false);
  const [calcPresetId, setCalcPresetId] = useState<string>('viss_to_kyat_thar');
  const [calcPackPrice, setCalcPackPrice] = useState<number>(34000);
  const [calcPackSize, setCalcPackSize] = useState<number>(100);
  const [calcPackUnit, setCalcPackUnit] = useState<string>('ဿာ');
  const [calcBaseUnit, setCalcBaseUnit] = useState<string>('ကျပ်သား');
  const [calcRecipeUsage, setCalcRecipeUsage] = useState<number>(15);

  // In-app custom confirmation modals
  const [itemToDelete, setItemToDelete] = useState<InventoryItem | null>(null);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);

  // Form states for Add/Edit
  const [formData, setFormData] = useState<Partial<InventoryItem> & { selectedPresetId?: string }>({
    code: '',
    name: '',
    unit: 'ခု',
    mainCategory: categories[0]?.nameEn || 'Cost of Goods Sold (COGS)',
    subCategory: 'General',
    department: '',
    standardPrice: 0,
    latestPrice: 0,
    packUnit: 'ခု',
    packPrice: 0,
    packSize: 1,
    baseUnit: 'ခု',
    basePrice: 0,
    uomDetail: '',
    selectedPresetId: 'custom_ratio',
  });

  const departmentsList = useMemo(() => getAllDepartments(items), [items]);

  // Selected MainCategory for Form Modal
  const modalMainCatObj = useMemo(() => {
    return (
      categories.find(
        (c) =>
          c.nameEn === formData.mainCategory ||
          c.nameMy === formData.mainCategory ||
          c.id === formData.mainCategory
      ) || categories[0]
    );
  }, [categories, formData.mainCategory]);

  // Derived subcategory options for modal dropdown
  const modalSubCategoryOptions = useMemo(() => {
    const list: { value: string; label: string }[] = [];
    if (modalMainCatObj && modalMainCatObj.subCategories && modalMainCatObj.subCategories.length > 0) {
      modalMainCatObj.subCategories.forEach((sub) => {
        const val = sub.nameMy || sub.nameEn;
        const lbl = `${sub.nameMy}${sub.nameEn ? ` (${sub.nameEn})` : ''}`;
        list.push({ value: val, label: lbl });
      });
    } else {
      list.push({ value: 'General / အထွေထွေ', label: 'General / အထွေထွေ' });
      list.push({ value: 'Misc / အခြား', label: 'Misc / အခြား' });
    }

    if (
      formData.subCategory &&
      !list.some((o) => o.value === formData.subCategory)
    ) {
      list.push({
        value: formData.subCategory,
        label: `${formData.subCategory} (Current / လက်ရှိ)`,
      });
    }

    return list;
  }, [modalMainCatObj, formData.subCategory]);

  const handleModalMainCategoryChange = (newMainCat: string) => {
    const matched = categories.find((c) => c.nameEn === newMainCat || c.id === newMainCat || c.nameMy === newMainCat);
    const firstSub = matched?.subCategories?.[0]?.nameMy || matched?.subCategories?.[0]?.nameEn || 'General';
    setFormData((prev) => ({
      ...prev,
      mainCategory: newMainCat,
      subCategory: firstSub,
    }));
  };

  // Price change calculations and summary KPIs
  const kpis = useMemo(() => {
    let increasedCount = 0;
    let decreasedCount = 0;
    let unchangedCount = 0;

    items.forEach((item) => {
      const p = getPriceChangeInfo(item);
      if (p.type === 'increase') increasedCount++;
      else if (p.type === 'decrease') decreasedCount++;
      else unchangedCount++;
    });

    return {
      total: items.length,
      increasedCount,
      decreasedCount,
      unchangedCount,
    };
  }, [items]);

  // Filtered & Sorted items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // 1. Search Query
      const clean = searchQuery.toLowerCase().trim();
      const matchSearch =
        !clean ||
        item.code?.toLowerCase().includes(clean) ||
        item.name?.toLowerCase().includes(clean) ||
        item.subCategory?.toLowerCase().includes(clean) ||
        item.department?.toLowerCase().includes(clean) ||
        item.unit?.toLowerCase().includes(clean) ||
        item.baseUnit?.toLowerCase().includes(clean) ||
        item.uomDetail?.toLowerCase().includes(clean);

      // 2. Category Filter
      const matchCat =
        selectedCategory === 'ALL' ||
        item.mainCategory === selectedCategory ||
        item.subCategory === selectedCategory;

      // 3. Department Filter
      const matchDept =
        selectedDepartment === 'ALL' || item.department === selectedDepartment;

      // 4. Price Filter
      const pInfo = getPriceChangeInfo(item);
      const matchPrice =
        selectedPriceFilter === 'ALL' ||
        (selectedPriceFilter === 'INCREASED' && pInfo.type === 'increase') ||
        (selectedPriceFilter === 'DECREASED' && pInfo.type === 'decrease') ||
        (selectedPriceFilter === 'UNCHANGED' && pInfo.type === 'none');

      return matchSearch && matchCat && matchDept && matchPrice;
    }).sort((a, b) => {
      let valA: any = a[sortField];
      let valB: any = b[sortField];

      if (sortField === 'priceChange') {
        valA = getPriceChangeInfo(a).percentage;
        valB = getPriceChangeInfo(b).percentage;
      } else if (sortField === 'code') {
        valA = parseInt(a.code || '0', 10) || a.code;
        valB = parseInt(b.code || '0', 10) || b.code;
      } else if (sortField === 'basePrice') {
        valA = a.basePrice || (a.latestPrice || a.standardPrice || 0);
        valB = b.basePrice || (b.latestPrice || b.standardPrice || 0);
      }

      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });
  }, [items, searchQuery, selectedCategory, selectedDepartment, selectedPriceFilter, sortField, sortAsc]);

  // Open Add Item Modal with smart defaults
  const handleOpenAddModal = () => {
    setEditingItem(null);
    const firstCat = categories[0];
    const defaultMain = firstCat?.nameEn || 'Cost of Goods Sold (COGS)';
    const defaultSub = firstCat?.subCategories?.[0]?.nameMy || firstCat?.subCategories?.[0]?.nameEn || 'General';
    
    setFormData({
      code: (items.length + 1001).toString(),
      name: '',
      unit: 'ဿာ',
      mainCategory: defaultMain,
      subCategory: defaultSub,
      department: '',
      standardPrice: 0,
      latestPrice: 0,
      packUnit: 'ဿာ',
      packPrice: 0,
      packSize: 100,
      baseUnit: 'ကျပ်သား',
      basePrice: 0,
      uomDetail: '၁ ဿာ = ၁၀၀ ကျပ်သား',
      selectedPresetId: 'viss_to_kyat_thar',
    });
    setIsModalOpen(true);
  };

  // Open Edit Item Modal
  const handleOpenEditModal = (item: InventoryItem) => {
    setEditingItem(item);
    const uom = inferDefaultUomConversion(item);
    const effectivePackPrice = item.packPrice !== undefined && item.packPrice > 0 ? item.packPrice : (item.latestPrice || item.standardPrice || 0);
    const effectivePackSize = item.packSize && item.packSize > 0 ? item.packSize : uom.packSize;
    const effectiveBasePrice = item.basePrice && item.basePrice > 0 ? item.basePrice : calculateBasePrice(effectivePackPrice, effectivePackSize);

    // Check if matches any known preset
    const matchedPreset = COMMON_UOM_PRESETS.find(
      (p) => p.packUnit === (item.packUnit || uom.packUnit) && p.baseUnit === (item.baseUnit || uom.baseUnit) && p.defaultPackSize === effectivePackSize
    );

    setFormData({
      ...item,
      packUnit: item.packUnit || uom.packUnit,
      packPrice: effectivePackPrice,
      packSize: effectivePackSize,
      baseUnit: item.baseUnit || uom.baseUnit,
      basePrice: effectiveBasePrice,
      uomDetail: item.uomDetail || formatUomConversionDetail(item.packUnit || uom.packUnit, effectivePackSize, item.baseUnit || uom.baseUnit, effectiveBasePrice, effectivePackPrice),
      selectedPresetId: matchedPreset ? matchedPreset.id : 'custom_ratio',
    });
    setIsModalOpen(true);
  };

  // Handle Preset Selection in Form Modal
  const handleApplyPreset = (presetId: string) => {
    const preset = COMMON_UOM_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;

    if (preset.id === 'custom_ratio') {
      setFormData((prev) => ({
        ...prev,
        selectedPresetId: 'custom_ratio',
      }));
      return;
    }

    const currentPrice = formData.latestPrice || formData.packPrice || formData.standardPrice || 0;
    const newBasePrice = calculateBasePrice(currentPrice, preset.defaultPackSize);
    const formula = formatUomConversionDetail(preset.packUnit, preset.defaultPackSize, preset.baseUnit, newBasePrice, currentPrice);

    setFormData((prev) => ({
      ...prev,
      selectedPresetId: preset.id,
      unit: preset.packUnit,
      packUnit: preset.packUnit,
      packSize: preset.defaultPackSize,
      baseUnit: preset.baseUnit,
      packPrice: currentPrice,
      basePrice: newBasePrice,
      uomDetail: formula,
    }));
  };

  // Handle Pack Price Change (Auto Calculate Base Price)
  const handlePackPriceChange = (val: number) => {
    const size = formData.packSize && formData.packSize > 0 ? formData.packSize : 1;
    const newBasePrice = calculateBasePrice(val, size);
    const formula = formatUomConversionDetail(formData.packUnit || formData.unit || 'ဖာ', size, formData.baseUnit || 'ခု', newBasePrice, val);

    setFormData((prev) => ({
      ...prev,
      packPrice: val,
      latestPrice: val,
      basePrice: newBasePrice,
      uomDetail: formula,
    }));
  };

  // Handle Pack Size Change (Auto Calculate Base Price)
  const handlePackSizeChange = (val: number) => {
    const size = val > 0 ? val : 1;
    const price = formData.packPrice || formData.latestPrice || 0;
    const newBasePrice = calculateBasePrice(price, size);
    const formula = formatUomConversionDetail(formData.packUnit || formData.unit || 'ဖာ', size, formData.baseUnit || 'ခု', newBasePrice, price);

    setFormData((prev) => ({
      ...prev,
      packSize: size,
      basePrice: newBasePrice,
      uomDetail: formula,
    }));
  };

  // Handle Base Price Change (Auto Calculate Pack Price)
  const handleBasePriceChange = (val: number) => {
    const size = formData.packSize && formData.packSize > 0 ? formData.packSize : 1;
    const newPackPrice = calculatePackPrice(val, size);
    const formula = formatUomConversionDetail(formData.packUnit || formData.unit || 'ဖာ', size, formData.baseUnit || 'ခု', val, newPackPrice);

    setFormData((prev) => ({
      ...prev,
      basePrice: val,
      packPrice: newPackPrice,
      latestPrice: newPackPrice,
      uomDetail: formula,
    }));
  };

  // Save Modal Submit
  const handleSaveModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim()) return;

    const stdPrice = parseFloat(formData.standardPrice as any) || 0;
    const latPrice = parseFloat(formData.latestPrice as any) || parseFloat(formData.packPrice as any) || stdPrice;
    const pSize = parseFloat(formData.packSize as any) || 1;
    const bPrice = parseFloat(formData.basePrice as any) || calculateBasePrice(latPrice, pSize);
    const pUnit = formData.packUnit?.trim() || formData.unit?.trim() || 'ခု';
    const bUnit = formData.baseUnit?.trim() || pUnit;
    const detailFormula = formData.uomDetail || formatUomConversionDetail(pUnit, pSize, bUnit, bPrice, latPrice);

    const itemToSave: InventoryItem = {
      id: editingItem ? editingItem.id : `inv-${Date.now()}`,
      code: formData.code?.trim() || `${Math.floor(1000 + Math.random() * 9000)}`,
      name: formData.name.trim(),
      unit: pUnit,
      mainCategory: formData.mainCategory || 'Cost of Goods Sold (COGS)',
      subCategory: formData.subCategory || 'General',
      department: formData.department?.trim() || '',
      standardPrice: stdPrice,
      latestPrice: latPrice,
      packUnit: pUnit,
      packPrice: latPrice,
      packSize: pSize,
      baseUnit: bUnit,
      basePrice: bPrice,
      uomDetail: detailFormula,
      lastUpdated: new Date().toISOString(),
    };

    onSaveItem(itemToSave);
    setIsModalOpen(false);
  };

  // Quick UOM Converter Preset Switch
  const handleCalcPresetChange = (presetId: string) => {
    setCalcPresetId(presetId);
    const p = COMMON_UOM_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    if (p.id !== 'custom_ratio') {
      setCalcPackUnit(p.packUnit);
      setCalcBaseUnit(p.baseUnit);
      setCalcPackSize(p.defaultPackSize);
    }
  };

  const calculatedQuickBasePrice = useMemo(() => {
    return calculateBasePrice(calcPackPrice, calcPackSize);
  }, [calcPackPrice, calcPackSize]);

  const calculatedRecipePortionCost = useMemo(() => {
    return Math.round(calculatedQuickBasePrice * (calcRecipeUsage || 0));
  }, [calculatedQuickBasePrice, calcRecipeUsage]);

  const handleBatchImport = (importedItems: InventoryItem[], mode: 'merge' | 'append' | 'replace') => {
    if (onImportItems) {
      onImportItems(importedItems, mode);
    } else {
      importedItems.forEach((it) => onSaveItem(it));
    }
  };

  const handleExportCSV = () => {
    const header = ['Code,Name,Unit,MainCategory,SubCategory,Department,StandardPrice,LatestPrice,PackUnit,PackPrice,PackSize,BaseUnit,BasePrice,UomDetail'];
    const rows = items.map((i) => 
      `"${i.code}","${i.name.replace(/"/g, '""')}","${i.unit}","${i.mainCategory}","${i.subCategory}","${i.department || ''}",${i.standardPrice || 0},${i.latestPrice || 0},"${i.packUnit || i.unit}","${i.packPrice || i.latestPrice || 0}",${i.packSize || 1},"${i.baseUnit || i.unit}",${i.basePrice || 0},"${(i.uomDetail || '').replace(/"/g, '""')}"`
    );
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [header, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `inventory_master_uom_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner / Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl">
              <Package className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-white tracking-tight">
              {language === 'my' ? 'ကုန်ပစ္စည်းထိန်းချုပ်ရေး နှင့် UOM ယူနစ်ပြောင်းဈေးနှုန်း (Inventory & UOM)' : 'Inventory Control & UOM Base Pricing'}
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {language === 'my'
              ? 'ဝယ်ယူဈေး (Pack Price) မှ အခြေခံချက်ပြုတ်ယူနစ် (Base Price) သို့ အလိုအလျောက် တွက်ချက်ခြင်းနှင့် စီမံခန့်ခွဲခြင်း'
              : 'Auto calculate Base Unit portion costs (Kyat-thar, Can, Gram, Pyi, Egg) from bulk Pack Rates'}
          </p>
        </div>

        {/* Top Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setIsUomCalcModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-950/80 hover:bg-emerald-900/80 text-emerald-300 rounded-xl text-xs font-semibold border border-emerald-700/50 transition cursor-pointer shadow-sm"
            title="Open Quick UOM Converter Tool"
          >
            <Calculator className="w-4 h-4 text-emerald-400" />
            <span>{language === 'my' ? 'UOM တွက်ချက်စက်' : 'UOM Calculator'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCsvUploadModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-950/90 hover:bg-emerald-900 text-emerald-300 rounded-xl text-xs font-semibold border border-emerald-700/60 transition cursor-pointer shadow-sm"
            title="Import inventory items list via CSV file upload"
          >
            <UploadCloud className="w-4 h-4 text-emerald-400" />
            <span>{language === 'my' ? 'CSV တင်သွင်းမည်' : 'Upload CSV'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 transition cursor-pointer"
            title="Export CSV"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setIsResetConfirmOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-xl text-xs font-semibold border border-slate-700 transition cursor-pointer"
            title="Reset to original attachment data"
          >
            <RotateCcw className="w-4 h-4 text-amber-400" />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl text-xs shadow-md shadow-emerald-500/20 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{language === 'my' ? 'ပစ္စည်းအသစ်ထည့်မည်' : 'Add Item'}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 font-medium">Total Items (ပစ္စည်းပေါင်း)</span>
            <Package className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-white font-mono">{kpis.total}</div>
          <span className="text-[11px] text-slate-500">Across {categories.length} Categories</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-rose-400 font-medium">Price Increased (ဈေးတက်)</span>
            <TrendingUp className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-rose-400 font-mono">{kpis.increasedCount}</div>
          <span className="text-[11px] text-rose-400/80 font-medium">Pack rate higher than standard</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-emerald-400 font-medium">Price Decreased (ဈေးကျ)</span>
            <TrendingDown className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-400 font-mono">{kpis.decreasedCount}</div>
          <span className="text-[11px] text-emerald-400/80 font-medium">Pack rate lower than standard</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-indigo-400 font-medium">UOM Auto Base Rate</span>
            <Scale className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-indigo-400 font-mono">100%</div>
          <span className="text-[11px] text-indigo-300/80 font-medium">Auto Portion Ready</span>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Search Box */}
          <div className="relative md:col-span-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={language === 'my' ? 'ကုတ်၊ အမည်၊ ယူနစ်၊ အုပ်စု ရှာရန်...' : 'Search code, name, UOM...'}
              className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value="ALL">All Categories (အုပ်စု အားလုံး)</option>
              {categories.map((c) => (
                <option key={c.id} value={c.nameEn}>
                  {c.nameEn} ({c.nameMy})
                </option>
              ))}
            </select>
          </div>

          {/* Department Filter */}
          <div>
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value="ALL">All Departments (လိုင်း အားလုံး)</option>
              {departmentsList.map((dept, i) => (
                <option key={i} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {/* Price Change Filter */}
          <div>
            <select
              value={selectedPriceFilter}
              onChange={(e) => setSelectedPriceFilter(e.target.value as any)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value="ALL">All Price States (ဈေးနှုန်း အားလုံး)</option>
              <option value="INCREASED">Price Increased (ဈေးတက်)</option>
              <option value="DECREASED">Price Decreased (ဈေးကျ)</option>
              <option value="UNCHANGED">Unchanged (ဈေးငြိမ်)</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
          <div>
            Showing <span className="font-bold text-white">{filteredItems.length}</span> of {items.length} items
          </div>
          <div className="flex items-center gap-2">
            <span>Sort by:</span>
            <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-0.5">
              <button
                onClick={() => {
                  if (sortField === 'code') setSortAsc(!sortAsc);
                  else { setSortField('code'); setSortAsc(true); }
                }}
                className={`px-2 py-1 rounded text-[11px] font-medium transition ${sortField === 'code' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'}`}
              >
                Code
              </button>
              <button
                onClick={() => {
                  if (sortField === 'name') setSortAsc(!sortAsc);
                  else { setSortField('name'); setSortAsc(true); }
                }}
                className={`px-2 py-1 rounded text-[11px] font-medium transition ${sortField === 'name' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'}`}
              >
                Name
              </button>
              <button
                onClick={() => {
                  if (sortField === 'latestPrice') setSortAsc(!sortAsc);
                  else { setSortField('latestPrice'); setSortAsc(false); }
                }}
                className={`px-2 py-1 rounded text-[11px] font-medium transition ${sortField === 'latestPrice' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'}`}
              >
                Pack Price
              </button>
              <button
                onClick={() => {
                  if (sortField === 'basePrice') setSortAsc(!sortAsc);
                  else { setSortField('basePrice'); setSortAsc(false); }
                }}
                className={`px-2 py-1 rounded text-[11px] font-medium transition ${sortField === 'basePrice' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'}`}
              >
                Base Cost
              </button>
              <button
                onClick={() => {
                  if (sortField === 'priceChange') setSortAsc(!sortAsc);
                  else { setSortField('priceChange'); setSortAsc(false); }
                }}
                className={`px-2 py-1 rounded text-[11px] font-medium transition ${sortField === 'priceChange' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'}`}
              >
                Change %
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Items Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                <th className="py-3.5 px-4">Code</th>
                <th className="py-3.5 px-4">Item Name (အမည်)</th>
                <th className="py-3.5 px-4">Pack UOM & Price (ဝယ်ယူဈေး)</th>
                <th className="py-3.5 px-4">Detail Measurement & Base Price (အသေးစိတ်အချိုး နှင့် အခြေခံဈေး)</th>
                <th className="py-3.5 px-4">Category & Department</th>
                <th className="py-3.5 px-4 text-center">Fluctuation (ဈေးအတက်အကျ)</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-medium text-slate-300">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <Package className="w-8 h-8 mx-auto mb-2 opacity-40 text-slate-400" />
                    <p>No inventory items match your current filter.</p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const pInfo = getPriceChangeInfo(item);
                  const effectivePackUnit = item.packUnit || item.unit || 'ခု';
                  const effectivePackPrice = item.packPrice !== undefined && item.packPrice > 0 ? item.packPrice : (item.latestPrice || item.standardPrice || 0);
                  const effectivePackSize = item.packSize && item.packSize > 0 ? item.packSize : 1;
                  const effectiveBaseUnit = item.baseUnit || effectivePackUnit;
                  const effectiveBasePrice = item.basePrice && item.basePrice > 0 ? item.basePrice : calculateBasePrice(effectivePackPrice, effectivePackSize);

                  return (
                    <tr key={item.id} className="hover:bg-slate-800/40 transition">
                      
                      {/* Code */}
                      <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                        #{item.code}
                      </td>

                      {/* Name */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-white text-sm">{item.name}</div>
                        {item.modelSpec && (
                          <div className="text-[11px] text-slate-400">Spec: {item.modelSpec}</div>
                        )}
                      </td>

                      {/* Pack UOM & Pack Price */}
                      <td className="py-3 px-4">
                        <div className="font-mono font-bold text-slate-100 text-sm">
                          {formatCurrency(effectivePackPrice, currency)}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700/60">
                            1 {effectivePackUnit}
                          </span>
                          {item.standardPrice && item.standardPrice > 0 && item.standardPrice !== effectivePackPrice && (
                            <span className="text-[10px] text-slate-500 line-through">
                              (Std: {formatCurrency(item.standardPrice, currency)})
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Detail Measurement & Base Price */}
                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-1">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/70 border border-emerald-700/40 text-emerald-300 text-xs font-mono font-bold w-fit shadow-sm">
                            <Scale className="w-3.5 h-3.5 text-emerald-400" />
                            <span>1 {effectiveBaseUnit} = {effectiveBasePrice >= 10 ? Math.round(effectiveBasePrice).toLocaleString() : effectiveBasePrice.toFixed(2)} Ks</span>
                          </div>

                          <div className="text-[11px] text-slate-400 flex items-center gap-1">
                            <span className="text-slate-400">1 {effectivePackUnit}</span>
                            <ArrowRight className="w-3 h-3 text-slate-500" />
                            <span className="font-semibold text-amber-300 font-mono">{effectivePackSize.toLocaleString()} {effectiveBaseUnit}</span>
                          </div>
                        </div>
                      </td>

                      {/* Category & Department */}
                      <td className="py-3 px-4">
                        <div className="text-slate-200 text-xs font-semibold">{item.subCategory}</div>
                        <div className="text-[11px] text-slate-400">{item.mainCategory}</div>
                        {item.department && (
                          <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-950/60 border border-indigo-800/40 text-indigo-300 text-[10px] font-medium">
                            <Building2 className="w-3 h-3" />
                            <span>{item.department}</span>
                          </div>
                        )}
                      </td>

                      {/* Price Fluctuation */}
                      <td className="py-3 px-4 text-center">
                        {pInfo.type === 'increase' ? (
                          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-950/50 border border-rose-800/50 text-rose-400 font-mono font-bold text-xs">
                            <TrendingUp className="w-3.5 h-3.5" />
                            <span>+{pInfo.percentage.toFixed(1)}%</span>
                          </div>
                        ) : pInfo.type === 'decrease' ? (
                          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-950/50 border border-emerald-800/50 text-emerald-400 font-mono font-bold text-xs">
                            <TrendingDown className="w-3.5 h-3.5" />
                            <span>-{Math.abs(pInfo.percentage).toFixed(1)}%</span>
                          </div>
                        ) : (
                          <span className="text-slate-500 text-xs font-mono">0% (Unchanged)</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(item)}
                            className="p-1.5 text-slate-400 hover:text-emerald-400 bg-slate-800 hover:bg-slate-700/80 rounded-lg transition cursor-pointer"
                            title="Edit Item & UOM Conversion"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setItemToDelete(item)}
                            className="p-1.5 text-slate-400 hover:text-rose-400 bg-slate-800 hover:bg-slate-700/80 rounded-lg transition cursor-pointer"
                            title="Delete Item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Item Modal */}
      {isModalOpen && (
        <div 
          onClick={() => setIsModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto cursor-pointer"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden my-6 animate-in fade-in zoom-in duration-200 cursor-default"
          >
            <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-white text-base">
                  {editingItem ? 'Edit Inventory Item & UOM Pricing' : 'Add New Inventory Item & UOM Pricing'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white bg-slate-800 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveModalSubmit} className="p-5 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
              
              {/* Basic Code & Name */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Item Code (ကုတ်) *</label>
                  <input
                    type="text"
                    required
                    value={formData.code || ''}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 font-mono focus:border-emerald-500 focus:outline-none"
                    placeholder="1002"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-slate-300 font-semibold mb-1">Item Name (အမျိုးအမည်) *</label>
                  <input
                    type="text"
                    required
                    value={formData.name || ''}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 font-semibold focus:border-emerald-500 focus:outline-none"
                    placeholder="e.g. ဝက်သား / ကိုကာကိုလာသံဗူး / ဆန်"
                  />
                </div>
              </div>

              {/* Categories & Department */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1 flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Main Category (အဓိက အုပ်စု) *</span>
                  </label>
                  <select
                    value={formData.mainCategory || ''}
                    onChange={(e) => handleModalMainCategoryChange(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-emerald-500 focus:outline-none cursor-pointer"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.nameEn}>
                        {c.nameEn} ({c.nameMy})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1 flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-amber-400" />
                    <span>Subcategory (အုပ်စုခွဲ) *</span>
                  </label>
                  <select
                    value={formData.subCategory || ''}
                    onChange={(e) => setFormData({ ...formData, subCategory: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-amber-300 font-medium focus:border-emerald-500 focus:outline-none cursor-pointer"
                  >
                    {modalSubCategoryOptions.map((opt, idx) => (
                      <option key={`${opt.value}-${idx}`} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1 flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Department / Line (အသုံးပြုသောလိုင်း)</span>
                </label>
                <DepartmentSelect
                  value={formData.department || ''}
                  onChange={(dept) => setFormData({ ...formData, department: dept })}
                  inventoryItems={items}
                  language={language}
                />
              </div>

              {/* UOM CONVERSION & BASE PRICING SECTION */}
              <div className="p-4 bg-slate-950 rounded-2xl border border-emerald-800/40 space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                  <div className="flex items-center gap-2">
                    <Scale className="w-4 h-4 text-emerald-400" />
                    <span className="font-bold text-white text-sm">
                      UOM Conversion & Auto Base Price (ယူနစ်နှင့် အခြေခံဈေးနှုန်း တွက်ချက်ခြင်း)
                    </span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 bg-emerald-950 text-emerald-300 rounded-full border border-emerald-700/50 font-mono">
                    Auto-Calculated
                  </span>
                </div>

                {/* Common Presets Dropdown */}
                <div>
                  <label className="block text-slate-300 font-semibold mb-1 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>Select Measurement Preset (မြန်မာ့စားသောက်ဆိုင်သုံး ယူနစ်အချိုးပုံစံများ)</span>
                  </label>
                  <select
                    value={formData.selectedPresetId || 'custom_ratio'}
                    onChange={(e) => handleApplyPreset(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-amber-300 font-medium focus:border-emerald-500 focus:outline-none cursor-pointer"
                  >
                    {COMMON_UOM_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.name} - {preset.nameMy}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2-Way Live UOM Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Pack Unit */}
                  <div>
                    <label className="block text-slate-400 font-medium mb-1">
                      Pack / Buy Unit (ဝယ်ယူသည့် ယူနစ်) *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.packUnit || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormData({ ...formData, packUnit: val, unit: val });
                      }}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-slate-100 font-medium focus:border-emerald-500 focus:outline-none"
                      placeholder="e.g. ဿာ / ဖာ / အိတ် / ကဒ် / ပုံး"
                    />
                  </div>

                  {/* Pack Size / Quantity */}
                  <div>
                    <label className="block text-slate-400 font-medium mb-1">
                      Pack Size (ပါဝင်အရေအတွက်) *
                    </label>
                    <input
                      type="number"
                      min="0.001"
                      step="any"
                      required
                      value={formData.packSize ?? 1}
                      onChange={(e) => handlePackSizeChange(parseFloat(e.target.value) || 1)}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-amber-300 font-mono font-bold focus:border-emerald-500 focus:outline-none"
                      placeholder="100 / 24 / 30 / 24"
                    />
                  </div>

                  {/* Base Unit */}
                  <div>
                    <label className="block text-slate-400 font-medium mb-1">
                      Base Recipe Unit (အသေးစိတ် ယူနစ်) *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.baseUnit || ''}
                      onChange={(e) => setFormData({ ...formData, baseUnit: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-slate-100 font-medium focus:border-emerald-500 focus:outline-none"
                      placeholder="e.g. ကျပ်သား / ဗူး / ဂရမ် / လုံး / ပြည်"
                    />
                  </div>
                </div>

                {/* Price Calculations */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {/* Pack / Purchase Rate */}
                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                    <label className="block text-slate-300 font-semibold mb-1">
                      Pack Rate / ဝယ်ဈေးနှုန်း (MMK)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.latestPrice ?? 0}
                      onChange={(e) => handlePackPriceChange(parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono font-bold text-sm focus:border-emerald-500 focus:outline-none"
                    />
                    <span className="text-[10px] text-slate-500 mt-1 block">
                      Price for 1 full {formData.packUnit || 'pack'}
                    </span>
                  </div>

                  {/* Base Portion Rate (Auto-Calculated) */}
                  <div className="p-3 bg-emerald-950/40 rounded-xl border border-emerald-600/50">
                    <label className="block text-emerald-400 font-bold mb-1 flex items-center justify-between">
                      <span>Base Unit Cost / အခြေခံတစ်ယူနစ်ကျသင့်ငွေ</span>
                      <span className="text-[10px] text-emerald-300 bg-emerald-900/60 px-1.5 py-0.5 rounded">Auto</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={formData.basePrice ?? 0}
                      onChange={(e) => handleBasePriceChange(parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 bg-slate-950 border border-emerald-500 rounded-xl text-emerald-400 font-mono font-black text-sm focus:border-emerald-400 focus:outline-none"
                    />
                    <span className="text-[10px] text-emerald-300/80 mt-1 block">
                      Cost per 1 {formData.baseUnit || 'base unit'} in recipes
                    </span>
                  </div>
                </div>

                {/* Live Formula Preview Card */}
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-slate-300 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="text-[11px] text-slate-400">Measurement Formula Preview:</div>
                    <div className="text-xs font-bold text-amber-300 font-mono">
                      1 {formData.packUnit || 'pack'} = {(formData.packSize || 1).toLocaleString()} {formData.baseUnit || 'units'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-slate-400">Recipe Portion Rate:</div>
                    <div className="text-xs font-bold text-emerald-400 font-mono">
                      1 {formData.baseUnit || 'unit'} = {formData.basePrice ? (formData.basePrice >= 10 ? Math.round(formData.basePrice).toLocaleString() : formData.basePrice.toFixed(2)) : '0'} Ks
                    </div>
                  </div>
                </div>

                {/* Standard Price Ref */}
                <div className="pt-1">
                  <label className="block text-slate-400 font-medium mb-1">
                    Standard / Original Rate Reference (မူလနှုန်းဟောင်း - MMK)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.standardPrice ?? 0}
                    onChange={(e) => setFormData({ ...formData, standardPrice: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-slate-300 font-mono focus:border-slate-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Form Action Buttons */}
              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl shadow-lg transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Item & UOM</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUICK UOM CONVERTER CALCULATOR MODAL */}
      {isUomCalcModalOpen && (
        <div 
          onClick={() => setIsUomCalcModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto cursor-pointer"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in duration-200 cursor-default"
          >
            <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-white text-base">
                  UOM Measurement & Base Cost Calculator (ယူနစ်တွက်ချက်စက်)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsUomCalcModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white bg-slate-800 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Select Preset Formula (ပုံစံရွေးချယ်ပါ)</label>
                <select
                  value={calcPresetId}
                  onChange={(e) => handleCalcPresetChange(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-amber-300 font-medium focus:border-emerald-500 focus:outline-none cursor-pointer"
                >
                  {COMMON_UOM_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.name} ({preset.nameMy})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 font-medium mb-1">Pack Unit</label>
                  <input
                    type="text"
                    value={calcPackUnit}
                    onChange={(e) => setCalcPackUnit(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 font-medium focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-medium mb-1">Pack Size (Ratio)</label>
                  <input
                    type="number"
                    min="1"
                    value={calcPackSize}
                    onChange={(e) => setCalcPackSize(parseFloat(e.target.value) || 1)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-amber-300 font-mono font-bold focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-medium mb-1">Base Unit</label>
                  <input
                    type="text"
                    value={calcBaseUnit}
                    onChange={(e) => setCalcBaseUnit(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 font-medium focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Pack Purchase Price / ဝယ်ဈေး (MMK)</label>
                <input
                  type="number"
                  min="0"
                  value={calcPackPrice}
                  onChange={(e) => setCalcPackPrice(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono font-bold text-base focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {/* Result Showcase */}
              <div className="p-4 bg-emerald-950/40 rounded-xl border border-emerald-600/50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300 font-medium">Calculated Base Portion Rate:</span>
                  <span className="text-lg font-black text-emerald-400 font-mono">
                    {calculatedQuickBasePrice >= 10 ? Math.round(calculatedQuickBasePrice).toLocaleString() : calculatedQuickBasePrice.toFixed(2)} Ks / {calcBaseUnit}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 border-t border-emerald-900/60 pt-2 flex items-center justify-between">
                  <span>Formula: 1 {calcPackUnit} = {calcPackSize.toLocaleString()} {calcBaseUnit}</span>
                  <span className="text-amber-300 font-medium">({calcPackPrice.toLocaleString()} Ks ÷ {calcPackSize})</span>
                </div>
              </div>

              {/* Recipe Cost Estimator Simulation */}
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <label className="block text-slate-300 font-semibold">
                  Recipe Usage Simulator (ဟင်းလျာတွင် အသုံးပြုမည့်ပမာဏ)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={calcRecipeUsage}
                    onChange={(e) => setCalcRecipeUsage(parseFloat(e.target.value) || 0)}
                    className="w-28 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-amber-300 font-mono font-bold focus:border-emerald-500 focus:outline-none"
                  />
                  <span className="text-slate-300 font-semibold">{calcBaseUnit}</span>
                  <span className="text-slate-500 font-mono">➔</span>
                  <div className="flex-1 text-right">
                    <span className="text-xs text-slate-400 block">Ingredient COGS Cost:</span>
                    <span className="text-base font-black text-emerald-400 font-mono">
                      {calculatedRecipePortionCost.toLocaleString()} Ks
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsUomCalcModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM IN-APP DELETE CONFIRMATION MODAL */}
      {itemToDelete && (
        <div 
          onClick={() => setItemToDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm cursor-pointer"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-5 space-y-4 animate-in fade-in zoom-in duration-200 cursor-default"
          >
            <div className="flex items-center gap-3 text-rose-400">
              <div className="p-2.5 bg-rose-950/80 border border-rose-800/50 rounded-xl">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base">
                  {language === 'my' ? 'ပစ္စည်းဖျက်ရန် အတည်ပြုပါ' : 'Confirm Item Deletion'}
                </h3>
                <p className="text-xs text-slate-400">
                  {language === 'my' ? 'ဤပစ္စည်းကို စာရင်းမှ ဖျက်ပစ်မည်လား?' : 'Are you sure you want to delete this master inventory item?'}
                </p>
              </div>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-300">
              <div className="font-bold text-white font-mono">#{itemToDelete.code} - {itemToDelete.name}</div>
              <div className="text-slate-400 mt-0.5">
                Pack Rate: {formatCurrency(itemToDelete.latestPrice || itemToDelete.standardPrice || 0, currency)} / {itemToDelete.unit}
              </div>
              {itemToDelete.uomDetail && (
                <div className="text-emerald-400 mt-1 font-mono text-[11px]">
                  {itemToDelete.uomDetail}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setItemToDelete(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (itemToDelete) {
                    onDeleteItem(itemToDelete.id);
                    setItemToDelete(null);
                  }
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-rose-600/30 cursor-pointer"
              >
                Delete Item
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM IN-APP RESET CONFIRMATION MODAL */}
      {isResetConfirmOpen && (
        <div 
          onClick={() => setIsResetConfirmOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm cursor-pointer"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-5 space-y-4 animate-in fade-in zoom-in duration-200 cursor-default"
          >
            <div className="flex items-center gap-3 text-amber-400">
              <div className="p-2.5 bg-amber-950/80 border border-amber-800/50 rounded-xl">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base">
                  {language === 'my' ? 'မူလ စာရင်းအတိုင်း ပြန်သတ်မှတ်မည်' : 'Reset Inventory to Defaults'}
                </h3>
                <p className="text-xs text-slate-400">
                  {language === 'my' ? 'မူလ စာရွက်စာတမ်းပါ ဒေတာအတိုင်း ပြန်လည်သတ်မှတ်ရန် သေချာပါသလား?' : 'Reset all items to original document defaults?'}
                </p>
              </div>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-300">
              This will restore all default inventory items, UOM conversions, standard prices, and department lines from the master catalog.
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsResetConfirmOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDefault();
                  setIsResetConfirmOpen(false);
                }}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-xs font-bold shadow-lg shadow-amber-500/20 cursor-pointer"
              >
                Reset to Defaults
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CSV Batch Upload Modal */}
      <InventoryCsvUploadModal
        isOpen={isCsvUploadModalOpen}
        onClose={() => setIsCsvUploadModalOpen(false)}
        existingItems={items}
        currency={currency}
        language={language}
        onImportItems={handleBatchImport}
      />

    </div>
  );
};
