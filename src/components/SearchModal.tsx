import React, { useState } from 'react';
import { ALL_CATEGORIES } from '../constants';
import { Search, X, Filter } from 'lucide-react';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyCategoryFilter: (category: string | null) => void;
  activeCategoryFilter: string | null;
  incomeCategories?: string[];
  expenseCategories?: string[];
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onApplyCategoryFilter,
  activeCategoryFilter,
  incomeCategories = ALL_CATEGORIES.slice(0, 6),
  expenseCategories = ALL_CATEGORIES.slice(6),
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>(
    activeCategoryFilter || incomeCategories[0] || ALL_CATEGORIES[0]
  );

  if (!isOpen) return null;

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    onApplyCategoryFilter(selectedCategory);
    onClose();
  };

  const handleClear = () => {
    onApplyCategoryFilter(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[3px] p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 border border-white/60 ring-1 ring-black/5 relative">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 rounded-full p-1 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <h3 className="text-lg font-bold text-slate-900 mb-1 flex items-center gap-2">
          <Filter className="h-5 w-5 text-indigo-600" />
          科目限定フィールド検索
        </h3>

        <p className="text-xs text-slate-500 mb-6 leading-relaxed">
          指定した科目（例: 「１．事務費」）のみを絞り込み検索します。<br />
          絞り込み後の最終行を確認することで、その科目の最新残高を把握できます。
        </p>

        <form onSubmit={handleApply}>
          <div className="mb-6">
            <label className="block text-xs font-bold text-slate-700 mb-2">
              検索対象の科目を選択 (Category Filter)
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-sm font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500/40 focus:bg-white transition-all cursor-pointer"
            >
              <optgroup label="【収入科目】">
                {incomeCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </optgroup>
              <optgroup label="【支出科目】">
                {expenseCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm shadow-md shadow-indigo-200 hover:bg-indigo-700 active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <Search className="h-4 w-4" />
              <span>絞り込み検索</span>
            </button>

            {activeCategoryFilter && (
              <button
                type="button"
                onClick={handleClear}
                className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 font-bold text-sm hover:bg-slate-200 transition-all cursor-pointer"
              >
                解除
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
