import { InventoryItem, Voucher } from '../types';

export const STORAGE_DEPARTMENTS_KEY = 'cash_tracker_custom_departments_v1';

export const DEFAULT_DEPARTMENTS: string[] = [
  'မီးဖိုချောင်လိုင်း',
  'တရုတ်လိုင်း',
  'ရှမ်းလိုင်း',
  'အအေးလိုင်း',
  'တီးလိုင်း',
  'အကင်လိုင်း',
  'မုန့်ဟင်းခါး / မနက်စာလိုင်း',
  'ကောင်တာ / စတိုးလိုင်း',
  'သန့်ရှင်းရေး / အထွေထွေ',
];

/**
 * Load user-defined custom departments from localStorage
 */
export function getStoredCustomDepartments(): string[] {
  try {
    const saved = localStorage.getItem(STORAGE_DEPARTMENTS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.filter((d) => typeof d === 'string' && d.trim().length > 0);
      }
    }
  } catch (e) {
    console.error('Error reading custom departments from localStorage:', e);
  }
  return [];
}

/**
 * Save a new department into custom departments storage
 */
export function saveCustomDepartment(newDept: string): string[] {
  const clean = newDept.trim();
  if (!clean) return getStoredCustomDepartments();

  const current = getStoredCustomDepartments();
  if (!current.some((d) => d.toLowerCase() === clean.toLowerCase())) {
    const updated = [...current, clean];
    try {
      localStorage.setItem(STORAGE_DEPARTMENTS_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Error saving custom department to localStorage:', e);
    }
    return updated;
  }
  return current;
}

/**
 * Get all consolidated departments from defaults, custom storage, and items/vouchers
 */
export function getAllDepartments(
  items: InventoryItem[] = [],
  vouchers: Voucher[] = []
): string[] {
  const set = new Set<string>(DEFAULT_DEPARTMENTS);

  // Add custom stored departments
  const custom = getStoredCustomDepartments();
  custom.forEach((d) => {
    if (d && d.trim()) set.add(d.trim());
  });

  // Add any departments present in inventory items
  items.forEach((item) => {
    if (item.department && item.department.trim()) {
      set.add(item.department.trim());
    }
  });

  // Add any departments present in vouchers
  vouchers.forEach((v) => {
    if (v.department && v.department.trim()) {
      set.add(v.department.trim());
    }
  });

  return Array.from(set);
}
