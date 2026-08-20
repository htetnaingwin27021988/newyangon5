import { InventoryItem, Voucher } from '../types';
import { INITIAL_INVENTORY_ITEMS } from '../data/rawInventoryCsv';
import { inferDefaultUomConversion } from './uomUtils';

const INVENTORY_STORAGE_KEY = 'cash_tracker_inventory_master_v1';

export function enrichItemWithUom(item: InventoryItem): InventoryItem {
  const uom = inferDefaultUomConversion(item);
  const rate = item.latestPrice && item.latestPrice > 0 ? item.latestPrice : item.standardPrice || 0;

  return {
    ...item,
    packUnit: item.packUnit || uom.packUnit,
    packPrice: item.packPrice !== undefined ? item.packPrice : rate,
    packSize: item.packSize !== undefined && item.packSize > 0 ? item.packSize : uom.packSize,
    baseUnit: item.baseUnit || uom.baseUnit,
    basePrice: item.basePrice !== undefined && item.basePrice > 0 ? item.basePrice : uom.basePrice,
    uomDetail: item.uomDetail || uom.uomDetail,
  };
}

export function loadInventoryItems(): InventoryItem[] {
  try {
    const saved = localStorage.getItem(INVENTORY_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map(enrichItemWithUom);
      }
    }
  } catch (e) {
    console.error('Error reading inventory from localStorage:', e);
  }
  return INITIAL_INVENTORY_ITEMS.map(enrichItemWithUom);
}

export function saveInventoryItems(items: InventoryItem[]): void {
  try {
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    console.error('Error saving inventory to localStorage:', e);
  }
}

export function searchInventoryItems(items: InventoryItem[], query: string): InventoryItem[] {
  if (!query || !query.trim()) return [];
  const clean = query.toLowerCase().trim();
  
  return items.filter((item) => {
    const matchCode = item.code?.toLowerCase().includes(clean);
    const matchName = item.name?.toLowerCase().includes(clean);
    const matchSub = item.subCategory?.toLowerCase().includes(clean);
    const matchMain = item.mainCategory?.toLowerCase().includes(clean);
    const matchDept = item.department?.toLowerCase().includes(clean);
    return matchCode || matchName || matchSub || matchMain || matchDept;
  }).slice(0, 10);
}

export function getPriceChangeInfo(item: InventoryItem): {
  hasChange: boolean;
  type: 'increase' | 'decrease' | 'unchanged' | 'none';
  diff: number;
  percentage: number;
} {
  const oldP = item.standardPrice;
  const newP = item.latestPrice;

  if (oldP === undefined || newP === undefined || oldP === 0) {
    return { hasChange: false, type: 'none', diff: 0, percentage: 0 };
  }

  const diff = newP - oldP;
  if (diff === 0) {
    return { hasChange: false, type: 'unchanged', diff: 0, percentage: 0 };
  }

  const percentage = ((diff / oldP) * 100);
  return {
    hasChange: true,
    type: diff > 0 ? 'increase' : 'decrease',
    diff,
    percentage: Math.round(percentage * 10) / 10,
  };
}

export function getUniqueDepartments(items: InventoryItem[]): string[] {
  const depts = new Set<string>();
  items.forEach((item) => {
    if (item.department && item.department.trim()) {
      depts.add(item.department.trim());
    }
  });
  return Array.from(depts);
}
