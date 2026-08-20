import React, { useState, useEffect, useMemo } from 'react';
import { Building2, Plus, Check, X, Sparkles } from 'lucide-react';
import { InventoryItem, Voucher, LanguageMode } from '../types';
import { getAllDepartments, saveCustomDepartment } from '../utils/departmentUtils';

interface DepartmentSelectProps {
  value: string;
  onChange: (dept: string) => void;
  inventoryItems?: InventoryItem[];
  vouchers?: Voucher[];
  language?: LanguageMode;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
}

export const DepartmentSelect: React.FC<DepartmentSelectProps> = ({
  value,
  onChange,
  inventoryItems = [],
  vouchers = [],
  language = 'en',
  className = '',
  placeholder,
  disabled = false,
}) => {
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newDeptInput, setNewDeptInput] = useState('');
  const [customDeptsVersion, setCustomDeptsVersion] = useState(0);

  // Compute departments dynamically
  const departmentOptions = useMemo(() => {
    return getAllDepartments(inventoryItems, vouchers);
  }, [inventoryItems, vouchers, customDeptsVersion]);

  // Ensure current value is included if non-empty
  const allOptions = useMemo(() => {
    const list = [...departmentOptions];
    if (value && value.trim() && !list.includes(value.trim())) {
      list.push(value.trim());
    }
    return list;
  }, [departmentOptions, value]);

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedVal = e.target.value;
    if (selectedVal === '__ADD_NEW__') {
      setIsAddingNew(true);
      setNewDeptInput('');
    } else {
      onChange(selectedVal);
    }
  };

  const handleSaveNewDepartment = () => {
    const trimmed = newDeptInput.trim();
    if (!trimmed) {
      setIsAddingNew(false);
      return;
    }
    // Save to custom departments
    saveCustomDepartment(trimmed);
    setCustomDeptsVersion((v) => v + 1);
    onChange(trimmed);
    setIsAddingNew(false);
    setNewDeptInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSaveNewDepartment();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsAddingNew(false);
    }
  };

  if (isAddingNew) {
    return (
      <div className={`space-y-1.5 animate-in fade-in duration-150 ${className}`}>
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-indigo-400">
              <Building2 className="w-3.5 h-3.5" />
            </div>
            <input
              type="text"
              autoFocus
              value={newDeptInput}
              onChange={(e) => setNewDeptInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                language === 'my'
                  ? 'လိုင်းအသစ်အမည် ရိုက်ထည့်ပါ (ဥပမာ - မာလာလိုင်း)...'
                  : 'Type new department name (e.g. Mala Line)...'
              }
              className="w-full pl-8 pr-3 py-2 bg-slate-900 border-2 border-indigo-500 rounded-xl text-indigo-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-400 shadow-inner"
            />
          </div>
          <button
            type="button"
            onClick={handleSaveNewDepartment}
            disabled={!newDeptInput.trim()}
            className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1 transition shadow-sm cursor-pointer"
            title="Save and Select New Department"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{language === 'my' ? 'ထည့်မည်' : 'Save'}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsAddingNew(false)}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 rounded-xl text-xs transition cursor-pointer"
            title="Cancel"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        <p className="text-[10px] text-indigo-300/80 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-indigo-400" />
          <span>
            {language === 'my'
              ? 'Enter ခေါက်၍ သိမ်းဆည်းနိုင်ပါသည်။ စာရင်းအားလုံးတွင် ပြန်လည်အသုံးပြုနိုင်မည်။'
              : 'Press Enter to save. It will be permanently available in all dropdowns.'}
          </span>
        </p>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <div className="relative flex-1">
        <select
          value={value || ''}
          onChange={handleSelectChange}
          disabled={disabled}
          className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-indigo-300 font-medium focus:outline-none focus:border-indigo-500 cursor-pointer text-xs disabled:opacity-50"
        >
          <option value="">
            {placeholder || (language === 'my' ? '-- လိုင်းရွေးချယ်ပါ (None / အထွေထွေ) --' : '-- Select Department / Line --')}
          </option>
          {allOptions.map((dept, idx) => (
            <option key={`${dept}-${idx}`} value={dept}>
              {dept}
            </option>
          ))}
          <option value="__ADD_NEW__" className="text-emerald-400 font-bold bg-slate-800">
            ➕ {language === 'my' ? 'လိုင်းအသစ်ထည့်မည် (Add New Department)...' : 'Add New Department...'}
          </option>
        </select>
      </div>

      <button
        type="button"
        onClick={() => {
          setIsAddingNew(true);
          setNewDeptInput('');
        }}
        disabled={disabled}
        className="px-2.5 py-2 bg-indigo-950/80 hover:bg-indigo-900 text-indigo-300 border border-indigo-700/60 rounded-xl text-xs font-semibold flex items-center gap-1 transition cursor-pointer shadow-sm shrink-0"
        title="Add a new custom department / line"
      >
        <Plus className="w-3.5 h-3.5 text-indigo-400" />
        <span className="hidden sm:inline">{language === 'my' ? 'အသစ်' : 'New'}</span>
      </button>
    </div>
  );
};
