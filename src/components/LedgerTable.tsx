import React, { useState, useRef, useEffect } from 'react';
import { LedgerRecord, SortField, SortOrder } from '../types';
import { ALL_CATEGORIES, formatCurrency, isIncomeCategory, formatDateStr, getTodayDateStr } from '../constants';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Plus,
  Check,
  RotateCcw,
  LayoutList,
  Table as TableIcon,
  Tag,
  Calendar,
  DollarSign,
  PlusCircle,
  X,
  Edit2,
  Trash2,
} from 'lucide-react';

interface LedgerTableProps {
  records: LedgerRecord[];
  selectedRecordId: string | null;
  onSelectRecord: (id: string) => void;
  onUpdateRecord: (updated: LedgerRecord) => void;
  onDeleteRecord?: (id: string) => void;
  onAddRecord: (newRecord: Omit<LedgerRecord, 'id' | 'balance'>) => void;
  sortField: SortField | null;
  sortOrder: SortOrder;
  onToggleSort: (field: SortField) => void;
  onResetSort?: () => void;
  totalIncome: number;
  totalExpense: number;
  finalBalance: number;
  filteredCategory: string | null;
  incomeCategories?: string[];
  expenseCategories?: string[];
  allCategories?: string[];
  subCategories?: Record<string, string[]>;
}

export const LedgerTable: React.FC<LedgerTableProps> = ({
  records,
  selectedRecordId,
  onSelectRecord,
  onUpdateRecord,
  onDeleteRecord,
  onAddRecord,
  sortField,
  sortOrder,
  onToggleSort,
  onResetSort,
  totalIncome,
  totalExpense,
  finalBalance,
  filteredCategory,
  incomeCategories = ALL_CATEGORIES.slice(0, 6),
  expenseCategories = ALL_CATEGORIES.slice(6),
  allCategories = ALL_CATEGORIES,
  subCategories = {},
}) => {
  // Mobile layout state: 'card' for mobile friendly cards, 'table' for traditional grid
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');

  // Scroll container ref for auto-scrolling to the bottom (newest record / input form)
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [records.length, viewMode]);

  // New record form state
  const [newDate, setNewDate] = useState(getTodayDateStr());
  const [newPassbookNumber, setNewPassbookNumber] = useState('');
  const [newCategory, setNewCategory] = useState(allCategories[0] || '');
  const [newSubCategory, setNewSubCategory] = useState('');
  const [newRemarks, setNewRemarks] = useState('');
  const [newIncomeAmount, setNewIncomeAmount] = useState<number | ''>('');
  const [newExpenseAmount, setNewExpenseAmount] = useState<number | ''>('');
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);

  const handleAddNewRow = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const inc = typeof newIncomeAmount === 'number' ? newIncomeAmount : 0;
    const exp = typeof newExpenseAmount === 'number' ? newExpenseAmount : 0;
    const formattedDate = formatDateStr(newDate) || getTodayDateStr();

    if (!newDate || (!inc && !exp && !newRemarks && !newPassbookNumber.trim())) return;

    onAddRecord({
      date: formattedDate,
      passbookNumber: newPassbookNumber.trim() || undefined,
      category: newCategory,
      subCategory: newSubCategory || undefined,
      type: isIncomeCategory(newCategory, incomeCategories) ? 'income' : 'expense',
      remarks: newRemarks || '新規入力',
      incomeAmount: inc,
      expenseAmount: exp,
      unitPrice: inc > 0 ? inc : exp,
      quantity: 1,
      subtotal: inc > 0 ? inc : exp,
      voucherRemarks: newRemarks,
    });

    // Reset inputs
    setNewPassbookNumber('');
    setNewSubCategory('');
    setNewRemarks('');
    setNewIncomeAmount('');
    setNewExpenseAmount('');
    setNewDate(formattedDate);
  };

  const handleCategoryChangeNewRow = (cat: string) => {
    setNewCategory(cat);
    const availableSubs = subCategories[cat] || [];
    setNewSubCategory(availableSubs[0] || '');
    if (isIncomeCategory(cat, incomeCategories)) {
      if (newExpenseAmount) {
        setNewIncomeAmount(newExpenseAmount);
        setNewExpenseAmount('');
      }
    } else {
      if (newIncomeAmount) {
        setNewExpenseAmount(newIncomeAmount);
        setNewIncomeAmount('');
      }
    }
  };

  return (
    <div className="h-full bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/50 flex flex-col overflow-hidden">
      {/* Mobile Control Header & View Switcher */}
      <div className="bg-slate-800 text-white px-3 py-2 sm:px-4 sm:py-2.5 flex items-center justify-between gap-2 shrink-0 border-b border-slate-700">
        <div className="flex items-center gap-2">
          {/* View Mode Toggle Switch */}
          <div className="bg-slate-700/80 p-0.5 rounded-lg flex items-center text-xs font-semibold border border-slate-600">
            <button
              type="button"
              onClick={() => setViewMode('card')}
              className={`px-2.5 py-1 rounded-md transition-all flex items-center gap-1 cursor-pointer ${
                viewMode === 'card'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
              <span>カード</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-2.5 py-1 rounded-md transition-all flex items-center gap-1 cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <TableIcon className="h-3.5 w-3.5" />
              <span>表表示</span>
            </button>
          </div>

          {/* Quick Sort / Reset */}
          {sortField && onResetSort && (
            <button
              type="button"
              onClick={onResetSort}
              className="flex items-center gap-1 text-[11px] bg-indigo-500/30 hover:bg-indigo-500/50 text-indigo-200 px-2 py-1 rounded-md transition-colors cursor-pointer border border-indigo-400/30"
              title="入力順に戻す"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden sm:inline">入力順に戻す</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area: Cards View or Table View */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto min-h-0">
        {/* CARD VIEW (Great for Mobile) */}
        {viewMode === 'card' && (
          <div className="p-3 sm:p-4 space-y-3">
            {records.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs bg-white/50 rounded-xl border border-dashed border-slate-200">
                表示できる会計レコードがありません。下記フォームより新規入力できます。
              </div>
            ) : (
              records.map((rec) => {
                const isSelected = selectedRecordId === rec.id;
                const isEditing = editingRecordId === rec.id;
                const isIncome = isIncomeCategory(rec.category, incomeCategories);

                return (
                  <div
                    key={rec.id}
                    onClick={() => onSelectRecord(rec.id)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer relative ${
                      isSelected
                        ? 'bg-indigo-50/90 border-indigo-400 shadow-md ring-2 ring-indigo-500/20'
                        : 'bg-white border-slate-200/80 hover:border-indigo-200 shadow-xs'
                    }`}
                  >
                    {isEditing ? (
                      /* Card Inline Editing Form */
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          onUpdateRecord({ ...rec, date: formatDateStr(rec.date) });
                          setEditingRecordId(null);
                        }}
                        className="space-y-2.5 pt-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[10px] font-bold text-slate-500 block mb-0.5">年月日</label>
                            <input
                              type="text"
                              value={rec.date}
                              onChange={(e) => onUpdateRecord({ ...rec, date: e.target.value })}
                              onBlur={(e) => onUpdateRecord({ ...rec, date: formatDateStr(e.target.value) })}
                              onFocus={(e) => e.target.select()}
                              placeholder="2026/4/1"
                              className="w-full bg-slate-50 border border-slate-300 rounded px-2 py-1 text-xs font-mono font-bold"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-500 block mb-0.5">通帳取扱番号</label>
                            <input
                              type="text"
                              value={rec.passbookNumber || ''}
                              onChange={(e) => onUpdateRecord({ ...rec, passbookNumber: e.target.value })}
                              placeholder="例: 001234"
                              className="w-full bg-slate-50 border border-slate-300 rounded px-2 py-1 text-xs font-mono font-bold"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-500 block mb-0.5">科目</label>
                          <select
                            value={rec.category}
                            onChange={(e) => {
                              const newCat = e.target.value;
                              const inc = isIncomeCategory(newCat, incomeCategories)
                                ? rec.incomeAmount || rec.expenseAmount
                                : 0;
                              const exp = !isIncomeCategory(newCat, incomeCategories)
                                ? rec.expenseAmount || rec.incomeAmount
                                : 0;
                              const availableSubs = subCategories[newCat] || [];
                              onUpdateRecord({
                                ...rec,
                                category: newCat,
                                subCategory: availableSubs[0] || '',
                                type: isIncomeCategory(newCat, incomeCategories) ? 'income' : 'expense',
                                incomeAmount: inc,
                                expenseAmount: exp,
                              });
                            }}
                            className="w-full bg-slate-50 border border-slate-300 rounded px-2 py-1 text-xs font-bold"
                          >
                            <optgroup label="【収入科目】">
                              {incomeCategories.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label="【支出科目】">
                              {expenseCategories.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </optgroup>
                          </select>
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-500 block mb-0.5">備考・メモ</label>
                          <input
                            type="text"
                            value={rec.remarks}
                            onChange={(e) => onUpdateRecord({ ...rec, remarks: e.target.value })}
                            className="w-full bg-slate-50 border border-slate-300 rounded px-2 py-1 text-xs"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[10px] font-bold text-emerald-600 block mb-0.5">収入額 (円)</label>
                            <input
                              type="number"
                              value={rec.incomeAmount || ''}
                              onChange={(e) => {
                                const val = parseInt(e.target.value, 10) || 0;
                                onUpdateRecord({ ...rec, incomeAmount: val, expenseAmount: 0 });
                              }}
                              className="w-full bg-emerald-50/50 border border-emerald-300 rounded px-2 py-1 text-xs font-mono font-bold text-emerald-800"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-rose-600 block mb-0.5">支出額 (円)</label>
                            <input
                              type="number"
                              value={rec.expenseAmount || ''}
                              onChange={(e) => {
                                const val = parseInt(e.target.value, 10) || 0;
                                onUpdateRecord({ ...rec, expenseAmount: val, incomeAmount: 0 });
                              }}
                              className="w-full bg-rose-50/50 border border-rose-300 rounded px-2 py-1 text-xs font-mono font-bold text-rose-800"
                            />
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onDeleteRecord) onDeleteRecord(rec.id);
                              setEditingRecordId(null);
                            }}
                            className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>削除</span>
                          </button>
                          <button
                            type="submit"
                            className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>完了</span>
                          </button>
                        </div>
                      </form>
                    ) : (
                      /* Card Normal View */
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] font-mono text-slate-500 font-bold bg-slate-100 px-2 py-0.5 rounded">
                              {formatDateStr(rec.date)}
                            </span>
                            {rec.passbookNumber && (
                              <span className="text-[11px] font-mono text-indigo-700 font-semibold bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                                取扱No.{rec.passbookNumber}
                              </span>
                            )}
                            <span
                              className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                                isIncome
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : 'bg-rose-50 text-rose-800 border-rose-200'
                              }`}
                            >
                              {rec.category}
                            </span>
                            {rec.subCategory && (
                              <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200 font-medium">
                                └ {rec.subCategory}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingRecordId(rec.id);
                              }}
                              className="p-1 text-slate-400 hover:text-indigo-600 rounded transition-colors cursor-pointer"
                              title="編集"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onDeleteRecord) onDeleteRecord(rec.id);
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                              title="削除"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="text-xs text-slate-700 font-medium mb-3 line-clamp-2">
                          {rec.remarks || <span className="text-slate-400 italic">(備考なし)</span>}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold block">金額</span>
                            {rec.incomeAmount > 0 ? (
                              <span className="text-base font-extrabold text-emerald-600 font-mono">
                                {formatCurrency(rec.incomeAmount)}
                              </span>
                            ) : rec.expenseAmount > 0 ? (
                              <span className="text-base font-extrabold text-rose-600 font-mono">
                                {formatCurrency(rec.expenseAmount)}
                              </span>
                            ) : (
                              <span className="text-sm font-bold text-slate-400 font-mono">¥0</span>
                            )}
                          </div>

                          <div className="text-right">
                            <span className="text-[10px] text-slate-400 font-bold block">累積残高</span>
                            <span className="text-sm font-black text-slate-900 font-mono">
                              {formatCurrency(rec.balance)}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {/* Persistent New Record Entry Card at the end of the list */}
            <form
              onSubmit={handleAddNewRow}
              className="p-3.5 rounded-xl border-2 border-indigo-200 bg-indigo-50/60 shadow-xs space-y-3 mt-4"
            >
              <div className="flex items-center justify-between border-b border-indigo-100 pb-2">
                <span className="text-xs font-bold text-indigo-900 flex items-center gap-1">
                  <PlusCircle className="h-4 w-4 text-indigo-600" />
                  新規レコード入力
                </span>
                <span className="text-[10px] text-indigo-600 font-semibold bg-indigo-100 px-2 py-0.5 rounded-full">
                  いつでも入力可能
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-0.5">年月日</label>
                  <input
                    type="text"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    onBlur={(e) => setNewDate(formatDateStr(e.target.value))}
                    onFocus={(e) => e.target.select()}
                    placeholder="YYYY/M/D"
                    className="w-full bg-white border border-indigo-300 rounded px-2 py-1 text-xs font-mono font-bold outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-0.5">通帳取扱番号</label>
                  <input
                    type="text"
                    value={newPassbookNumber}
                    onChange={(e) => setNewPassbookNumber(e.target.value)}
                    placeholder="例: 001234"
                    className="w-full bg-white border border-indigo-300 rounded px-2 py-1 text-xs font-mono font-bold outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-600 block mb-0.5">勘定科目</label>
                <select
                  value={newCategory}
                  onChange={(e) => handleCategoryChangeNewRow(e.target.value)}
                  className="w-full bg-white border border-indigo-300 rounded px-2 py-1 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/30"
                >
                  <optgroup label="【収入科目】">
                    {incomeCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="【支出科目】">
                    {expenseCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              {subCategories[newCategory] && subCategories[newCategory].length > 0 && (
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-0.5">細目 (サブカテゴリー)</label>
                  <select
                    value={newSubCategory}
                    onChange={(e) => setNewSubCategory(e.target.value)}
                    className="w-full bg-white border border-indigo-200 rounded px-2 py-1 text-xs text-slate-700 outline-none"
                  >
                    <option value="">(なし)</option>
                    {subCategories[newCategory].map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-[10px] font-bold text-slate-600 block mb-0.5">備考・メモ</label>
                <input
                  type="text"
                  value={newRemarks}
                  onChange={(e) => setNewRemarks(e.target.value)}
                  placeholder="備考を入力..."
                  className="w-full bg-white border border-indigo-300 rounded px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-emerald-700 block mb-0.5">収入額 (円)</label>
                  <input
                    type="number"
                    value={newIncomeAmount}
                    onChange={(e) => {
                      const val = e.target.value === '' ? '' : parseInt(e.target.value, 10);
                      setNewIncomeAmount(val);
                      if (val !== '') setNewExpenseAmount('');
                    }}
                    disabled={!isIncomeCategory(newCategory, incomeCategories)}
                    placeholder={isIncomeCategory(newCategory, incomeCategories) ? '金額を入力' : '―'}
                    className="w-full bg-white border border-emerald-300 rounded px-2 py-1 text-xs font-mono font-bold text-emerald-800 outline-none focus:ring-2 focus:ring-emerald-500/30 disabled:bg-slate-100 disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-rose-700 block mb-0.5">支出額 (円)</label>
                  <input
                    type="number"
                    value={newExpenseAmount}
                    onChange={(e) => {
                      const val = e.target.value === '' ? '' : parseInt(e.target.value, 10);
                      setNewExpenseAmount(val);
                      if (val !== '') setNewIncomeAmount('');
                    }}
                    disabled={isIncomeCategory(newCategory, incomeCategories)}
                    placeholder={!isIncomeCategory(newCategory, incomeCategories) ? '金額を入力' : '―'}
                    className="w-full bg-white border border-rose-300 rounded px-2 py-1 text-xs font-mono font-bold text-rose-800 outline-none focus:ring-2 focus:ring-rose-500/30 disabled:bg-slate-100 disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="pt-1 flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-xs cursor-pointer transition-colors flex items-center gap-1"
                >
                  <Plus className="h-4 w-4" />
                  <span>レコード追加</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TABLE VIEW (Horizontal Scroll Wrapper) */}
        {viewMode === 'table' && (
          <div className="overflow-x-auto min-w-full">
            <div className="min-w-[780px]">
              {/* Header */}
              <div className="sticky top-0 z-20 flex bg-slate-800 text-white font-medium text-xs shrink-0 select-none border-b border-slate-700 shadow-xs">
                <button
                  onClick={() => onToggleSort('date')}
                  className="w-28 px-3 py-2.5 flex items-center gap-1 border-r border-slate-700 hover:bg-slate-700 transition-colors text-left font-bold cursor-pointer"
                >
                  <span>年月日</span>
                  {sortField === 'date' && (
                    sortOrder === 'asc' ? <ArrowUp className="h-3 w-3 text-indigo-400" /> : <ArrowDown className="h-3 w-3 text-indigo-400" />
                  )}
                </button>

                <div
                  title="通帳取扱番号"
                  className="w-16 px-1.5 py-2.5 flex items-center justify-center border-r border-slate-700 font-bold shrink-0"
                >
                  <span>通帳</span>
                </div>

                <button
                  onClick={() => onToggleSort('category')}
                  className="w-40 px-3 py-2.5 flex items-center gap-1 border-r border-slate-700 hover:bg-slate-700 transition-colors text-left font-bold cursor-pointer"
                >
                  <span>科目</span>
                  {sortField === 'category' && (
                    sortOrder === 'asc' ? <ArrowUp className="h-3 w-3 text-indigo-400" /> : <ArrowDown className="h-3 w-3 text-indigo-400" />
                  )}
                </button>

                <div className="flex-1 min-w-[150px] px-3 py-2.5 flex items-center border-r border-slate-700 font-bold">
                  <span>備考</span>
                </div>

                <div className="w-28 sm:w-32 px-3 py-2.5 flex items-center justify-end border-r border-slate-700 font-bold text-emerald-300">
                  収入金額
                </div>

                <div className="w-28 sm:w-32 px-3 py-2.5 flex items-center justify-end border-r border-slate-700 font-bold text-rose-300">
                  支出金額
                </div>

                <div className="w-32 sm:w-36 px-3 py-2.5 flex items-center justify-end font-bold text-indigo-200">
                  残高
                </div>
              </div>

              {/* Table Rows */}
              <div className="divide-y divide-slate-100">
                {records.map((rec) => {
                  const isSelected = selectedRecordId === rec.id;
                  const isEditing = editingRecordId === rec.id;

                  if (isEditing) {
                    return (
                      <form
                        key={rec.id}
                        onSubmit={(e) => {
                          e.preventDefault();
                          onUpdateRecord({ ...rec, date: formatDateStr(rec.date) });
                          setEditingRecordId(null);
                        }}
                        className="flex text-xs bg-indigo-50/90 border-y-2 border-indigo-400 items-center shadow-xs"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {/* Editable Date */}
                        <div className="w-28 px-1.5 py-1.5 border-r border-indigo-200 bg-white flex items-center">
                          <input
                            type="text"
                            value={rec.date}
                            onChange={(e) => onUpdateRecord({ ...rec, date: e.target.value })}
                            onBlur={(e) => onUpdateRecord({ ...rec, date: formatDateStr(e.target.value) })}
                            onFocus={(e) => e.target.select()}
                            className="w-full font-mono text-xs border border-indigo-300 rounded px-1.5 py-1 font-bold outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>

                        {/* Editable Passbook Number */}
                        <div className="w-16 px-1 py-1.5 border-r border-indigo-200 bg-white flex items-center shrink-0">
                          <input
                            type="text"
                            value={rec.passbookNumber || ''}
                            onChange={(e) => onUpdateRecord({ ...rec, passbookNumber: e.target.value })}
                            placeholder="番号"
                            title="通帳取扱番号"
                            className="w-full font-mono text-xs text-center border border-indigo-300 rounded px-1 py-1 outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>

                        {/* Editable Category */}
                        <div className="w-40 px-1.5 py-1.5 border-r border-indigo-200 bg-white flex flex-col justify-center gap-1">
                          <select
                            value={rec.category}
                            onChange={(e) => {
                              const newCat = e.target.value;
                              const inc = isIncomeCategory(newCat, incomeCategories)
                                ? rec.incomeAmount || rec.expenseAmount
                                : 0;
                              const exp = !isIncomeCategory(newCat, incomeCategories)
                                ? rec.expenseAmount || rec.incomeAmount
                                : 0;
                              const availableSubs = subCategories[newCat] || [];
                              onUpdateRecord({
                                ...rec,
                                category: newCat,
                                subCategory: availableSubs[0] || '',
                                type: isIncomeCategory(newCat, incomeCategories) ? 'income' : 'expense',
                                incomeAmount: inc,
                                expenseAmount: exp,
                              });
                            }}
                            className="w-full text-xs font-bold border border-indigo-300 rounded px-1 py-0.5 outline-none text-slate-800"
                          >
                            <optgroup label="【収入科目】">
                              {incomeCategories.map((c) => (
                                <option key={c} value={c}>{c}</option>
                              ))}
                            </optgroup>
                            <optgroup label="【支出科目】">
                              {expenseCategories.map((c) => (
                                <option key={c} value={c}>{c}</option>
                              ))}
                            </optgroup>
                          </select>
                          {subCategories[rec.category] && subCategories[rec.category].length > 0 && (
                            <select
                              value={rec.subCategory || ''}
                              onChange={(e) => onUpdateRecord({ ...rec, subCategory: e.target.value })}
                              className="w-full text-[10px] border border-slate-200 rounded px-1 py-0.5 outline-none text-slate-600"
                            >
                              <option value="">(細目なし)</option>
                              {subCategories[rec.category].map((sub) => (
                                <option key={sub} value={sub}>{sub}</option>
                              ))}
                            </select>
                          )}
                        </div>

                        {/* Editable Remarks */}
                        <div className="flex-1 min-w-[150px] px-1.5 py-1.5 border-r border-indigo-200 bg-white flex items-center">
                          <input
                            type="text"
                            value={rec.remarks}
                            onChange={(e) => onUpdateRecord({ ...rec, remarks: e.target.value })}
                            className="w-full text-xs border border-indigo-300 rounded px-1.5 py-1 outline-none"
                            placeholder="備考・メモ..."
                          />
                        </div>

                        {/* Editable Income Amount */}
                        <div className="w-28 sm:w-32 px-1.5 py-1.5 border-r border-indigo-200 bg-white flex items-center justify-end">
                          <input
                            type="number"
                            value={rec.incomeAmount || ''}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10) || 0;
                              onUpdateRecord({ ...rec, incomeAmount: val, expenseAmount: 0 });
                            }}
                            disabled={!isIncomeCategory(rec.category, incomeCategories)}
                            className="w-full text-right font-mono text-xs font-bold text-emerald-800 border border-emerald-300 rounded px-1 py-1 outline-none disabled:opacity-30"
                            placeholder={isIncomeCategory(rec.category, incomeCategories) ? '収入' : '―'}
                          />
                        </div>

                        {/* Editable Expense Amount */}
                        <div className="w-28 sm:w-32 px-1.5 py-1.5 border-r border-indigo-200 bg-white flex items-center justify-end">
                          <input
                            type="number"
                            value={rec.expenseAmount || ''}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10) || 0;
                              onUpdateRecord({ ...rec, expenseAmount: val, incomeAmount: 0 });
                            }}
                            disabled={isIncomeCategory(rec.category, incomeCategories)}
                            className="w-full text-right font-mono text-xs font-bold text-rose-800 border border-rose-300 rounded px-1 py-1 outline-none disabled:opacity-30"
                            placeholder={!isIncomeCategory(rec.category, incomeCategories) ? '支出' : '―'}
                          />
                        </div>

                        {/* Actions (Delete & Done) */}
                        <div className="w-32 sm:w-36 px-2 py-1.5 flex items-center justify-end gap-1.5 bg-indigo-50/90">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onDeleteRecord) onDeleteRecord(rec.id);
                              setEditingRecordId(null);
                            }}
                            className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                            title="レコードを削除"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">削除</span>
                          </button>
                          <button
                            type="submit"
                            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>完了</span>
                          </button>
                        </div>
                      </form>
                    );
                  }

                  return (
                    <div
                      key={rec.id}
                      onClick={() => onSelectRecord(rec.id)}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        onSelectRecord(rec.id);
                        setEditingRecordId(rec.id);
                      }}
                      title="ダブルクリックで項目を編集・削除"
                      className={`flex text-xs transition-colors cursor-pointer select-none ${
                        isSelected
                          ? 'bg-indigo-100/80 text-indigo-950 font-medium'
                          : 'hover:bg-indigo-50/50 bg-white'
                      }`}
                    >
                      <div className="w-28 px-3 py-2 border-r border-slate-100 font-mono flex items-center">
                        {formatDateStr(rec.date)}
                      </div>

                      <div
                        title={rec.passbookNumber ? `通帳取扱番号: ${rec.passbookNumber}` : '通帳取扱番号'}
                        className="w-16 px-1.5 py-2 border-r border-slate-100 font-mono flex items-center justify-center text-slate-700 truncate shrink-0"
                      >
                        {rec.passbookNumber || <span className="text-slate-300">—</span>}
                      </div>

                      <div className="w-40 px-3 py-2 border-r border-slate-100 flex items-center">
                        <div className="truncate">
                          <span className="font-bold text-slate-800">{rec.category}</span>
                          {rec.subCategory && (
                            <span className="text-[10px] text-slate-500 block truncate">
                              └ {rec.subCategory}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex-1 min-w-[150px] px-3 py-2 border-r border-slate-100 flex items-center text-slate-700 truncate">
                        {rec.remarks}
                      </div>

                      <div className="w-28 sm:w-32 px-3 py-2 border-r border-slate-100 flex items-center justify-end font-mono">
                        {rec.incomeAmount > 0 ? (
                          <span className="font-bold text-emerald-700">
                            {formatCurrency(rec.incomeAmount)}
                          </span>
                        ) : (
                          <span className="text-slate-300">0</span>
                        )}
                      </div>

                      <div className="w-28 sm:w-32 px-3 py-2 border-r border-slate-100 flex items-center justify-end font-mono">
                        {rec.expenseAmount > 0 ? (
                          <span className="font-bold text-rose-600">
                            {formatCurrency(rec.expenseAmount)}
                          </span>
                        ) : (
                          <span className="text-slate-300">0</span>
                        )}
                      </div>

                      <div className="w-32 sm:w-36 px-3 py-2 flex items-center justify-end font-mono font-bold text-slate-900">
                        {formatCurrency(rec.balance)}
                      </div>
                    </div>
                  );
                })}

                {/* Always visible New Record Entry Row at the end of the table */}
                <form
                  onSubmit={handleAddNewRow}
                  className="flex text-xs bg-indigo-50/60 border-t-2 border-indigo-300 items-center transition-colors"
                >
                  {/* New Date */}
                  <div className="w-28 px-2 py-2 border-r border-indigo-100 bg-white">
                    <input
                      type="text"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      onBlur={(e) => setNewDate(formatDateStr(e.target.value))}
                      onFocus={(e) => e.target.select()}
                      placeholder="YYYY/M/D"
                      className="w-full font-mono text-xs outline-none bg-transparent"
                    />
                  </div>

                  {/* New Passbook Number */}
                  <div className="w-16 px-1 py-2 border-r border-indigo-100 bg-white shrink-0">
                    <input
                      type="text"
                      value={newPassbookNumber}
                      onChange={(e) => setNewPassbookNumber(e.target.value)}
                      placeholder="番号"
                      title="通帳取扱番号"
                      className="w-full font-mono text-xs text-center outline-none bg-transparent"
                    />
                  </div>

                  {/* New Category & SubCategory */}
                  <div className="w-40 px-2 py-1.5 border-r border-indigo-100 bg-white flex flex-col gap-1">
                    <select
                      value={newCategory}
                      onChange={(e) => handleCategoryChangeNewRow(e.target.value)}
                      className="w-full text-xs outline-none bg-transparent cursor-pointer font-bold text-slate-800"
                    >
                      <optgroup label="【収入科目】">
                        {incomeCategories.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="【支出科目】">
                        {expenseCategories.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </optgroup>
                    </select>

                    {subCategories[newCategory] && subCategories[newCategory].length > 0 && (
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-slate-400 font-mono">細目:</span>
                        <select
                          value={newSubCategory}
                          onChange={(e) => setNewSubCategory(e.target.value)}
                          className="flex-1 bg-indigo-50/50 border border-indigo-200 rounded px-1 py-0.5 text-[11px] outline-none text-slate-700 font-medium"
                        >
                          <option value="">(なし)</option>
                          {subCategories[newCategory].map((sub) => (
                            <option key={sub} value={sub}>
                              {sub}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* New Remarks */}
                  <div className="flex-1 min-w-[150px] px-2 py-2 border-r border-indigo-100 bg-white">
                    <input
                      type="text"
                      value={newRemarks}
                      onChange={(e) => setNewRemarks(e.target.value)}
                      placeholder="備考を入力..."
                      className="w-full text-xs outline-none bg-transparent"
                    />
                  </div>

                  {/* New Income Amount */}
                  <div className="w-28 sm:w-32 px-2 py-2 border-r border-indigo-100 bg-white text-right">
                    <input
                      type="number"
                      value={newIncomeAmount}
                      onChange={(e) => {
                        const val = e.target.value === '' ? '' : parseInt(e.target.value, 10);
                        setNewIncomeAmount(val);
                        if (val !== '') setNewExpenseAmount('');
                      }}
                      disabled={!isIncomeCategory(newCategory, incomeCategories)}
                      placeholder={isIncomeCategory(newCategory, incomeCategories) ? '収入額' : '―'}
                      className="w-full text-right font-mono text-xs outline-none bg-transparent disabled:opacity-30"
                    />
                  </div>

                  {/* New Expense Amount */}
                  <div className="w-28 sm:w-32 px-2 py-2 border-r border-indigo-100 bg-white text-right">
                    <input
                      type="number"
                      value={newExpenseAmount}
                      onChange={(e) => {
                        const val = e.target.value === '' ? '' : parseInt(e.target.value, 10);
                        setNewExpenseAmount(val);
                        if (val !== '') setNewIncomeAmount('');
                      }}
                      disabled={isIncomeCategory(newCategory, incomeCategories)}
                      placeholder={!isIncomeCategory(newCategory, incomeCategories) ? '支出額' : '―'}
                      className="w-full text-right font-mono text-xs outline-none bg-transparent disabled:opacity-30"
                    />
                  </div>

                  {/* Submit Action */}
                  <div className="w-32 sm:w-36 px-3 py-2 flex items-center justify-end bg-white">
                    <button
                      type="submit"
                      className="flex items-center gap-1 px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-semibold shadow-xs cursor-pointer transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>追加</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Table Footer / Summary Stats Bar */}
      <div className="bg-slate-900 text-white p-3 sm:px-6 rounded-b-2xl border-t border-slate-800 flex flex-wrap items-center justify-between gap-2.5 text-xs shrink-0">
        {filteredCategory && (
          <div className="text-[11px] font-bold text-indigo-300 bg-indigo-900/60 px-2 py-0.5 rounded border border-indigo-700 truncate">
            {filteredCategory}: {formatCurrency(finalBalance, true)}
          </div>
        )}

        <div className="flex items-center gap-3 sm:gap-8 justify-between w-full sm:w-auto">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">収入</span>
            <span className="text-xs sm:text-sm font-bold text-emerald-400 font-mono">
              {formatCurrency(totalIncome, true)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">支出</span>
            <span className="text-xs sm:text-sm font-bold text-rose-400 font-mono">
              {formatCurrency(totalExpense, true)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 pl-3 border-l border-slate-700">
            <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">残高</span>
            <span className="text-sm sm:text-base font-black text-white font-mono">
              {formatCurrency(finalBalance, true)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
