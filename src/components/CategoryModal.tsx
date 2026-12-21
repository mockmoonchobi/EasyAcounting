import React, { useState } from 'react';
import { LedgerRecord } from '../types';
import {
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
  DEFAULT_SUB_CATEGORIES,
} from '../constants';
import {
  X,
  Plus,
  Edit2,
  Trash2,
  Check,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Tag,
  ListFilter,
  ChevronDown,
  ChevronRight,
  Layers,
} from 'lucide-react';

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  incomeCategories: string[];
  expenseCategories: string[];
  subCategories: Record<string, string[]>;
  onUpdateCategories: (
    newIncome: string[],
    newExpense: string[],
    renamedMap?: Record<string, string>
  ) => void;
  onUpdateSubCategories: (newSubCategories: Record<string, string[]>) => void;
  records: LedgerRecord[];
  organizationName?: string;
  onUpdateOrganizationName?: (name: string) => void;
}

export const CategoryModal: React.FC<CategoryModalProps> = ({
  isOpen,
  onClose,
  incomeCategories,
  expenseCategories,
  subCategories,
  onUpdateCategories,
  onUpdateSubCategories,
  records,
  organizationName = '',
  onUpdateOrganizationName,
}) => {
  const [activeTab, setActiveTab] = useState<'income' | 'expense'>('income');

  // Expanded category for 細目 editing
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  // Category Edit states
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editInputValue, setEditInputValue] = useState<string>('');

  // SubCategory Edit states
  const [editingSubCategory, setEditingSubCategory] = useState<{
    category: string;
    index: number;
  } | null>(null);
  const [subEditInputValue, setSubEditInputValue] = useState<string>('');
  const [newSubCategoryName, setNewSubCategoryName] = useState<string>('');

  // New category state
  const [newCategoryName, setNewCategoryName] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const currentList = activeTab === 'income' ? incomeCategories : expenseCategories;

  // Add new category
  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;

    if (incomeCategories.includes(trimmed) || expenseCategories.includes(trimmed)) {
      setErrorMessage(`「${trimmed}」は既に存在する科目名です。`);
      return;
    }

    setErrorMessage(null);
    if (activeTab === 'income') {
      onUpdateCategories([...incomeCategories, trimmed], expenseCategories);
    } else {
      onUpdateCategories(incomeCategories, [...expenseCategories, trimmed]);
    }
    setNewCategoryName('');
    setExpandedCategory(trimmed); // Automatically expand new category to add sub-items
  };

  // Start inline editing of category
  const handleStartEdit = (cat: string) => {
    setEditingCategory(cat);
    setEditInputValue(cat);
    setErrorMessage(null);
  };

  // Save inline edit of category
  const handleSaveEdit = (oldCat: string) => {
    const trimmed = editInputValue.trim();
    if (!trimmed || trimmed === oldCat) {
      setEditingCategory(null);
      return;
    }

    const allCats = [...incomeCategories, ...expenseCategories];
    if (allCats.includes(trimmed)) {
      setErrorMessage(`「${trimmed}」は既に存在する科目名です。`);
      return;
    }

    setErrorMessage(null);
    const renamedMap: Record<string, string> = { [oldCat]: trimmed };

    // Update subCategories key if present
    if (subCategories[oldCat]) {
      const newSub = { ...subCategories };
      newSub[trimmed] = newSub[oldCat];
      delete newSub[oldCat];
      onUpdateSubCategories(newSub);
    }

    if (activeTab === 'income') {
      const next = incomeCategories.map((c) => (c === oldCat ? trimmed : c));
      onUpdateCategories(next, expenseCategories, renamedMap);
    } else {
      const next = expenseCategories.map((c) => (c === oldCat ? trimmed : c));
      onUpdateCategories(incomeCategories, next, renamedMap);
    }
    if (expandedCategory === oldCat) setExpandedCategory(trimmed);
    setEditingCategory(null);
  };

  // Delete category
  const handleDelete = (cat: string) => {
    const recordCount = records.filter((r) => r.category === cat).length;
    let confirmMsg = `科目「${cat}」を削除してもよろしいですか？`;
    if (recordCount > 0) {
      confirmMsg = `科目「${cat}」は現在 ${recordCount} 件の取引レコードで使用されています。\n削除しても帳簿データは保持されますが、選択項目から除外されます。削除しますか？`;
    }

    if (!window.confirm(confirmMsg)) return;

    if (activeTab === 'income') {
      const next = incomeCategories.filter((c) => c !== cat);
      onUpdateCategories(next, expenseCategories);
    } else {
      const next = expenseCategories.filter((c) => c !== cat);
      onUpdateCategories(incomeCategories, next);
    }
    if (expandedCategory === cat) setExpandedCategory(null);
  };

  // Move position of category
  const handleMove = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= currentList.length) return;

    const newList = [...currentList];
    const [moved] = newList.splice(index, 1);
    newList.splice(targetIndex, 0, moved);

    if (activeTab === 'income') {
      onUpdateCategories(newList, expenseCategories);
    } else {
      onUpdateCategories(incomeCategories, newList);
    }
  };

  // Sub-category (細目) handlers
  const handleAddSubCategory = (category: string) => {
    const trimmed = newSubCategoryName.trim();
    if (!trimmed) return;

    const existingSubs = subCategories[category] || [];
    if (existingSubs.includes(trimmed)) {
      setErrorMessage(`細目「${trimmed}」は既に追加されています。`);
      return;
    }

    setErrorMessage(null);
    const updatedMap = {
      ...subCategories,
      [category]: [...existingSubs, trimmed],
    };
    onUpdateSubCategories(updatedMap);
    setNewSubCategoryName('');
  };

  const handleDeleteSubCategory = (category: string, subCat: string) => {
    const existingSubs = subCategories[category] || [];
    const updatedMap = {
      ...subCategories,
      [category]: existingSubs.filter((s) => s !== subCat),
    };
    onUpdateSubCategories(updatedMap);
  };

  const handleStartSubEdit = (category: string, index: number, currentVal: string) => {
    setEditingSubCategory({ category, index });
    setSubEditInputValue(currentVal);
  };

  const handleSaveSubEdit = (category: string, index: number, oldVal: string) => {
    const trimmed = subEditInputValue.trim();
    if (!trimmed || trimmed === oldVal) {
      setEditingSubCategory(null);
      return;
    }

    const existingSubs = [...(subCategories[category] || [])];
    existingSubs[index] = trimmed;

    onUpdateSubCategories({
      ...subCategories,
      [category]: existingSubs,
    });
    setEditingSubCategory(null);
  };

  const handleMoveSub = (category: string, index: number, direction: 'up' | 'down') => {
    const existingSubs = [...(subCategories[category] || [])];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= existingSubs.length) return;

    const [moved] = existingSubs.splice(index, 1);
    existingSubs.splice(targetIndex, 0, moved);

    onUpdateSubCategories({
      ...subCategories,
      [category]: existingSubs,
    });
  };

  // Reset to default
  const handleResetDefaults = () => {
    if (
      window.confirm(
        '科目を初期標準セット（教区費・事務費等および標準細目）にリセットしてもよろしいですか？'
      )
    ) {
      onUpdateCategories([...INCOME_CATEGORIES], [...EXPENSE_CATEGORIES]);
      onUpdateSubCategories({ ...DEFAULT_SUB_CATEGORIES });
      setErrorMessage(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-800 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Tag className="h-5 w-5 text-indigo-400" />
            <h2 className="text-lg font-bold">会計科目・細目・組織設定</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Organization Name Setting */}
        {onUpdateOrganizationName && (
          <div className="px-6 py-2.5 bg-slate-700/60 border-b border-slate-700 text-white flex items-center justify-between gap-3 text-xs shrink-0">
            <span className="font-bold text-slate-300 shrink-0">印字用 組織名:</span>
            <input
              type="text"
              value={organizationName}
              onChange={(e) => onUpdateOrganizationName(e.target.value)}
              placeholder="例: 教区会計, 〇〇教会..."
              className="flex-1 bg-slate-900/90 border border-slate-600 rounded px-2.5 py-1 text-xs font-bold text-white outline-none focus:border-indigo-400 focus:bg-slate-900"
            />
          </div>
        )}

        {/* Tab switcher */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 pt-3 gap-2 shrink-0">
          <button
            onClick={() => {
              setActiveTab('income');
              setEditingCategory(null);
              setErrorMessage(null);
            }}
            className={`flex items-center gap-2 px-5 py-2.5 font-bold text-xs sm:text-sm rounded-t-xl transition-all cursor-pointer ${
              activeTab === 'income'
                ? 'bg-white text-emerald-800 border-t-2 border-emerald-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
            }`}
          >
            <ListFilter className="h-4 w-4 text-emerald-600" />
            <span>【収入科目】 ({incomeCategories.length}件)</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('expense');
              setEditingCategory(null);
              setErrorMessage(null);
            }}
            className={`flex items-center gap-2 px-5 py-2.5 font-bold text-xs sm:text-sm rounded-t-xl transition-all cursor-pointer ${
              activeTab === 'expense'
                ? 'bg-white text-rose-800 border-t-2 border-rose-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
            }`}
          >
            <ListFilter className="h-4 w-4 text-rose-600" />
            <span>【支出科目】 ({expenseCategories.length}件)</span>
          </button>
        </div>

        {/* Error message banner */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium flex items-center justify-between">
            <span>{errorMessage}</span>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-rose-400 hover:text-rose-600 font-bold ml-2"
            >
              ×
            </button>
          </div>
        )}

        {/* Add New Category Form */}
        <div className="p-6 pb-2 shrink-0 border-b border-slate-100">
          <form onSubmit={handleAddCategory} className="flex gap-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder={
                activeTab === 'income'
                  ? '新しい収入科目名を入力 (例: ７．寄付金)'
                  : '新しい支出科目名を入力 (例: １３．光熱費)'
              }
              className="flex-1 px-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm outline-none focus:ring-2 focus:ring-indigo-500/40 focus:bg-white transition-all font-medium"
            />
            <button
              type="submit"
              disabled={!newCategoryName.trim()}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-xs shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>科目を追加</span>
            </button>
          </form>
        </div>

        {/* Category List */}
        <div className="p-6 overflow-y-auto flex-1 divide-y divide-slate-100">
          {currentList.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              登録されている科目がありません。上のフォームから登録してください。
            </div>
          ) : (
            currentList.map((cat, index) => {
              const isEditing = editingCategory === cat;
              const isExpanded = expandedCategory === cat;
              const catSubCategories = subCategories[cat] || [];
              const usedCount = records.filter((r) => r.category === cat).length;

              return (
                <div
                  key={`${activeTab}-${cat}-${index}`}
                  className="py-2.5 transition-colors"
                >
                  <div className="flex items-center justify-between gap-3 hover:bg-slate-50/80 px-2 py-1 rounded-lg">
                    {isEditing ? (
                      <div className="flex-1 flex items-center gap-2">
                        <input
                          type="text"
                          value={editInputValue}
                          onChange={(e) => setEditInputValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveEdit(cat);
                            if (e.key === 'Escape') setEditingCategory(null);
                          }}
                          autoFocus
                          className="flex-1 border border-indigo-500 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold outline-none bg-white shadow-xs"
                        />
                        <button
                          onClick={() => handleSaveEdit(cat)}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>保存</span>
                        </button>
                        <button
                          onClick={() => setEditingCategory(null)}
                          className="px-2.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                        >
                          キャンセル
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2.5 flex-1 min-w-0">
                          {/* Toggle Expand SubCategories */}
                          <button
                            onClick={() =>
                              setExpandedCategory(isExpanded ? null : cat)
                            }
                            className="p-1 hover:bg-slate-200 rounded text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                            title="細目（サブカテゴリ）の管理を表示/非表示"
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-4 w-4 text-indigo-600" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </button>

                          <span className="w-6 text-center text-xs font-mono text-slate-400 font-bold">
                            {index + 1}
                          </span>
                          <span className="font-bold text-xs sm:text-sm text-slate-800 truncate">
                            {cat}
                          </span>

                          {/* SubCategory badge count */}
                          <button
                            onClick={() =>
                              setExpandedCategory(isExpanded ? null : cat)
                            }
                            className="flex items-center gap-1 text-[11px] bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-medium transition-colors cursor-pointer border border-indigo-200/60"
                          >
                            <Layers className="h-3 w-3" />
                            <span>細目 {catSubCategories.length}件</span>
                          </button>

                          {usedCount > 0 && (
                            <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-mono">
                              {usedCount}件使用中
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {/* Move Up */}
                          <button
                            onClick={() => handleMove(index, 'up')}
                            disabled={index === 0}
                            className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-200 transition-colors cursor-pointer"
                            title="上へ移動"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>

                          {/* Move Down */}
                          <button
                            onClick={() => handleMove(index, 'down')}
                            disabled={index === currentList.length - 1}
                            className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-200 transition-colors cursor-pointer"
                            title="下へ移動"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>

                          {/* Edit Button */}
                          <button
                            onClick={() => handleStartEdit(cat)}
                            className="p-1.5 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded transition-colors cursor-pointer"
                            title="科目名を編集"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>

                          {/* Delete Button */}
                          <button
                            onClick={() => handleDelete(cat)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                            title="科目を削除"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Expanded Sub-Categories Section */}
                  {isExpanded && (
                    <div className="mt-2 ml-8 p-3.5 bg-slate-50 border border-indigo-100 rounded-xl space-y-2.5 animate-in fade-in duration-150">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                        <span className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                          <Layers className="h-3.5 w-3.5 text-indigo-600" />
                          【{cat}】の細目（サブカテゴリ）一覧
                        </span>
                        <span className="text-[10px] text-slate-400">
                          ※入力・帳簿記帳時に細目として選択できます
                        </span>
                      </div>

                      {/* Existing Sub-Categories List */}
                      {catSubCategories.length === 0 ? (
                        <p className="text-slate-400 text-[11px] py-1 italic">
                          細目が登録されていません。下記フォームより追加してください。
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {catSubCategories.map((sub, sIdx) => {
                            const isSubEditing =
                              editingSubCategory?.category === cat &&
                              editingSubCategory?.index === sIdx;

                            return (
                              <div
                                key={`sub-${cat}-${sIdx}`}
                                className="flex items-center justify-between bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs shadow-2xs"
                              >
                                {isSubEditing ? (
                                  <div className="flex-1 flex items-center gap-2">
                                    <input
                                      type="text"
                                      value={subEditInputValue}
                                      onChange={(e) =>
                                        setSubEditInputValue(e.target.value)
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter')
                                          handleSaveSubEdit(cat, sIdx, sub);
                                        if (e.key === 'Escape')
                                          setEditingSubCategory(null);
                                      }}
                                      autoFocus
                                      className="flex-1 border border-indigo-400 rounded px-2 py-0.5 text-xs outline-none"
                                    />
                                    <button
                                      onClick={() =>
                                        handleSaveSubEdit(cat, sIdx, sub)
                                      }
                                      className="px-2 py-0.5 bg-emerald-600 text-white rounded text-[11px] font-bold"
                                    >
                                      保存
                                    </button>
                                  </div>
                                ) : (
                                  <>
                                    <span className="font-semibold text-slate-700">
                                      └ {sub}
                                    </span>
                                    <div className="flex items-center gap-1">
                                      <button
                                        onClick={() =>
                                          handleMoveSub(cat, sIdx, 'up')
                                        }
                                        disabled={sIdx === 0}
                                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-100"
                                        title="上へ"
                                      >
                                        <ArrowUp className="h-3 w-3" />
                                      </button>
                                      <button
                                        onClick={() =>
                                          handleMoveSub(cat, sIdx, 'down')
                                        }
                                        disabled={
                                          sIdx === catSubCategories.length - 1
                                        }
                                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-100"
                                        title="下へ"
                                      >
                                        <ArrowDown className="h-3 w-3" />
                                      </button>
                                      <button
                                        onClick={() =>
                                          handleStartSubEdit(cat, sIdx, sub)
                                        }
                                        className="p-1 text-indigo-600 hover:bg-indigo-50 rounded"
                                        title="細目を編集"
                                      >
                                        <Edit2 className="h-3 w-3" />
                                      </button>
                                      <button
                                        onClick={() =>
                                          handleDeleteSubCategory(cat, sub)
                                        }
                                        className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                                        title="細目を削除"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Add Sub-Category Inline Form */}
                      <div className="pt-1 flex gap-2">
                        <input
                          type="text"
                          value={newSubCategoryName}
                          onChange={(e) => setNewSubCategoryName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddSubCategory(cat);
                            }
                          }}
                          placeholder={`「${cat}」に細目を追加 (例: 消耗品費, 文具代)`}
                          className="flex-1 px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs outline-none focus:border-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddSubCategory(cat)}
                          disabled={!newSubCategoryName.trim()}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 shrink-0"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>細目追加</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center shrink-0">
          <button
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-500 hover:text-slate-800 font-medium hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            title="初期の標準科目セットを復元"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>初期状態に戻す</span>
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs sm:text-sm rounded-xl transition-all cursor-pointer"
          >
            完了
          </button>
        </div>
      </div>
    </div>
  );
};
