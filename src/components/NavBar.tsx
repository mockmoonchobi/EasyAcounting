import React from 'react';
import {
  Search,
  Trash2,
  BarChart3,
  FileSpreadsheet,
  Printer,
  Receipt,
  X,
  PlusCircle,
  Tag,
} from 'lucide-react';

interface NavBarProps {
  onOpenSearchModal: () => void;
  onOpenCategoryModal: () => void;
  onOpenReport: () => void;
  onOpenDetailedReport: () => void;
  onOpenPrintLedger: () => void;
  onOpenVoucher: () => void;
  onAddNewRecord: () => void;
  selectedRecordId: string | null;
  quickSearchText: string;
  setQuickSearchText: (text: string) => void;
  activeCategoryFilter: string | null;
  onClearCategoryFilter: () => void;
}

export const NavBar: React.FC<NavBarProps> = ({
  onOpenSearchModal,
  onOpenCategoryModal,
  onOpenReport,
  onOpenDetailedReport,
  onOpenPrintLedger,
  onOpenVoucher,
  onAddNewRecord,
  selectedRecordId,
  quickSearchText,
  setQuickSearchText,
  activeCategoryFilter,
  onClearCategoryFilter,
}) => {
  return (
    <nav className="min-h-12 py-2 px-3 sm:px-6 bg-white/50 backdrop-blur-md border-b border-white/20 shrink-0 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
      {/* Scrollable Action Buttons on Mobile */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar touch-pan-x">
        {/* Search Button */}
        <button
          onClick={onOpenSearchModal}
          className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 active:scale-95 transition-all shadow-xs cursor-pointer shrink-0"
        >
          <Search className="h-3.5 w-3.5" />
          <span>検索</span>
        </button>

        {/* Category Management Button */}
        <button
          onClick={onOpenCategoryModal}
          className="flex items-center gap-1 px-3 py-1.5 bg-white/90 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-white hover:text-indigo-600 hover:border-indigo-300 transition-all shadow-2xs cursor-pointer shrink-0"
          title="科目の追加・編集管理"
        >
          <Tag className="h-3.5 w-3.5 text-indigo-500" />
          <span>科目管理</span>
        </button>

        <div className="w-px h-5 bg-slate-300/80 mx-0.5 shrink-0 self-center" />

        {/* Report Button */}
        <button
          onClick={onOpenReport}
          className="flex items-center gap-1 px-3 py-1.5 bg-white/90 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-white hover:text-indigo-600 hover:border-indigo-300 transition-all shadow-2xs cursor-pointer shrink-0"
        >
          <BarChart3 className="h-3.5 w-3.5 text-slate-500" />
          <span>レポート</span>
        </button>

        {/* Detailed Report Button */}
        <button
          onClick={onOpenDetailedReport}
          className="flex items-center gap-1 px-3 py-1.5 bg-white/90 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-white hover:text-indigo-600 hover:border-indigo-300 transition-all shadow-2xs cursor-pointer shrink-0"
        >
          <FileSpreadsheet className="h-3.5 w-3.5 text-slate-500" />
          <span className="hidden sm:inline">詳細レポート</span>
          <span className="sm:hidden">詳細</span>
        </button>

        {/* Print Ledger Button */}
        <button
          onClick={onOpenPrintLedger}
          className="flex items-center gap-1 px-3 py-1.5 bg-white/90 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-white hover:text-indigo-600 hover:border-indigo-300 transition-all shadow-2xs cursor-pointer shrink-0"
          title="会計帳簿の印刷・閲覧"
        >
          <Printer className="h-3.5 w-3.5 text-slate-500" />
          <span>帳簿</span>
        </button>

        {/* Voucher Button */}
        <button
          onClick={onOpenVoucher}
          disabled={!selectedRecordId}
          className={`flex items-center gap-1 px-3 py-1.5 border rounded-lg text-xs font-medium transition-all shadow-2xs shrink-0 ${
            selectedRecordId
              ? 'bg-white/90 border-slate-300 text-slate-700 hover:bg-white hover:text-indigo-600 hover:border-indigo-300 cursor-pointer'
              : 'bg-slate-100/60 border-slate-200 text-slate-400 opacity-60 cursor-not-allowed'
          }`}
          title={selectedRecordId ? '選択中の伝票を発行' : '伝票を発行する行を選択してください'}
        >
          <Receipt className="h-3.5 w-3.5" />
          <span>伝票</span>
        </button>
      </div>

      {/* Active Category Filter Tag & Quick Search Input */}
      <div className="flex items-center gap-2 justify-between md:justify-end shrink-0">
        {activeCategoryFilter && (
          <div className="flex items-center gap-1 px-2.5 py-1 bg-indigo-100 text-indigo-800 rounded-full text-xs font-medium border border-indigo-200 animate-in fade-in shrink-0">
            <span>科目: <strong>{activeCategoryFilter}</strong></span>
            <button
              onClick={onClearCategoryFilter}
              className="p-0.5 hover:bg-indigo-200 rounded-full transition-colors cursor-pointer"
              title="絞り込みを解除"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        <div className="relative flex-1 md:w-52 md:flex-none">
          <input
            type="text"
            value={quickSearchText}
            onChange={(e) => setQuickSearchText(e.target.value)}
            placeholder="科目・備考・取扱番号で検索..."
            className="w-full pl-8 pr-7 py-1.5 bg-white/80 border border-slate-300/80 rounded-full text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:bg-white transition-all"
          />
          <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-slate-400 pointer-events-none" />
          {quickSearchText && (
            <button
              onClick={() => setQuickSearchText('')}
              className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </nav>
  );
};
