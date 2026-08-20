import { InventoryItem } from '../types';

export interface UomPreset {
  id: string;
  name: string;
  nameMy: string;
  packUnit: string;
  baseUnit: string;
  defaultPackSize: number;
  category: 'weight' | 'count' | 'volume' | 'dry_measure' | 'packaging' | 'custom';
  description: string;
}

export const COMMON_UOM_PRESETS: UomPreset[] = [
  {
    id: 'viss_to_kyat_thar',
    name: 'Viss to Kyat-thar (အလေးချိန် - ဿာ ➔ ကျပ်သား)',
    nameMy: '၁ ဿာ = ၁၀၀ ကျပ်သား',
    packUnit: 'ဿာ',
    baseUnit: 'ကျပ်သား',
    defaultPackSize: 100,
    category: 'weight',
    description: '1 Viss = 100 Kyat-thar (Standard Myanmar Meat & Produce)',
  },
  {
    id: 'viss_to_gram',
    name: 'Viss to Gram (အလေးချိန် - ဿာ ➔ ဂရမ်)',
    nameMy: '၁ ဿာ = ၁,၆၃၀ ဂရမ်',
    packUnit: 'ဿာ',
    baseUnit: 'ဂရမ်',
    defaultPackSize: 1630,
    category: 'weight',
    description: '1 Viss = 1,630 Grams',
  },
  {
    id: 'kg_to_gram',
    name: 'Kilogram to Gram (ကီလို ➔ ဂရမ်)',
    nameMy: '၁ ကီလို = ၁,၀၀၀ ဂရမ်',
    packUnit: 'ကီလို',
    baseUnit: 'ဂရမ်',
    defaultPackSize: 1000,
    category: 'weight',
    description: '1 Kg = 1,000 Grams',
  },
  {
    id: 'rice_bag_to_pyi',
    name: 'Rice Bag to Pyi (ဆန်အိတ် ➔ ပြည်)',
    nameMy: '၁ အိတ် = ၂၄ ပြည်',
    packUnit: 'အိတ်',
    baseUnit: 'ပြည်',
    defaultPackSize: 24,
    category: 'dry_measure',
    description: '1 Bag = 24 Pyi (Rice & Grains)',
  },
  {
    id: 'egg_card_to_eggs',
    name: 'Egg Tray/Card to Eggs (ကြက်ဥ/ဘဲဥ - ကဒ် ➔ လုံး)',
    nameMy: '၁ ကဒ် = ၃၀ လုံး',
    packUnit: 'ကဒ်',
    baseUnit: 'လုံး',
    defaultPackSize: 30,
    category: 'count',
    description: '1 Card/Tray = 30 Eggs',
  },
  {
    id: 'carton_to_24_cans',
    name: 'Carton to 24 Cans/Bottles (အအေးဖာ ➔ ၂၄ ဗူး)',
    nameMy: '၁ ဖာ = ၂၄ ဗူး',
    packUnit: 'ဖာ',
    baseUnit: 'ဗူး',
    defaultPackSize: 24,
    category: 'count',
    description: '1 Carton/Case = 24 Cans or Bottles (Beverages/Soft Drinks)',
  },
  {
    id: 'carton_to_12_bottles',
    name: 'Carton to 12 Bottles (ဖာ ➔ ၁၂ ပုလင်း)',
    nameMy: '၁ ဖာ = ၁၂ ပုလင်း',
    packUnit: 'ဖာ',
    baseUnit: 'ပုလင်း',
    defaultPackSize: 12,
    category: 'count',
    description: '1 Case = 12 Bottles (Liquor/Syrup/Sauce)',
  },
  {
    id: 'card_to_6_cans',
    name: 'Pack/Card to 6 Cans (ကဒ် ➔ ၆ ဗူး)',
    nameMy: '၁ ကဒ် = ၆ ဗူး',
    packUnit: 'ကဒ်',
    baseUnit: 'ဗူး',
    defaultPackSize: 6,
    category: 'count',
    description: '1 6-Pack Card = 6 Cans',
  },
  {
    id: 'oil_tin_to_viss',
    name: 'Cooking Oil Tin to Viss (ဆီပုံး ➔ ဿာ)',
    nameMy: '၁ ပုံး = ၁၀ ဿာ',
    packUnit: 'ပုံး',
    baseUnit: 'ဿာ',
    defaultPackSize: 10,
    category: 'volume',
    description: '1 Oil Tin/Drum = 10 Viss (Cooking Oil)',
  },
  {
    id: 'oil_tin_to_kg',
    name: 'Oil Tin to Kilograms (ဆီပုံး ➔ ၁၆ ကီလို)',
    nameMy: '၁ ပုံး = ၁၆ ကီလို',
    packUnit: 'ပုံး',
    baseUnit: 'ကီလို',
    defaultPackSize: 16,
    category: 'volume',
    description: '1 Oil Tin = 16 Kg (18 Liters)',
  },
  {
    id: 'liter_to_ml',
    name: 'Liter to Milliliter (အရည် - လီတာ ➔ မီလီလီတာ ml)',
    nameMy: '၁ လီတာ = ၁,၀၀၀ ml',
    packUnit: 'လီတာ',
    baseUnit: 'ml',
    defaultPackSize: 1000,
    category: 'volume',
    description: '1 Liter = 1,000 Milliliters (Milk, Syrup, Sauce)',
  },
  {
    id: 'packaging_pack_to_100_pcs',
    name: 'Packaging Pack to 100 Pcs (ပါဆယ်ထုပ် ➔ ၁၀၀ ခု)',
    nameMy: '၁ ထုပ် = ၁၀၀ ခု',
    packUnit: 'ထုပ်',
    baseUnit: 'ခု',
    defaultPackSize: 100,
    category: 'packaging',
    description: '1 Pack/Bundle = 100 Takeout Boxes/Bags',
  },
  {
    id: 'packaging_pack_to_50_pcs',
    name: 'Packaging Pack to 50 Pcs (ပါဆယ်ထုပ် ➔ ၅၀ ခု)',
    nameMy: '၁ ထုပ် = ၅၀ ခု',
    packUnit: 'ထုပ်',
    baseUnit: 'ခု',
    defaultPackSize: 50,
    category: 'packaging',
    description: '1 Pack/Bundle = 50 Boxes/Cups/Lids',
  },
  {
    id: 'dozen_to_pcs',
    name: 'Dozen to Pieces (ဒါဇင် ➔ ၁၂ ခု)',
    nameMy: '၁ ဒါဇင် = ၁၂ ခု',
    packUnit: 'ဒါဇင်',
    baseUnit: 'ခု',
    defaultPackSize: 12,
    category: 'count',
    description: '1 Dozen = 12 Pieces',
  },
  {
    id: 'custom_ratio',
    name: 'Custom UOM Ratio (စိတ်ကြိုက် အချိုးသတ်မှတ်ရန်)',
    nameMy: 'စိတ်ကြိုက်အချိုး',
    packUnit: 'ဖာ',
    baseUnit: 'ခု',
    defaultPackSize: 1,
    category: 'custom',
    description: 'Custom Pack Unit & Conversion Ratio',
  },
];

/**
 * Auto-calculate Base Unit Price from Pack Price and Pack Size
 */
export function calculateBasePrice(packPrice: number, packSize: number): number {
  if (!packSize || packSize <= 0 || !packPrice || packPrice <= 0) return 0;
  return Math.round((packPrice / packSize) * 100) / 100;
}

/**
 * Auto-calculate Pack Price from Base Unit Price and Pack Size
 */
export function calculatePackPrice(basePrice: number, packSize: number): number {
  if (!packSize || packSize <= 0 || !basePrice || basePrice <= 0) return 0;
  return Math.round(basePrice * packSize);
}

/**
 * Format Human-Readable Detailed Measurement Formula
 * e.g. "၁ ဖာ = ၂၄ ဗူး (၁ ဗူး = ၁,၄၃၂ Ks)"
 */
export function formatUomConversionDetail(
  packUnit: string = 'ဖာ',
  packSize: number = 24,
  baseUnit: string = 'ဗူး',
  basePrice: number = 0,
  packPrice: number = 0,
  currency: string = 'MMK'
): string {
  const symbol = currency === 'USD' ? '$' : 'Ks';
  const formattedBase = basePrice > 0 ? (basePrice >= 10 ? Math.round(basePrice).toLocaleString() : basePrice.toFixed(2)) : '0';
  const formattedPack = packPrice > 0 ? Math.round(packPrice).toLocaleString() : '';

  if (packSize <= 1 && packUnit === baseUnit) {
    return `1 ${packUnit} = 1 ${baseUnit} (${formattedBase} ${symbol}/${baseUnit})`;
  }

  if (packPrice > 0) {
    return `1 ${packUnit} = ${packSize.toLocaleString()} ${baseUnit} (${formattedPack} ${symbol} ➔ 1 ${baseUnit} = ${formattedBase} ${symbol})`;
  }

  return `1 ${packUnit} = ${packSize.toLocaleString()} ${baseUnit} (1 ${baseUnit} = ${formattedBase} ${symbol})`;
}

/**
 * Infer Smart Default UOM and Conversion for an Item
 */
export function inferDefaultUomConversion(item: Partial<InventoryItem>): {
  packUnit: string;
  packSize: number;
  baseUnit: string;
  basePrice: number;
  uomDetail: string;
} {
  const rate = item.latestPrice && item.latestPrice > 0 ? item.latestPrice : item.standardPrice || 0;
  const currentUnit = (item.unit || '').trim();
  const nameLower = (item.name || '').toLowerCase();
  const subLower = (item.subCategory || '').toLowerCase();

  // If item already has full UOM configuration, return it
  if (item.packUnit && item.packSize && item.baseUnit) {
    const bPrice = item.basePrice || calculateBasePrice(item.packPrice || rate, item.packSize);
    return {
      packUnit: item.packUnit,
      packSize: item.packSize,
      baseUnit: item.baseUnit,
      basePrice: bPrice,
      uomDetail: item.uomDetail || formatUomConversionDetail(item.packUnit, item.packSize, item.baseUnit, bPrice, item.packPrice || rate),
    };
  }

  // 1. Meat / Fresh Produce in Viss (ဿာ)
  if (currentUnit === 'ဿာ' || nameLower.includes('သား') || nameLower.includes('ငါး') || nameLower.includes('ကြက်') || nameLower.includes('ဝက်') || nameLower.includes('အမဲ') || nameLower.includes('ပုဇွန်')) {
    const packUnit = 'ဿာ';
    const packSize = 100;
    const baseUnit = 'ကျပ်သား';
    const basePrice = calculateBasePrice(rate, packSize);
    return {
      packUnit,
      packSize,
      baseUnit,
      basePrice,
      uomDetail: formatUomConversionDetail(packUnit, packSize, baseUnit, basePrice, rate),
    };
  }

  // 2. Drinks & Beverages in Carton (ဖာ) or Card (ကဒ်)
  if (currentUnit === 'ဖာ' || currentUnit === 'ကဒ်' || subLower.includes('အအေး') || nameLower.includes('coca') || nameLower.includes('cola') || nameLower.includes('mirinda') || nameLower.includes('max') || nameLower.includes('m-150') || nameLower.includes('shark') || nameLower.includes('red bull') || nameLower.includes('lipo')) {
    const packUnit = currentUnit || 'ဖာ';
    const packSize = currentUnit === 'ကဒ်' ? (nameLower.includes('card') || nameLower.includes('6') ? 6 : 24) : 24;
    const baseUnit = nameLower.includes('water') || nameLower.includes('ရေသန့်') ? 'ပုလင်း' : 'ဗူး';
    const basePrice = calculateBasePrice(rate, packSize);
    return {
      packUnit,
      packSize,
      baseUnit,
      basePrice,
      uomDetail: formatUomConversionDetail(packUnit, packSize, baseUnit, basePrice, rate),
    };
  }

  // 3. Eggs (ကြက်ဥ / ဘဲဥ)
  if (nameLower.includes('ဥ') || nameLower.includes('egg') || subLower.includes('ကြက်ဥ')) {
    const packUnit = 'ကဒ်';
    const packSize = 30;
    const baseUnit = 'လုံး';
    const basePrice = calculateBasePrice(rate, packSize);
    return {
      packUnit,
      packSize,
      baseUnit,
      basePrice,
      uomDetail: formatUomConversionDetail(packUnit, packSize, baseUnit, basePrice, rate),
    };
  }

  // 4. Rice & Grains in Bag/Sack (အိတ်)
  if (currentUnit === 'အိတ်' || nameLower.includes('ဆန်') || nameLower.includes('rice') || nameLower.includes('ဂျုံ') || nameLower.includes('flour')) {
    const packUnit = 'အိတ်';
    const packSize = 24;
    const baseUnit = 'ပြည်';
    const basePrice = calculateBasePrice(rate, packSize);
    return {
      packUnit,
      packSize,
      baseUnit,
      basePrice,
      uomDetail: formatUomConversionDetail(packUnit, packSize, baseUnit, basePrice, rate),
    };
  }

  // 5. Cooking Oil in Tin/Drum (ပုံး)
  if (currentUnit === 'ပုံး' || nameLower.includes('ဆီ') || nameLower.includes('oil')) {
    const packUnit = 'ပုံး';
    const packSize = 10;
    const baseUnit = 'ဿာ';
    const basePrice = calculateBasePrice(rate, packSize);
    return {
      packUnit,
      packSize,
      baseUnit,
      basePrice,
      uomDetail: formatUomConversionDetail(packUnit, packSize, baseUnit, basePrice, rate),
    };
  }

  // 6. Packaging Boxes & Bags (ပါဆယ်ဘူး / ထုပ် / ဆွဲ)
  if (subLower.includes('ပါဆယ်') || currentUnit === 'ထုပ်' || currentUnit === 'ဆွဲ' || currentUnit === 'စီး' || currentUnit === 'ပေါင်') {
    const packUnit = currentUnit || 'ထုပ်';
    const packSize = currentUnit === 'ဆွဲ' ? 100 : (currentUnit === 'ထုပ်' ? 50 : 1);
    const baseUnit = 'ခု';
    const basePrice = calculateBasePrice(rate, packSize);
    return {
      packUnit,
      packSize,
      baseUnit,
      basePrice,
      uomDetail: formatUomConversionDetail(packUnit, packSize, baseUnit, basePrice, rate),
    };
  }

  // Default: 1 Unit = 1 Base Unit
  const defUnit = currentUnit || 'ခု';
  return {
    packUnit: defUnit,
    packSize: 1,
    baseUnit: defUnit,
    basePrice: rate,
    uomDetail: `1 ${defUnit} = 1 ${defUnit} (${rate.toLocaleString()} Ks)`,
  };
}

/**
 * Standard Unit Normalization Dictionary & Conversion Tables
 */
interface UnitScale {
  dimension: 'volume' | 'weight' | 'myanmar_grain' | 'count';
  canonicalRatio: number; // multiplier to convert 1 of this unit to dimension's base standard (ml for volume, g for weight, condensed milk can for myanmar grain, pcs for count)
  displayMy: string;
  displayEn: string;
}

const UNIT_SCALE_REGISTRY: Record<string, UnitScale> = {
  // Volume (Standard: ml)
  'ml': { dimension: 'volume', canonicalRatio: 1, displayMy: 'မီလီလီတာ (ml)', displayEn: 'ml (Milliliter)' },
  'milliliter': { dimension: 'volume', canonicalRatio: 1, displayMy: 'မီလီလီတာ (ml)', displayEn: 'ml' },
  'millilitre': { dimension: 'volume', canonicalRatio: 1, displayMy: 'မီလီလီတာ (ml)', displayEn: 'ml' },
  'မီလီလီတာ': { dimension: 'volume', canonicalRatio: 1, displayMy: 'မီလီလီတာ (ml)', displayEn: 'ml' },
  'cc': { dimension: 'volume', canonicalRatio: 1, displayMy: 'cc', displayEn: 'cc' },
  'cl': { dimension: 'volume', canonicalRatio: 10, displayMy: 'cl (၁၀ ml)', displayEn: 'cl (10 ml)' },
  'dl': { dimension: 'volume', canonicalRatio: 100, displayMy: 'dl (၁၀၀ ml)', displayEn: 'dl (100 ml)' },
  'l': { dimension: 'volume', canonicalRatio: 1000, displayMy: 'လီတာ (L)', displayEn: 'L (Liter)' },
  'liter': { dimension: 'volume', canonicalRatio: 1000, displayMy: 'လီတာ (L)', displayEn: 'Liter' },
  'litre': { dimension: 'volume', canonicalRatio: 1000, displayMy: 'လီတာ (L)', displayEn: 'Litre' },
  'လီတာ': { dimension: 'volume', canonicalRatio: 1000, displayMy: 'လီတာ (L)', displayEn: 'Liter' },
  'lt': { dimension: 'volume', canonicalRatio: 1000, displayMy: 'လီတာ (L)', displayEn: 'Liter' },
  'tbsp': { dimension: 'volume', canonicalRatio: 15, displayMy: 'စားပွဲတင်ဇွန်း (၁၅ ml)', displayEn: 'Tablespoon (15 ml)' },
  'tablespoon': { dimension: 'volume', canonicalRatio: 15, displayMy: 'စားပွဲတင်ဇွန်း (၁၅ ml)', displayEn: 'Tablespoon (15 ml)' },
  'စားပွဲတင်ဇွန်း': { dimension: 'volume', canonicalRatio: 15, displayMy: 'စားပွဲတင်ဇွန်း (၁၅ ml)', displayEn: 'Tablespoon' },
  'ဇွန်း': { dimension: 'volume', canonicalRatio: 15, displayMy: 'ဇွန်း (၁၅ ml)', displayEn: 'Spoon / Tbsp' },
  'tsp': { dimension: 'volume', canonicalRatio: 5, displayMy: 'လက်ဖက်ရည်ဇွန်း (၅ ml)', displayEn: 'Teaspoon (5 ml)' },
  'teaspoon': { dimension: 'volume', canonicalRatio: 5, displayMy: 'လက်ဖက်ရည်ဇွန်း (၅ ml)', displayEn: 'Teaspoon (5 ml)' },
  'လက်ဖက်ရည်ဇွန်း': { dimension: 'volume', canonicalRatio: 5, displayMy: 'လက်ဖက်ရည်ဇွန်း (၅ ml)', displayEn: 'Teaspoon' },
  'cup': { dimension: 'volume', canonicalRatio: 250, displayMy: 'ခွက် (၂၅၀ ml)', displayEn: 'Cup (250 ml)' },
  'ခွက်': { dimension: 'volume', canonicalRatio: 250, displayMy: 'ခွက် (၂၅၀ ml)', displayEn: 'Cup' },
  'fl oz': { dimension: 'volume', canonicalRatio: 29.5735, displayMy: 'အရည်အောင်စ', displayEn: 'Fluid Ounce (fl oz)' },
  'floz': { dimension: 'volume', canonicalRatio: 29.5735, displayMy: 'အရည်အောင်စ', displayEn: 'fl oz' },
  'gallon': { dimension: 'volume', canonicalRatio: 3785.41, displayMy: 'ဂါလံ (၃.၇၈၅ L)', displayEn: 'Gallon' },
  'ဂါလံ': { dimension: 'volume', canonicalRatio: 3785.41, displayMy: 'ဂါလံ', displayEn: 'Gallon' },

  // Weight (Standard: Gram g)
  'g': { dimension: 'weight', canonicalRatio: 1, displayMy: 'ဂရမ် (g)', displayEn: 'g (Gram)' },
  'gram': { dimension: 'weight', canonicalRatio: 1, displayMy: 'ဂရမ် (g)', displayEn: 'Gram' },
  'grams': { dimension: 'weight', canonicalRatio: 1, displayMy: 'ဂရမ် (g)', displayEn: 'Grams' },
  'ဂရမ်': { dimension: 'weight', canonicalRatio: 1, displayMy: 'ဂရမ် (g)', displayEn: 'Gram' },
  'mg': { dimension: 'weight', canonicalRatio: 0.001, displayMy: 'မီလီဂရမ် (mg)', displayEn: 'mg (Milligram)' },
  'milligram': { dimension: 'weight', canonicalRatio: 0.001, displayMy: 'မီလီဂရမ်', displayEn: 'Milligram' },
  'မီလီဂရမ်': { dimension: 'weight', canonicalRatio: 0.001, displayMy: 'မီလီဂရမ်', displayEn: 'Milligram' },
  'kg': { dimension: 'weight', canonicalRatio: 1000, displayMy: 'ကီလို (kg)', displayEn: 'kg (Kilogram)' },
  'kilogram': { dimension: 'weight', canonicalRatio: 1000, displayMy: 'ကီလို (kg)', displayEn: 'Kilogram' },
  'kilo': { dimension: 'weight', canonicalRatio: 1000, displayMy: 'ကီလို (kg)', displayEn: 'Kilo' },
  'ကီလို': { dimension: 'weight', canonicalRatio: 1000, displayMy: 'ကီလို (kg)', displayEn: 'Kilogram' },
  'ကီလိုဂရမ်': { dimension: 'weight', canonicalRatio: 1000, displayMy: 'ကီလိုဂရမ် (kg)', displayEn: 'Kilogram' },
  'lb': { dimension: 'weight', canonicalRatio: 453.592, displayMy: 'ပေါင် (lb)', displayEn: 'Pound (lb)' },
  'lbs': { dimension: 'weight', canonicalRatio: 453.592, displayMy: 'ပေါင် (lb)', displayEn: 'Pound (lb)' },
  'pound': { dimension: 'weight', canonicalRatio: 453.592, displayMy: 'ပေါင် (lb)', displayEn: 'Pound' },
  'ပေါင်': { dimension: 'weight', canonicalRatio: 453.592, displayMy: 'ပေါင် (lb)', displayEn: 'Pound' },
  'oz': { dimension: 'weight', canonicalRatio: 28.3495, displayMy: 'အောင်စ (oz)', displayEn: 'Ounce (oz)' },
  'ounce': { dimension: 'weight', canonicalRatio: 28.3495, displayMy: 'အောင်စ (oz)', displayEn: 'Ounce' },
  'အောင်စ': { dimension: 'weight', canonicalRatio: 28.3495, displayMy: 'အောင်စ (oz)', displayEn: 'Ounce' },

  // Myanmar Traditional Weight (1 Viss = 100 Kyat-thar = 1,630 Grams)
  'ဿာ': { dimension: 'weight', canonicalRatio: 1630, displayMy: 'ဿာ (ပိဿာ)', displayEn: 'Viss (100 Kyat-thar)' },
  'ပိဿာ': { dimension: 'weight', canonicalRatio: 1630, displayMy: 'ပိဿာ (ဿာ)', displayEn: 'Viss' },
  'viss': { dimension: 'weight', canonicalRatio: 1630, displayMy: 'ဿာ (Viss)', displayEn: 'Viss' },
  'peiktha': { dimension: 'weight', canonicalRatio: 1630, displayMy: 'ပိဿာ', displayEn: 'Viss' },
  'ကျပ်သား': { dimension: 'weight', canonicalRatio: 16.3, displayMy: 'ကျပ်သား', displayEn: 'Kyat-thar (0.01 Viss)' },
  'kyat-thar': { dimension: 'weight', canonicalRatio: 16.3, displayMy: 'ကျပ်သား', displayEn: 'Kyat-thar' },
  'kyatthar': { dimension: 'weight', canonicalRatio: 16.3, displayMy: 'ကျပ်သား', displayEn: 'Kyat-thar' },
  'kt': { dimension: 'weight', canonicalRatio: 16.3, displayMy: 'ကျပ်သား', displayEn: 'Kyat-thar' },
  'ပဲသား': { dimension: 'weight', canonicalRatio: 1.01875, displayMy: 'ပဲသား (၁/၁၆ ကျပ်သား)', displayEn: 'Pae-thar' },

  // Myanmar Dry Measure / Rice & Grains (Standard: နို့ဆီဗူး / Condensed milk can)
  'တင်း': { dimension: 'myanmar_grain', canonicalRatio: 128, displayMy: 'တင်း (၁၆ ပြည်)', displayEn: 'Tin (16 Pyi)' },
  'စိတ်': { dimension: 'myanmar_grain', canonicalRatio: 32, displayMy: 'စိတ် (၄ ပြည်)', displayEn: 'Seik (4 Pyi)' },
  'ခွဲ': { dimension: 'myanmar_grain', canonicalRatio: 64, displayMy: 'ခွဲ (၈ ပြည်)', displayEn: 'Khwal (8 Pyi)' },
  'ပြည်': { dimension: 'myanmar_grain', canonicalRatio: 8, displayMy: 'ပြည် (၈ နို့ဆီဗူး)', displayEn: 'Pyi (8 Cans)' },
  'pyi': { dimension: 'myanmar_grain', canonicalRatio: 8, displayMy: 'ပြည်', displayEn: 'Pyi' },
  'စလယ်': { dimension: 'myanmar_grain', canonicalRatio: 2, displayMy: 'စလယ် (၂ နို့ဆီဗူး)', displayEn: 'Salay' },
  'လမု': { dimension: 'myanmar_grain', canonicalRatio: 1, displayMy: 'လမု (၁ နို့ဆီဗူး)', displayEn: 'La-mu' },
  'နို့ဆီဗူး': { dimension: 'myanmar_grain', canonicalRatio: 1, displayMy: 'နို့ဆီဗူး', displayEn: 'Milk Can / Pyi 1/8' },

  // Count / Packaging
  'ဒါဇင်': { dimension: 'count', canonicalRatio: 12, displayMy: 'ဒါဇင် (၁၂ ခု)', displayEn: 'Dozen (12 pcs)' },
  'dozen': { dimension: 'count', canonicalRatio: 12, displayMy: 'ဒါဇင် (၁၂ ခု)', displayEn: 'Dozen' },
  'doz': { dimension: 'count', canonicalRatio: 12, displayMy: 'ဒါဇင်', displayEn: 'Dozen' },
  'ခု': { dimension: 'count', canonicalRatio: 1, displayMy: 'ခု', displayEn: 'Piece / Item' },
  'လုံး': { dimension: 'count', canonicalRatio: 1, displayMy: 'လုံး', displayEn: 'Piece (Egg/Fruit)' },
  'pcs': { dimension: 'count', canonicalRatio: 1, displayMy: 'ခု (pcs)', displayEn: 'Pieces' },
  'piece': { dimension: 'count', canonicalRatio: 1, displayMy: 'ခု', displayEn: 'Piece' },
  'pieces': { dimension: 'count', canonicalRatio: 1, displayMy: 'ခု', displayEn: 'Pieces' },
  'ဗူး': { dimension: 'count', canonicalRatio: 1, displayMy: 'ဗူး', displayEn: 'Can / Tin' },
  'ပုလင်း': { dimension: 'count', canonicalRatio: 1, displayMy: 'ပုလင်း', displayEn: 'Bottle' },
  'ထုပ်': { dimension: 'count', canonicalRatio: 1, displayMy: 'ထုပ်', displayEn: 'Pack / Bundle' },
  'ချောင်း': { dimension: 'count', canonicalRatio: 1, displayMy: 'ချောင်း', displayEn: 'Stick / Piece' },
  'ရွက်': { dimension: 'count', canonicalRatio: 1, displayMy: 'ရွက်', displayEn: 'Sheet / Leaf' },
};

/**
 * Clean & Normalize Unit String
 */
export function normalizeUnitName(unitStr: string): string {
  if (!unitStr) return 'ခု';
  // Remove numbers if user entered e.g. "500ml" or "100g"
  const clean = unitStr.replace(/^[\d.,\s]+/, '').trim().toLowerCase();
  return clean || unitStr.trim().toLowerCase();
}

/**
 * Get Suggestion Units for a given Base Unit
 */
export function getRelatedUnitSuggestions(baseUnit: string = 'ခု'): { unit: string; label: string }[] {
  const norm = normalizeUnitName(baseUnit);
  const scale = UNIT_SCALE_REGISTRY[norm];

  if (!scale) {
    return [
      { unit: baseUnit, label: `${baseUnit} (Base Unit)` },
      { unit: 'ခု', label: 'ခု (Piece)' },
    ];
  }

  const list: { unit: string; label: string }[] = [];
  Object.entries(UNIT_SCALE_REGISTRY).forEach(([key, val]) => {
    if (val.dimension === scale.dimension) {
      // Avoid duplicate keys with identical display
      if (!list.some((i) => i.unit === key)) {
        list.push({ unit: key, label: val.displayMy });
      }
    }
  });

  return list.slice(0, 8);
}

export interface UnitConversionResult {
  isConverted: boolean;
  unitCost: number;
  totalCost: number;
  conversionRatio: number; // 1 inputUnit = conversionRatio * baseUnit
  explanation: string;
}

/**
 * Core Auto-Calculate Unit Cost & Total from Inputted Measurement
 * 
 * Example 1: Base = Litre @ 2000 Ks. Input = 500 ml
 * Result: unitCost = 2 Ks/ml, totalCost = 1000 Ks
 * 
 * Example 2: Base = 1 ဿာ @ 34,000 Ks. Input = 15 ကျပ်သား
 * Result: unitCost = 340 Ks/ကျပ်သား, totalCost = 5100 Ks
 */
export function resolveMeasurementCalculation(
  inputQty: number,
  rawInputUnit: string,
  basePrice: number,
  rawBaseUnit: string,
  packPrice?: number,
  rawPackUnit?: string,
  packSize: number = 1
): UnitConversionResult {
  const qty = typeof inputQty === 'number' && !isNaN(inputQty) ? inputQty : 0;
  const inputUnitNorm = normalizeUnitName(rawInputUnit);
  const baseUnitNorm = normalizeUnitName(rawBaseUnit);
  const packUnitNorm = rawPackUnit ? normalizeUnitName(rawPackUnit) : '';

  // 1. Direct Same Unit Match
  if (inputUnitNorm === baseUnitNorm || rawInputUnit === rawBaseUnit) {
    const cost = Math.round(qty * basePrice * 100) / 100;
    return {
      isConverted: false,
      unitCost: basePrice,
      totalCost: Math.round(cost),
      conversionRatio: 1,
      explanation: `1 ${rawBaseUnit} = ${basePrice.toLocaleString()} Ks`,
    };
  }

  // 2. Direct Pack Unit Match
  if (packUnitNorm && (inputUnitNorm === packUnitNorm || rawInputUnit === rawPackUnit)) {
    const effectivePackPrice = packPrice !== undefined && packPrice > 0 ? packPrice : basePrice * (packSize || 1);
    const cost = Math.round(qty * effectivePackPrice * 100) / 100;
    return {
      isConverted: true,
      unitCost: effectivePackPrice,
      totalCost: Math.round(cost),
      conversionRatio: packSize || 1,
      explanation: `1 ${rawPackUnit} = ${(packSize || 1).toLocaleString()} ${rawBaseUnit} (${effectivePackPrice.toLocaleString()} Ks/${rawPackUnit})`,
    };
  }

  // 3. Registered Standard Physical Unit Scale Lookup (Volume, Weight, Grains, etc.)
  const inputScale = UNIT_SCALE_REGISTRY[inputUnitNorm] || UNIT_SCALE_REGISTRY[rawInputUnit.toLowerCase().trim()];
  const baseScale = UNIT_SCALE_REGISTRY[baseUnitNorm] || UNIT_SCALE_REGISTRY[rawBaseUnit.toLowerCase().trim()];

  if (inputScale && baseScale && inputScale.dimension === baseScale.dimension) {
    // Both units belong to the same physical dimension (e.g. Volume: ml to Litre, or Weight: g to kg, or Kyat-thar to Viss)
    // 1 inputUnit = (inputScale.canonicalRatio / baseScale.canonicalRatio) * baseUnit
    const conversionRatio = inputScale.canonicalRatio / baseScale.canonicalRatio;
    const computedUnitCost = Math.round(basePrice * conversionRatio * 10000) / 10000;
    const totalCost = Math.round(qty * computedUnitCost);

    // Format readable conversion explanation
    let formulaDesc = '';
    if (conversionRatio < 1) {
      const inverse = Math.round(1 / conversionRatio);
      formulaDesc = `1 ${rawBaseUnit} = ${inverse.toLocaleString()} ${rawInputUnit} (1 ${rawInputUnit} = ${computedUnitCost >= 10 ? Math.round(computedUnitCost).toLocaleString() : computedUnitCost.toFixed(2)} Ks)`;
    } else {
      formulaDesc = `1 ${rawInputUnit} = ${conversionRatio.toLocaleString()} ${rawBaseUnit} (${computedUnitCost.toLocaleString()} Ks/${rawInputUnit})`;
    }

    return {
      isConverted: true,
      unitCost: computedUnitCost,
      totalCost,
      conversionRatio,
      explanation: formulaDesc,
    };
  }

  // 4. Custom Pack-to-Base Ratio Match if inputUnit matches base and baseUnit was pack
  if (packSize > 1 && rawPackUnit && rawBaseUnit) {
    if (inputUnitNorm === baseUnitNorm && rawInputUnit !== rawPackUnit) {
      const effectiveBasePrice = basePrice || (packPrice ? packPrice / packSize : 0);
      return {
        isConverted: true,
        unitCost: effectiveBasePrice,
        totalCost: Math.round(qty * effectiveBasePrice),
        conversionRatio: 1 / packSize,
        explanation: `1 ${rawPackUnit} = ${packSize} ${rawBaseUnit} (1 ${rawBaseUnit} = ${Math.round(effectiveBasePrice).toLocaleString()} Ks)`,
      };
    }
  }

  // Fallback: No known conversion rule found, use standard base price
  return {
    isConverted: false,
    unitCost: basePrice,
    totalCost: Math.round(qty * basePrice),
    conversionRatio: 1,
    explanation: `1 ${rawInputUnit} @ ${basePrice.toLocaleString()} Ks`,
  };
}

