import React, { useState, useEffect, useRef } from 'react';
import { X, Save, DollarSign, Tag, User, FileText, Clock, Calendar, AlertCircle, Layers, Search, Package, TrendingUp, TrendingDown, Check, Building2 } from 'lucide-react';
import { Voucher, MainCategory, CurrencyType, LanguageMode, InventoryItem } from '../types';
import { generateVoucherNo, formatCurrency } from '../utils/formatters';
import { searchInventoryItems, getPriceChangeInfo } from '../utils/inventoryUtils';
import { DepartmentSelect } from './DepartmentSelect';

interface VoucherFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (voucher: Voucher) => void;
  existingVouchers: Voucher[];
  categories: MainCategory[];
  inventoryItems: InventoryItem[];
  editingVoucher?: Voucher | null;
  currency: CurrencyType;
  language: LanguageMode;
  selectedDate?: string;
}

export const VoucherFormModal: React.FC<VoucherFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  existingVouchers,
  categories,
  inventoryItems,
  editingVoucher,
  currency,
  language,
  selectedDate,
}) => {
  const [voucherNo, setVoucherNo] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [mainCategory, setMainCategory] = useState('');
  const [subCategory, setSubCategory] = useState('');
  const [payee, setPayee] = useState('');
  const [amount, setAmount] = useState<string>('');
  const [paymentSource, setPaymentSource] = useState<'Cash Drawer' | 'Petty Cash Box' | 'Bank Transfer' | 'Other'>('Cash Drawer');
  const [approvedBy, setApprovedBy] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  // Inventory matching state
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<InventoryItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [quantity, setQuantity] = useState<string>('1');
  const [unitPrice, setUnitPrice] = useState<string>('');
  const [unitOfMeasure, setUnitOfMeasure] = useState<string>('');
  const [department, setDepartment] = useState<string>('');
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Selected MainCategory Object
  const selectedMainCatObj = categories.find(
    (c) => c.nameEn === mainCategory || c.id === mainCategory || c.nameMy === mainCategory
  ) || categories[0];

  // Click outside to close search dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearching(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Derive subcategory selection list for dropdown
  const currentSubOptions = React.useMemo(() => {
    const list: { value: string; label: string }[] = [];
    if (selectedMainCatObj && selectedMainCatObj.subCategories && selectedMainCatObj.subCategories.length > 0) {
      selectedMainCatObj.subCategories.forEach((sub) => {
        const val = sub.nameMy || sub.nameEn;
        const lbl = `${sub.nameMy}${sub.nameEn ? ` (${sub.nameEn})` : ''}`;
        list.push({ value: val, label: lbl });
      });
    } else {
      list.push({ value: 'General / အထွေထွေ', label: 'General / အထွေထွေ' });
      list.push({ value: 'Misc / အခြား', label: 'Misc / အခြား' });
    }

    if (
      editingVoucher &&
      editingVoucher.subCategory === subCategory &&
      subCategory &&
      !list.some((o) => o.value === subCategory)
    ) {
      list.push({ value: subCategory, label: subCategory });
    }

    return list;
  }, [selectedMainCatObj, subCategory, editingVoucher]);

  // Sync state on open/edit
  useEffect(() => {
    if (isOpen) {
      if (editingVoucher) {
        setVoucherNo(editingVoucher.voucherNo);
        setDate(editingVoucher.date);
        setTime(editingVoucher.time || '12:00');
        
        const initialMain = editingVoucher.mainCategory || categories[0]?.nameEn || 'Cost of Goods Sold (COGS)';
        setMainCategory(initialMain);
        
        const initialSub = editingVoucher.subCategory || 'General / အထွေထွေ';
        setSubCategory(initialSub);
        
        setPayee(editingVoucher.payee);
        setSearchQuery(editingVoucher.itemName || editingVoucher.payee);
        setAmount(editingVoucher.amount.toString());
        setPaymentSource(editingVoucher.paymentSource || 'Cash Drawer');
        setApprovedBy(editingVoucher.approvedBy || '');
        setNotes(editingVoucher.notes || '');

        setQuantity(editingVoucher.quantity ? editingVoucher.quantity.toString() : '1');
        setUnitPrice(editingVoucher.unitPrice ? editingVoucher.unitPrice.toString() : '');
        setUnitOfMeasure(editingVoucher.unit || '');
        setDepartment(editingVoucher.department || '');

        if (editingVoucher.itemId || editingVoucher.itemCode) {
          const matched = inventoryItems.find(
            (i) => i.id === editingVoucher.itemId || i.code === editingVoucher.itemCode || i.name === editingVoucher.payee
          );
          if (matched) {
            setSelectedItem(matched);
          }
        } else {
          setSelectedItem(null);
        }
      } else {
        const now = new Date();
        const defaultMain = categories[0]?.nameEn || 'Cost of Goods Sold (COGS)';
        const firstSubCat = categories[0]?.subCategories?.[0];
        const defaultSub = firstSubCat?.nameMy || firstSubCat?.nameEn || 'General / အထွေထွေ';

        const targetDate = selectedDate && selectedDate.trim() !== '' ? selectedDate : now.toISOString().split('T')[0];

        setVoucherNo(generateVoucherNo(existingVouchers));
        setDate(targetDate);
        setTime(now.toTimeString().slice(0, 5));
        setMainCategory(defaultMain);
        setSubCategory(defaultSub);
        setPayee('');
        setSearchQuery('');
        setSelectedItem(null);
        setQuantity('1');
        setUnitPrice('');
        setUnitOfMeasure('');
        setDepartment('');
        setAmount('');
        setPaymentSource('Cash Drawer');
        setApprovedBy('Manager');
        setNotes('');
      }
      setError('');
      setSearchResults([]);
      setIsSearching(false);
    }
  }, [isOpen, editingVoucher, categories, existingVouchers, inventoryItems, selectedDate]);

  // Handle Search Input in Payee/Item Name
  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    setPayee(query);

    if (query.trim().length > 0) {
      const matches = searchInventoryItems(inventoryItems, query);
      setSearchResults(matches);
      setIsSearching(matches.length > 0);
    } else {
      setSearchResults([]);
      setIsSearching(false);
      setSelectedItem(null);
    }
  };

  // Handle Selection of Matched Inventory Item
  const handleSelectInventoryItem = (item: InventoryItem) => {
    setSelectedItem(item);
    setPayee(item.name);
    setSearchQuery(item.name);
    setIsSearching(false);

    // Auto-populate Category and Subcategory
    if (item.mainCategory) {
      const matchMain = categories.find(
        (c) => c.nameEn.toLowerCase() === item.mainCategory.toLowerCase() ||
               c.nameMy.toLowerCase() === item.mainCategory.toLowerCase() ||
               c.nameEn.includes(item.mainCategory)
      );
      if (matchMain) {
        setMainCategory(matchMain.nameEn);
      } else {
        setMainCategory(item.mainCategory);
      }
    }

    if (item.subCategory) {
      setSubCategory(item.subCategory);
    }

    // Auto-populate unit, department, price
    setUnitOfMeasure(item.unit || '');
    setDepartment(item.department || '');

    const effectivePrice = item.latestPrice !== undefined && item.latestPrice > 0 
      ? item.latestPrice 
      : item.standardPrice || 0;

    if (effectivePrice > 0) {
      setUnitPrice(effectivePrice.toString());
      const numQty = parseFloat(quantity) || 1;
      setAmount((effectivePrice * numQty).toString());
    }
  };

  // Auto-calculate Total Amount when Qty or Unit Price changes
  const handleQuantityChange = (val: string) => {
    setQuantity(val);
    const numQty = parseFloat(val);
    const numPrice = parseFloat(unitPrice);
    if (!isNaN(numQty) && !isNaN(numPrice) && numQty > 0 && numPrice > 0) {
      setAmount((numQty * numPrice).toString());
    }
  };

  const handleUnitPriceChange = (val: string) => {
    setUnitPrice(val);
    const numQty = parseFloat(quantity) || 1;
    const numPrice = parseFloat(val);
    if (!isNaN(numQty) && !isNaN(numPrice) && numQty > 0 && numPrice > 0) {
      setAmount((numQty * numPrice).toString());
    }
  };

  // Identify target inventory item (either selected from dropdown or matched by typed payee/code)
  const targetItem = React.useMemo(() => {
    if (selectedItem) return selectedItem;
    const cleanPayee = payee.trim().toLowerCase();
    if (!cleanPayee) return null;
    return (
      inventoryItems.find(
        (i) =>
          i.name.toLowerCase().trim() === cleanPayee ||
          i.code.toLowerCase().trim() === cleanPayee
      ) || null
    );
  }, [selectedItem, payee, inventoryItems]);

  // Live real-time price increase / decrease analysis against baseline
  const livePriceAnalysis = React.useMemo(() => {
    if (!targetItem) {
      return {
        hasTarget: false,
        type: 'none' as const,
        diff: 0,
        percentage: 0,
        basePrice: 0,
        currentPrice: 0,
      };
    }

    const basePrice =
      targetItem.standardPrice && targetItem.standardPrice > 0
        ? targetItem.standardPrice
        : targetItem.latestPrice || 0;

    const currentPrice =
      parseFloat(unitPrice) ||
      (parseFloat(quantity) > 0 && parseFloat(amount) > 0
        ? parseFloat(amount) / parseFloat(quantity)
        : 0);

    if (basePrice === 0 || currentPrice === 0) {
      return {
        hasTarget: true,
        type: 'none' as const,
        diff: 0,
        percentage: 0,
        basePrice,
        currentPrice,
      };
    }

    const diff = currentPrice - basePrice;
    if (diff === 0) {
      return {
        hasTarget: true,
        type: 'unchanged' as const,
        diff: 0,
        percentage: 0,
        basePrice,
        currentPrice,
      };
    }

    const percentage = Math.round(((diff / basePrice) * 100) * 10) / 10;
    return {
      hasTarget: true,
      type: diff > 0 ? ('increase' as const) : ('decrease' as const),
      diff,
      percentage,
      basePrice,
      currentPrice,
    };
  }, [targetItem, unitPrice, quantity, amount]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    
    if (!payee.trim()) {
      setError('Please enter Payee or Description (အကြောင်းအရာ / ပေးသူ)');
      return;
    }
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid positive amount (ပမာဏ)');
      return;
    }

    const currentMainObj = categories.find((c) => c.nameEn === mainCategory) || selectedMainCatObj;
    const mainCatDisplay = currentMainObj ? currentMainObj.nameEn : mainCategory;
    const subCatDisplay = subCategory || 'General';

    const numQty = parseFloat(quantity) || undefined;
    const numUnitPrice = parseFloat(unitPrice) || (numQty && numAmount ? numAmount / numQty : undefined);

    let priceChangePct: number | undefined = undefined;
    let previousUnitPrice: number | undefined = undefined;

    if (livePriceAnalysis.hasTarget && livePriceAnalysis.basePrice > 0) {
      previousUnitPrice = livePriceAnalysis.basePrice;
      if (livePriceAnalysis.type !== 'unchanged' && livePriceAnalysis.type !== 'none') {
        priceChangePct = livePriceAnalysis.percentage;
      } else {
        priceChangePct = 0;
      }
    }

    const matchedOrNewId = targetItem?.id || (editingVoucher?.itemId ? editingVoucher.itemId : `inv-${Date.now()}`);
    const matchedOrNewCode = targetItem?.code || editingVoucher?.itemCode;

    const newVoucher: Voucher = {
      id: editingVoucher ? editingVoucher.id : `vch-${Date.now()}`,
      voucherNo: voucherNo.trim() || generateVoucherNo(existingVouchers),
      date: date || new Date().toISOString().split('T')[0],
      time: time || '12:00',
      mainCategory: mainCatDisplay,
      subCategory: subCatDisplay,
      category: `${mainCatDisplay} › ${subCatDisplay}`,
      payee: payee.trim(),
      amount: numAmount,
      currency,
      paymentSource,
      approvedBy: approvedBy.trim(),
      notes: notes.trim(),
      createdAt: editingVoucher ? editingVoucher.createdAt : new Date().toISOString(),

      // Inventory fields
      itemId: matchedOrNewId,
      itemCode: matchedOrNewCode,
      itemName: targetItem?.name || payee.trim(),
      unit: unitOfMeasure || targetItem?.unit || 'ခု',
      department: department || targetItem?.department,
      quantity: numQty,
      unitPrice: numUnitPrice,
      previousUnitPrice: previousUnitPrice,
      priceChangePercent: priceChangePct,
    };

    onSave(newVoucher);
    onClose();
  };

  const priceInfo = targetItem ? getPriceChangeInfo(targetItem) : null;

  return (
    <div 
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto cursor-pointer"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden my-8 animate-in fade-in zoom-in duration-200 cursor-default max-h-[90vh] flex flex-col"
      >
        
        {/* Modal Header */}
        <div className="p-5 bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                {editingVoucher ? 'Edit Cash Outflow Voucher' : 'Record Outflow (ထွက်ငွေ စာရင်းထည့်ရန်)'}
              </h2>
              <p className="text-xs text-slate-400">
                {language === 'my'
                  ? 'ကုန်ပစ္စည်းအမည် ရိုက်ထည့်ပြီး ဒေတာဘေ့စ်မှ အလိုအလျောက် ရွေးချယ်နိုင်ပါသည်'
                  : 'Search item database to auto-fill all attributes, unit rates & category'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white bg-slate-800 rounded-lg hover:bg-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs sm:text-sm overflow-y-auto flex-1">
          
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Row 1: Item Search / Payee with Auto-Suggest */}
          <div ref={searchContainerRef} className="relative">
            <label className="block text-slate-300 font-semibold mb-1 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                <Search className="w-4 h-4" />
                <span>Item Name / Payee (ပစ္စည်းအမည် / အကြောင်းအရာ) *</span>
              </span>
              <span className="text-[11px] text-slate-400 font-normal">
                {language === 'my' ? '🔍 အမည် (သို့) ကုတ်နံပါတ်ဖြင့် ရှာဖွေပါ' : '🔍 Type name or code to match'}
              </span>
            </label>
            
            <div className="relative">
              <input
                type="text"
                placeholder={language === 'my' ? 'ဥပမာ- ကြက်သွန်နီ၊ ပါဆယ်ဘူး၊ 1005၊ စတင်းနီ...' : 'Type item name or code (e.g. 1005, A4, ကြက်သွန်နီ)...'}
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                onFocus={() => {
                  if (searchQuery.trim().length > 0) {
                    const matches = searchInventoryItems(inventoryItems, searchQuery);
                    setSearchResults(matches);
                    setIsSearching(matches.length > 0);
                  }
                }}
                required
                className="w-full pl-3.5 pr-10 py-2.5 bg-slate-950 border-2 border-slate-700 focus:border-emerald-500 rounded-xl text-slate-100 placeholder-slate-500 font-medium focus:outline-none transition shadow-inner"
              />
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3.5 pointer-events-none" />
            </div>

            {/* Live Search Suggestion Dropdown */}
            {isSearching && searchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-30 max-h-60 overflow-y-auto divide-y divide-slate-800">
                <div className="p-2 bg-slate-950 text-[11px] font-bold text-slate-400 flex items-center justify-between">
                  <span>Matched Items from Database ({searchResults.length})</span>
                  <span className="text-emerald-400">Click to auto-fill</span>
                </div>
                {searchResults.map((item) => {
                  const pChange = getPriceChangeInfo(item);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectInventoryItem(item)}
                      className="w-full text-left p-3 hover:bg-slate-800/90 transition flex items-center justify-between gap-2 group cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-1.5 bg-emerald-500/10 text-emerald-400 rounded-lg group-hover:bg-emerald-500/20 shrink-0 font-mono text-xs font-bold">
                          {item.code || '#'}
                        </div>
                        <div className="truncate">
                          <div className="font-semibold text-slate-200 group-hover:text-emerald-300 text-sm">
                            {item.name}
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                            <span className="text-amber-400 font-medium">{item.unit || 'UOM'}</span>
                            <span>•</span>
                            <span className="truncate">{item.subCategory}</span>
                            {item.department && (
                              <>
                                <span>•</span>
                                <span className="text-indigo-400">{item.department}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-mono font-bold text-emerald-400 text-xs">
                          {item.latestPrice ? `${item.latestPrice.toLocaleString()} Ks` : item.standardPrice ? `${item.standardPrice.toLocaleString()} Ks` : '-'}
                        </div>
                        {pChange.hasChange && (
                          <div className={`text-[10px] flex items-center justify-end gap-0.5 font-bold ${pChange.type === 'increase' ? 'text-rose-400' : 'text-emerald-400'}`}>
                            {pChange.type === 'increase' ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                            <span>{pChange.percentage > 0 ? `+${pChange.percentage}%` : `${pChange.percentage}%`}</span>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Matched Inventory Item Attributes Box */}
          {selectedItem && (
            <div className="p-3.5 bg-emerald-950/20 border border-emerald-500/30 rounded-xl space-y-2.5 animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wide">
                  <Package className="w-4 h-4" />
                  <span>Matched Item Details (ရွေးချယ်ထားသော ပစ္စည်း အချက်အလက်)</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="text-xs text-slate-400 hover:text-slate-200 underline"
                >
                  Clear Selection
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="p-2 bg-slate-900/80 rounded-lg border border-slate-800">
                  <span className="text-slate-400 block text-[10px]">Item Code</span>
                  <span className="font-mono font-bold text-emerald-400">{selectedItem.code || '-'}</span>
                </div>
                <div className="p-2 bg-slate-900/80 rounded-lg border border-slate-800">
                  <span className="text-slate-400 block text-[10px]">Measurement Unit</span>
                  <span className="font-bold text-amber-300">{selectedItem.unit || 'ခု'}</span>
                </div>
                <div className="p-2 bg-slate-900/80 rounded-lg border border-slate-800">
                  <span className="text-slate-400 block text-[10px]">Standard Price (နှုန်း)</span>
                  <span className="font-mono font-semibold text-slate-300">
                    {selectedItem.standardPrice ? `${selectedItem.standardPrice.toLocaleString()} Ks` : 'N/A'}
                  </span>
                </div>
                <div className="p-2 bg-slate-900/80 rounded-lg border border-slate-800">
                  <span className="text-slate-400 block text-[10px]">Latest Price (နှုန်းသစ်)</span>
                  <span className="font-mono font-bold text-emerald-400">
                    {selectedItem.latestPrice ? `${selectedItem.latestPrice.toLocaleString()} Ks` : 'N/A'}
                  </span>
                </div>
              </div>

              {/* Price Fluctuation Alert if applicable */}
              {priceInfo && priceInfo.hasChange && (
                <div className={`p-2 rounded-lg text-xs flex items-center justify-between border ${
                  priceInfo.type === 'increase'
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                    : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                }`}>
                  <div className="flex items-center gap-1.5">
                    {priceInfo.type === 'increase' ? (
                      <TrendingUp className="w-4 h-4 text-rose-400" />
                    ) : (
                      <TrendingDown className="w-4 h-4 text-emerald-400" />
                    )}
                    <span className="font-semibold">
                      {priceInfo.type === 'increase' ? 'Price Increase Alert: ' : 'Price Decrease Notice: '}
                      {priceInfo.percentage > 0 ? `+${priceInfo.percentage}%` : `${priceInfo.percentage}%`} ({Math.abs(priceInfo.diff).toLocaleString()} Ks)
                    </span>
                  </div>
                  <span className="text-[11px] opacity-80">
                    Standard: {selectedItem.standardPrice?.toLocaleString()} Ks ➔ New: {selectedItem.latestPrice?.toLocaleString()} Ks
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Row 2: Quantity × Unit Price Calculation Box */}
          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
            <div className="text-xs font-bold text-slate-300 flex items-center gap-1.5 uppercase tracking-wide">
              <DollarSign className="w-3.5 h-3.5 text-amber-400" />
              Quantity & Unit Rate Calculation (အရေအတွက် နှင့် နှုန်း)
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Quantity */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Quantity (အရေအတွက်)
                </label>
                <input
                  type="number"
                  min="0.1"
                  step="any"
                  value={quantity}
                  onChange={(e) => handleQuantityChange(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-slate-100 font-mono font-bold focus:outline-none focus:border-emerald-500 text-xs"
                  placeholder="1"
                />
              </div>

              {/* Unit of Measure */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Unit (ယူနစ် - ခု/ထုပ်/ကဒ်/ဿာ)
                </label>
                <input
                  type="text"
                  value={unitOfMeasure}
                  onChange={(e) => setUnitOfMeasure(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-amber-300 font-medium focus:outline-none focus:border-emerald-500 text-xs"
                  placeholder="e.g. ထုပ် / ဿာ / လုံး / ကဒ်"
                />
              </div>

              {/* Unit Price */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Unit Price (တစ်ခုနှုန်း)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={unitPrice}
                  onChange={(e) => handleUnitPriceChange(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-slate-100 font-mono font-bold focus:outline-none focus:border-emerald-500 text-xs"
                  placeholder="0"
                />
              </div>
            </div>

            {/* Total Amount Output */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-slate-300 font-semibold flex items-center gap-1">
                  <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                  Total Amount (စုစုပေါင်း ထွက်ငွေ ပမာဏ) *
                </label>
                <span className="text-xs text-amber-400 font-bold">
                  {currency === 'MMK' ? 'Kyats (Ks)' : 'USD ($)'}
                </span>
              </div>
              
              <input
                type="number"
                step={currency === 'USD' ? '0.01' : '100'}
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="w-full px-4 py-2.5 bg-slate-900 border-2 border-emerald-500/50 rounded-xl text-emerald-400 text-xl font-extrabold font-mono focus:outline-none focus:border-emerald-400"
              />
            </div>

            {/* Live Price Change & Auto-Inventory Update Indicator */}
            {livePriceAnalysis.hasTarget && (
              <div className={`p-2.5 rounded-xl border text-xs transition-all ${
                livePriceAnalysis.type === 'increase'
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  : livePriceAnalysis.type === 'decrease'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-bold">
                    {livePriceAnalysis.type === 'increase' ? (
                      <>
                        <TrendingUp className="w-4 h-4 text-rose-400 shrink-0" />
                        <span>Price Increase Detected: +{livePriceAnalysis.percentage}% (+{Math.abs(livePriceAnalysis.diff).toLocaleString()} Ks / unit)</span>
                      </>
                    ) : livePriceAnalysis.type === 'decrease' ? (
                      <>
                        <TrendingDown className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>Price Decrease Detected: {livePriceAnalysis.percentage}% (-{Math.abs(livePriceAnalysis.diff).toLocaleString()} Ks / unit)</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>Standard Baseline Rate ({livePriceAnalysis.basePrice.toLocaleString()} Ks)</span>
                      </>
                    )}
                  </div>
                  <span className="font-mono text-[11px] opacity-80 shrink-0">
                    Old: {livePriceAnalysis.basePrice.toLocaleString()} Ks ➔ New: {livePriceAnalysis.currentPrice.toLocaleString()} Ks
                  </span>
                </div>

                {livePriceAnalysis.type !== 'unchanged' && livePriceAnalysis.type !== 'none' && (
                  <div className="mt-1.5 pt-1.5 border-t border-slate-800/60 text-[11px] flex items-center gap-1.5">
                    <span className="inline-block w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
                    <span>
                      {language === 'my'
                        ? `⚡ စာရင်းသွင်းပြီးသည်နှင့် "${targetItem?.name}" အတွက် ကုန်ပစ္စည်းစာရင်းတွင် နှုန်းသစ် (${livePriceAnalysis.currentPrice.toLocaleString()} Ks) သို့ အလိုအလျောက် ပြင်ဆင်ပေးသွားမည်။`
                        : `⚡ Auto-Sync: Saving this voucher will automatically update the inventory catalog for "${targetItem?.name}" with new rate (${livePriceAnalysis.currentPrice.toLocaleString()} Ks).`}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Row 3: Category Classification & Department / Usage Line */}
          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
            <div className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 uppercase tracking-wide">
              <Layers className="w-3.5 h-3.5" />
              Category & Department (အမျိုးအစား နှင့် အသုံးပြုသောလိုင်း)
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Main Category */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Main Category (အဓိက အမျိုးအစား) *
                </label>
                <select
                  value={mainCategory}
                  onChange={(e) => setMainCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-slate-100 font-medium focus:outline-none focus:border-emerald-500 cursor-pointer text-xs"
                >
                  {categories.map((c, idx) => (
                    <option key={`${c.id}-${idx}`} value={c.nameEn}>
                      {c.nameEn} ({c.nameMy})
                    </option>
                  ))}
                </select>
              </div>

              {/* Sub Category */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1 flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-amber-400" />
                  Subcategory (အမျိုးအစားခွဲ) *
                </label>

                <select
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-amber-300 font-medium focus:outline-none focus:border-emerald-500 cursor-pointer text-xs"
                >
                  {currentSubOptions.map((opt, idx) => (
                    <option key={`${opt.value}-${idx}`} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Department / Usage Line */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1 flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-indigo-400" />
                  Department / Line (အသုံးပြုသောလိုင်း)
                </label>
                <DepartmentSelect
                  value={department}
                  onChange={(dept) => setDepartment(dept)}
                  inventoryItems={inventoryItems}
                  vouchers={existingVouchers}
                  language={language}
                />
              </div>
            </div>
          </div>

          {/* Row 4: Voucher No, Date & Time */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Voucher No. (ဘောင်ချာနံပါတ်)
              </label>
              <input
                type="text"
                value={voucherNo}
                onChange={(e) => setVoucherNo(e.target.value)}
                required
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-slate-200 font-mono text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-300 font-semibold flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Date (ရက်စွဲ)</span>
                </label>
                {selectedDate && date === selectedDate && (
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.2 rounded font-medium">
                    Auto Date
                  </span>
                )}
              </div>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-2.5 py-2 bg-slate-800 border border-slate-700 rounded-xl text-slate-200 text-xs focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                Time (အချိန်)
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-2.5 py-2 bg-slate-800 border border-slate-700 rounded-xl text-slate-200 text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Row 5: Payment Source & Approved By */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Payment Source (ငွေပေးချေသည့်နေရာ)
              </label>
              <select
                value={paymentSource}
                onChange={(e) => setPaymentSource(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-slate-200 text-xs focus:outline-none focus:border-emerald-500"
              >
                <option value="Cash Drawer">Cash Drawer (ငွေသိမ်းသေတ္တာ)</option>
                <option value="Petty Cash Box">Petty Cash Box (သေးငယ်ငွေ)</option>
                <option value="Bank Transfer">Bank Transfer (ဘဏ်လွှဲ)</option>
                <option value="Other">Other (အခြား)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-slate-400" />
                Approved By (ခွင့်ပြုသူ)
              </label>
              <input
                type="text"
                placeholder="Manager / Supervisor Name"
                value={approvedBy}
                onChange={(e) => setApprovedBy(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-slate-200 text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Row 6: Notes */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              Notes / Details (မှတ်ချက်)
            </label>
            <input
              type="text"
              placeholder="Additional notes or item breakdown details"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-slate-200 text-xs focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium transition cursor-pointer text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl shadow-lg shadow-emerald-500/20 transition flex items-center gap-2 cursor-pointer text-xs"
            >
              <Save className="w-4 h-4" />
              <span>{editingVoucher ? 'Save Changes' : 'Record Outflow (ထွက်ငွေ စာရင်းသွင်းမည်)'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
