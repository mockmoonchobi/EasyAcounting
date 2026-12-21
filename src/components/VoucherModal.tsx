import React, { useState, useEffect } from 'react';
import { LedgerRecord, VoucherItem } from '../types';
import { formatCurrency, isIncomeCategory, formatDateStr } from '../constants';
import { Receipt, Printer, X, Save, RotateCcw } from 'lucide-react';

interface VoucherModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: LedgerRecord | null;
  onUpdateRecord: (updated: LedgerRecord) => void;
  organizationName?: string;
}

const MAX_ROWS = 10;

const createInitialItems = (rec: LedgerRecord): VoucherItem[] => {
  const isIncome = isIncomeCategory(rec.category);
  const defaultAmt = isIncome ? rec.incomeAmount : rec.expenseAmount;

  if (rec.items && rec.items.length > 0) {
    const existing = rec.items.slice(0, MAX_ROWS).map((item) => ({
      remarks: item.remarks || '',
      unitPrice: Number(item.unitPrice) || 0,
      quantity: Number(item.quantity) || 0,
    }));
    while (existing.length < MAX_ROWS) {
      existing.push({ remarks: '', unitPrice: 0, quantity: 0 });
    }
    return existing;
  }

  // Fallback from single record fields
  const firstItem: VoucherItem = {
    remarks: rec.remarks || '',
    unitPrice: Number(rec.unitPrice) || Number(defaultAmt) || 0,
    quantity: Number(rec.quantity) || (defaultAmt ? 1 : 0),
  };

  const initial: VoucherItem[] = [firstItem];
  for (let i = 1; i < MAX_ROWS; i++) {
    initial.push({ remarks: '', unitPrice: 0, quantity: 0 });
  }
  return initial;
};

export const VoucherModal: React.FC<VoucherModalProps> = ({
  isOpen,
  onClose,
  record,
  onUpdateRecord,
  organizationName = '',
}) => {
  // Editable fields on the voucher (all hooks must run unconditionally before any early return)
  const [voucherNumber, setVoucherNumber] = useState<string>(() =>
    record ? `DEN-${record.date.replace(/\//g, '')}-${record.id.slice(-3)}` : ''
  );
  const [date, setDate] = useState<string>(() =>
    record ? formatDateStr(record.date) : ''
  );
  const [category, setCategory] = useState<string>(() =>
    record ? record.category : ''
  );
  const [recordRemarks, setRecordRemarks] = useState<string>(() =>
    record ? record.remarks || '' : ''
  );
  const [voucherRemarks, setVoucherRemarks] = useState<string>(() =>
    record ? record.voucherRemarks || '' : ''
  );
  const [items, setItems] = useState<VoucherItem[]>(() =>
    record
      ? createInitialItems(record)
      : Array.from({ length: MAX_ROWS }, () => ({
          remarks: '',
          unitPrice: 0,
          quantity: 0,
        }))
  );

  // Keep state synced when record or open state changes
  useEffect(() => {
    if (isOpen && record) {
      setDate(formatDateStr(record.date));
      setCategory(record.category);
      setRecordRemarks(record.remarks || '');
      setVoucherNumber(
        `DEN-${record.date.replace(/\//g, '')}-${record.id.slice(-3)}`
      );
      setItems(createInitialItems(record));
      setVoucherRemarks(record.voucherRemarks || '');
    }
  }, [isOpen, record]);

  // Apply JIS B5 @page rule while voucher modal is open
  useEffect(() => {
    if (!isOpen || !record) return;
    const styleEl = document.createElement('style');
    styleEl.setAttribute('data-b5-print', 'voucher');
    styleEl.textContent = '@page { size: 182mm 257mm; margin: 8mm; }';
    document.head.appendChild(styleEl);
    return () => {
      styleEl.remove();
    };
  }, [isOpen, record]);

  if (!isOpen || !record) return null;

  const isIncome = isIncomeCategory(record.category);

  const handleItemChange = (
    index: number,
    field: keyof VoucherItem,
    value: string | number
  ) => {
    setItems((prev) => {
      const next = [...prev];
      const updatedRow = { ...next[index], [field]: value };

      // Auto-set quantity to 1 if unitPrice entered when quantity was 0
      if (
        field === 'unitPrice' &&
        typeof value === 'number' &&
        value > 0 &&
        updatedRow.quantity === 0
      ) {
        updatedRow.quantity = 1;
      }

      next[index] = updatedRow;
      return next;
    });
  };

  const handleClearItems = () => {
    setItems(
      Array.from({ length: MAX_ROWS }, () => ({
        remarks: '',
        unitPrice: 0,
        quantity: 0,
      }))
    );
  };

  // Grand Total Calculation
  const totalSum = items.reduce((sum, item) => {
    const price = Number(item.unitPrice) || 0;
    const qty = Number(item.quantity) || 0;
    return sum + price * qty;
  }, 0);

  const getSaveRecord = (): LedgerRecord => {
    const validItems = items.map((item) => ({
      remarks: item.remarks,
      unitPrice: Number(item.unitPrice) || 0,
      quantity: Number(item.quantity) || 0,
    }));

    return {
      ...record,
      date: formatDateStr(date) || date,
      category,
      remarks: recordRemarks,
      unitPrice: validItems[0]?.unitPrice || 0,
      quantity: validItems[0]?.quantity || 1,
      subtotal: totalSum,
      items: validItems,
      voucherRemarks,
      incomeAmount: isIncome ? totalSum : 0,
      expenseAmount: !isIncome ? totalSum : 0,
    };
  };

  const handleSaveAndPrint = () => {
    if (record) {
      onUpdateRecord(getSaveRecord());
    }
    window.print();
  };

  const handleSave = () => {
    if (record) {
      onUpdateRecord(getSaveRecord());
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 print:static print:inset-auto print:block print:overflow-visible print:p-0 print:bg-white">
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200 print:w-full print:max-w-none print:overflow-visible print:shadow-none print:border-none print:rounded-none flex flex-col max-h-[95vh] print:max-h-none print:block">
        {/* Top Control Bar (Hidden on print) */}
        <div className="px-3 py-3 sm:px-6 sm:py-4 bg-slate-800 text-white flex flex-wrap items-center justify-between gap-2 shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-indigo-400" />
            <h2 className="text-sm sm:text-lg font-bold">
              伝票発行・編集 (B5)
            </h2>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={handleClearItems}
              className="flex items-center gap-1 px-2 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
              title="明細全行をクリア"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">明細クリア</span>
            </button>

            <button
              onClick={handleSave}
              className="flex items-center gap-1 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>保存</span>
            </button>

            <button
              onClick={handleSaveAndPrint}
              className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>B5印刷</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer ml-1"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Voucher Body (JIS B5: 182mm x 257mm, printable 166mm x 241mm) */}
        <div className="p-6 overflow-y-auto print:p-0 print:overflow-visible print:w-full font-serif text-slate-900">
          <div className="border-2 border-slate-900 p-6 rounded-lg print:rounded-none print:border-2 print:border-slate-900 print:p-4 bg-amber-50/20 print:bg-white min-h-[220mm] print:min-h-[235mm] flex flex-col justify-between">
            <div>
              {/* Header */}
              <div className="flex justify-between items-start border-b-2 border-slate-900 pb-3 mb-4 gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-sans font-bold px-2 py-0.5 rounded border border-slate-800 bg-white">
                      {isIncome ? '【入 金 伝 票】' : '【出 金 伝 票】'}
                    </span>
                    {organizationName && (
                      <span className="text-xs font-sans font-bold text-slate-800 border-b border-slate-400 pb-0.5">
                        {organizationName}
                      </span>
                    )}
                  </div>
                  <h1 className="text-2xl font-black tracking-widest mt-1.5 text-slate-950">
                    {organizationName ? `${organizationName} 会計伝票` : '会計伝票'}
                  </h1>
                </div>

                <div className="text-right font-mono text-xs space-y-1 shrink-0">
                  <p className="flex items-center gap-1 justify-end">
                    <span className="font-sans font-bold text-slate-600">
                      伝票No:
                    </span>
                    <input
                      type="text"
                      value={voucherNumber}
                      onChange={(e) => setVoucherNumber(e.target.value)}
                      className="border-b border-slate-400 font-mono text-xs text-right outline-none bg-transparent w-32 print:border-none"
                    />
                  </p>
                  <p className="flex items-center gap-1 justify-end">
                    <span className="font-sans font-bold text-slate-600">
                      年月日:
                    </span>
                    <input
                      type="text"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      onBlur={(e) => setDate(formatDateStr(e.target.value))}
                      onFocus={(e) => e.target.select()}
                      className="border-b border-slate-400 font-mono text-xs text-right outline-none bg-transparent w-32 print:border-none"
                    />
                  </p>
                </div>
              </div>

              {/* Category, Remarks & Amount Big Banner */}
              <div className="bg-white border-2 border-slate-800 p-3.5 print:p-3 rounded mb-4 flex flex-col sm:flex-row print:flex-row justify-between items-stretch sm:items-center print:items-center gap-4 print:gap-3">
                <div className="flex items-center gap-4 print:gap-3 flex-1 min-w-0">
                  <div className="shrink-0">
                    <span className="text-[10px] font-sans font-bold uppercase text-slate-500 block">
                      勘定科目 {record.subCategory ? '/ 細目' : ''}
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-black text-slate-950 font-sans whitespace-nowrap">
                        {category}
                      </span>
                      {record.subCategory && (
                        <span className="text-xs font-bold text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 whitespace-nowrap print:bg-transparent print:text-black print:border-slate-800">
                          細目: {record.subCategory}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 勘定科目の横の 備考 入力欄 */}
                  <div className="flex-1 min-w-0 border-l border-slate-300 pl-4 print:pl-3">
                    <span className="text-[10px] font-sans font-bold text-slate-600 print:text-black block">
                      備考
                    </span>
                    <input
                      type="text"
                      value={recordRemarks}
                      onChange={(e) => setRecordRemarks(e.target.value)}
                      onFocus={(e) => e.target.select()}
                      className="w-full border-b border-slate-400 focus:border-indigo-600 outline-none bg-transparent font-sans text-xs font-bold text-slate-900 print:text-black px-1 py-0.5 print:border-none"
                      placeholder="備考を入力..."
                    />
                  </div>
                </div>

                <div className="text-right shrink-0 border-t sm:border-t-0 print:border-t-0 sm:border-l print:border-l border-slate-200 pt-2 sm:pt-0 print:pt-0 sm:pl-4 print:pl-3">
                  <span className="text-[10px] font-sans font-bold uppercase text-slate-500 print:text-black block">
                    伝票合計金額
                  </span>
                  <span className="text-2xl font-black font-mono text-indigo-950 print:text-black whitespace-nowrap">
                    {formatCurrency(totalSum, true)}
                  </span>
                </div>
              </div>

              {/* 10-Row Editable Detail Table (No., 摘要, 単価, 数量, 小計) */}
              <div className="border-2 border-slate-800 rounded overflow-hidden mb-4 bg-white print:bg-transparent">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-800 font-sans font-bold text-slate-900 print:bg-transparent print:text-black">
                      <th className="border-r border-slate-800 px-2 py-1.5 text-center w-8">
                        No
                      </th>
                      <th className="border-r border-slate-800 px-3 py-1.5 text-left">
                        摘要（品名・明細内容）
                      </th>
                      <th className="border-r border-slate-800 px-2 py-1.5 text-right w-28 print:w-24">
                        単価 (円)
                      </th>
                      <th className="border-r border-slate-800 px-2 py-1.5 text-center w-16 print:w-14">
                        数量
                      </th>
                      <th className="px-3 py-1.5 print:px-2 text-right w-28 print:w-24">小計 (円)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 print:divide-slate-400 font-mono">
                    {items.map((item, index) => {
                      const rowSubtotal =
                        (Number(item.unitPrice) || 0) *
                        (Number(item.quantity) || 0);

                      return (
                        <tr
                          key={`voucher-row-${index}`}
                          className="hover:bg-slate-50/80 transition-colors"
                        >
                          <td className="border-r border-slate-300 px-1 py-1 text-center font-mono text-[11px] text-slate-500 print:text-black bg-slate-50/50 print:bg-transparent">
                            {index + 1}
                          </td>
                          <td className="border-r border-slate-300 px-2 py-1 font-sans">
                            <input
                              type="text"
                              value={item.remarks}
                              onChange={(e) =>
                                handleItemChange(index, 'remarks', e.target.value)
                              }
                              className="w-full border-b border-transparent focus:border-indigo-600 hover:border-slate-300 outline-none bg-transparent font-sans text-xs print:border-none print:text-black"
                              placeholder={
                                index === 0 ? '摘要・品名を入力...' : ''
                              }
                            />
                          </td>
                          <td className="border-r border-slate-300 px-2 py-1 text-right">
                            <input
                              type="number"
                              value={item.unitPrice === 0 ? '' : item.unitPrice}
                              onChange={(e) =>
                                handleItemChange(
                                  index,
                                  'unitPrice',
                                  e.target.value === ''
                                    ? 0
                                    : parseInt(e.target.value, 10) || 0
                                )
                              }
                              placeholder="0"
                              className="w-full border-b border-transparent focus:border-indigo-600 hover:border-slate-300 outline-none bg-transparent text-right font-mono text-xs print:border-none print:text-black"
                            />
                          </td>
                          <td className="border-r border-slate-300 px-2 py-1 text-center">
                            <input
                              type="number"
                              value={item.quantity === 0 ? '' : item.quantity}
                              onChange={(e) =>
                                handleItemChange(
                                  index,
                                  'quantity',
                                  e.target.value === ''
                                    ? 0
                                    : parseInt(e.target.value, 10) || 0
                                )
                              }
                              min={0}
                              placeholder="0"
                              className="w-full border-b border-transparent focus:border-indigo-600 hover:border-slate-300 outline-none bg-transparent text-center font-mono text-xs print:border-none print:text-black"
                            />
                          </td>
                          <td className="px-2 py-1 text-right font-bold font-mono text-xs text-slate-900 print:text-black">
                            {rowSubtotal > 0
                              ? formatCurrency(rowSubtotal)
                              : '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 border-t-2 border-slate-800 font-sans font-bold print:bg-transparent print:text-black">
                      <td
                        colSpan={4}
                        className="border-r border-slate-800 px-4 py-2 text-right text-xs"
                      >
                        伝票合計 (Total Sum)
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-sm font-black text-slate-950 print:text-black">
                        {formatCurrency(totalSum)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Additional Remarks Field */}
              <div className="mb-4">
                <label className="block text-xs font-sans font-bold text-slate-700 mb-1">
                  補足・振替メモ (Voucher Notes)
                </label>
                <textarea
                  value={voucherRemarks}
                  onChange={(e) => setVoucherRemarks(e.target.value)}
                  rows={2}
                  className="w-full p-2 border border-slate-400 rounded text-xs font-sans bg-white outline-none focus:border-indigo-600 print:border-none print:p-0"
                  placeholder="支払先・領収書添付有無など..."
                />
              </div>
            </div>

            {/* Approval Stamp Section */}
            <div className="pt-4 border-t-2 border-slate-900 font-sans flex justify-between items-end">
              <div>
                <p className="text-xs font-bold">
                  起票者: ____________________
                </p>
                <p className="text-[10px] text-slate-500 mt-1">
                  ※本伝票は出力・保管してください。
                </p>
              </div>

              <div className="flex gap-3">
                <div className="border-2 border-slate-800 w-16 h-20 rounded bg-white flex flex-col justify-between p-1 text-center">
                  <span className="text-[9px] font-bold text-slate-600 border-b border-slate-300 pb-0.5">
                    承認印
                  </span>
                  <div className="h-10"></div>
                </div>
                <div className="border-2 border-slate-800 w-16 h-20 rounded bg-white flex flex-col justify-between p-1 text-center">
                  <span className="text-[9px] font-bold text-slate-600 border-b border-slate-300 pb-0.5">
                    会計印
                  </span>
                  <div className="h-10"></div>
                </div>
                <div className="border-2 border-slate-800 w-16 h-20 rounded bg-white flex flex-col justify-between p-1 text-center">
                  <span className="text-[9px] font-bold text-slate-600 border-b border-slate-300 pb-0.5">
                    担当印
                  </span>
                  <div className="h-10"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
