export type CurrencyType = 'MMK' | 'USD';

export interface SubCategory {
  id: string;
  nameEn: string;
  nameMy: string;
}

export interface MainCategory {
  id: string;
  nameEn: string;
  nameMy: string;
  color: string;
  subCategories: SubCategory[];
  isDefault?: boolean;
}

// Alias for Category
export type Category = MainCategory;

export interface InventoryItem {
  id: string;
  code: string; // e.g. "1002"
  name: string; // e.g. "1/2 8.5 Sogo"
  modelSpec?: string; // ပုံစံ
  unit: string; // primary display / purchase unit: ခု, ထုပ်, ကဒ်, ပေါင်, ဿာ, ဖာ, လုံး, စသည်
  mainCategory: string; // အုပ်စု (e.g. "Cost of Goods Sold (COGS)", "Maintenance & Capital Outflows")
  subCategory: string; // အုပ်စုခွဲ (e.g. "ပါဆယ်ဘူး", "ရေပိုက် ပြုပြင် / ဆက်စပ်ပစ္စည်းဝယ်")
  department?: string; // အသုံးပြုသောလိုင်း / Department (e.g. "အအေးလိုင်း", "တရုတ်လိုင်း", "ရှမ်းလိုင်း", "ဆီဆမ်းလိုင်း", "ဂျုံလိုင်း", "တီးလိုင်း")
  standardPrice?: number; // နှုန်း (Standard / Original Rate)
  latestPrice?: number; // နှုန်းသစ် (New / Latest Rate)
  stockQuantity?: number; // Current on-hand stock or tracked qty
  minStockLevel?: number; // Minimum reorder threshold
  notes?: string;
  lastUpdated?: string;

  // Detailed UOM & Pricing Conversions (Pack Price to Base Price)
  packUnit?: string; // e.g. "ဖာ (Carton)", "အိတ် (Sack)", "ကဒ် (Card)", "ပုံး (Tin)", "ဿာ (Viss)", "ဒါဇင် (Dozen)"
  packPrice?: number; // Purchase price for 1 full pack / carton / sack / viss
  packSize?: number; // Number of base units per pack (e.g. 24 cans/carton, 100 kyat-thar/viss, 30 eggs/card, 24 pyi/bag, 1000g/kg)
  baseUnit?: string; // Detailed portion measurement unit: "ဗူး", "ကျပ်သား", "ဂရမ်", "လုံး", "ပြည်", "ခု", "ml"
  basePrice?: number; // Auto-calculated rate per single base unit = (packPrice / packSize)
  uomDetail?: string; // Human readable conversion formula e.g. "၁ ဖာ = ၂၄ ဗူး (၁ ဗူး = ၁,၄၃၂ Ks)"
}

export interface Voucher {
  id: string;
  voucherNo: string;
  date: string; // ISO string YYYY-MM-DD
  time: string; // HH:MM
  mainCategory: string; // Main category name or id
  subCategory: string; // Sub category name or id
  category?: string; // Composite fallback string
  payee: string; // Payee / Description / Item Name
  amount: number;
  currency: CurrencyType;
  paymentSource: 'Cash Drawer' | 'Petty Cash Box' | 'Bank Transfer' | 'Other';
  approvedBy?: string;
  notes?: string;
  receiptImage?: string;
  createdAt: string;

  // Inventory Integration Attributes
  itemId?: string; // Linked Inventory Item ID
  itemCode?: string; // Item Code (e.g. 1002)
  itemName?: string; // Exact matched item name
  unit?: string; // Unit of measurement (e.g. ထုပ်, ဿာ, ခု)
  department?: string; // Department / Usage line (e.g. အအေးလိုင်း)
  quantity?: number; // Order quantity
  unitPrice?: number; // Price per unit
  previousUnitPrice?: number; // Old unit price if changed
  priceChangePercent?: number; // Price change % (e.g. +15.5%)
}

export interface CategorySummary {
  mainCategory: MainCategory;
  totalAmount: number;
  count: number;
  percentage: number;
  subCategoryBreakdown: {
    subCategoryName: string;
    totalAmount: number;
    count: number;
  }[];
}

export interface CashDrawerSummary {
  openingBalance: number;
  cashInflows: number;
  totalOutflows: number;
  expectedClosing: number;
  actualClosing: number;
  variance: number;
}

export type LanguageMode = 'bilingual' | 'my' | 'en';

export interface RecipeIngredient {
  id: string;
  itemId?: string; // Reference to Master Inventory item ID (e.g. inv-1005)
  itemCode?: string; // Master Inventory Code (e.g. 1005, 1037)
  name: string; // Ingredient display name in recipe
  inventoryName?: string; // Original name from inventory catalog
  quantity: number; // Portion usage amount
  unit: string; // Unit (e.g. ဿာ, ကျပ်သား, ဂရမ်, ပေါင်, ခု, လုံး, ပုလင်း, ထုပ်, ကဒ်, ဖာ)
  unitCost: number; // Cost per unit (MMK/USD)
  totalCost: number; // quantity * unitCost
  category?: 'raw_material' | 'seasoning' | 'packaging' | 'beverage' | 'other';
  subCategory?: string; // Subcategory from Inventory (e.g. ပါဆယ်ဘူး, ကုန်ခြောက်, အအေး and ရေသန့် stock)
  department?: string; // Department line (e.g. အအေးလိုင်း, တရုတ်လိုင်း)
  isLinkedToInventory?: boolean; // Flag indicating direct link to Inventory COGS
  inventoryLatestPrice?: number; // Latest purchase price in stock
  inventoryStandardPrice?: number; // Standard price in stock
  inventoryUnit?: string; // Unit of measurement in inventory
  conversionRatio?: number; // Optional ratio if recipe unit differs from stock purchase unit

  // UOM Base vs Pack link
  packUnit?: string; // e.g. "ဖာ", "အိတ်", "ကဒ်", "ပုံး", "ဿာ"
  packPrice?: number;
  packSize?: number; // e.g. 24, 100, 30, 24, 1000
  baseUnit?: string; // e.g. "ဗူး", "ကျပ်သား", "ဂရမ်", "လုံး", "ပြည်", "ခု"
  basePrice?: number; // Auto base unit price
  inventoryPackUnit?: string; // e.g. "ဖာ", "အိတ်", "ကဒ်", "ပုံး", "ဿာ"
  inventoryPackPrice?: number;
  inventoryPackSize?: number; // e.g. 24, 100, 30, 24, 1000
  inventoryBaseUnit?: string; // e.g. "ဗူး", "ကျပ်သား", "ဂရမ်", "လုံး", "ပြည်", "ခု"
  inventoryBasePrice?: number; // Auto base unit price
  uomDetail?: string; // Conversion formula
}

export interface MenuItemRecipe {
  id: string;
  code?: string;
  name: string; // e.g. "Special Pork Kyay Oh"
  nameMy?: string; // e.g. "အထူးဝက်သားကြေးအိုး"
  category: string; // e.g. "Main Dish", "Soup/Noodle", "Drink/Beverage", "Snack/Appetizer"
  servingSize: number; // Default 1
  wastagePercent: number; // Shrinkage/waste buffer % (e.g. 5%)
  ingredients: RecipeIngredient[];
  laborCostPerPortion?: number; // Optional estimated prep labor cost
  packagingCostPerPortion?: number; // Direct packaging cost
  cogsPerPortion: number; // Total Cost of Goods Sold per single portion
  sellingPrice: number; // Menu Selling Price
  targetFoodCostPercent?: number; // Target food cost % (e.g. 30%)
  targetGrossMarginPercent?: number; // Target margin % (e.g. 70%)
  dailyEstimatedSales?: number; // Estimated daily orders (e.g. 30 bowls/day)
  notes?: string;
  createdAt: string;
  updatedAt: string;
}


