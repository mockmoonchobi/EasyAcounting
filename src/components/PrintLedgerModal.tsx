import React, { useEffect } from 'react';
import { LedgerRecord } from '../types';
import { formatCurrency, isInFiscalYear, formatDateStr } from '../constants';
import { Home, Printer, BookOpen } from 'lucide-react';

interface PrintLedgerModalProps {
  isOpen: boolean;
  onClose: () => void;
  year: number;
  records: LedgerRecord[];
  organizationName?: string;
}

export const PrintLedgerModal: React.FC<PrintLedgerModalProps> = ({
  isOpen,
  onClose,
  year,
  records,
  organizationName = '',
}) => {
  // Apply JIS B5 @page rule while print ledger modal is open
  useEffect(() => {
    if (!isOpen) return;
    const styleEl = document.createElement('style');
    styleEl.setAttribute('data-b5-print', 'ledger');
    styleEl.textContent = '@page { size: 182mm 257mm; margin: 8mm; }';
    document.head.appendChild(styleEl);
    return () => {
      styleEl.remove();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Filter records in fiscal year, sorted by date
  const fyRecords = records
    .filter((r) => isInFiscalYear(r.date, year))
    .sort((a, b) => a.date.localeCompare(b.date));

  const totalIncome = fyRecords.reduce((sum, r) => sum + (r.incomeAmount || 0), 0);
  const totalExpense = fyRecords.reduce((sum, r) => sum + (r.expenseAmount || 0), 0);
  const finalBalance = fyRecords.length > 0 ? fyRecords[fyRecords.length - 1].balance : 0;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 print:static print:inset-auto print:block print:overflow-visible print:p-0 print:bg-white">
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200 print:w-full print:max-w-none print:overflow-visible print:shadow-none print:border-none print:rounded-none flex flex-col max-h-[92vh] print:max-h-none print:block">
        {/* Top Control Bar */}
        <div className="px-6 py-4 bg-slate-800 text-white flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-indigo-400" />
            <h2 className="text-lg font-bold">
              会計元帳 帳簿印刷 (B5)
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>B5帳簿印刷実行</span>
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

        {/* Printable Document Body */}
        <div className="p-8 sm:p-10 overflow-y-auto print:p-0 print:overflow-visible print:w-full font-serif text-slate-900">
          {/* Printable Page Container (JIS B5: 182mm x 257mm, printable 166mm x 241mm) */}
          <div className="border-2 border-slate-800 p-6 rounded-lg print:rounded-none print:border-2 print:border-slate-800 print:p-3 min-h-[235mm] print:min-h-[235mm] flex flex-col justify-between">
            <div>
              {/* Ledger Header */}
              <div className="border-b-2 border-slate-900 pb-3 mb-6 print:mb-4 flex justify-between items-end gap-2">
                <div>
                  <h1 className="text-2xl font-black tracking-widest text-slate-950">
                    {organizationName ? `${organizationName} 会計帳簿` : '会 計 帳 簿'}
                  </h1>
                  <p className="text-xs font-sans text-slate-600 mt-1">
                    【{year}年度】 (期間: {year}年4月1日 〜 {year + 1}年3月31日)
                  </p>
                </div>
                <div className="text-right text-xs font-sans text-slate-700 shrink-0">
                  <p className="font-bold">様式: 縦型単式帳簿 (B5)</p>
                  <p>用紙: B5判 (182×257mm)</p>
                </div>
              </div>

              {/* Main Accounting Table */}
              <table className="w-full text-xs border-collapse border-2 border-slate-800 print:table-fixed">
                <thead>
                  <tr className="bg-slate-100 border-b-2 border-slate-800 text-slate-900 font-bold font-sans print:bg-transparent print:text-black">
                    <th className="border-r border-slate-800 px-3 py-2 print:px-1 print:py-1.5 text-center w-24 print:w-[74px]">
                      年月日
                    </th>
                    <th className="border-r border-slate-800 px-1.5 py-2 print:px-1 print:py-1.5 text-center w-16 print:w-[44px]">
                      通帳
                    </th>
                    <th className="border-r border-slate-800 px-3 py-2 print:px-1.5 print:py-1.5 text-left w-36 print:w-[96px]">
                      科目
                    </th>
                    <th className="border-r border-slate-800 px-3 py-2 print:px-1.5 print:py-1.5 text-left">
                      摘要（備考）
                    </th>
                    <th className="border-r border-slate-800 px-3 py-2 print:px-1 print:py-1.5 text-right w-28 print:w-[78px]">
                      収入金額
                    </th>
                    <th className="border-r border-slate-800 px-3 py-2 print:px-1 print:py-1.5 text-right w-28 print:w-[78px]">
                      支出金額
                    </th>
                    <th className="px-3 py-2 print:px-1 print:py-1.5 text-right w-32 print:w-[84px]">
                      差引残高
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-400 font-mono text-[11px]">
                  {fyRecords.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-12 text-center text-slate-500 font-sans"
                      >
                        対象年度の取引データがありません。
                      </td>
                    </tr>
                  ) : (
                    fyRecords.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <td className="border-r border-slate-400 px-3 py-2 print:px-1 print:py-1.5 text-center whitespace-nowrap text-slate-900 print:text-black">
                          {formatDateStr(r.date)}
                        </td>
                        <td className="border-r border-slate-400 px-1.5 py-2 print:px-1 print:py-1.5 text-center text-slate-800 print:text-black break-all">
                          {r.passbookNumber || ''}
                        </td>
                        <td className="border-r border-slate-400 px-3 py-2 print:px-1.5 print:py-1.5 font-sans font-semibold text-slate-950 print:text-black break-words">
                          <div>{r.category}</div>
                          {r.subCategory && (
                            <div className="text-[10px] text-slate-600 print:text-slate-800 font-normal">
                              └ {r.subCategory}
                            </div>
                          )}
                        </td>
                        <td className="border-r border-slate-400 px-3 py-2 print:px-1.5 print:py-1.5 font-sans text-slate-800 print:text-black break-words">
                          {r.remarks}
                        </td>
                        <td className="border-r border-slate-400 px-3 py-2 print:px-1 print:py-1.5 text-right whitespace-nowrap font-bold text-slate-900 print:text-black">
                          {r.incomeAmount > 0 ? formatCurrency(r.incomeAmount) : ''}
                        </td>
                        <td className="border-r border-slate-400 px-3 py-2 print:px-1 print:py-1.5 text-right whitespace-nowrap font-bold text-slate-900 print:text-black">
                          {r.expenseAmount > 0 ? formatCurrency(r.expenseAmount) : ''}
                        </td>
                        <td className="px-3 py-2 print:px-1 print:py-1.5 text-right whitespace-nowrap font-bold text-slate-950 print:text-black">
                          {formatCurrency(r.balance)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {/* Total Summary Footer Row */}
                <tfoot>
                  <tr className="bg-slate-100 border-t-2 border-slate-800 font-sans font-bold text-slate-900 print:bg-transparent print:text-black text-xs">
                    <td colSpan={4} className="border-r border-slate-800 px-4 py-2.5 print:px-2 print:py-2 text-right">
                      年間計
                    </td>
                    <td className="border-r border-slate-800 px-3 py-2.5 print:px-1 print:py-2 text-right whitespace-nowrap font-mono text-emerald-900 print:text-black">
                      {formatCurrency(totalIncome)}
                    </td>
                    <td className="border-r border-slate-800 px-3 py-2.5 print:px-1 print:py-2 text-right whitespace-nowrap font-mono text-rose-900 print:text-black">
                      {formatCurrency(totalExpense)}
                    </td>
                    <td className="px-3 py-2.5 print:px-1 print:py-2 text-right whitespace-nowrap font-mono text-slate-950 print:text-black font-black">
                      {formatCurrency(finalBalance)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Stamp / Signature Verification Box */}
            <div className="mt-8 print:mt-5 pt-4 border-t border-slate-800 font-sans flex justify-between items-end text-xs print:break-inside-avoid">
              <div>
                <p className="font-bold">管理者証明欄</p>
                <p className="text-[11px] text-slate-600 mt-1">
                  上記帳簿の記載内容に相違ないことを証明いたします。
                </p>
              </div>
              <div className="flex gap-4 print:gap-3 shrink-0">
                <div className="border border-slate-800 w-16 h-16 rounded flex flex-col justify-between p-1 text-center">
                  <span className="text-[9px] text-slate-500 border-b border-slate-300">会長印</span>
                </div>
                <div className="border border-slate-800 w-16 h-16 rounded flex flex-col justify-between p-1 text-center">
                  <span className="text-[9px] text-slate-500 border-b border-slate-300">会計印</span>
                </div>
                <div className="border border-slate-800 w-16 h-16 rounded flex flex-col justify-between p-1 text-center">
                  <span className="text-[9px] text-slate-500 border-b border-slate-300">担当印</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
