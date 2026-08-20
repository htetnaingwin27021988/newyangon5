import React, { useState, useMemo, useEffect } from 'react';
import {
  Calculator,
  Plus,
  Trash2,
  Save,
  RotateCcw,
  Download,
  Printer,
  Search,
  Tag,
  DollarSign,
  TrendingUp,
  Percent,
  Package,
  Layers,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Link as LinkIcon,
  Unlink,
  RefreshCw,
  Sliders,
  ChefHat,
  Filter,
  X,
  ExternalLink,
  Sparkles,
  ArrowRight,
  Boxes,
  PieChart as PieIcon,
  Check,
  Scale
} from 'lucide-react';
import { MenuItemRecipe, RecipeIngredient, InventoryItem, CurrencyType, LanguageMode } from '../types';
import { formatCurrency } from '../utils/formatters';
import { INITIAL_SAMPLE_RECIPES } from '../data/sampleRecipes';
import {
  calculateBasePrice,
  resolveMeasurementCalculation,
  getRelatedUnitSuggestions,
  normalizeUnitName,
} from '../utils/uomUtils';
import { getAllDepartments } from '../utils/departmentUtils';

const STORAGE_RECIPES_KEY = 'cash_tracker_menu_recipes_v2';

interface FoodMenuPriceCalculatorProps {
  inventoryItems: InventoryItem[];
  currency: CurrencyType;
  language: LanguageMode;
}

export const FoodMenuPriceCalculator: React.FC<FoodMenuPriceCalculatorProps> = ({
  inventoryItems,
  currency,
  language,
}) => {
  // 1. Saved Recipes List State
  const [recipes, setRecipes] = useState<MenuItemRecipe[]>(() => {
    const saved = localStorage.getItem(STORAGE_RECIPES_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error('Failed to parse saved recipes', e);
      }
    }
    return INITIAL_SAMPLE_RECIPES;
  });

  // 2. Active Selected Recipe for Editing / Calculating
  const [activeRecipeId, setActiveRecipeId] = useState<string>(() => {
    return recipes[0]?.id || 'new-recipe';
  });

  // Filter & Search state for Recipes list
  const [recipeSearch, setRecipeSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('ALL');

  // Currently editing recipe form draft
  const activeRecipe = useMemo(() => {
    return recipes.find((r) => r.id === activeRecipeId) || recipes[0] || INITIAL_SAMPLE_RECIPES[0];
  }, [recipes, activeRecipeId]);

  const [draftRecipe, setDraftRecipe] = useState<MenuItemRecipe>(activeRecipe);

  // Sync draft when active recipe changes
  useEffect(() => {
    if (activeRecipe) {
      setDraftRecipe(activeRecipe);
    }
  }, [activeRecipeId]);

  // Persist recipes to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_RECIPES_KEY, JSON.stringify(recipes));
  }, [recipes]);

  // Pricing Mode: 'manual', 'target_food_cost', 'target_margin'
  const [pricingMode, setPricingMode] = useState<'manual' | 'target_food_cost' | 'target_margin'>('manual');
  const [targetFoodCostInput, setTargetFoodCostInput] = useState<number>(30); // 30% default
  const [targetMarginInput, setTargetMarginInput] = useState<number>(70); // 70% default

  // COGS Inventory Browser Modal State
  const [isInvPickerOpen, setIsInvPickerOpen] = useState(false);
  const [invSearchQuery, setInvSearchQuery] = useState('');
  const [invCategoryFilter, setInvCategoryFilter] = useState('COGS_ONLY');
  const [invDeptFilter, setInvDeptFilter] = useState('ALL');
  const [targetIngIdToLink, setTargetIngIdToLink] = useState<string | null>(null);

  // Quick picker bar state
  const [quickInvId, setQuickInvId] = useState<string>('');
  const [quickQty, setQuickQty] = useState<number>(1);
  const [quickUnit, setQuickUnit] = useState<string>('ခု');

  // Notification Toast State
  const [toastMessage, setToastMessage] = useState<{ title: string; desc: string; type: 'success' | 'info' | 'warn' } | null>(null);

  const showToast = (title: string, desc: string, type: 'success' | 'info' | 'warn' = 'success') => {
    setToastMessage({ title, desc, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Extract all COGS inventory items
  const cogsInventoryItems = useMemo(() => {
    return inventoryItems.filter(
      (item) =>
        item.mainCategory?.includes('COGS') ||
        item.mainCategory?.includes('Cost of Goods Sold') ||
        item.subCategory?.includes('ကုန်စိမ်း') ||
        item.subCategory?.includes('ကုန်ခြောက်') ||
        item.subCategory?.includes('ပါဆယ်ဘူး') ||
        item.subCategory?.includes('အအေး')
    );
  }, [inventoryItems]);

  // Extract all distinct inventory subcategories & departments
  const invSubCategories = useMemo(() => {
    const set = new Set<string>();
    inventoryItems.forEach((i) => {
      if (i.subCategory) set.add(i.subCategory);
    });
    return Array.from(set);
  }, [inventoryItems]);

  const invDepartments = useMemo(() => {
    return getAllDepartments(inventoryItems);
  }, [inventoryItems]);

  // Filtered inventory list for the Browser Drawer
  const filteredCatalogItems = useMemo(() => {
    return inventoryItems.filter((item) => {
      // Category filter
      if (invCategoryFilter === 'COGS_ONLY') {
        const isCogs =
          item.mainCategory?.includes('COGS') ||
          item.mainCategory?.includes('Cost of Goods Sold') ||
          item.subCategory?.includes('ကုန်စိမ်း') ||
          item.subCategory?.includes('ကုန်ခြောက်') ||
          item.subCategory?.includes('ပါဆယ်ဘူး') ||
          item.subCategory?.includes('အအေး');
        if (!isCogs) return false;
      } else if (invCategoryFilter !== 'ALL' && item.subCategory !== invCategoryFilter) {
        return false;
      }

      // Department filter
      if (invDeptFilter !== 'ALL' && item.department !== invDeptFilter) {
        return false;
      }

      // Search query
      if (invSearchQuery.trim()) {
        const q = invSearchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.code.toLowerCase().includes(q) ||
          (item.subCategory && item.subCategory.toLowerCase().includes(q)) ||
          (item.department && item.department.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [inventoryItems, invCategoryFilter, invDeptFilter, invSearchQuery]);

  // Calculation Engine
  const baseIngredientsCost = useMemo(() => {
    return draftRecipe.ingredients.reduce((sum, ing) => sum + ing.totalCost, 0);
  }, [draftRecipe.ingredients]);

  const wastageAmount = useMemo(() => {
    const pct = draftRecipe.wastagePercent || 0;
    return (baseIngredientsCost * pct) / 100;
  }, [baseIngredientsCost, draftRecipe.wastagePercent]);

  const totalPackagingCost = useMemo(() => {
    return draftRecipe.packagingCostPerPortion || 0;
  }, [draftRecipe.packagingCostPerPortion]);

  const totalLaborCost = useMemo(() => {
    return draftRecipe.laborCostPerPortion || 0;
  }, [draftRecipe.laborCostPerPortion]);

  // Total COGS per portion
  const totalCogsPerPortion = useMemo(() => {
    const servings = draftRecipe.servingSize > 0 ? draftRecipe.servingSize : 1;
    const totalBatchCost = baseIngredientsCost + wastageAmount + totalPackagingCost + totalLaborCost;
    return Math.round(totalBatchCost / servings);
  }, [baseIngredientsCost, wastageAmount, totalPackagingCost, totalLaborCost, draftRecipe.servingSize]);

  // Pricing calculations
  const suggestedPriceByFoodCost = useMemo(() => {
    if (targetFoodCostInput <= 0) return 0;
    return Math.round(totalCogsPerPortion / (targetFoodCostInput / 100));
  }, [totalCogsPerPortion, targetFoodCostInput]);

  const suggestedPriceByMargin = useMemo(() => {
    if (targetMarginInput >= 100) return 0;
    const denominator = (100 - targetMarginInput) / 100;
    return Math.round(totalCogsPerPortion / denominator);
  }, [totalCogsPerPortion, targetMarginInput]);

  const effectiveSellingPrice = useMemo(() => {
    if (pricingMode === 'target_food_cost') return suggestedPriceByFoodCost;
    if (pricingMode === 'target_margin') return suggestedPriceByMargin;
    return draftRecipe.sellingPrice || 0;
  }, [pricingMode, suggestedPriceByFoodCost, suggestedPriceByMargin, draftRecipe.sellingPrice]);

  const grossProfitMarginAmount = useMemo(() => {
    return effectiveSellingPrice - totalCogsPerPortion;
  }, [effectiveSellingPrice, totalCogsPerPortion]);

  const grossProfitMarginPercent = useMemo(() => {
    if (effectiveSellingPrice <= 0) return 0;
    return Math.round(((grossProfitMarginAmount / effectiveSellingPrice) * 100) * 10) / 10;
  }, [grossProfitMarginAmount, effectiveSellingPrice]);

  const actualFoodCostPercent = useMemo(() => {
    if (effectiveSellingPrice <= 0) return 0;
    return Math.round(((totalCogsPerPortion / effectiveSellingPrice) * 100) * 10) / 10;
  }, [totalCogsPerPortion, effectiveSellingPrice]);

  const markupMultiplier = useMemo(() => {
    if (totalCogsPerPortion <= 0) return 0;
    return Math.round((effectiveSellingPrice / totalCogsPerPortion) * 100) / 100;
  }, [effectiveSellingPrice, totalCogsPerPortion]);

  // Monthly Projections
  const dailyOrders = draftRecipe.dailyEstimatedSales || 30;
  const monthlyOrders = dailyOrders * 30;
  const monthlyRevenue = effectiveSellingPrice * monthlyOrders;
  const monthlyCogs = totalCogsPerPortion * monthlyOrders;
  const monthlyGrossProfit = grossProfitMarginAmount * monthlyOrders;

  // Department / Category Breakdown of Ingredients in current recipe
  const cogsBreakdownStats = useMemo(() => {
    let rawProduce = 0;
    let drySeasoning = 0;
    let packaging = 0;
    let beverage = 0;
    let other = 0;

    draftRecipe.ingredients.forEach((ing) => {
      const sub = (ing.subCategory || '').toLowerCase();
      const cat = ing.category;
      if (cat === 'packaging' || sub.includes('ပါဆယ်')) {
        packaging += ing.totalCost;
      } else if (cat === 'beverage' || sub.includes('အအေး')) {
        beverage += ing.totalCost;
      } else if (cat === 'seasoning' || sub.includes('ကုန်ခြောက်')) {
        drySeasoning += ing.totalCost;
      } else if (cat === 'raw_material' || sub.includes('ကုန်စိမ်း')) {
        rawProduce += ing.totalCost;
      } else {
        other += ing.totalCost;
      }
    });

    const total = baseIngredientsCost || 1;
    return {
      rawProduce,
      drySeasoning,
      packaging,
      beverage,
      other,
      rawProducePct: Math.round((rawProduce / total) * 100),
      drySeasoningPct: Math.round((drySeasoning / total) * 100),
      packagingPct: Math.round((packaging / total) * 100),
      beveragePct: Math.round((beverage / total) * 100),
      otherPct: Math.round((other / total) * 100),
    };
  }, [draftRecipe.ingredients, baseIngredientsCost]);

  // Count of linked items & price differences
  const linkedItemsInfo = useMemo(() => {
    let linkedCount = 0;
    let priceDiffCount = 0;

    draftRecipe.ingredients.forEach((ing) => {
      if (ing.itemId || ing.isLinkedToInventory) {
        linkedCount++;
        const currentInv = inventoryItems.find((i) => i.id === ing.itemId || i.code === ing.itemCode);
        if (currentInv) {
          const latestRate = currentInv.latestPrice || currentInv.standardPrice || 0;
          if (latestRate > 0 && Math.abs(latestRate - ing.unitCost) > 1) {
            priceDiffCount++;
          }
        }
      }
    });

    return { linkedCount, totalCount: draftRecipe.ingredients.length, priceDiffCount };
  }, [draftRecipe.ingredients, inventoryItems]);

  // Handlers for Inventory Linking with UOM Conversion
  const handleLinkItemFromCatalog = (item: InventoryItem, preferBaseUnit: boolean = true) => {
    const packRate = item.latestPrice && item.latestPrice > 0 ? item.latestPrice : item.standardPrice || 0;
    const packSize = item.packSize && item.packSize > 0 ? item.packSize : 1;
    const packUnit = item.packUnit || item.unit || 'ခု';
    const baseUnit = item.baseUnit || packUnit;
    const basePrice = item.basePrice && item.basePrice > 0 ? item.basePrice : calculateBasePrice(packRate, packSize);

    // Determine unit and unit cost based on preference
    const useBase = preferBaseUnit && baseUnit && packSize > 1;
    const chosenUnit = useBase ? baseUnit : packUnit;
    const chosenUnitCost = useBase ? basePrice : packRate;

    if (targetIngIdToLink) {
      // User requested to link an existing row
      setDraftRecipe((prev) => {
        const updated = prev.ingredients.map((ing) => {
          if (ing.id === targetIngIdToLink) {
            return {
              ...ing,
              itemId: item.id,
              itemCode: item.code,
              inventoryName: item.name,
              subCategory: item.subCategory,
              department: item.department,
              isLinkedToInventory: true,
              inventoryLatestPrice: packRate,
              inventoryStandardPrice: item.standardPrice,
              inventoryUnit: item.unit,
              packUnit: packUnit,
              packPrice: packRate,
              packSize: packSize,
              baseUnit: baseUnit,
              basePrice: basePrice,
              uomDetail: item.uomDetail,
              unit: chosenUnit,
              unitCost: chosenUnitCost,
              totalCost: Math.round(ing.quantity * chosenUnitCost),
            };
          }
          return ing;
        });
        return { ...prev, ingredients: updated };
      });
      setTargetIngIdToLink(null);
      setIsInvPickerOpen(false);
      showToast('Linked Ingredient', `Linked to #${item.code} (${item.name}) @ ${chosenUnitCost.toLocaleString()} Ks/${chosenUnit}`);
      return;
    }

    // Otherwise, add as a new ingredient to recipe
    const newIng: RecipeIngredient = {
      id: `ing-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      itemId: item.id,
      itemCode: item.code,
      name: `${item.name}`,
      inventoryName: item.name,
      quantity: 1,
      unit: chosenUnit,
      unitCost: chosenUnitCost,
      totalCost: chosenUnitCost,
      category: item.subCategory?.includes('ပါဆယ်')
        ? 'packaging'
        : item.subCategory?.includes('အအေး')
        ? 'beverage'
        : item.subCategory?.includes('ကုန်ခြောက်')
        ? 'seasoning'
        : 'raw_material',
      subCategory: item.subCategory,
      department: item.department,
      isLinkedToInventory: true,
      inventoryLatestPrice: packRate,
      inventoryStandardPrice: item.standardPrice,
      inventoryUnit: item.unit,
      packUnit: packUnit,
      packPrice: packRate,
      packSize: packSize,
      baseUnit: baseUnit,
      basePrice: basePrice,
      uomDetail: item.uomDetail,
    };

    setDraftRecipe((prev) => ({
      ...prev,
      ingredients: [...prev.ingredients, newIng],
    }));

    setIsInvPickerOpen(false);
    showToast('Ingredient Added', `Added #${item.code} (${item.name}) @ ${chosenUnitCost.toLocaleString()} Ks/${chosenUnit}`);
  };

  // Toggle between Pack Unit and Base Unit for a linked ingredient
  const handleToggleUomUnit = (ingId: string) => {
    setDraftRecipe((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((ing) => {
        if (ing.id !== ingId || !ing.packUnit || !ing.baseUnit || ing.packUnit === ing.baseUnit) {
          return ing;
        }

        const isCurrentlyBase = ing.unit === ing.baseUnit;
        const newUnit = isCurrentlyBase ? ing.packUnit : ing.baseUnit;
        const newUnitCost = isCurrentlyBase 
          ? (ing.packPrice || (ing.basePrice ? ing.basePrice * (ing.packSize || 1) : ing.unitCost))
          : (ing.basePrice || (ing.packPrice && ing.packSize ? ing.packPrice / ing.packSize : ing.unitCost));

        return {
          ...ing,
          unit: newUnit,
          unitCost: Math.round(newUnitCost * 100) / 100,
          totalCost: Math.round(ing.quantity * newUnitCost),
        };
      }),
    }));
  };

  const handleUnlinkIngredient = (id: string) => {
    setDraftRecipe((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((ing) => {
        if (ing.id === id) {
          return {
            ...ing,
            itemId: undefined,
            itemCode: undefined,
            inventoryName: undefined,
            isLinkedToInventory: false,
          };
        }
        return ing;
      }),
    }));
    showToast('Unlinked', 'Ingredient is now set to custom unit rate.', 'info');
  };

  // Sync a single ingredient's price to latest inventory rate
  const handleSyncSingleIngredientPrice = (ing: RecipeIngredient) => {
    const inv = inventoryItems.find((i) => i.id === ing.itemId || i.code === ing.itemCode);
    if (!inv) return;
    const latestRate = inv.latestPrice && inv.latestPrice > 0 ? inv.latestPrice : inv.standardPrice || 0;

    setDraftRecipe((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((item) => {
        if (item.id === ing.id) {
          return {
            ...item,
            unitCost: latestRate,
            totalCost: Math.round(item.quantity * latestRate),
            inventoryLatestPrice: latestRate,
          };
        }
        return item;
      }),
    }));

    showToast('Rate Synchronized', `Updated unit cost to latest inventory rate: ${latestRate.toLocaleString()} Ks`);
  };

  // Sync ALL linked ingredients in active recipe to latest inventory purchase prices
  const handleSyncAllLinkedPrices = () => {
    let updatedCount = 0;

    setDraftRecipe((prev) => {
      const updated = prev.ingredients.map((ing) => {
        if (ing.itemId || ing.isLinkedToInventory) {
          const inv = inventoryItems.find((i) => i.id === ing.itemId || i.code === ing.itemCode);
          if (inv) {
            const latestRate = inv.latestPrice && inv.latestPrice > 0 ? inv.latestPrice : inv.standardPrice || 0;
            if (latestRate > 0) {
              updatedCount++;
              return {
                ...ing,
                unitCost: latestRate,
                totalCost: Math.round(ing.quantity * latestRate),
                inventoryLatestPrice: latestRate,
              };
            }
          }
        }
        return ing;
      });
      return { ...prev, ingredients: updated };
    });

    showToast(
      'All Ingredients Synchronized',
      `Refreshed ${updatedCount} linked ingredients with current stock purchase rates from vouchers.`,
      'success'
    );
  };

  const handleAddCustomIngredient = () => {
    const newIng: RecipeIngredient = {
      id: `ing-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: 'Custom Ingredient (ကုန်ကြမ်းအသစ်)',
      quantity: 1,
      unit: 'ခု',
      unitCost: 1000,
      totalCost: 1000,
      category: 'raw_material',
      isLinkedToInventory: false,
    };

    setDraftRecipe((prev) => ({
      ...prev,
      ingredients: [...prev.ingredients, newIng],
    }));
  };

  const handleUpdateIngredient = (id: string, field: keyof RecipeIngredient, value: any) => {
    setDraftRecipe((prev) => {
      const updated = prev.ingredients.map((ing) => {
        if (ing.id === id) {
          let updatedIng: RecipeIngredient = { ...ing, [field]: value };

          // Fetch related master inventory metadata for UOM conversions
          const matchedInv = inventoryItems.find((i) => i.id === ing.itemId || i.code === ing.itemCode);
          const packRate = ing.packPrice || (matchedInv ? (matchedInv.latestPrice && matchedInv.latestPrice > 0 ? matchedInv.latestPrice : matchedInv.standardPrice) : undefined);
          const packSize = ing.packSize || matchedInv?.packSize || 1;
          const packUnit = ing.packUnit || matchedInv?.packUnit || matchedInv?.unit || ing.unit;
          const baseUnit = ing.baseUnit || matchedInv?.baseUnit || packUnit || 'ခု';
          const basePrice = ing.basePrice || matchedInv?.basePrice || (packRate ? calculateBasePrice(packRate, packSize) : ing.unitCost);

          if (field === 'unit') {
            const rawUnit = String(value || '').trim();
            const conversion = resolveMeasurementCalculation(
              ing.quantity,
              rawUnit,
              basePrice,
              baseUnit,
              packRate,
              packUnit,
              packSize
            );

            updatedIng = {
              ...updatedIng,
              unit: rawUnit,
              unitCost: conversion.unitCost,
              totalCost: conversion.totalCost,
              uomDetail: conversion.explanation,
              conversionRatio: conversion.conversionRatio,
              baseUnit: baseUnit,
              basePrice: basePrice,
              packUnit: packUnit,
              packPrice: packRate,
              packSize: packSize,
            };
          } else if (field === 'quantity') {
            const newQty = typeof value === 'number' ? value : (value === '' ? 0 : Number(value) || 0);
            
            // Check if there is an active UOM conversion for this ingredient's unit
            const conversion = resolveMeasurementCalculation(
              newQty,
              ing.unit,
              basePrice,
              baseUnit,
              packRate,
              packUnit,
              packSize
            );

            updatedIng = {
              ...updatedIng,
              quantity: newQty,
              unitCost: conversion.isConverted ? conversion.unitCost : updatedIng.unitCost,
              totalCost: conversion.isConverted ? conversion.totalCost : Math.round(newQty * updatedIng.unitCost),
            };
          } else if (field === 'unitCost') {
            const newCost = typeof value === 'number' ? value : (value === '' ? 0 : Number(value) || 0);
            updatedIng = {
              ...updatedIng,
              unitCost: newCost,
              totalCost: Math.round(ing.quantity * newCost),
            };
          }

          return updatedIng;
        }
        return ing;
      });
      return { ...prev, ingredients: updated };
    });
  };

  // Quick helper to select a suggested unit and immediately auto-calculate
  const handleSelectQuickUnit = (ingId: string, targetUnit: string) => {
    handleUpdateIngredient(ingId, 'unit', targetUnit);
  };

  const handleDeleteIngredient = (id: string) => {
    setDraftRecipe((prev) => ({
      ...prev,
      ingredients: prev.ingredients.filter((i) => i.id !== id),
    }));
  };

  // Recipe Lifecycle Handlers
  const handleSaveRecipe = () => {
    const finalized: MenuItemRecipe = {
      ...draftRecipe,
      cogsPerPortion: totalCogsPerPortion,
      sellingPrice: effectiveSellingPrice,
      targetFoodCostPercent: actualFoodCostPercent,
      targetGrossMarginPercent: grossProfitMarginPercent,
      updatedAt: new Date().toISOString(),
    };

    setRecipes((prev) => {
      const idx = prev.findIndex((r) => r.id === finalized.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = finalized;
        return updated;
      }
      return [finalized, ...prev];
    });

    showToast('Saved Successfully', `Recipe "${finalized.name}" and inventory links saved.`);
  };

  const handleCreateNewRecipe = () => {
    const newId = `recipe-${Date.now()}`;
    const newRec: MenuItemRecipe = {
      id: newId,
      code: `M-${recipes.length + 101}`,
      name: 'New Menu Item (မီနူး အသစ်)',
      nameMy: 'ဟင်းပွဲ အသစ်',
      category: 'Main Dish (အဓိကဟင်းလျာ)',
      servingSize: 1,
      wastagePercent: 5,
      ingredients: [
        {
          id: `ing-${Date.now()}-1`,
          itemId: 'inv-1098',
          itemCode: '1098',
          name: 'ကြက်သား (Chicken Meat)',
          inventoryName: 'ကြက်သား',
          quantity: 0.1,
          unit: 'ဿာ',
          unitCost: 34000,
          totalCost: 3400,
          category: 'raw_material',
          subCategory: 'ကုန်စိမ်း',
          department: 'မီးဖိုချောင်လိုင်း',
          isLinkedToInventory: true,
          inventoryLatestPrice: 34000,
        },
        {
          id: `ing-${Date.now()}-2`,
          itemId: 'inv-1094',
          itemCode: '1094',
          name: 'ကြက်သွန်ဖြူကြီး (Garlic)',
          inventoryName: 'ကြက်သွန်ဖြူကြီး',
          quantity: 0.02,
          unit: 'ဿာ',
          unitCost: 13000,
          totalCost: 260,
          category: 'seasoning',
          subCategory: 'ကုန်စိမ်း',
          department: 'မီးဖိုချောင်လိုင်း',
          isLinkedToInventory: true,
          inventoryLatestPrice: 13000,
        },
        {
          id: `ing-${Date.now()}-3`,
          itemId: 'inv-1005',
          itemCode: '1005',
          name: '12 * 20 / ပါဆယ်ဘူး (Meal Box)',
          inventoryName: '12 * 20',
          quantity: 1,
          unit: 'ခု',
          unitCost: 350,
          totalCost: 350,
          category: 'packaging',
          subCategory: 'ပါဆယ်ဘူး',
          department: 'မီးဖိုချောင်လိုင်း',
          isLinkedToInventory: true,
          inventoryLatestPrice: 9800,
        },
      ],
      cogsPerPortion: 4211,
      sellingPrice: 6500,
      targetFoodCostPercent: 30,
      targetGrossMarginPercent: 70,
      dailyEstimatedSales: 35,
      notes: 'New menu item linked to inventory COGS master items.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setRecipes((prev) => [newRec, ...prev]);
    setActiveRecipeId(newId);
    setDraftRecipe(newRec);
    showToast('New Recipe Created', 'Added new recipe template with linked ingredients.');
  };

  const handleDuplicateRecipe = (recipeToDup: MenuItemRecipe) => {
    const newId = `recipe-${Date.now()}`;
    const duplicated: MenuItemRecipe = {
      ...recipeToDup,
      id: newId,
      code: `${recipeToDup.code || 'M'}-Copy`,
      name: `${recipeToDup.name} (Copy)`,
      nameMy: `${recipeToDup.nameMy || recipeToDup.name} (မိတ္တူ)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setRecipes((prev) => [duplicated, ...prev]);
    setActiveRecipeId(newId);
    setDraftRecipe(duplicated);
  };

  // Delete Recipe Confirmation Modal State
  const [recipeToDelete, setRecipeToDelete] = useState<MenuItemRecipe | null>(null);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);

  // Helper to create empty blank recipe template
  const createBlankRecipeTemplate = (): MenuItemRecipe => ({
    id: `recipe-${Date.now()}`,
    code: `M-101`,
    name: 'New Menu Item (ဟင်းပွဲ အသစ်)',
    nameMy: 'ဟင်းပွဲ အသစ်',
    category: 'Main Dish (အဓိကဟင်းလျာ)',
    servingSize: 1,
    wastagePercent: 5,
    ingredients: [],
    cogsPerPortion: 0,
    sellingPrice: 0,
    targetFoodCostPercent: 30,
    targetGrossMarginPercent: 70,
    dailyEstimatedSales: 20,
    notes: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const confirmDeleteRecipe = (recipe: MenuItemRecipe) => {
    setRecipeToDelete(recipe);
  };

  const handleExecuteDelete = () => {
    if (!recipeToDelete) return;

    const remaining = recipes.filter((r) => r.id !== recipeToDelete.id);
    const deletedName = recipeToDelete.name;

    if (remaining.length === 0) {
      const blank = createBlankRecipeTemplate();
      setRecipes([blank]);
      setActiveRecipeId(blank.id);
      setDraftRecipe(blank);
    } else {
      setRecipes(remaining);
      // If deleted recipe was the active one, switch to the first remaining recipe
      if (activeRecipeId === recipeToDelete.id) {
        setActiveRecipeId(remaining[0].id);
        setDraftRecipe(remaining[0]);
      }
    }

    setRecipeToDelete(null);
    showToast('Dish Deleted', `Removed "${deletedName}" from menu recipes list.`, 'info');
  };

  const handleExecuteReset = () => {
    setRecipes(INITIAL_SAMPLE_RECIPES);
    setActiveRecipeId(INITIAL_SAMPLE_RECIPES[0].id);
    setDraftRecipe(INITIAL_SAMPLE_RECIPES[0]);
    localStorage.removeItem(STORAGE_RECIPES_KEY);
    setIsResetConfirmOpen(false);
    showToast('Reset Complete', 'Restored default menu dishes and inventory links.', 'success');
  };

  const handleExportMenuCSV = () => {
    const rows = recipes.map((r) => {
      const cogs = r.cogsPerPortion;
      const price = r.sellingPrice;
      const profit = price - cogs;
      const marginPct = price > 0 ? ((profit / price) * 100).toFixed(1) : 0;
      const foodCostPct = price > 0 ? ((cogs / price) * 100).toFixed(1) : 0;
      const linkedCount = r.ingredients.filter((i) => i.isLinkedToInventory || i.itemId).length;

      return {
        Code: r.code || '',
        Menu_Name: r.name,
        Category: r.category,
        COGS_Cost: cogs,
        Selling_Price: price,
        Gross_Profit_Margin: profit,
        Gross_Margin_Pct: `${marginPct}%`,
        Food_Cost_Pct: `${foodCostPct}%`,
        Daily_Sales_Qty: r.dailyEstimatedSales || 0,
        Monthly_Revenue: price * (r.dailyEstimatedSales || 0) * 30,
        Monthly_Gross_Profit: profit * (r.dailyEstimatedSales || 0) * 30,
        Ingredients_Count: r.ingredients.length,
        Linked_Inventory_Items: `${linkedCount} / ${r.ingredients.length}`,
      };
    });

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [
        Object.keys(rows[0]).join(','),
        ...rows.map((row) => Object.values(row).map((v) => `"${v}"`).join(',')),
      ].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Menu_Pricing_and_COGS_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    try {
      window.focus();
      window.print();
    } catch (err) {
      console.error('Print error:', err);
    }
  };

  // Recipe Categories for filtering
  const allCategories = useMemo(() => {
    const set = new Set<string>();
    recipes.forEach((r) => set.add(r.category));
    return Array.from(set);
  }, [recipes]);

  const filteredRecipes = useMemo(() => {
    return recipes.filter((r) => {
      if (selectedCategoryFilter !== 'ALL' && r.category !== selectedCategoryFilter) {
        return false;
      }
      if (recipeSearch.trim()) {
        const q = recipeSearch.toLowerCase();
        return (
          r.name.toLowerCase().includes(q) ||
          (r.nameMy && r.nameMy.toLowerCase().includes(q)) ||
          (r.code && r.code.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [recipes, selectedCategoryFilter, recipeSearch]);

  // Margin Health Assessment
  const marginHealth = useMemo(() => {
    if (actualFoodCostPercent <= 0) return { status: 'none', label: 'No Price Set', color: 'slate' };
    if (actualFoodCostPercent <= 30) {
      return {
        status: 'optimal',
        label: 'Optimal Profit Margin (အထူးသင့်လျော်သော အမြတ်ကျန်)',
        sublabel: 'Food cost is low (<30%), leaving maximum gross margin (>70%). Excellent pricing health.',
        badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
        textColor: 'text-emerald-400',
      };
    }
    if (actualFoodCostPercent <= 38) {
      return {
        status: 'healthy',
        label: 'Healthy Standard Margin (စံချိန်မီ အမြတ်ကျန်)',
        sublabel: 'Food cost is within healthy restaurant industry standard (30% - 38%). Safe profit buffer.',
        badgeBg: 'bg-teal-500/20 text-teal-300 border-teal-500/30',
        textColor: 'text-teal-400',
      };
    }
    if (actualFoodCostPercent <= 45) {
      return {
        status: 'moderate',
        label: 'Moderate / Watch Margin (အသင့်အတင့် အမြတ်)',
        sublabel: 'Food cost is moderate (38% - 45%). Margin is tighter; monitor ingredient price surges.',
        badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
        textColor: 'text-amber-400',
      };
    }
    return {
      status: 'critical',
      label: 'High Cost / Low Margin Alert (ကုန်ကျစရိတ် မြင့်မားနေသည်)',
      sublabel: 'Food cost exceeds 45%. Profit margin is thin. Consider raising selling price or optimizing portion sizes.',
      badgeBg: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
      textColor: 'text-rose-400',
    };
  }, [actualFoodCostPercent]);

  return (
    <div className="space-y-6 pb-12">
      
      {/* Toast Notification Alert */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 p-4 bg-slate-900 border border-emerald-500/50 shadow-2xl rounded-2xl animate-fade-in text-xs max-w-md">
          <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h5 className="font-bold text-white text-sm">{toastMessage.title}</h5>
            <p className="text-slate-300 mt-0.5">{toastMessage.desc}</p>
          </div>
        </div>
      )}

      {/* 1. Header Banner & Inventory Linking Summary */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-gradient-to-tr from-amber-500/20 to-orange-500/20 text-amber-400 border border-amber-500/30 rounded-2xl shadow-inner">
              <Calculator className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                  {language === 'my'
                    ? 'အစားအသောက် မီနူး ဈေးနှုန်း နှင့် ကုန်ကျစရိတ် တွက်ချက်မှု (Menu Price & COGS Calculator)'
                    : 'Food Menu Price & Recipe Costing Calculator'}
                </h2>
                <span className="flex items-center gap-1 px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold rounded-full">
                  <LinkIcon className="w-3 h-3" />
                  <span>Linked to Inventory COGS</span>
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {language === 'my'
                  ? 'ကုန်လှောင်ရုံရှိ ရောင်းကုန်စရိတ် (Inventory COGS Items) များနှင့် တိုက်ရိုက်ချိတ်ဆက်၍ ရောင်းဈေး နှင့် အမြတ်ကျန်ငွေ တွက်ချက်ခြင်း'
                  : 'Directly linked to Master Inventory COGS items with live stock purchase price tracking and margin analytics.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setTargetIngIdToLink(null);
                setIsInvPickerOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow transition cursor-pointer"
            >
              <Boxes className="w-4 h-4 text-indigo-200" />
              <span>Browse COGS Stock Catalog</span>
            </button>

            <button
              onClick={handleCreateNewRecipe}
              className="flex items-center gap-1.5 px-3 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-bold rounded-xl shadow-md transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{language === 'my' ? 'မီနူးအသစ် ဖန်တီးမည်' : 'New Dish'}</span>
            </button>

            <button
              onClick={handleExportMenuCSV}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition cursor-pointer"
              title="Export Menu Pricing Sheet to CSV"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition cursor-pointer"
              title="Print Menu Recipe Sheet"
            >
              <Printer className="w-3.5 h-3.5 text-sky-400" />
              <span>Print</span>
            </button>

            <button
              onClick={() => setIsResetConfirmOpen(true)}
              className="p-2 text-slate-400 hover:text-amber-400 bg-slate-800 hover:bg-slate-700 rounded-xl border border-slate-700 transition cursor-pointer"
              title="Reset Default Dishes"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Inventory Connection Status Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-xl">
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              COGS Inventory Master Items
            </p>
            <p className="text-lg font-extrabold text-white font-mono mt-0.5">
              {cogsInventoryItems.length} <span className="text-xs font-normal text-slate-400">items in stock</span>
            </p>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-xl">
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              Active Dish COGS / တစ်ပွဲစာ ကုန်ကျငွေ
            </p>
            <p className="text-lg font-extrabold text-amber-400 font-mono mt-0.5">
              {formatCurrency(totalCogsPerPortion, currency)}
            </p>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-xl">
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              Selling Price / ရောင်းဈေး
            </p>
            <p className="text-lg font-extrabold text-emerald-400 font-mono mt-0.5">
              {formatCurrency(effectiveSellingPrice, currency)}
            </p>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-xl">
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              Gross Profit Margin / အမြတ်ကျန်
            </p>
            <p className="text-lg font-extrabold text-sky-400 font-mono mt-0.5">
              +{grossProfitMarginPercent}%{' '}
              <span className="text-xs font-normal text-slate-400 font-mono">
                ({formatCurrency(grossProfitMarginAmount, currency)})
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* 2. Main Workstation Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Menu Dishes Library (4 Cols on Large Screens) */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-1.5">
              <ChefHat className="w-4 h-4 text-amber-400" />
              <span>Menu Dishes Library</span>
            </h3>
            <span className="text-[11px] bg-slate-800 px-2 py-0.5 rounded text-slate-400">
              {filteredRecipes.length} dishes
            </span>
          </div>

          {/* Search & Category Filter */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search dish or code..."
                value={recipeSearch}
                onChange={(e) => setRecipeSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>

            <select
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-300 focus:outline-none focus:border-amber-500 cursor-pointer"
            >
              <option value="ALL">All Categories (အားလုံး)</option>
              {allCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Recipe List Cards */}
          <div className="space-y-2 max-h-[620px] overflow-y-auto no-scrollbar pr-1">
            {filteredRecipes.map((r) => {
              const isSelected = r.id === activeRecipeId;
              const cogs = r.cogsPerPortion;
              const price = r.sellingPrice;
              const profit = price - cogs;
              const marginPct = price > 0 ? Math.round(((profit / price) * 100) * 10) / 10 : 0;
              const linkedCount = r.ingredients.filter((i) => i.isLinkedToInventory || i.itemId).length;

              return (
                <div
                  key={r.id}
                  onClick={() => setActiveRecipeId(r.id)}
                  className={`p-3 rounded-xl border transition cursor-pointer text-left ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-500/60 shadow-md ring-1 ring-amber-500/30'
                      : 'bg-slate-950/60 border-slate-800/80 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {r.code && (
                          <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded font-mono">
                            {r.code}
                          </span>
                        )}
                        <h4 className={`text-xs font-bold truncate ${isSelected ? 'text-amber-300' : 'text-slate-200'}`}>
                          {r.name}
                        </h4>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                        {r.category}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-emerald-400 font-mono">
                        {formatCurrency(price, currency)}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        COGS: {formatCurrency(cogs, currency)}
                      </p>
                    </div>
                  </div>

                  {/* Inventory Link Badge & Margin */}
                  <div className="mt-2 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px]">
                    <span className="flex items-center gap-1 text-emerald-400">
                      <LinkIcon className="w-2.5 h-2.5" />
                      <span>{linkedCount}/{r.ingredients.length} Linked to Stock</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-300 font-mono">
                        Margin: <span className="font-bold text-emerald-400">+{marginPct}%</span>
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          confirmDeleteRecipe(r);
                        }}
                        className="p-1 text-slate-500 hover:text-rose-400 hover:bg-rose-500/20 rounded transition cursor-pointer"
                        title="Delete this dish"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

        </div>

        {/* Right Column: Recipe Ingredients & COGS Linker (8 Cols) */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Active Recipe Header & Dish Metadata */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl p-5 space-y-5">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider">
                    Active Dish Recipe
                  </span>
                  <span className="text-[11px] px-2 py-0.2 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full font-mono">
                    {linkedItemsInfo.linkedCount} of {linkedItemsInfo.totalCount} linked to COGS Inventory
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-white mt-0.5">
                  {draftRecipe.name}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {linkedItemsInfo.priceDiffCount > 0 && (
                  <button
                    onClick={handleSyncAllLinkedPrices}
                    className="flex items-center gap-1 text-xs bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 px-2.5 py-1.5 rounded-lg transition font-semibold cursor-pointer animate-pulse"
                    title="Update all ingredient costs to match latest inventory purchase prices"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Sync Stock Prices ({linkedItemsInfo.priceDiffCount})</span>
                  </button>
                )}

                <button
                  onClick={() => handleDuplicateRecipe(draftRecipe)}
                  className="flex items-center gap-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1.5 rounded-lg border border-slate-700 transition cursor-pointer"
                  title="Duplicate recipe"
                >
                  <Copy className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Duplicate</span>
                </button>

                <button
                  onClick={() => confirmDeleteRecipe(draftRecipe)}
                  className="flex items-center gap-1 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                  title="Delete menu item"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                  <span>Delete Dish</span>
                </button>

                <button
                  onClick={handleSaveRecipe}
                  className="flex items-center gap-1.5 text-xs bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-3.5 py-1.5 rounded-lg shadow transition cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>
              </div>
            </div>

            {/* Basic Info Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Dish / Recipe Name (ဟင်းပွဲအမည်) *
                </label>
                <input
                  type="text"
                  value={draftRecipe.name}
                  onChange={(e) => setDraftRecipe({ ...draftRecipe, name: e.target.value })}
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-amber-500 focus:outline-none"
                  placeholder="e.g. Special Kyay Oh"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Category (အုပ်စု) *
                </label>
                <input
                  type="text"
                  value={draftRecipe.category}
                  onChange={(e) => setDraftRecipe({ ...draftRecipe, category: e.target.value })}
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-200 focus:border-amber-500 focus:outline-none"
                  placeholder="e.g. Main Dish, Noodle, Drink"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Item Code (ကုဒ်)
                </label>
                <input
                  type="text"
                  value={draftRecipe.code || ''}
                  onChange={(e) => setDraftRecipe({ ...draftRecipe, code: e.target.value })}
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-200 focus:border-amber-500 focus:outline-none font-mono"
                  placeholder="e.g. M-101"
                />
              </div>
            </div>

            {/* Yield & Buffer Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Serving Yield (တစ်ခါချက် ပွဲရေ)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    value={draftRecipe.servingSize}
                    onChange={(e) => setDraftRecipe({ ...draftRecipe, servingSize: Number(e.target.value) || 1 })}
                    className="w-20 px-2.5 py-1 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                  <span className="text-xs text-slate-400">portion(s)</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Wastage / Shrinkage Buffer (%) (အလေအလွင့်)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max="30"
                    value={draftRecipe.wastagePercent}
                    onChange={(e) => setDraftRecipe({ ...draftRecipe, wastagePercent: Number(e.target.value) || 0 })}
                    className="w-20 px-2.5 py-1 bg-slate-900 border border-slate-700 rounded-lg text-xs text-amber-300 font-mono focus:outline-none focus:border-amber-500"
                  />
                  <span className="text-xs text-slate-400">% buffer</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Direct Packaging Cost (ပါဆယ်ဘူး/ခွက်)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    value={draftRecipe.packagingCostPerPortion || 0}
                    onChange={(e) => setDraftRecipe({ ...draftRecipe, packagingCostPerPortion: Number(e.target.value) || 0 })}
                    className="w-28 px-2.5 py-1 bg-slate-900 border border-slate-700 rounded-lg text-xs text-sky-300 font-mono focus:outline-none focus:border-amber-500"
                  />
                  <span className="text-xs text-slate-400">Ks / dish</span>
                </div>
              </div>
            </div>

            {/* 3. Ingredient List Table Linked to Inventory */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
                <div>
                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Ingredients Linked to Master Inventory COGS (ကုန်ကြမ်း အသေးစိတ်)</span>
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Each ingredient links to your real warehouse inventory item to reflect live purchase prices.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setTargetIngIdToLink(null);
                      setIsInvPickerOpen(true);
                    }}
                    className="text-[11px] font-semibold text-emerald-300 bg-emerald-500/20 hover:bg-emerald-500/30 px-3 py-1 rounded-lg border border-emerald-500/40 transition cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Pick from COGS Catalog</span>
                  </button>

                  <button
                    onClick={handleAddCustomIngredient}
                    className="text-[11px] text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded-lg border border-slate-700 transition cursor-pointer"
                  >
                    + Custom Row
                  </button>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto no-scrollbar border border-slate-800 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Ingredient & Linked Stock (ကုန်ကြမ်း / ကုန်ပစ္စည်း)</th>
                      <th className="py-2.5 px-2 font-semibold w-24">Portion Qty</th>
                      <th className="py-2.5 px-2 font-semibold w-20">Unit</th>
                      <th className="py-2.5 px-3 font-semibold text-right w-28">Unit Rate (နှုန်း)</th>
                      <th className="py-2.5 px-3 font-semibold text-right w-28">Total Cost (ကျသင့်ငွေ)</th>
                      <th className="py-2.5 px-2 text-center w-12">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 bg-slate-900/60">
                    {draftRecipe.ingredients.map((ing) => {
                      const matchedInv = inventoryItems.find((i) => i.id === ing.itemId || i.code === ing.itemCode);
                      const latestStockPrice = matchedInv ? (matchedInv.latestPrice || matchedInv.standardPrice || 0) : 0;
                      const hasPriceDiff = ing.isLinkedToInventory && latestStockPrice > 0 && Math.abs(latestStockPrice - ing.unitCost) > 1;

                      return (
                        <tr key={ing.id} className="hover:bg-slate-800/40 transition group">
                          
                          {/* Ingredient & Link Badge */}
                          <td className="py-2.5 px-3">
                            <div className="space-y-1.5">
                              <input
                                type="text"
                                value={ing.name}
                                onChange={(e) => handleUpdateIngredient(ing.id, 'name', e.target.value)}
                                className="w-full bg-transparent text-slate-200 font-bold focus:outline-none focus:bg-slate-950 px-1 py-0.5 rounded"
                              />

                              {/* Inventory Connection Details */}
                              <div className="flex items-center gap-1.5 flex-wrap text-[10px]">
                                {ing.isLinkedToInventory && ing.itemCode ? (
                                  <span className="flex items-center gap-1 px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded font-mono font-semibold">
                                    <LinkIcon className="w-2.5 h-2.5" />
                                    <span>#{ing.itemCode}</span>
                                    {ing.department && <span className="text-slate-400">({ing.department})</span>}
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.5 bg-slate-800 text-slate-400 rounded">
                                    Custom Item
                                  </span>
                                )}

                                {ing.subCategory && (
                                  <span className="px-1.5 py-0.5 bg-slate-800/80 text-slate-400 rounded">
                                    {ing.subCategory}
                                  </span>
                                )}

                                {/* UOM Switch Button if linked item has distinct pack/base units */}
                                {ing.isLinkedToInventory && ing.packUnit && ing.baseUnit && ing.packUnit !== ing.baseUnit && (
                                  <button
                                    onClick={() => handleToggleUomUnit(ing.id)}
                                    className="flex items-center gap-1 px-1.5 py-0.5 bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-700/60 rounded font-semibold transition cursor-pointer"
                                    title={`Click to switch unit to ${ing.unit === ing.baseUnit ? ing.packUnit : ing.baseUnit}`}
                                  >
                                    <Scale className="w-2.5 h-2.5 text-emerald-400" />
                                    <span>Switch to {ing.unit === ing.baseUnit ? ing.packUnit : ing.baseUnit}</span>
                                  </button>
                                )}

                                {/* If price in inventory differs from recipe unit cost */}
                                {hasPriceDiff && (
                                  <button
                                    onClick={() => handleSyncSingleIngredientPrice(ing)}
                                    className="flex items-center gap-1 px-1.5 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded hover:bg-amber-500/30 transition cursor-pointer"
                                    title="Click to update unit cost to current stock price"
                                  >
                                    <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                                    <span>Stock: {latestStockPrice.toLocaleString()} Ks</span>
                                  </button>
                                )}

                                {/* Button to change or attach link */}
                                <button
                                  onClick={() => {
                                    setTargetIngIdToLink(ing.id);
                                    setIsInvPickerOpen(true);
                                  }}
                                  className="text-[10px] text-indigo-400 hover:text-indigo-300 underline cursor-pointer ml-1"
                                >
                                  {ing.isLinkedToInventory ? 'Change Link' : 'Link to Stock'}
                                </button>

                                {ing.isLinkedToInventory && (
                                  <button
                                    onClick={() => handleUnlinkIngredient(ing.id)}
                                    className="text-[10px] text-slate-500 hover:text-slate-300 cursor-pointer"
                                    title="Unlink from inventory item"
                                  >
                                    <Unlink className="w-2.5 h-2.5 inline" />
                                  </button>
                                )}
                              </div>

                              {/* Measurement Auto-Calc / Formula Details */}
                              {ing.uomDetail && (
                                <div className="flex items-center gap-1 text-[10px] text-amber-300/90 bg-amber-950/40 border border-amber-800/40 rounded px-1.5 py-0.5 font-mono">
                                  <Sparkles className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                                  <span>{ing.uomDetail}</span>
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Quantity */}
                          <td className="py-2.5 px-2 align-top">
                            <input
                              type="number"
                              step="any"
                              min="0"
                              value={ing.quantity}
                              onChange={(e) => handleUpdateIngredient(ing.id, 'quantity', Number(e.target.value))}
                              className="w-full bg-slate-950 border border-slate-700/80 rounded px-2 py-1 text-amber-300 font-mono text-xs focus:outline-none focus:border-amber-500"
                            />
                            <div className="text-[9px] text-slate-500 mt-1">
                              Portion Qty
                            </div>
                          </td>

                          {/* Unit with Smart Auto-Suggestions & Quick Switch Pills */}
                          <td className="py-2.5 px-2 align-top">
                            <div className="space-y-1">
                              <input
                                type="text"
                                list={`unit-suggestions-${ing.id}`}
                                value={ing.unit}
                                onChange={(e) => handleUpdateIngredient(ing.id, 'unit', e.target.value)}
                                className="w-full bg-slate-950 border border-slate-700/80 rounded px-1.5 py-1 text-slate-200 text-xs focus:outline-none focus:border-amber-500"
                                placeholder="Unit"
                              />
                              <datalist id={`unit-suggestions-${ing.id}`}>
                                {getRelatedUnitSuggestions(ing.baseUnit || ing.unit).map((s) => (
                                  <option key={s.unit} value={s.unit}>
                                    {s.label}
                                  </option>
                                ))}
                              </datalist>

                              {/* Quick Unit Conversion Pills */}
                              <div className="flex items-center gap-1 flex-wrap">
                                {getRelatedUnitSuggestions(ing.baseUnit || ing.unit)
                                  .slice(0, 4)
                                  .map((s) => {
                                    const isSelected = normalizeUnitName(ing.unit) === normalizeUnitName(s.unit);
                                    return (
                                      <button
                                        key={s.unit}
                                        type="button"
                                        onClick={() => handleSelectQuickUnit(ing.id, s.unit)}
                                        className={`px-1 py-0.2 text-[9px] rounded font-mono transition cursor-pointer ${
                                          isSelected
                                            ? 'bg-amber-500/30 text-amber-300 border border-amber-500/50 font-bold'
                                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200 border border-slate-700'
                                        }`}
                                        title={`Switch unit to ${s.unit}`}
                                      >
                                        {s.unit}
                                      </button>
                                    );
                                  })}
                              </div>
                            </div>
                          </td>

                          {/* Unit Cost */}
                          <td className="py-2.5 px-3 text-right align-top">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={ing.unitCost}
                              onChange={(e) => handleUpdateIngredient(ing.id, 'unitCost', Number(e.target.value))}
                              className="w-full bg-slate-950 border border-slate-700/80 rounded px-2 py-1 text-right text-slate-200 font-mono text-xs focus:outline-none focus:border-amber-500"
                            />
                            <div className="text-[9px] text-slate-400 mt-1">
                              Ks / {ing.unit || 'unit'}
                            </div>
                          </td>

                          {/* Total Cost */}
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-100 align-top">
                            <div className="text-xs pt-1">
                              {formatCurrency(ing.totalCost, currency)}
                            </div>
                            {ing.quantity > 0 && ing.unitCost > 0 && (
                              <div className="text-[9px] text-slate-500 font-normal">
                                {ing.quantity} × {ing.unitCost >= 10 ? Math.round(ing.unitCost).toLocaleString() : ing.unitCost.toFixed(2)}
                              </div>
                            )}
                          </td>

                          {/* Delete */}
                          <td className="py-2.5 px-2 text-center">
                            <button
                              onClick={() => handleDeleteIngredient(ing.id)}
                              className="text-slate-500 hover:text-rose-400 p-1 transition cursor-pointer"
                              title="Remove ingredient"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-slate-950 font-semibold border-t border-slate-800 text-slate-300">
                    <tr>
                      <td colSpan={4} className="py-2 px-3 text-slate-400">
                        Base Ingredients Subtotal:
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-white">
                        {formatCurrency(baseIngredientsCost, currency)}
                      </td>
                      <td></td>
                    </tr>
                    {wastageAmount > 0 && (
                      <tr>
                        <td colSpan={4} className="py-1 px-3 text-xs text-amber-400">
                          + Wastage / Shrinkage Buffer ({draftRecipe.wastagePercent}%):
                        </td>
                        <td className="py-1 px-3 text-right font-mono text-xs text-amber-400">
                          +{formatCurrency(wastageAmount, currency)}
                        </td>
                        <td></td>
                      </tr>
                    )}
                    {totalPackagingCost > 0 && (
                      <tr>
                        <td colSpan={4} className="py-1 px-3 text-xs text-sky-400">
                          + Direct Packaging & Containers:
                        </td>
                        <td className="py-1 px-3 text-right font-mono text-xs text-sky-400">
                          +{formatCurrency(totalPackagingCost, currency)}
                        </td>
                        <td></td>
                      </tr>
                    )}
                    <tr className="border-t border-emerald-500/40 text-sm">
                      <td colSpan={4} className="py-2.5 px-3 text-emerald-400 font-bold">
                        Total Recipe COGS per portion / တစ်ပွဲစာ ကုန်ကျငွေ:
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-extrabold text-emerald-400 text-base">
                        {formatCurrency(totalCogsPerPortion, currency)}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* COGS Department Breakdown Progress Bar */}
              <div className="mt-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-semibold text-slate-300">COGS Expenditure by Department:</span>
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1 text-rose-400">
                      <span className="w-2 h-2 rounded-full bg-rose-500" />
                      Produce/Meat ({cogsBreakdownStats.rawProducePct}%)
                    </span>
                    <span className="flex items-center gap-1 text-amber-400">
                      <span className="w-2 h-2 rounded-full bg-amber-500" />
                      Dry Goods ({cogsBreakdownStats.drySeasoningPct}%)
                    </span>
                    <span className="flex items-center gap-1 text-sky-400">
                      <span className="w-2 h-2 rounded-full bg-sky-500" />
                      Packaging ({cogsBreakdownStats.packagingPct}%)
                    </span>
                  </div>
                </div>
                <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden flex">
                  <div className="h-full bg-rose-500" style={{ width: `${cogsBreakdownStats.rawProducePct}%` }} />
                  <div className="h-full bg-amber-500" style={{ width: `${cogsBreakdownStats.drySeasoningPct}%` }} />
                  <div className="h-full bg-sky-500" style={{ width: `${cogsBreakdownStats.packagingPct}%` }} />
                  <div className="h-full bg-indigo-500" style={{ width: `${cogsBreakdownStats.beveragePct}%` }} />
                </div>
              </div>
            </div>

          </div>

          {/* 4. Selling Price vs. Cost of Goods Sold & Margin Calculator */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl p-5 space-y-5">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Percent className="w-5 h-5 text-amber-400" />
                <span>Selling Price vs. COGS Margin Engine</span>
              </h3>

              <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
                <button
                  onClick={() => setPricingMode('manual')}
                  className={`px-3 py-1 rounded-lg font-semibold transition ${
                    pricingMode === 'manual'
                      ? 'bg-amber-500 text-slate-950 font-bold shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Direct Price (ရောင်းဈေးထည့်မည်)
                </button>
                <button
                  onClick={() => setPricingMode('target_food_cost')}
                  className={`px-3 py-1 rounded-lg font-semibold transition ${
                    pricingMode === 'target_food_cost'
                      ? 'bg-amber-500 text-slate-950 font-bold shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  By Target Food Cost %
                </button>
                <button
                  onClick={() => setPricingMode('target_margin')}
                  className={`px-3 py-1 rounded-lg font-semibold transition ${
                    pricingMode === 'target_margin'
                      ? 'bg-amber-500 text-slate-950 font-bold shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  By Target Margin %
                </button>
              </div>
            </div>

            {/* Dynamic Controls based on Pricing Mode */}
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800">
              {pricingMode === 'manual' && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-200 mb-1">
                      Set Menu Selling Price (သတ်မှတ် ရောင်းဈေး) *
                    </label>
                    <p className="text-[11px] text-slate-400">
                      Enter the price you charge the customer. The engine determines exact profit margin left.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="50"
                      min="0"
                      value={draftRecipe.sellingPrice}
                      onChange={(e) => setDraftRecipe({ ...draftRecipe, sellingPrice: Number(e.target.value) || 0 })}
                      className="w-40 px-3 py-2 bg-slate-900 border border-emerald-500/80 rounded-xl text-lg font-bold font-mono text-emerald-400 text-right focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                    <span className="text-sm font-bold text-slate-300">{currency}</span>
                  </div>
                </div>
              )}

              {pricingMode === 'target_food_cost' && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-200">Target Food Cost Percentage:</span>
                    <span className="font-bold font-mono text-amber-400 text-sm">{targetFoodCostInput}%</span>
                  </div>
                  <input
                    type="range"
                    min="15"
                    max="50"
                    step="1"
                    value={targetFoodCostInput}
                    onChange={(e) => setTargetFoodCostInput(Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                    <span>15% (High Margin)</span>
                    <span>30% (Restaurant Benchmark)</span>
                    <span>50% (Tight Margin)</span>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded-lg text-xs flex justify-between items-center text-slate-300">
                    <span>Suggested Selling Price to achieve {targetFoodCostInput}% Food Cost:</span>
                    <span className="font-bold font-mono text-emerald-400 text-base">
                      {formatCurrency(suggestedPriceByFoodCost, currency)}
                    </span>
                  </div>
                </div>
              )}

              {pricingMode === 'target_margin' && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-200">Target Gross Profit Margin:</span>
                    <span className="font-bold font-mono text-emerald-400 text-sm">{targetMarginInput}%</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="85"
                    step="1"
                    value={targetMarginInput}
                    onChange={(e) => setTargetMarginInput(Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                    <span>50% (Standard)</span>
                    <span>70% (Restaurant Optimal)</span>
                    <span>85% (High Beverage Margin)</span>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded-lg text-xs flex justify-between items-center text-slate-300">
                    <span>Suggested Selling Price to achieve {targetMarginInput}% Gross Margin:</span>
                    <span className="font-bold font-mono text-emerald-400 text-base">
                      {formatCurrency(suggestedPriceByMargin, currency)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* 5. Key Financial Outcome Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              
              {/* Selling Price */}
              <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl relative overflow-hidden">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Menu Selling Price (ရောင်းဈေး)
                </p>
                <h3 className="text-xl sm:text-2xl font-extrabold text-white font-mono mt-1">
                  {formatCurrency(effectiveSellingPrice, currency)}
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  100% Total Revenue per dish
                </p>
              </div>

              {/* Cost of Goods Sold */}
              <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl relative overflow-hidden">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Cost of Goods Sold (COGS)
                </p>
                <h3 className="text-xl sm:text-2xl font-extrabold text-amber-400 font-mono mt-1">
                  {formatCurrency(totalCogsPerPortion, currency)}
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Food Cost: <span className="font-bold text-amber-400 font-mono">{actualFoodCostPercent}%</span>
                </p>
              </div>

              {/* Profit Margin Left */}
              <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl relative overflow-hidden">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Gross Margin Left (အမြတ်ကျန်)
                </p>
                <h3 className={`text-xl sm:text-2xl font-extrabold font-mono mt-1 ${grossProfitMarginAmount >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {formatCurrency(grossProfitMarginAmount, currency)}
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Profit Margin: <span className="font-bold text-emerald-400 font-mono">+{grossProfitMarginPercent}%</span>
                </p>
              </div>

            </div>

            {/* 6. Visual Profit Margin Health Banner */}
            <div className={`p-4 rounded-xl border ${marginHealth.badgeBg}`}>
              <div className="flex items-start gap-3">
                <div className="mt-0.5 shrink-0">
                  {actualFoodCostPercent <= 38 ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className={`text-sm font-bold ${marginHealth.textColor}`}>
                      {marginHealth.label}
                    </h4>
                    <span className="font-mono text-xs font-extrabold text-white">
                      Markup Factor: {markupMultiplier}x
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    {marginHealth.sublabel}
                  </p>

                  {/* Visual Proportion Bar */}
                  <div className="mt-3 space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-300 font-mono">
                      <span>COGS Cost: {actualFoodCostPercent}%</span>
                      <span>Gross Margin Left: {grossProfitMarginPercent}%</span>
                    </div>
                    <div className="h-3 w-full bg-slate-950 rounded-full overflow-hidden flex border border-slate-800">
                      <div
                        className="h-full bg-amber-500 transition-all duration-300"
                        style={{ width: `${Math.min(actualFoodCostPercent, 100)}%` }}
                        title={`Cost of Goods Sold: ${actualFoodCostPercent}%`}
                      />
                      <div
                        className="h-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${Math.max(grossProfitMarginPercent, 0)}%` }}
                        title={`Gross Profit Margin: ${grossProfitMarginPercent}%`}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 7. Sales Volume & Monthly Profit Simulator */}
            <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-sky-400" />
                    <span>Monthly Sales & Profit Simulator (လစဉ် အမြတ် ခန့်မှန်းချက်)</span>
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Simulate your monthly cash earnings based on daily order volume.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Daily Orders:</span>
                  <input
                    type="number"
                    min="1"
                    value={draftRecipe.dailyEstimatedSales || 30}
                    onChange={(e) => setDraftRecipe({ ...draftRecipe, dailyEstimatedSales: Number(e.target.value) || 1 })}
                    className="w-20 px-2 py-1 bg-slate-900 border border-slate-700 rounded-lg text-xs font-mono text-white text-right focus:outline-none"
                  />
                  <span className="text-xs text-slate-400">orders/day</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                  <span className="text-[10px] uppercase text-slate-400 font-semibold">
                    Monthly Revenue (ရောင်းရငွေ)
                  </span>
                  <p className="text-base font-bold font-mono text-white mt-0.5">
                    {formatCurrency(monthlyRevenue, currency)}
                  </p>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {monthlyOrders.toLocaleString()} portions / month
                  </span>
                </div>

                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                  <span className="text-[10px] uppercase text-slate-400 font-semibold">
                    Monthly Food Cost (COGS ကုန်ကျငွေ)
                  </span>
                  <p className="text-base font-bold font-mono text-amber-400 mt-0.5">
                    {formatCurrency(monthlyCogs, currency)}
                  </p>
                  <span className="text-[10px] text-slate-500 font-mono">
                    Total raw materials expenditure
                  </span>
                </div>

                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                  <span className="text-[10px] uppercase text-emerald-400 font-semibold">
                    Monthly Gross Profit Left (အမြတ်ကျန်ငွေ)
                  </span>
                  <p className="text-base font-extrabold font-mono text-emerald-400 mt-0.5">
                    {formatCurrency(monthlyGrossProfit, currency)}
                  </p>
                  <span className="text-[10px] text-emerald-500 font-mono">
                    +{(monthlyGrossProfit / 30).toLocaleString()} Ks / day
                  </span>
                </div>
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* ========================================================================= */}
      {/* 8. COGS MASTER INVENTORY CATALOG BROWSER MODAL */}
      {/* ========================================================================= */}
      {isInvPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden">
            
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl">
                  <Boxes className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {targetIngIdToLink
                      ? 'Link Ingredient to Inventory Item'
                      : 'Browse Master Inventory COGS Catalog (ရောင်းကုန် ကုန်ကြမ်းပစ္စည်းများ)'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Select an item from the warehouse stock to automatically link live purchase price and unit.
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setIsInvPickerOpen(false);
                  setTargetIngIdToLink(null);
                }}
                className="p-1.5 text-slate-400 hover:text-white bg-slate-800 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter & Search Bar */}
            <div className="p-4 border-b border-slate-800/80 bg-slate-950/30 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-6 relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search code (e.g. 1098), item name (e.g. ကြက်သား), or department..."
                  value={invSearchQuery}
                  onChange={(e) => setInvSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                  autoFocus
                />
              </div>

              <div className="sm:col-span-3">
                <select
                  value={invCategoryFilter}
                  onChange={(e) => setInvCategoryFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  <option value="COGS_ONLY">COGS & Raw Stock Only</option>
                  <option value="ALL">All Master Inventory</option>
                  {invSubCategories.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3">
                <select
                  value={invDeptFilter}
                  onChange={(e) => setInvDeptFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  <option value="ALL">All Departments (ဌာန/လိုင်း)</option>
                  {invDepartments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Catalog Items Table */}
            <div className="flex-1 overflow-y-auto no-scrollbar p-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredCatalogItems.map((item) => {
                  const rate = item.latestPrice && item.latestPrice > 0 ? item.latestPrice : item.standardPrice || 0;
                  const hasPriceChange = item.standardPrice && item.latestPrice && item.standardPrice !== item.latestPrice;

                  return (
                    <div
                      key={item.id}
                      className="p-3 bg-slate-950/70 border border-slate-800 hover:border-emerald-500/50 rounded-xl transition flex flex-col justify-between gap-3 group"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="px-1.5 py-0.5 bg-slate-800 text-emerald-400 font-mono text-[10px] font-bold rounded">
                              #{item.code}
                            </span>
                            <h4 className="text-xs font-bold text-white group-hover:text-emerald-300 transition">
                              {item.name}
                            </h4>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap mt-1 text-[10px] text-slate-400">
                            {item.subCategory && (
                              <span className="px-1.5 py-0.2 bg-slate-900 border border-slate-800 rounded">
                                {item.subCategory}
                              </span>
                            )}
                            {item.department && (
                              <span className="px-1.5 py-0.2 bg-slate-900 border border-slate-800 rounded text-sky-400">
                                {item.department}
                              </span>
                            )}
                            {item.uomDetail ? (
                              <span className="px-1.5 py-0.2 bg-emerald-950/60 border border-emerald-800/40 rounded text-emerald-300 font-mono">
                                {item.uomDetail}
                              </span>
                            ) : (
                              <span>Unit: <strong className="text-slate-300">{item.unit || 'ခု'}</strong></span>
                            )}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="text-sm font-extrabold font-mono text-amber-400">
                            {rate > 0 ? formatCurrency(rate, currency) : 'No price'}
                            <span className="text-[10px] text-slate-400 font-normal ml-0.5">/{item.packUnit || item.unit || 'pack'}</span>
                          </p>
                          {item.basePrice && item.baseUnit && item.baseUnit !== (item.packUnit || item.unit) && (
                            <p className="text-[11px] font-mono text-emerald-400 font-bold">
                              1 {item.baseUnit} = {item.basePrice >= 10 ? Math.round(item.basePrice).toLocaleString() : item.basePrice.toFixed(2)} Ks
                            </p>
                          )}
                          {hasPriceChange && (
                            <span className="text-[10px] text-slate-500 line-through font-mono block">
                              {formatCurrency(item.standardPrice || 0, currency)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-900 flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[10px] text-slate-500">
                          {item.mainCategory}
                        </span>

                        <div className="flex items-center gap-1.5">
                          {item.baseUnit && item.packUnit && item.baseUnit !== item.packUnit && (item.packSize || 1) > 1 ? (
                            <>
                              <button
                                onClick={() => handleLinkItemFromCatalog(item, true)}
                                className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg transition shadow cursor-pointer"
                                title={`Use Base Unit (${item.baseUnit})`}
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>{item.baseUnit} ဖြင့်ထည့်မည်</span>
                              </button>
                              <button
                                onClick={() => handleLinkItemFromCatalog(item, false)}
                                className="flex items-center gap-1 px-2 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs rounded-lg transition border border-slate-700 cursor-pointer"
                                title={`Use Pack Unit (${item.packUnit})`}
                              >
                                <span>{item.packUnit}</span>
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => handleLinkItemFromCatalog(item, true)}
                              className="flex items-center gap-1 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs rounded-lg transition shadow cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{targetIngIdToLink ? 'Select & Link' : 'Add to Recipe'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {filteredCatalogItems.length === 0 && (
                  <div className="col-span-2 py-12 text-center text-slate-500 text-xs">
                    No matching inventory items found in stock catalog.
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-3 border-t border-slate-800 bg-slate-950/50 flex justify-between items-center text-xs text-slate-400">
              <span>Showing {filteredCatalogItems.length} warehouse items</span>
              <button
                onClick={() => {
                  setIsInvPickerOpen(false);
                  setTargetIngIdToLink(null);
                }}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition cursor-pointer"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 9. DELETE MENU ITEM CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {recipeToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-2xl">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Delete Menu Dish? (ဟင်းပွဲ ဖျက်ရန် သေချာပါသလား)
                </h3>
                <p className="text-xs text-slate-400">
                  This action will remove this recipe and its calculations.
                </p>
              </div>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-400">Dish Name:</span>
                <span className="font-bold text-white">{recipeToDelete.name}</span>
              </div>
              {recipeToDelete.code && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Code:</span>
                  <span className="font-mono text-amber-400">{recipeToDelete.code}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-400">Category:</span>
                <span className="text-slate-300">{recipeToDelete.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Selling Price:</span>
                <span className="font-mono text-emerald-400 font-bold">{formatCurrency(recipeToDelete.sellingPrice, currency)}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setRecipeToDelete(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition cursor-pointer"
              >
                Cancel (မဖျက်ပါ)
              </button>
              <button
                onClick={handleExecuteDelete}
                className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-rose-600/30 transition cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Dish (ဖျက်မည်)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 10. RESET DEFAULT DISHES CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {isResetConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-2xl">
                <RotateCcw className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Reset Sample Menu Dishes?
                </h3>
                <p className="text-xs text-slate-400">
                  Restore default dishes with COGS inventory links.
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300">
              Are you sure you want to reset all dishes back to the original restaurant templates? Any custom menu items will be replaced.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setIsResetConfirmOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteReset}
                className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-xl shadow transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset to Defaults</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
