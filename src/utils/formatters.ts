import { CurrencyType, MainCategory, Voucher } from '../types';

export const formatCurrency = (amount: number, currency: CurrencyType = 'MMK'): string => {
  if (currency === 'USD') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(amount);
  }
  
  // Format MMK with thousand separators
  const formattedNumber = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(amount);
  
  return `${formattedNumber} Ks`;
};

export const formatBurmeseNumber = (num: number): string => {
  const burmeseDigits = ['၀', '၁', '၂', '၃', '၄', '၅', '၆', '၇', '၈', '၉'];
  return num
    .toString()
    .replace(/\d/g, (digit) => burmeseDigits[parseInt(digit, 10)]);
};

export const generateVoucherNo = (existingVouchers: Voucher[]): string => {
  const dateStr = new Date().toISOString().split('T')[0].replace(/-/g, '');
  const prefix = `VCH-${dateStr}`;
  
  const todayVouchers = existingVouchers.filter((v) => v.voucherNo.startsWith(prefix));
  const nextNum = todayVouchers.length + 1;
  const sequence = String(nextNum).padStart(3, '0');
  
  return `${prefix}-${sequence}`;
};

export const getMainCategoryDisplay = (
  mainCatNameOrId: string,
  categories: MainCategory[],
  mode: 'bilingual' | 'my' | 'en' = 'bilingual'
) => {
  const found = categories.find(
    (c) => c.nameEn.toLowerCase() === mainCatNameOrId.toLowerCase() || c.id === mainCatNameOrId
  );

  if (!found) {
    return { nameEn: mainCatNameOrId, nameMy: mainCatNameOrId, full: mainCatNameOrId, color: '#6B7280' };
  }

  if (mode === 'my') return { ...found, full: found.nameMy };
  if (mode === 'en') return { ...found, full: found.nameEn };
  return { ...found, full: `${found.nameEn} (${found.nameMy})` };
};

export const getCategoryDisplay = getMainCategoryDisplay;

export const formatMonthYear = (monthStr: string, mode: 'bilingual' | 'my' | 'en' = 'bilingual'): string => {
  if (!monthStr || !monthStr.includes('-')) return monthStr;
  const parts = monthStr.split('-');
  const year = parts[0];
  const monthNum = parseInt(parts[1], 10);
  
  const enMonths = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const myMonths = [
    'ဇန်နဝါရီလ', 'ဖေဖော်ဝါရီလ', 'မတ်လ', 'ဧပြီလ', 'မေလ', 'ဇွန်လ',
    'ဇူလိုင်လ', 'ဩဂုတ်လ', 'စက်တင်ဘာလ', 'အောက်တိုဘာလ', 'နိုဝင်ဘာလ', 'ဒီဇင်ဘာလ'
  ];
  
  const enName = enMonths[monthNum - 1] || monthStr;
  const myName = myMonths[monthNum - 1] || monthStr;
  const myYear = formatBurmeseNumber(parseInt(year, 10));

  if (mode === 'my') return `${myYear} ခုနှစ် ${myName}`;
  if (mode === 'en') return `${enName} ${year}`;
  return `${enName} ${year} (${myYear} ${myName})`;
};

export const exportToCSV = (vouchers: Voucher[], filename = 'Cash_Outflows_Report.csv') => {
  const headers = ['Voucher No', 'Date', 'Time', 'Main Category', 'Subcategory', 'Payee / Description', 'Amount', 'Currency', 'Payment Source', 'Approved By', 'Notes'];
  
  const rows = vouchers.map((v) => [
    `"${v.voucherNo}"`,
    `"${v.date}"`,
    `"${v.time}"`,
    `"${v.mainCategory || v.category || ''}"`,
    `"${v.subCategory || ''}"`,
    `"${(v.payee || '').replace(/"/g, '""')}"`,
    v.amount,
    `"${v.currency}"`,
    `"${v.paymentSource}"`,
    `"${(v.approvedBy || '').replace(/"/g, '""')}"`,
    `"${(v.notes || '').replace(/"/g, '""')}"`,
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
