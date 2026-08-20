import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileSpreadsheet,
  X,
  CheckCircle2,
  AlertTriangle,
  Download,
  RotateCcw,
  Layers,
  ArrowRight,
  Sparkles,
  Package,
  Info,
  Check,
  Trash2,
  Scale
} from 'lucide-react';
import { InventoryItem, CurrencyType, LanguageMode } from '../types';
import { formatCurrency } from '../utils/formatters';
import { parseInventoryCsv, generateSampleInventoryCsv, CsvParseResult } from '../utils/csvImportUtils';

interface InventoryCsvUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingItems: InventoryItem[];
  currency: CurrencyType;
  language: LanguageMode;
  onImportItems: (newItems: InventoryItem[], mode: 'merge' | 'append' | 'replace') => void;
}

export const InventoryCsvUploadModal: React.FC<InventoryCsvUploadModalProps> = ({
  isOpen,
  onClose,
  existingItems,
  currency,
  language,
  onImportItems,
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parseResult, setParseResult] = useState<CsvParseResult | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'append' | 'replace'>('merge');
  const [showErrorDetails, setShowErrorDetails] = useState(false);
  const [previewSearch, setPreviewSearch] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Handle Drag events
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  // Process File Selection
  const processFile = async (file: File) => {
    if (!file) return;
    if (!file.name.endsWith('.csv') && !file.name.endsWith('.txt') && file.type !== 'text/csv') {
      alert(language === 'my' ? 'ကျေးဇူးပြု၍ .csv ဖိုင်ကိုသာ ရွေးချယ်ပေးပါ' : 'Please select a valid .csv file');
      return;
    }

    setSelectedFile(file);
    setIsParsing(true);
    try {
      const text = await file.text();
      const result = await parseInventoryCsv(text, existingItems);
      setParseResult(result);
    } catch (err: any) {
      setParseResult({
        items: [],
        errors: [`Error reading file: ${err?.message || 'Unknown error'}`],
        totalRows: 0,
        validCount: 0,
        newCount: 0,
        updateCount: 0,
      });
    } finally {
      setIsParsing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleDownloadSample = () => {
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + generateSampleInventoryCsv();
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'sample_inventory_items_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleReset = () => {
    setSelectedFile(null);
    setParseResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleConfirmImport = () => {
    if (!parseResult || parseResult.items.length === 0) return;

    if (importMode === 'replace') {
      const confirmed = window.confirm(
        language === 'my'
          ? `သတိပေးချက်: ရှိပြီးသား ပစ္စည်းစာရင်း (${existingItems.length} ခု) အားလုံးကို ဖျက်၍ ယခု CSV ပစ္စည်း (${parseResult.items.length} ခု) ဖြင့် အစားထိုးမှာ သေချာပါသလား?`
          : `Warning: This will replace ALL existing ${existingItems.length} inventory items with ${parseResult.items.length} items from CSV. Are you sure?`
      );
      if (!confirmed) return;
    }

    onImportItems(parseResult.items, importMode);
    onClose();
  };

  // Filter preview items
  const displayItems = (parseResult?.items || []).filter((item) => {
    if (!previewSearch.trim()) return true;
    const q = previewSearch.toLowerCase().trim();
    return (
      item.code?.toLowerCase().includes(q) ||
      item.name?.toLowerCase().includes(q) ||
      item.subCategory?.toLowerCase().includes(q) ||
      item.department?.toLowerCase().includes(q) ||
      item.unit?.toLowerCase().includes(q) ||
      item.baseUnit?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-5xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
              <UploadCloud className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span>{language === 'my' ? 'CSV ဖိုင်မှတစ်ဆင့် ကုန်ပစ္စည်းများ စုပြုံတင်သွင်းခြင်း' : 'Import Inventory Items via CSV Upload'}</span>
                <span className="text-[10px] px-2 py-0.5 bg-emerald-950 text-emerald-300 border border-emerald-700/50 rounded-full font-mono">
                  Batch Import
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {language === 'my'
                  ? 'Excel သို့မဟုတ် CSV ဇယားမှ ကုန်ပစ္စည်းကုတ်၊ အမည်၊ ဈေးနှုန်းနှင့် UOM ယူနစ်များကို အမြန်တင်သွင်းပါ'
                  : 'Bulk upload stock codes, names, pack rates, and UOM portion measurements seamlessly'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadSample}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 transition cursor-pointer"
              title="Download Sample CSV Template"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>{language === 'my' ? 'နမူနာ CSV ရယူရန်' : 'Download Sample CSV'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          
          {/* 1. Drag & Drop File Upload Area */}
          {!selectedFile ? (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 ${
                dragActive
                  ? 'border-emerald-500 bg-emerald-950/30 ring-4 ring-emerald-500/20'
                  : 'border-slate-700 hover:border-slate-600 bg-slate-950/40 hover:bg-slate-950/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv,text/plain"
                onChange={handleFileInputChange}
                className="hidden"
              />

              <div className="p-4 bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20 shadow-inner">
                <FileSpreadsheet className="w-8 h-8" />
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-200">
                  {language === 'my' ? 'CSV ဖိုင်ကို ဤနေရာသို့ ဆွဲထည့်ပါ သို့မဟုတ် ကလစ်နှိပ်၍ ရွေးချယ်ပါ' : 'Drag & drop your CSV file here, or click to browse'}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Supports UTF-8 CSV with Myanmar/English headers (Code, Name, Price, UOM, Department)
                </p>
              </div>

              <div className="flex items-center gap-2 mt-2">
                <span className="px-2 py-0.5 bg-slate-800 text-slate-300 text-[11px] rounded-md font-mono">.csv</span>
                <span className="px-2 py-0.5 bg-slate-800 text-slate-300 text-[11px] rounded-md font-mono">.txt</span>
              </div>
            </div>
          ) : (
            /* Selected File Banner */
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-lg">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    <span>{selectedFile.name}</span>
                    <span className="text-[10px] text-slate-400 font-mono">({(selectedFile.size / 1024).toFixed(1)} KB)</span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {parseResult ? `${parseResult.validCount} valid items parsed from ${parseResult.totalRows} rows` : 'Parsing file...'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                  <span>{language === 'my' ? 'ဖိုင်အသစ်ပြောင်းမည်' : 'Change File'}</span>
                </button>
              </div>
            </div>
          )}

          {/* 2. Loading State */}
          {isParsing && (
            <div className="py-8 text-center space-y-2">
              <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="text-xs text-slate-400">Processing and mapping CSV records...</p>
            </div>
          )}

          {/* 3. Parse Summary & Options */}
          {parseResult && !isParsing && (
            <div className="space-y-4">
              
              {/* Stats KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3">
                  <div className="text-[11px] text-slate-400">Total Rows in CSV</div>
                  <div className="text-xl font-bold font-mono text-white mt-1">{parseResult.totalRows}</div>
                </div>

                <div className="bg-emerald-950/30 border border-emerald-800/40 rounded-xl p-3">
                  <div className="text-[11px] text-emerald-400 font-semibold">Valid Items Ready</div>
                  <div className="text-xl font-bold font-mono text-emerald-300 mt-1">{parseResult.validCount}</div>
                </div>

                <div className="bg-indigo-950/30 border border-indigo-800/40 rounded-xl p-3">
                  <div className="text-[11px] text-indigo-300">New Items (အသစ်)</div>
                  <div className="text-xl font-bold font-mono text-indigo-300 mt-1">{parseResult.newCount}</div>
                </div>

                <div className="bg-amber-950/30 border border-amber-800/40 rounded-xl p-3">
                  <div className="text-[11px] text-amber-300">Existing Items (ရှိပြီး)</div>
                  <div className="text-xl font-bold font-mono text-amber-300 mt-1">{parseResult.updateCount}</div>
                </div>
              </div>

              {/* Warnings / Errors Accordion */}
              {parseResult.errors.length > 0 && (
                <div className="bg-amber-950/30 border border-amber-800/60 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                      <AlertTriangle className="w-4 h-4 text-amber-400" />
                      <span>{parseResult.errors.length} Warning(s) / Skipped Rows</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowErrorDetails(!showErrorDetails)}
                      className="text-xs text-amber-400 underline hover:text-amber-300 cursor-pointer"
                    >
                      {showErrorDetails ? 'Hide details' : 'View skipped rows'}
                    </button>
                  </div>
                  {showErrorDetails && (
                    <ul className="text-xs text-amber-200/80 space-y-1 list-disc pl-5 max-h-32 overflow-y-auto font-mono text-[11px]">
                      {parseResult.errors.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Import Mode Selector */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                <label className="text-xs font-bold text-slate-300 block">
                  {language === 'my' ? 'တင်သွင်းမှု ပုံစံရွေးချယ်ပါ (Import Strategy):' : 'Select Import Strategy:'}
                </label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  
                  {/* Merge & Update */}
                  <label
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                      importMode === 'merge'
                        ? 'bg-emerald-950/40 border-emerald-500/60 ring-1 ring-emerald-500'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'merge'}
                      onChange={() => setImportMode('merge')}
                      className="mt-0.5 text-emerald-500 focus:ring-emerald-500 cursor-pointer"
                    />
                    <div>
                      <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                        <span>Merge & Update</span>
                        <span className="px-1.5 py-0.2 bg-emerald-500/20 text-emerald-300 text-[10px] rounded font-semibold">
                          Recommended
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        {language === 'my'
                          ? 'တူညီသော ကုတ်/အမည်ရှိပါက ဈေးနှုန်းနှင့် UOM အသစ်ပြင်ဆင်မည်၊ မရှိပါက ပစ္စည်းအသစ်ထည့်မည်'
                          : 'Updates matching items with new rates/UOM and appends new items'}
                      </p>
                    </div>
                  </label>

                  {/* Append Only */}
                  <label
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                      importMode === 'append'
                        ? 'bg-emerald-950/40 border-emerald-500/60 ring-1 ring-emerald-500'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'append'}
                      onChange={() => setImportMode('append')}
                      className="mt-0.5 text-emerald-500 focus:ring-emerald-500 cursor-pointer"
                    />
                    <div>
                      <div className="text-xs font-bold text-slate-200">Append Only</div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        {language === 'my'
                          ? 'အသစ်ဖြစ်သော ပစ္စည်းများကိုသာ ထပ်မံထည့်သွင်းမည် (ရှိပြီးသားပစ္စည်းများကို မထိခိုက်စေပါ)'
                          : 'Only adds brand new items, leaving existing ones unchanged'}
                      </p>
                    </div>
                  </label>

                  {/* Replace All */}
                  <label
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                      importMode === 'replace'
                        ? 'bg-rose-950/40 border-rose-500/60 ring-1 ring-rose-500'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'replace'}
                      onChange={() => setImportMode('replace')}
                      className="mt-0.5 text-rose-500 focus:ring-rose-500 cursor-pointer"
                    />
                    <div>
                      <div className="text-xs font-bold text-rose-300">Replace All</div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        {language === 'my'
                          ? 'ရှိပြီးသားစာရင်းအားလုံးကို ဖျက်၍ ယခု CSV ဖြင့် အသစ်အစားထိုးမည်'
                          : 'Clears current catalog and replaces with imported records'}
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* 4. Live Data Preview Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="text-xs font-bold text-slate-300 flex items-center gap-2">
                    <span>Parsed Items Preview ({displayItems.length})</span>
                    <span className="text-[10px] text-slate-500 font-normal">Check and verify data before importing</span>
                  </div>
                  <input
                    type="text"
                    value={previewSearch}
                    onChange={(e) => setPreviewSearch(e.target.value)}
                    placeholder="Filter preview..."
                    className="px-2.5 py-1 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500 w-48"
                  />
                </div>

                <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950">
                  <div className="max-h-64 overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900 text-slate-400 uppercase text-[10px] sticky top-0 border-b border-slate-800">
                        <tr>
                          <th className="py-2 px-3 font-semibold">Status</th>
                          <th className="py-2 px-3 font-semibold">Code</th>
                          <th className="py-2 px-3 font-semibold">Item Name</th>
                          <th className="py-2 px-3 font-semibold">Category / SubCat</th>
                          <th className="py-2 px-3 font-semibold text-right">Pack Rate</th>
                          <th className="py-2 px-3 font-semibold text-center">Pack Size</th>
                          <th className="py-2 px-3 font-semibold text-right">Base Rate</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {displayItems.map((item, idx) => {
                          const isExisting = existingItems.some(
                            (e) =>
                              (item.code && e.code === item.code) ||
                              e.name.toLowerCase() === item.name.toLowerCase()
                          );

                          return (
                            <tr key={idx} className="hover:bg-slate-900/60 transition">
                              <td className="py-2 px-3">
                                {isExisting ? (
                                  <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-300 text-[10px] rounded font-semibold font-mono">
                                    UPDATE
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 text-[10px] rounded font-semibold font-mono">
                                    NEW
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-3 font-mono font-bold text-slate-300">
                                #{item.code}
                              </td>
                              <td className="py-2 px-3 font-medium text-slate-100">
                                <div>{item.name}</div>
                                {item.department && (
                                  <div className="text-[10px] text-slate-400">{item.department}</div>
                                )}
                              </td>
                              <td className="py-2 px-3 text-slate-400 text-[11px]">
                                <div>{item.mainCategory}</div>
                                <div className="text-slate-500">{item.subCategory}</div>
                              </td>
                              <td className="py-2 px-3 text-right font-mono font-semibold text-slate-200">
                                {formatCurrency(item.latestPrice || item.packPrice || item.standardPrice || 0, currency)}
                                <span className="text-[10px] text-slate-400 font-normal"> / {item.packUnit || item.unit}</span>
                              </td>
                              <td className="py-2 px-3 text-center font-mono text-slate-400">
                                {item.packSize && item.packSize > 1 ? (
                                  <span className="px-1.5 py-0.5 bg-slate-800 rounded text-[10px] text-indigo-300 font-semibold">
                                    ×{item.packSize} {item.baseUnit}
                                  </span>
                                ) : (
                                  <span className="text-slate-600">1:1</span>
                                )}
                              </td>
                              <td className="py-2 px-3 text-right font-mono font-bold text-emerald-400">
                                {formatCurrency(item.basePrice || item.latestPrice || 0, currency)}
                                <span className="text-[10px] text-slate-400 font-normal"> / {item.baseUnit || item.unit}</span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            {language === 'my' ? 'ပယ်ဖျက်မည်' : 'Cancel'}
          </button>

          <button
            type="button"
            disabled={!parseResult || parseResult.items.length === 0}
            onClick={handleConfirmImport}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold shadow-lg transition cursor-pointer ${
              !parseResult || parseResult.items.length === 0
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : importMode === 'replace'
                ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/20'
                : 'bg-emerald-500 hover:bg-emerald-600 text-slate-950 shadow-emerald-500/20'
            }`}
          >
            <Check className="w-4 h-4" />
            <span>
              {language === 'my'
                ? `ပစ္စည်း (${parseResult ? parseResult.items.length : 0} မျိုး) တင်သွင်းအတည်ပြုမည်`
                : `Confirm Import (${parseResult ? parseResult.items.length : 0} Items)`}
            </span>
          </button>
        </div>

      </div>
    </div>
  );
};
