import Papa from 'papaparse';
import { InventoryItem } from '../types';
import { calculateBasePrice, formatUomConversionDetail, inferDefaultUomConversion } from './uomUtils';
import { enrichItemWithUom } from './inventoryUtils';

export interface CsvParseResult {
  items: InventoryItem[];
  errors: string[];
  totalRows: number;
  validCount: number;
  newCount: number;
  updateCount: number;
}

/**
 * Standardize Column Name from CSV Header
 */
function normalizeHeaderName(header: string): string {
  if (!header) return '';
  return header.trim().toLowerCase().replace(/[\s_\-\.\(\)]/g, '');
}

/**
 * Generates sample CSV string for users to download
 */
export function generateSampleInventoryCsv(): string {
  const headers = [
    'Code',
    'Name',
    'Unit',
    'MainCategory',
    'SubCategory',
    'Department',
    'StandardPrice',
    'LatestPrice',
    'PackUnit',
    'PackPrice',
    'PackSize',
    'BaseUnit',
    'BasePrice',
    'UomDetail',
  ];

  const sampleRows = [
    ['1001', 'ကြက်သား (Chicken Meat)', 'ဿာ', 'Cost of Goods Sold (COGS)', 'ကုန်စိမ်း', 'မီးဖိုချောင်လိုင်း', '32000', '34000', 'ဿာ', '34000', '100', 'ကျပ်သား', '340', '၁ ဿာ = ၁၀၀ ကျပ်သား (၁ ကျပ်သား = ၃၄၀ Ks)'],
    ['1002', 'ဝက်သားလိုင်း (Pork Belly)', 'ဿာ', 'Cost of Goods Sold (COGS)', 'ကုန်စိမ်း', 'မီးဖိုချောင်လိုင်း', '36000', '38000', 'ဿာ', '38000', '100', 'ကျပ်သား', '380', '၁ ဿာ = ၁၀၀ ကျပ်သား (၁ ကျပ်သား = ၃၈၀ Ks)'],
    ['1003', 'ကြက်ဥ (Fresh Eggs Card)', 'ကဒ်', 'Cost of Goods Sold (COGS)', 'ကုန်စိမ်း', 'မီးဖိုချောင်လိုင်း', '12000', '12600', 'ကဒ်', '12600', '30', 'လုံး', '420', '၁ ကဒ် = ၃၀ လုံး (၁ လုံး = ၄၂၀ Ks)'],
    ['1004', 'Coca Cola Can (အအေးဖာ)', 'ဖာ', 'Cost of Goods Sold (COGS)', 'အအေး and ရေသန့် stock', 'အအေးလိုင်း', '32000', '34360', 'ဖာ', '34360', '24', 'ဗူး', '1432', '၁ ဖာ = ၂၄ ဗူး (၁ ဗူး = ၁,၄၃၂ Ks)'],
    ['1005', 'ဆန် (Paw San Hmwe Rice Bag)', 'အိတ်', 'Cost of Goods Sold (COGS)', 'ကုန်ခြောက်', 'မီးဖိုချောင်လိုင်း', '115000', '120000', 'အိတ်', '120000', '24', 'ပြည်', '5000', '၁ အိတ် = ၂၄ ပြည် (၁ ပြည် = ၅,၀၀၀ Ks)'],
    ['1006', 'ဟင်းရွက်ဆီ (Cooking Oil Tin)', 'ပုံး', 'Cost of Goods Sold (COGS)', 'ဆီလိုင်း', 'မီးဖိုချောင်လိုင်း', '150000', '160000', 'ပုံး', '160000', '10', 'ဿာ', '16000', '၁ ပုံး = ၁၀ ဿာ (၁ ဿာ = ၁၆,၀၀၀ Ks)'],
    ['1007', 'နို့စိမ်း (Fresh Milk Litre)', 'Litre', 'Cost of Goods Sold (COGS)', 'အအေး and ရေသန့် stock', 'တီးလိုင်း', '2000', '2000', 'Litre', '2000', '1000', 'ml', '2', '1 Litre = 1,000 ml (1 ml = 2 Ks)'],
    ['1008', 'ပါဆယ်ခွက် (Takeaway Boxes)', 'ထုပ်', 'Cost of Goods Sold (COGS)', 'ပါဆယ်ဘူး', 'မီးဖိုချောင်လိုင်း', '14000', '15000', 'ထုပ်', '15000', '50', 'ခု', '300', '၁ ထုပ် = ၅၀ ခု (၁ ခု = ၃၀၀ Ks)'],
  ];

  const csvRows = [headers.join(','), ...sampleRows.map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))];
  return '\uFEFF' + csvRows.join('\n');
}

/**
 * Parses raw CSV string or file content into typed InventoryItem objects
 */
export function parseInventoryCsv(
  csvText: string,
  existingItems: InventoryItem[] = []
): Promise<CsvParseResult> {
  return new Promise((resolve) => {
    Papa.parse(csvText, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: (h) => h.trim(),
      complete: (results) => {
        const errors: string[] = [];
        const parsedItems: InventoryItem[] = [];

        if (results.errors && results.errors.length > 0) {
          results.errors.forEach((err) => {
            errors.push(`Row ${err.row !== undefined ? err.row + 1 : '?'}: ${err.message}`);
          });
        }

        const existingCodes = new Set(existingItems.map((i) => (i.code || '').trim().toLowerCase()));
        const existingNames = new Set(existingItems.map((i) => (i.name || '').trim().toLowerCase()));

        let newCount = 0;
        let updateCount = 0;

        const dataRows = (results.data as Record<string, any>[]) || [];

        dataRows.forEach((row, index) => {
          const rowNum = index + 2; // +1 for 1-index, +1 for header
          
          // Map potential header variations
          let code = '';
          let name = '';
          let unit = 'ခု';
          let mainCategory = 'Cost of Goods Sold (COGS)';
          let subCategory = 'General';
          let department = '';
          let standardPrice: number | undefined = undefined;
          let latestPrice: number | undefined = undefined;
          let packUnit: string | undefined = undefined;
          let packPrice: number | undefined = undefined;
          let packSize: number | undefined = undefined;
          let baseUnit: string | undefined = undefined;
          let basePrice: number | undefined = undefined;
          let uomDetail: string | undefined = undefined;

          for (const [key, rawVal] of Object.entries(row)) {
            const val = rawVal !== null && rawVal !== undefined ? String(rawVal).trim() : '';
            const normKey = normalizeHeaderName(key);

            if (normKey === 'code' || normKey === 'itemcode' || normKey === 'ကုတ်' || normKey === 'no' || normKey === 'itemno') {
              code = val;
            } else if (normKey === 'name' || normKey === 'itemname' || normKey === 'ပစ္စည်းအမည်' || normKey === 'description' || normKey === 'အမည်') {
              name = val;
            } else if (normKey === 'unit' || normKey === 'ယူနစ်' || normKey === 'uom') {
              unit = val || 'ခု';
            } else if (normKey === 'maincategory' || normKey === 'category' || normKey === 'အမျိုးအစား') {
              if (val) mainCategory = val;
            } else if (normKey === 'subcategory' || normKey === 'subcat' || normKey === 'အုပ်စုခွဲ') {
              if (val) subCategory = val;
            } else if (normKey === 'department' || normKey === 'dept' || normKey === 'ဌာန' || normKey === 'လိုင်း' || normKey === 'line') {
              department = val;
            } else if (normKey === 'standardprice' || normKey === 'stdprice' || normKey === 'မူလဈေး' || normKey === 'price' || normKey === 'rate') {
              const num = parseFloat(val.replace(/,/g, ''));
              if (!isNaN(num)) standardPrice = num;
            } else if (normKey === 'latestprice' || normKey === 'lastprice' || normKey === 'ဝယ်ယူဈေး' || normKey === 'cost' || normKey === 'purchaseprice') {
              const num = parseFloat(val.replace(/,/g, ''));
              if (!isNaN(num)) latestPrice = num;
            } else if (normKey === 'packunit' || normKey === 'အထုပ်ယူနစ်') {
              if (val) packUnit = val;
            } else if (normKey === 'packprice' || normKey === 'အထုပ်ဈေး') {
              const num = parseFloat(val.replace(/,/g, ''));
              if (!isNaN(num)) packPrice = num;
            } else if (normKey === 'packsize' || normKey === 'size' || normKey === 'အထုပ်ဆိုဒ်' || normKey === 'အချိုး') {
              const num = parseFloat(val.replace(/,/g, ''));
              if (!isNaN(num) && num > 0) packSize = num;
            } else if (normKey === 'baseunit' || normKey === 'အခြေခံယူနစ်') {
              if (val) baseUnit = val;
            } else if (normKey === 'baseprice' || normKey === 'အခြေခံဈေး') {
              const num = parseFloat(val.replace(/,/g, ''));
              if (!isNaN(num)) basePrice = num;
            } else if (normKey === 'uomdetail' || normKey === 'formula' || normKey === 'detail' || normKey === 'အသေးစိတ်') {
              if (val) uomDetail = val;
            }
          }

          // Validate required name
          if (!name) {
            errors.push(`Row ${rowNum}: Skipped row due to missing item name (ပစ္စည်းအမည်မပါရှိပါ).`);
            return;
          }

          // Default fallback prices
          const effectiveStd = standardPrice !== undefined ? standardPrice : (latestPrice !== undefined ? latestPrice : 0);
          const effectiveLatest = latestPrice !== undefined ? latestPrice : effectiveStd;
          const effectivePackPrice = packPrice !== undefined ? packPrice : effectiveLatest;
          const effectivePackUnit = packUnit || unit || 'ခု';
          const effectivePackSize = packSize && packSize > 0 ? packSize : 1;

          // Compute or infer UOM base rates
          let effectiveBaseUnit = baseUnit || effectivePackUnit;
          let effectiveBasePrice = basePrice;
          
          if (effectiveBasePrice === undefined || effectiveBasePrice <= 0) {
            if (effectivePackSize > 1) {
              effectiveBasePrice = calculateBasePrice(effectivePackPrice, effectivePackSize);
            } else {
              effectiveBasePrice = effectiveLatest;
            }
          }

          const rawItem: Partial<InventoryItem> = {
            id: `inv-csv-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 4)}`,
            code: code || `${1000 + index + existingItems.length}`,
            name,
            unit: effectivePackUnit,
            mainCategory,
            subCategory,
            department,
            standardPrice: effectiveStd,
            latestPrice: effectiveLatest,
            packUnit: effectivePackUnit,
            packPrice: effectivePackPrice,
            packSize: effectivePackSize,
            baseUnit: effectiveBaseUnit,
            basePrice: effectiveBasePrice,
            uomDetail: uomDetail || (effectivePackSize > 1 
              ? formatUomConversionDetail(effectivePackUnit, effectivePackSize, effectiveBaseUnit, effectiveBasePrice, effectivePackPrice)
              : undefined),
            lastUpdated: new Date().toISOString(),
          };

          // Run smart enrichment for known units if not explicitly provided
          const enriched = enrichItemWithUom(rawItem as InventoryItem);
          parsedItems.push(enriched);

          // Check if item already exists
          const isMatchCode = code && existingCodes.has(code.toLowerCase());
          const isMatchName = existingNames.has(name.toLowerCase());
          if (isMatchCode || isMatchName) {
            updateCount++;
          } else {
            newCount++;
          }
        });

        resolve({
          items: parsedItems,
          errors,
          totalRows: dataRows.length,
          validCount: parsedItems.length,
          newCount,
          updateCount,
        });
      },
      error: (error) => {
        resolve({
          items: [],
          errors: [`Failed to parse CSV file: ${error.message}`],
          totalRows: 0,
          validCount: 0,
          newCount: 0,
          updateCount: 0,
        });
      },
    });
  });
}
