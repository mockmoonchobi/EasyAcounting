import React, { useState } from 'react';
import { Calendar, X } from 'lucide-react';

interface YearModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitYear: (year: number) => void;
  title?: string;
  description?: string;
}

export const YearModal: React.FC<YearModalProps> = ({
  isOpen,
  onClose,
  onSubmitYear,
  title = 'レポート作成',
  description = '作成する年度を入力してください。\n(4月1日期首、3月31日締め)',
}) => {
  const [year, setYear] = useState<number>(new Date().getFullYear());

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (year && year > 1900 && year < 2100) {
      onSubmitYear(year);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[3px] p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6 border border-white/60 ring-1 ring-black/5 relative">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 rounded-full p-1 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <h3 className="text-lg font-bold text-slate-900 mb-1 flex items-center gap-2">
          <Calendar className="h-5 w-5 text-indigo-600" />
          {title}
        </h3>

        <p className="text-xs text-slate-500 mb-6 whitespace-pre-line leading-relaxed">
          {description}
        </p>

        <form onSubmit={handleSubmit}>
          <div className="mb-6">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              対象年度 (Fiscal Year)
            </label>
            <div className="relative flex items-center">
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(parseInt(e.target.value, 10) || 0)}
                min={2000}
                max={2099}
                required
                className="w-full text-2xl font-black text-slate-900 bg-slate-50 border-b-2 border-indigo-600 p-2 outline-none focus:bg-indigo-50/50 transition-colors font-mono"
              />
              <span className="absolute right-3 text-slate-500 font-bold text-sm pointer-events-none">
                年度
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              期間: {year}年4月1日 〜 {year + 1}年3月31日
            </p>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm shadow-md shadow-indigo-200 hover:bg-indigo-700 active:scale-98 transition-all cursor-pointer"
            >
              作成する
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 font-bold text-sm hover:bg-slate-200 transition-all cursor-pointer"
            >
              キャンセル
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
