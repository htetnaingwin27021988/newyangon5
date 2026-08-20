import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Layers, Tag } from 'lucide-react';
import { MainCategory, LanguageMode } from '../types';

interface CategoryManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: MainCategory[];
  onAddCategory: (category: MainCategory) => void;
  onDeleteCategory: (id: string) => void;
  language: LanguageMode;
}

export const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({
  isOpen,
  onClose,
  categories,
  onAddCategory,
  onDeleteCategory,
  language,
}) => {
  const [nameEn, setNameEn] = useState('');
  const [nameMy, setNameMy] = useState('');
  const [color, setColor] = useState('#3B82F6');
  
  // For adding subcategory
  const [selectedMainId, setSelectedMainId] = useState<string>('');
  const [subNameEn, setSubNameEn] = useState('');
  const [subNameMy, setSubNameMy] = useState('');

  // For inline category delete confirm
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleAddMain = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim()) return;

    const newCat: MainCategory = {
      id: `mc-${Date.now()}`,
      nameEn: nameEn.trim(),
      nameMy: nameMy.trim() || nameEn.trim(),
      color,
      isDefault: false,
      subCategories: [],
    };

    onAddCategory(newCat);
    setNameEn('');
    setNameMy('');
  };

  const handleAddSub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMainId || (!subNameEn.trim() && !subNameMy.trim())) return;

    const targetCat = categories.find((c) => c.id === selectedMainId);
    if (!targetCat) return;

    const updatedCat: MainCategory = {
      ...targetCat,
      subCategories: [
        ...(targetCat.subCategories || []),
        {
          id: `sc-${Date.now()}`,
          nameEn: subNameEn.trim() || subNameMy.trim(),
          nameMy: subNameMy.trim() || subNameEn.trim(),
        },
      ],
    };

    onAddCategory(updatedCat);
    setSubNameEn('');
    setSubNameMy('');
  };

  const handleDeleteSub = (mainCatId: string, subCatId: string) => {
    const targetCat = categories.find((c) => c.id === mainCatId);
    if (!targetCat) return;

    const updatedCat: MainCategory = {
      ...targetCat,
      subCategories: (targetCat.subCategories || []).filter((s) => s.id !== subCatId),
    };

    onAddCategory(updatedCat);
  };

  const executeDeleteMainCategory = (catId: string) => {
    if (selectedMainId === catId) {
      setSelectedMainId('');
    }
    onDeleteCategory(catId);
    setConfirmDeleteId(null);
  };

  return (
    <div 
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto cursor-pointer"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden my-8 cursor-default"
      >
        
        {/* Header */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold text-white">
              Manage Outflow Categories (အမျိုးအစားများ ပြင်ဆင်ရန်)
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white bg-slate-800 rounded-lg transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-5 text-xs sm:text-sm">
          
          {/* Add New Main Category Form */}
          <form onSubmit={handleAddMain} className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
            <h3 className="font-bold text-emerald-400 text-xs flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5" />
              Add Main Category (အဓိက အမျိုးအစားအသစ် ထည့်ရန်)
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="English Name (e.g. Utility)"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                required
                className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-slate-200 focus:outline-none focus:border-emerald-500 text-xs"
              />
              <input
                type="text"
                placeholder="Myanmar Name (အသုံးစရိတ်)"
                value={nameMy}
                onChange={(e) => setNameMy(e.target.value)}
                className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-slate-200 focus:outline-none focus:border-emerald-500 text-xs"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-slate-400 text-xs">Color Badge:</span>
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-7 h-7 rounded border-none bg-transparent cursor-pointer"
                />
              </div>

              <button
                type="submit"
                className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs px-3.5 py-1.5 rounded-lg flex items-center gap-1 transition cursor-pointer"
              >
                Add Main Category
              </button>
            </div>
          </form>

          {/* Add Subcategory Form */}
          <form onSubmit={handleAddSub} className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
            <h3 className="font-bold text-amber-400 text-xs flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" />
              Add Subcategory under Main Category (အမျိုးအစားခွဲ ထည့်ရန်)
            </h3>
            
            <select
              value={selectedMainId}
              onChange={(e) => setSelectedMainId(e.target.value)}
              className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-slate-200 text-xs focus:outline-none focus:border-amber-500 cursor-pointer"
            >
              <option value="">-- Select Target Main Category --</option>
              {categories.map((c, idx) => (
                <option key={`${c.id}-${idx}`} value={c.id}>
                  {c.nameEn} ({c.nameMy})
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Myanmar Subcategory (e.g. အမှိုက်ပစ်)"
                value={subNameMy}
                onChange={(e) => setSubNameMy(e.target.value)}
                className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-slate-200 focus:outline-none focus:border-amber-500 text-xs"
              />
              <input
                type="text"
                placeholder="English Subcategory (e.g. Waste)"
                value={subNameEn}
                onChange={(e) => setSubNameEn(e.target.value)}
                className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-slate-200 focus:outline-none focus:border-amber-500 text-xs"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!selectedMainId}
                className="bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-slate-950 font-bold text-xs px-3.5 py-1.5 rounded-lg flex items-center gap-1 transition cursor-pointer"
              >
                Add Subcategory
              </button>
            </div>
          </form>

          {/* List Existing Categories Hierarchy */}
          <div className="space-y-2">
            <h3 className="font-semibold text-slate-400 text-xs uppercase tracking-wider">
              Category Hierarchy ({categories.length} Main Categories)
            </h3>
            <div className="max-h-64 overflow-y-auto space-y-2.5 pr-1">
              {categories.map((c, idx) => (
                <div
                  key={`${c.id}-${idx}`}
                  className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: c.color }}
                      />
                      <span className="font-bold text-slate-100 text-xs">
                        {c.nameEn} ({c.nameMy})
                      </span>
                    </div>

                    {confirmDeleteId === c.id ? (
                      <div className="flex items-center gap-1.5 animate-fadeIn">
                        <span className="text-[10px] text-red-400 font-semibold">Delete?</span>
                        <button
                          type="button"
                          onClick={() => executeDeleteMainCategory(c.id)}
                          className="px-2 py-0.5 bg-red-600 hover:bg-red-500 text-white font-bold text-[10px] rounded transition cursor-pointer shadow"
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] rounded transition cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(c.id)}
                        className="p-1 text-slate-500 hover:text-red-400 hover:bg-slate-900 rounded transition cursor-pointer flex items-center gap-1 text-[11px]"
                        title="Delete main category"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Subcategories Pills */}
                  <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-900">
                    {(!c.subCategories || c.subCategories.length === 0) ? (
                      <span className="text-[11px] text-slate-600 italic">No subcategories defined</span>
                    ) : (
                      c.subCategories.map((sub, sIdx) => (
                        <span
                          key={`${sub.id}-${sIdx}`}
                          className="px-2 py-0.5 bg-slate-900 border border-slate-800 text-slate-300 rounded text-[11px] flex items-center gap-1 group/sub"
                        >
                          <Tag className="w-2.5 h-2.5 text-amber-400" />
                          <span>{sub.nameMy} {sub.nameEn ? `(${sub.nameEn})` : ''}</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteSub(c.id, sub.id)}
                            className="ml-1 text-slate-500 hover:text-red-400 cursor-pointer font-bold text-xs"
                            title="Remove subcategory"
                          >
                            ×
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Modal Footer with Close Button */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-400">
            {language === 'my' ? 'ပြင်ဆင်မှုများ စနစ်ထဲတွင် အလိုအလျောက် သိမ်းဆည်းပါသည်။' : 'Changes save automatically.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs transition cursor-pointer flex items-center gap-1.5 shadow"
          >
            <X className="w-4 h-4" />
            <span>{language === 'my' ? 'ပိတ်မည် / Close' : 'Done / Close'}</span>
          </button>
        </div>

      </div>
    </div>
  );
};
