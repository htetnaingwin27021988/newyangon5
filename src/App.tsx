import React, { useState, useEffect } from 'react';
import { Header, ActiveTabType } from './components/Header';
import { OutflowStatsCards } from './components/OutflowStatsCards';
import { VoucherTable } from './components/VoucherTable';
import { CategoryReport } from './components/CategoryReport';
import { CashDrawerReconciliation } from './components/CashDrawerReconciliation';
import { VoucherFormModal } from './components/VoucherFormModal';
import { VoucherReceiptModal } from './components/VoucherReceiptModal';
import { CategoryManagerModal } from './components/CategoryManagerModal';
import { PrintReportModal } from './components/PrintReportModal';
import { InventoryManager } from './components/InventoryManager';
import { ReportingHub } from './components/ReportingHub';
import { FoodMenuPriceCalculator } from './components/FoodMenuPriceCalculator';

import { Voucher, Category, CurrencyType, LanguageMode, InventoryItem } from './types';
import { DEFAULT_CATEGORIES, INITIAL_VOUCHERS } from './data/sampleData';
import { INITIAL_INVENTORY_ITEMS } from './data/rawInventoryCsv';
import { loadInventoryItems, saveInventoryItems } from './utils/inventoryUtils';
import { exportToCSV } from './utils/formatters';

const STORAGE_VOUCHERS_KEY = 'cash_outflows_vouchers_v2';
const STORAGE_CATEGORIES_KEY = 'cash_outflows_categories_v2';

// Helper function to ensure category & subcategory uniqueness by ID
function dedupeCategories(list: Category[]): Category[] {
  const seen = new Set<string>();
  const result: Category[] = [];
  for (const cat of list) {
    if (!cat || !cat.id) continue;
    if (!seen.has(cat.id)) {
      seen.add(cat.id);
      const subSeen = new Set<string>();
      const dedupedSubs = (cat.subCategories || []).filter((sub) => {
        if (!sub || !sub.id) return false;
        if (subSeen.has(sub.id)) return false;
        subSeen.add(sub.id);
        return true;
      });
      result.push({ ...cat, subCategories: dedupedSubs });
    }
  }
  return result;
}

export default function App() {
  // 1. Initial State from LocalStorage or Defaults
  const [vouchers, setVouchers] = useState<Voucher[]>(() => {
    const saved = localStorage.getItem(STORAGE_VOUCHERS_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved vouchers', e);
      }
    }
    return INITIAL_VOUCHERS;
  });

  const [categories, setCategories] = useState<Category[]>(() => {
    const saved = localStorage.getItem(STORAGE_CATEGORIES_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const mapped = parsed.map((cat: any) => ({
            ...cat,
            subCategories: Array.isArray(cat?.subCategories) ? cat.subCategories : [],
          }));
          return dedupeCategories(mapped);
        }
      } catch (e) {
        console.error('Failed to parse saved categories', e);
      }
    }
    return dedupeCategories(DEFAULT_CATEGORIES);
  });

  // Master Inventory Items State
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>(() => {
    return loadInventoryItems();
  });

  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [currency, setCurrency] = useState<CurrencyType>('MMK');
  const [language, setLanguage] = useState<LanguageMode>('bilingual');
  const [activeTab, setActiveTab] = useState<ActiveTabType>('daily');

  // Modals
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState<Voucher | null>(null);
  const [printingVoucher, setPrintingVoucher] = useState<Voucher | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isPrintReportOpen, setIsPrintReportOpen] = useState(false);

  // Toast Notification state
  const [toast, setToast] = useState<{
    id: string;
    title: string;
    description: string;
    type: 'increase' | 'decrease' | 'success' | 'info';
  } | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Sync to LocalStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_VOUCHERS_KEY, JSON.stringify(vouchers));
  }, [vouchers]);

  useEffect(() => {
    localStorage.setItem(STORAGE_CATEGORIES_KEY, JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    saveInventoryItems(inventoryItems);
  }, [inventoryItems]);

  // Filter Vouchers by Date if date selected
  const activeVouchers = selectedDate
    ? vouchers.filter((v) => v.date === selectedDate)
    : vouchers;

  const totalOutflowsC = activeVouchers.reduce((sum, v) => sum + v.amount, 0);

  // Handlers for Vouchers
  const handleSaveVoucher = (savedVoucher: Voucher) => {
    setVouchers((prev) => {
      const existsIndex = prev.findIndex((v) => v.id === savedVoucher.id);
      if (existsIndex >= 0) {
        const updated = [...prev];
        updated[existsIndex] = savedVoucher;
        return updated;
      }
      return [savedVoucher, ...prev];
    });

    // Automatically synchronize inventory price and determine increase/decrease
    if (savedVoucher.unitPrice && savedVoucher.unitPrice > 0) {
      const itemNameClean = (savedVoucher.itemName || savedVoucher.payee).trim().toLowerCase();
      
      setInventoryItems((prevItems) => {
        const matchedIndex = prevItems.findIndex(
          (i) =>
            (savedVoucher.itemId && i.id === savedVoucher.itemId) ||
            (savedVoucher.itemCode && i.code === savedVoucher.itemCode) ||
            i.name.trim().toLowerCase() === itemNameClean
        );

        if (matchedIndex >= 0) {
          const updated = [...prevItems];
          const existing = updated[matchedIndex];
          const standardP = existing.standardPrice && existing.standardPrice > 0 ? existing.standardPrice : savedVoucher.unitPrice!;
          const newPrice = savedVoucher.unitPrice!;
          const diff = newPrice - standardP;
          const pct = standardP > 0 ? Math.round(((diff / standardP) * 100) * 10) / 10 : 0;

          updated[matchedIndex] = {
            ...existing,
            latestPrice: newPrice,
            standardPrice: standardP,
            unit: savedVoucher.unit || existing.unit,
            department: savedVoucher.department || existing.department,
            mainCategory: savedVoucher.mainCategory || existing.mainCategory,
            subCategory: savedVoucher.subCategory || existing.subCategory,
            lastUpdated: new Date().toISOString(),
          };

          // Trigger toast notification
          if (diff > 0) {
            setToast({
              id: Date.now().toString(),
              title: `🔴 Price Increase Recorded: ${existing.name}`,
              description: `Rate went from ${standardP.toLocaleString()} Ks to ${newPrice.toLocaleString()} Ks (+${pct}%). Inventory master record auto-updated.`,
              type: 'increase',
            });
          } else if (diff < 0) {
            setToast({
              id: Date.now().toString(),
              title: `🟢 Price Decrease Recorded: ${existing.name}`,
              description: `Rate went from ${standardP.toLocaleString()} Ks to ${newPrice.toLocaleString()} Ks (${pct}%). Inventory master record auto-updated.`,
              type: 'decrease',
            });
          } else {
            setToast({
              id: Date.now().toString(),
              title: `✓ Voucher #${savedVoucher.voucherNo} Saved`,
              description: `Rate matches standard price (${newPrice.toLocaleString()} Ks). Inventory verified.`,
              type: 'success',
            });
          }

          return updated;
        } else {
          // Auto-register newly entered item into inventory master catalog
          const newItem: InventoryItem = {
            id: savedVoucher.itemId || `inv-${Date.now()}`,
            code: savedVoucher.itemCode || (prevItems.length + 1001).toString(),
            name: savedVoucher.itemName || savedVoucher.payee.trim(),
            unit: savedVoucher.unit || 'ခု',
            mainCategory: savedVoucher.mainCategory,
            subCategory: savedVoucher.subCategory,
            department: savedVoucher.department || '',
            standardPrice: savedVoucher.unitPrice,
            latestPrice: savedVoucher.unitPrice,
            lastUpdated: new Date().toISOString(),
          };

          setToast({
            id: Date.now().toString(),
            title: `✨ New Inventory Item Auto-Created`,
            description: `"${newItem.name}" added to inventory catalog @ ${savedVoucher.unitPrice.toLocaleString()} Ks.`,
            type: 'info',
          });

          return [newItem, ...prevItems];
        }
      });
    } else {
      setToast({
        id: Date.now().toString(),
        title: `✓ Voucher #${savedVoucher.voucherNo} Saved`,
        description: `Cash outflow of ${savedVoucher.amount.toLocaleString()} ${savedVoucher.currency} recorded.`,
        type: 'success',
      });
    }
  };

  const handleDeleteVoucher = (id: string) => {
    setVouchers((prev) => prev.filter((v) => v.id !== id));
  };

  // Handlers for Categories
  const handleAddCategory = (newCat: Category) => {
    setCategories((prev) => {
      const exists = prev.some((c) => c.id === newCat.id);
      if (exists) {
        return dedupeCategories(prev.map((c) => (c.id === newCat.id ? newCat : c)));
      }
      return dedupeCategories([...prev, newCat]);
    });
  };

  const handleDeleteCategory = (id: string) => {
    setCategories((prev) => dedupeCategories(prev.filter((c) => c.id !== id)));
  };

  // Handlers for Inventory
  const handleSaveInventoryItem = (item: InventoryItem) => {
    setInventoryItems((prev) => {
      const idx = prev.findIndex((i) => i.id === item.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = item;
        return updated;
      }
      return [item, ...prev];
    });
  };

  const handleDeleteInventoryItem = (id: string) => {
    setInventoryItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleBatchImportInventory = (importedItems: InventoryItem[], mode: 'merge' | 'append' | 'replace') => {
    setInventoryItems((prev) => {
      let nextItems: InventoryItem[] = [];

      if (mode === 'replace') {
        nextItems = importedItems;
      } else if (mode === 'append') {
        const existingCodes = new Set(prev.map((i) => (i.code || '').trim().toLowerCase()));
        const existingNames = new Set(prev.map((i) => (i.name || '').trim().toLowerCase()));
        const newOnes = importedItems.filter(
          (i) => !existingCodes.has((i.code || '').trim().toLowerCase()) && !existingNames.has((i.name || '').trim().toLowerCase())
        );
        nextItems = [...prev, ...newOnes];
      } else {
        // mode === 'merge'
        const itemMap = new Map<string, InventoryItem>();
        // First put existing
        prev.forEach((i) => {
          const key = (i.code || i.name).trim().toLowerCase();
          itemMap.set(key, i);
        });
        // Then merge imported
        importedItems.forEach((imp) => {
          const key = (imp.code || imp.name).trim().toLowerCase();
          const existing = itemMap.get(key);
          if (existing) {
            itemMap.set(key, {
              ...existing,
              ...imp,
              id: existing.id,
              lastUpdated: new Date().toISOString(),
            });
          } else {
            itemMap.set(key, imp);
          }
        });
        nextItems = Array.from(itemMap.values());
      }

      saveInventoryItems(nextItems);
      return nextItems;
    });

    setToast({
      id: Date.now().toString(),
      title: `✨ CSV Import Completed`,
      description: `Successfully processed ${importedItems.length} items (${mode.toUpperCase()} mode). Inventory catalog updated.`,
      type: 'success',
    });
  };

  const handleResetInventoryDefaults = () => {
    setInventoryItems(INITIAL_INVENTORY_ITEMS);
    saveInventoryItems(INITIAL_INVENTORY_ITEMS);
  };

  const handleResetData = () => {
    if (window.confirm('Reset all vouchers, categories, and inventory back to default sample entries?')) {
      setVouchers(INITIAL_VOUCHERS);
      setCategories(dedupeCategories(DEFAULT_CATEGORIES));
      setInventoryItems(INITIAL_INVENTORY_ITEMS);
      setSelectedDate(new Date().toISOString().split('T')[0]);
      localStorage.removeItem(STORAGE_VOUCHERS_KEY);
      localStorage.removeItem(STORAGE_CATEGORIES_KEY);
      localStorage.removeItem('cash_tracker_inventory_master_v1');
    }
  };

  const handleExportCSV = () => {
    exportToCSV(activeVouchers, `Cash_Outflows_${selectedDate || 'All'}.csv`);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased selection:bg-emerald-500 selection:text-slate-950 pb-16">
      
      {/* Navigation Header */}
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        currency={currency}
        onCurrencyChange={setCurrency}
        language={language}
        onLanguageChange={setLanguage}
        onOpenNewVoucher={() => {
          setEditingVoucher(null);
          setIsVoucherModalOpen(true);
        }}
        onExportCSV={handleExportCSV}
        onPrintReport={() => setIsPrintReportOpen(true)}
        onOpenCategories={() => setIsCategoryModalOpen(true)}
        onResetData={handleResetData}
      />

      {/* Main Workspace Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {activeTab === 'daily' && (
          <>
            {/* KPI Banner Stat Cards */}
            <OutflowStatsCards
              vouchers={activeVouchers}
              categories={categories}
              currency={currency}
              language={language}
              selectedDate={selectedDate}
            />

            {/* Primary Cash Outflows Table (User Request Spec) */}
            <VoucherTable
              vouchers={activeVouchers}
              categories={categories}
              currency={currency}
              language={language}
              onOpenNewVoucher={() => {
                setEditingVoucher(null);
                setIsVoucherModalOpen(true);
              }}
              onEditVoucher={(v) => {
                setEditingVoucher(v);
                setIsVoucherModalOpen(true);
              }}
              onDeleteVoucher={handleDeleteVoucher}
              onPrintVoucher={(v) => setPrintingVoucher(v)}
            />

            {/* Daily Cash Drawer Balance Reconciliation */}
            <CashDrawerReconciliation
              totalOutflowsC={totalOutflowsC}
              currency={currency}
              language={language}
              selectedDate={selectedDate}
            />
          </>
        )}

        {activeTab === 'inventory' && (
          <InventoryManager
            items={inventoryItems}
            categories={categories}
            currency={currency}
            language={language}
            onSaveItem={handleSaveInventoryItem}
            onDeleteItem={handleDeleteInventoryItem}
            onResetDefault={handleResetInventoryDefaults}
            onImportItems={handleBatchImportInventory}
          />
        )}

        {activeTab === 'analytics' && (
          <ReportingHub
            vouchers={vouchers}
            inventoryItems={inventoryItems}
            categories={categories}
            currency={currency}
            language={language}
          />
        )}

        {activeTab === 'monthly' && (
          <CategoryReport
            vouchers={vouchers}
            categories={categories}
            currency={currency}
            language={language}
            selectedDate={selectedDate}
          />
        )}

        {activeTab === 'menu-calculator' && (
          <FoodMenuPriceCalculator
            inventoryItems={inventoryItems}
            currency={currency}
            language={language}
          />
        )}
      </main>

      {/* Modals & Slide-overs */}
      <VoucherFormModal
        isOpen={isVoucherModalOpen}
        onClose={() => {
          setIsVoucherModalOpen(false);
          setEditingVoucher(null);
        }}
        onSave={handleSaveVoucher}
        existingVouchers={vouchers}
        categories={categories}
        inventoryItems={inventoryItems}
        editingVoucher={editingVoucher}
        currency={currency}
        language={language}
        selectedDate={selectedDate}
      />

      <VoucherReceiptModal
        voucher={printingVoucher}
        categories={categories}
        currency={currency}
        language={language}
        onClose={() => setPrintingVoucher(null)}
      />

      <CategoryManagerModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        categories={categories}
        onAddCategory={handleAddCategory}
        onDeleteCategory={handleDeleteCategory}
        language={language}
      />

      <PrintReportModal
        isOpen={isPrintReportOpen}
        onClose={() => setIsPrintReportOpen(false)}
        vouchers={activeVouchers}
        categories={categories}
        currency={currency}
        language={language}
        selectedDate={selectedDate}
      />

      {/* Floating Price & Inventory Toast Notification */}
      {toast && (
        <aside
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 max-w-md w-full animate-in slide-in-from-bottom-5 duration-300 pointer-events-auto"
        >
          <div className={`p-4 rounded-2xl shadow-2xl border backdrop-blur-md flex items-start justify-between gap-3 ${
            toast.type === 'increase'
              ? 'bg-slate-900/95 border-rose-500/50 text-slate-100 shadow-rose-950/40'
              : toast.type === 'decrease'
              ? 'bg-slate-900/95 border-emerald-500/50 text-slate-100 shadow-emerald-950/40'
              : toast.type === 'info'
              ? 'bg-slate-900/95 border-indigo-500/50 text-slate-100 shadow-indigo-950/40'
              : 'bg-slate-900/95 border-emerald-500/40 text-slate-100 shadow-slate-950/40'
          }`}>
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-xl shrink-0 mt-0.5 ${
                toast.type === 'increase'
                  ? 'bg-rose-500/20 text-rose-400'
                  : toast.type === 'decrease'
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : toast.type === 'info'
                  ? 'bg-indigo-500/20 text-indigo-400'
                  : 'bg-emerald-500/20 text-emerald-400'
              }`}>
                <span className="text-base font-bold">
                  {toast.type === 'increase' ? '📈' : toast.type === 'decrease' ? '📉' : '✓'}
                </span>
              </div>
              <div>
                <h4 className="font-bold text-sm text-white">{toast.title}</h4>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{toast.description}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition shrink-0"
            >
              ✕
            </button>
          </div>
        </aside>
      )}

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pt-6 border-t border-slate-900 text-center text-xs text-slate-400">
        <p className="flex items-center justify-center gap-1 flex-wrap">
          <span>💸 Cash Outflows & Inventory Control / ထွက်ငွေ နှင့် ကုန်ပစ္စည်း စီမံခန့်ခွဲမှုစနစ်</span>
          <span>•</span>
          <span>Bilingual Drawer Reconciliation & Multi-Period Reporting</span>
        </p>
      </footer>

    </div>
  );
}
