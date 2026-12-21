import React from 'react';
import { BookOpen, Building2, Upload, Download } from 'lucide-react';

interface HeaderProps {
  organizationName: string;
  onUpdateOrganizationName: (name: string) => void;
  onOpenExcelImport: () => void;
  onOpenExcelExport: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  organizationName,
  onUpdateOrganizationName,
  onOpenExcelImport,
  onOpenExcelExport,
}) => {
  return (
    <header className="min-h-14 sm:h-16 py-2.5 px-3 sm:px-6 bg-white/70 backdrop-blur-xl border-b border-white/40 shadow-xs shrink-0 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
      {/* Left Branding & Org Name */}
      <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
        <div className="w-8 h-8 sm:w-10 sm:h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0">
          <BookOpen className="h-4 w-4 sm:h-5 sm:w-5" />
        </div>
        <div>
          <h1 className="text-base sm:text-xl font-bold tracking-tight text-slate-900 flex items-center gap-1.5">
            <span>会計管理</span>
            <span className="text-emerald-700 font-semibold text-[10px] sm:text-xs bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200">
              Excel入出力
            </span>
          </h1>
        </div>

        {/* Organization Name Input */}
        <div className="flex items-center gap-1 bg-slate-100/90 hover:bg-white focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500/30 transition-all px-2.5 py-1 rounded-lg border border-slate-300/80">
          <Building2 className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 shrink-0">
            組織:
          </span>
          <input
            type="text"
            value={organizationName}
            onChange={(e) => onUpdateOrganizationName(e.target.value)}
            placeholder="組織名を入力..."
            className="bg-transparent text-xs font-bold text-slate-900 outline-none w-20 sm:w-28 focus:w-32 sm:focus:w-40 transition-all"
            title="伝票・レポートの表題に印字される組織名"
          />
        </div>
      </div>

      {/* Right Excel Import / Export Actions */}
      <div className="flex items-center gap-2 ml-auto sm:ml-0">
        <button
          type="button"
          onClick={onOpenExcelImport}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-300 hover:border-indigo-300 rounded-lg text-xs font-semibold transition-all shadow-2xs active:scale-95 cursor-pointer"
          title="Excelファイル (.xlsx) から帳簿・科目・組織名を読み込む"
        >
          <Upload className="h-3.5 w-3.5 text-indigo-600" />
          <span className="hidden sm:inline">Excel読み込み</span>
          <span className="sm:hidden">読込</span>
        </button>

        <button
          type="button"
          onClick={onOpenExcelExport}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-all shadow-xs active:scale-95 cursor-pointer"
          title="帳簿・科目・組織名をExcelファイル (.xlsx) に保存"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Excel書き出し</span>
          <span className="sm:hidden">書出</span>
        </button>
      </div>
    </header>
  );
};
