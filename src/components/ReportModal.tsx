import React from 'react';
import { LedgerRecord } from '../types';
import {
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
  formatCurrency,
  isInFiscalYear,
} from '../constants';
import { Home, Printer, PieChart } from 'lucide-react';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void; // メニュー画面に戻る
  year: number;
  records: LedgerRecord[];
  incomeCategories?: string[];
  expenseCategories?: string[];
  organizationName?: string;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  isOpen,
  onClose,
  year,
  records,
  incomeCategories = INCOME_CATEGORIES as string[],
  expenseCategories = EXPENSE_CATEGORIES as string[],
  organizationName = '',
}) => {
  if (!isOpen) return null;

  // Filter records in target fiscal year
  const fyRecords = records.filter((r) => isInFiscalYear(r.date, year));

  // Merge active categories with any category present in records
  const activeIncomeCats = Array.from(
    new Set([
      ...incomeCategories,
      ...fyRecords.filter((r) => r.type === 'income' || (r.incomeAmount && r.incomeAmount > 0)).map((r) => r.category),
    ])
  );

  const activeExpenseCats = Array.from(
    new Set([
      ...expenseCategories,
      ...fyRecords.filter((r) => r.type === 'expense' || (r.expenseAmount && r.expenseAmount > 0)).map((r) => r.category),
    ])
  );

  // Compute income totals by category & sub-category
  const incomeCategoryTotals = activeIncomeCats.map((cat) => {
    const catRecords = fyRecords.filter((r) => r.category === cat);
    const total = catRecords.reduce((sum, r) => sum + (r.incomeAmount || 0), 0);

    const subMap = new Map<string, number>();
    catRecords.forEach((r) => {
      if (r.incomeAmount && r.incomeAmount > 0) {
        const sub = r.subCategory?.trim() || '';
        if (sub) {
          subMap.set(sub, (subMap.get(sub) || 0) + r.incomeAmount);
        }
      }
    });

    const subTotals = Array.from(subMap.entries()).map(([subCategory, amt]) => ({
      subCategory,
      total: amt,
    }));

    return { category: cat, total, subTotals };
  });

  const totalIncome = incomeCategoryTotals.reduce((sum, c) => sum + c.total, 0);

  // Compute expense totals by category & sub-category
  const expenseCategoryTotals = activeExpenseCats.map((cat) => {
    const catRecords = fyRecords.filter((r) => r.category === cat);
    const total = catRecords.reduce((sum, r) => sum + (r.expenseAmount || 0), 0);

    const subMap = new Map<string, number>();
    catRecords.forEach((r) => {
      if (r.expenseAmount && r.expenseAmount > 0) {
        const sub = r.subCategory?.trim() || '';
        if (sub) {
          subMap.set(sub, (subMap.get(sub) || 0) + r.expenseAmount);
        }
      }
    });

    const subTotals = Array.from(subMap.entries()).map(([subCategory, amt]) => ({
      subCategory,
      total: amt,
    }));

    return { category: cat, total, subTotals };
  });

  const totalExpense = expenseCategoryTotals.reduce((sum, c) => sum + c.total, 0);
  const netBalance = totalIncome - totalExpense;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 print:p-0 print:bg-white print:fixed print:inset-0">
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200 print:shadow-none print:border-none print:rounded-none flex flex-col max-h-[90vh] print:max-h-none">
        {/* Top Control Bar (Hidden on print) */}
        <div className="px-6 py-4 bg-slate-800 text-white flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <PieChart className="h-5 w-5 text-indigo-400" />
            <h2 className="text-lg font-bold">
              {year}年度 会計総括レポート (4月1日〜3月31日)
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>印刷</span>
            </button>

            {/* メニューボタン - メニュー画面に戻る */}
            <button
              onClick={onClose}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer border border-slate-600"
            >
              <Home className="h-3.5 w-3.5" />
              <span>メニュー</span>
            </button>
          </div>
        </div>

        {/* Report Printable Content */}
        <div className="p-8 overflow-y-auto space-y-8 print:p-6">
          {/* Document Header */}
          <div className="text-center border-b-2 border-slate-800 pb-4">
            <h1 className="text-2xl font-black text-slate-900 tracking-wider">
              {organizationName ? `${organizationName} ` : ''}{year}年度 会計収支決算レポート
            </h1>
            <p className="text-xs text-slate-500 mt-1 font-mono">
              計算期間: {year}年4月1日 〜 {year + 1}年3月31日
            </p>
          </div>

          {/* Key Metrics Summary Cards */}
          <div className="grid grid-cols-3 gap-4 font-mono">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 print:bg-white print:border-black">
              <span className="text-xs font-bold text-emerald-800 print:text-black uppercase block mb-1">
                収入合計 (Total Income)
              </span>
              <span className="text-xl font-black text-emerald-700 print:text-black">
                {formatCurrency(totalIncome, true)}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 print:bg-white print:border-black">
              <span className="text-xs font-bold text-rose-800 print:text-black uppercase block mb-1">
                支出合計 (Total Expense)
              </span>
              <span className="text-xl font-black text-rose-700 print:text-black">
                {formatCurrency(totalExpense, true)}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 print:bg-white print:border-black">
              <span className="text-xs font-bold text-indigo-800 print:text-black uppercase block mb-1">
                差引当期収支 (Net Balance)
              </span>
              <span
                className={`text-xl font-black ${
                  netBalance >= 0 ? 'text-indigo-900 print:text-black' : 'text-rose-700 print:text-black'
                }`}
              >
                {formatCurrency(netBalance, true)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 print:grid-cols-2">
            {/* 収入の部 (Income Section) */}
            <div className="border border-slate-300 print:border-black rounded-xl overflow-hidden">
              <div className="bg-emerald-800 text-white font-bold px-4 py-2.5 text-sm flex justify-between items-center print:bg-transparent print:text-black print:border-b-2 print:border-black">
                <span>【 収入の部 】</span>
                <span className="text-xs font-mono font-normal">単位: 円</span>
              </div>
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 font-bold text-slate-700 print:bg-transparent print:text-black print:border-b-2 print:border-black">
                    <th className="px-4 py-2">科目名</th>
                    <th className="px-4 py-2 text-right">金額</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 print:divide-slate-400">
                  {incomeCategoryTotals.map((item) => (
                    <React.Fragment key={item.category}>
                      <tr className="hover:bg-slate-50 font-bold">
                        <td className="px-4 py-2.5 text-slate-900 print:text-black">
                          {item.category}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-slate-900 print:text-black">
                          {formatCurrency(item.total)}
                        </td>
                      </tr>
                      {item.subTotals.map((sub) => (
                        <tr
                          key={`${item.category}-${sub.subCategory}`}
                          className="bg-emerald-50/40 print:bg-transparent text-[11px]"
                        >
                          <td className="pl-7 pr-4 py-1 text-slate-600 print:text-slate-800 font-medium flex items-center gap-1">
                            <span className="text-emerald-600 print:text-black font-bold">└</span>
                            <span>{sub.subCategory}</span>
                          </td>
                          <td className="px-4 py-1 text-right font-mono text-emerald-800 print:text-black font-medium">
                            {formatCurrency(sub.total)}
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                  <tr className="bg-emerald-50 print:bg-transparent font-bold border-t-2 border-emerald-300 print:border-black text-emerald-950 print:text-black">
                    <td className="px-4 py-3 text-sm">収入計</td>
                    <td className="px-4 py-3 text-right font-mono text-sm text-emerald-800 print:text-black">
                      {formatCurrency(totalIncome, true)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* 支出の部 (Expense Section) */}
            <div className="border border-slate-300 print:border-black rounded-xl overflow-hidden">
              <div className="bg-rose-800 text-white font-bold px-4 py-2.5 text-sm flex justify-between items-center print:bg-transparent print:text-black print:border-b-2 print:border-black">
                <span>【 支出の部 】</span>
                <span className="text-xs font-mono font-normal">単位: 円</span>
              </div>
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 font-bold text-slate-700 print:bg-transparent print:text-black print:border-b-2 print:border-black">
                    <th className="px-4 py-2">科目名</th>
                    <th className="px-4 py-2 text-right">金額</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 print:divide-slate-400">
                  {expenseCategoryTotals.map((item) => (
                    <React.Fragment key={item.category}>
                      <tr className="hover:bg-slate-50 font-bold">
                        <td className="px-4 py-2.5 text-slate-900 print:text-black">
                          {item.category}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-slate-900 print:text-black">
                          {formatCurrency(item.total)}
                        </td>
                      </tr>
                      {item.subTotals.map((sub) => (
                        <tr
                          key={`${item.category}-${sub.subCategory}`}
                          className="bg-rose-50/40 print:bg-transparent text-[11px]"
                        >
                          <td className="pl-7 pr-4 py-1 text-slate-600 print:text-slate-800 font-medium flex items-center gap-1">
                            <span className="text-rose-600 print:text-black font-bold">└</span>
                            <span>{sub.subCategory}</span>
                          </td>
                          <td className="px-4 py-1 text-right font-mono text-rose-800 print:text-black font-medium">
                            {formatCurrency(sub.total)}
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                  <tr className="bg-rose-50 print:bg-transparent font-bold border-t-2 border-rose-300 print:border-black text-rose-950 print:text-black">
                    <td className="px-4 py-3 text-sm">支出計</td>
                    <td className="px-4 py-3 text-right font-mono text-sm text-rose-800 print:text-black">
                      {formatCurrency(totalExpense, true)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer Approval / Date stamp area */}
          <div className="pt-8 border-t border-slate-300 flex justify-between items-end text-xs text-slate-500">
            <div>
              <p>作成日: {new Date().toLocaleDateString('ja-JP')} </p>
              <p>件数: 全 {fyRecords.length} 件の取引データを集計</p>
            </div>
            <div className="flex gap-4 print:flex">
              <div className="border border-slate-400 w-20 h-16 rounded p-1 text-center">
                <span className="text-[10px] text-slate-400 block border-b pb-0.5">会長印</span>
              </div>
              <div className="border border-slate-400 w-20 h-16 rounded p-1 text-center">
                <span className="text-[10px] text-slate-400 block border-b pb-0.5">会計印</span>
              </div>
              <div className="border border-slate-400 w-20 h-16 rounded p-1 text-center">
                <span className="text-[10px] text-slate-400 block border-b pb-0.5">監査印</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
