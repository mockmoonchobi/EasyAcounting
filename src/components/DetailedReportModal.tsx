import React from 'react';
import { LedgerRecord } from '../types';
import {
  ALL_CATEGORIES,
  formatCurrency,
  isInFiscalYear,
  isIncomeCategory,
} from '../constants';
import { Home, Printer, FileText } from 'lucide-react';

interface DetailedReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  year: number;
  records: LedgerRecord[];
  allCategories?: string[];
  incomeCategories?: string[];
  expenseCategories?: string[];
  organizationName?: string;
}

interface RecordDetail {
  id: string;
  date: string;
  remarks: string;
  amount: number;
}

interface SubCategoryTree {
  subCategoryName: string; // '' の場合は細目指定なし
  totalAmount: number;
  records: RecordDetail[];
}

interface CategoryTree {
  categoryName: string;
  totalAmount: number;
  subTrees: SubCategoryTree[];
}

interface SectionTree {
  type: 'income' | 'expense';
  title: string;
  totalAmount: number;
  categories: CategoryTree[];
}

export const DetailedReportModal: React.FC<DetailedReportModalProps> = ({
  isOpen,
  onClose,
  year,
  records,
  allCategories = ALL_CATEGORIES,
  incomeCategories,
  expenseCategories,
  organizationName = '',
}) => {
  if (!isOpen) return null;

  // 1. レコードの抽出＆年度フィルタ
  const fyRecords = records.filter((r) => isInFiscalYear(r.date, year));

  // 収入科目の順序マスター作成
  const incCatsInRecords = Array.from(
    new Set(
      fyRecords
        .filter((r) => isIncomeCategory(r.category, incomeCategories))
        .map((r) => r.category)
    )
  );
  const orderedIncomeCats = [
    ...(incomeCategories || []),
    ...incCatsInRecords.filter((c) => !(incomeCategories || []).includes(c)),
  ];

  // 支出科目の順序マスター作成
  const expCatsInRecords = Array.from(
    new Set(
      fyRecords
        .filter((r) => !isIncomeCategory(r.category, incomeCategories))
        .map((r) => r.category)
    )
  );
  const orderedExpenseCats = [
    ...(expenseCategories || []),
    ...expCatsInRecords.filter((c) => !(expenseCategories || []).includes(c)),
  ];

  // 収入セクションのツリー構築
  const incomeCategoriesTree: CategoryTree[] = [];
  let totalIncome = 0;

  for (const cat of orderedIncomeCats) {
    const catRecords = fyRecords.filter(
      (r) =>
        r.category === cat &&
        isIncomeCategory(r.category, incomeCategories) &&
        (r.incomeAmount || 0) > 0
    );
    if (catRecords.length === 0) continue;

    const catTotal = catRecords.reduce((sum, r) => sum + (r.incomeAmount || 0), 0);
    totalIncome += catTotal;

    // 細目ごとにグループ化
    const subMap = new Map<string, LedgerRecord[]>();
    catRecords.forEach((r) => {
      const sub = (r.subCategory || '').trim();
      if (!subMap.has(sub)) subMap.set(sub, []);
      subMap.get(sub)!.push(r);
    });

    const subTrees: SubCategoryTree[] = [];
    const sortedSubKeys = Array.from(subMap.keys()).sort((a, b) => {
      if (a === '') return -1;
      if (b === '') return 1;
      return a.localeCompare(b);
    });

    for (const subKey of sortedSubKeys) {
      const recs = subMap.get(subKey)!;
      recs.sort((a, b) => a.date.localeCompare(b.date));
      const subTotal = recs.reduce((sum, r) => sum + (r.incomeAmount || 0), 0);

      subTrees.push({
        subCategoryName: subKey,
        totalAmount: subTotal,
        records: recs.map((r) => ({
          id: r.id,
          date: r.date,
          remarks: r.remarks,
          amount: r.incomeAmount || 0,
        })),
      });
    }

    incomeCategoriesTree.push({
      categoryName: cat,
      totalAmount: catTotal,
      subTrees,
    });
  }

  // 支出セクションのツリー構築
  const expenseCategoriesTree: CategoryTree[] = [];
  let totalExpense = 0;

  for (const cat of orderedExpenseCats) {
    const catRecords = fyRecords.filter(
      (r) =>
        r.category === cat &&
        !isIncomeCategory(r.category, incomeCategories) &&
        (r.expenseAmount || 0) > 0
    );
    if (catRecords.length === 0) continue;

    const catTotal = catRecords.reduce((sum, r) => sum + (r.expenseAmount || 0), 0);
    totalExpense += catTotal;

    // 細目ごとにグループ化
    const subMap = new Map<string, LedgerRecord[]>();
    catRecords.forEach((r) => {
      const sub = (r.subCategory || '').trim();
      if (!subMap.has(sub)) subMap.set(sub, []);
      subMap.get(sub)!.push(r);
    });

    const subTrees: SubCategoryTree[] = [];
    const sortedSubKeys = Array.from(subMap.keys()).sort((a, b) => {
      if (a === '') return -1;
      if (b === '') return 1;
      return a.localeCompare(b);
    });

    for (const subKey of sortedSubKeys) {
      const recs = subMap.get(subKey)!;
      recs.sort((a, b) => a.date.localeCompare(b.date));
      const subTotal = recs.reduce((sum, r) => sum + (r.expenseAmount || 0), 0);

      subTrees.push({
        subCategoryName: subKey,
        totalAmount: subTotal,
        records: recs.map((r) => ({
          id: r.id,
          date: r.date,
          remarks: r.remarks,
          amount: r.expenseAmount || 0,
        })),
      });
    }

    expenseCategoriesTree.push({
      categoryName: cat,
      totalAmount: catTotal,
      subTrees,
    });
  }

  const sections: SectionTree[] = [
    {
      type: 'income',
      title: '収入合計',
      totalAmount: totalIncome,
      categories: incomeCategoriesTree,
    },
    {
      type: 'expense',
      title: '支出合計',
      totalAmount: totalExpense,
      categories: expenseCategoriesTree,
    },
  ];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 print:p-0 print:bg-white print:fixed print:inset-0">
      <div className="w-full max-w-5xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200 print:shadow-none print:border-none print:rounded-none flex flex-col max-h-[90vh] print:max-h-none">
        {/* Control Bar */}
        <div className="px-6 py-4 bg-slate-800 text-white flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-indigo-400" />
            <h2 className="text-lg font-bold">
              {organizationName ? `${organizationName} ` : ''}{year}年度 詳細科目・細目別階層レポート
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

            <button
              onClick={onClose}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer border border-slate-600"
            >
              <Home className="h-3.5 w-3.5" />
              <span>メニュー</span>
            </button>
          </div>
        </div>

        {/* Printable Content */}
        <div className="p-8 overflow-y-auto space-y-6 print:p-6">
          {/* Header Title */}
          <div className="text-center border-b-2 border-slate-800 pb-4">
            <h1 className="text-2xl font-black text-slate-900 tracking-wider">
              {organizationName ? `${organizationName} ` : ''}{year}年度 収支詳細科目・細目別集計表
            </h1>
            <p className="text-xs text-slate-500 mt-1 font-mono">
              対象期間: {year}年4月1日 〜 {year + 1}年3月31日 | 総レコード数: {fyRecords.length}件
            </p>
          </div>

          {/* Tree-Structured Report Table */}
          <div className="border border-slate-300 print:border-black rounded-xl overflow-hidden shadow-xs">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-800 text-white font-bold print:bg-transparent print:text-black print:border-b-2 print:border-black">
                  <th className="px-4 py-2.5">分類 / 科目 / 細目 / 備考</th>
                  <th className="px-4 py-2.5 w-28 text-center">年月日</th>
                  <th className="px-4 py-2.5 text-right w-36">金額</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 print:divide-slate-400">
                {sections.map((section) => (
                  <React.Fragment key={section.type}>
                    {/* 1. 大区分（収入合計 / 支出合計） */}
                    <tr
                      className={`font-bold text-sm text-white print:bg-transparent print:text-black print:border-y-2 print:border-black ${
                        section.type === 'income' ? 'bg-emerald-800' : 'bg-rose-800'
                      }`}
                    >
                      <td colSpan={2} className="px-4 py-3 font-sans tracking-wide">
                        【{section.title}】
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-base font-black">
                        {formatCurrency(section.totalAmount, true)}
                      </td>
                    </tr>

                    {section.categories.length === 0 ? (
                      <tr>
                        <td
                          colSpan={3}
                          className="px-6 py-3 text-slate-400 italic font-sans"
                        >
                          該当するデータが登録されていません。
                        </td>
                      </tr>
                    ) : (
                      section.categories.map((cat) => (
                        <React.Fragment key={cat.categoryName}>
                          {/* 2. 科目行 */}
                          <tr
                            className={`font-bold text-xs print:bg-transparent print:text-black print:border-y print:border-black ${
                              section.type === 'income'
                                ? 'bg-emerald-50 text-emerald-950 border-t-2 border-emerald-200'
                                : 'bg-rose-50 text-rose-950 border-t-2 border-rose-200'
                            }`}
                          >
                            <td
                              colSpan={2}
                              className="pl-6 pr-4 py-2.5 font-sans"
                            >
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`print:text-black ${
                                    section.type === 'income'
                                      ? 'text-emerald-700'
                                      : 'text-rose-700'
                                  }`}
                                >
                                  ■
                                </span>
                                <span className="text-sm font-black print:text-black">
                                  {cat.categoryName}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono font-bold text-slate-900 print:text-black text-xs">
                              {formatCurrency(cat.totalAmount, true)}
                            </td>
                          </tr>

                          {/* 3. 細目＆レコードグループ */}
                          {cat.subTrees.map((sub) => (
                            <React.Fragment
                              key={`${cat.categoryName}-${sub.subCategoryName}`}
                            >
                              {/* 細目名が存在する場合のみ細目合計行を表示 */}
                              {sub.subCategoryName !== '' && (
                                <tr className="bg-slate-100/80 print:bg-transparent font-bold text-slate-800 print:text-black border-t border-slate-200/80 print:border-slate-400 text-[11px]">
                                  <td
                                    colSpan={2}
                                    className="pl-10 pr-4 py-1.5 font-sans"
                                  >
                                    <div className="flex items-center gap-1.5">
                                      <span
                                        className={`print:text-black ${
                                          section.type === 'income'
                                            ? 'text-emerald-600 font-bold'
                                            : 'text-rose-600 font-bold'
                                        }`}
                                      >
                                        └
                                      </span>
                                      <span className="text-slate-800 print:text-black font-bold">
                                        {sub.subCategoryName}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="px-4 py-1.5 text-right font-mono text-slate-900 print:text-black font-bold">
                                    {formatCurrency(sub.totalAmount, true)}
                                  </td>
                                </tr>
                              )}

                              {/* 4. レコード明細行 */}
                              {sub.records.map((rec) => (
                                <tr
                                  key={rec.id}
                                  className="hover:bg-slate-50/80 text-[11px] border-t border-slate-100 print:border-slate-300"
                                >
                                  <td
                                    className={`font-sans text-slate-700 print:text-black ${
                                      sub.subCategoryName !== ''
                                        ? 'pl-14'
                                        : 'pl-10'
                                    } pr-4 py-1.5`}
                                  >
                                    <div className="flex items-center gap-2">
                                      <span className="text-slate-300 print:text-slate-600 font-mono text-[10px]">
                                        ├
                                      </span>
                                      <span className="break-words font-medium">
                                        {rec.remarks}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="px-4 py-1.5 text-center font-mono text-slate-600 print:text-black">
                                    {rec.date}
                                  </td>
                                  <td className="px-4 py-1.5 text-right font-mono font-medium text-slate-900 print:text-black">
                                    {formatCurrency(rec.amount)}
                                  </td>
                                </tr>
                              ))}
                            </React.Fragment>
                          ))}
                        </React.Fragment>
                      ))
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>

          {/* Balance summary footer */}
          <div className="bg-slate-800 text-white p-4 rounded-xl flex justify-between items-center text-xs font-bold print:bg-transparent print:text-black print:border-2 print:border-black">
            <span>収支差額 (年度末残高)</span>
            <span className="font-mono text-sm">
              差引計: {formatCurrency(totalIncome - totalExpense, true)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
