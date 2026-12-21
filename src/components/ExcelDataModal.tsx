import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  X,
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle2,
  AlertCircle,
  Layers,
  Building2,
  Tag,
  RefreshCw,
  FileUp,
} from 'lucide-react';
import { LedgerRecord } from '../types';
import { formatCurrency, getFiscalYear } from '../constants';
import {
  ExcelImportResult,
  LastExcelAction,
  parseExcelFile,
} from '../lib/excelStorage';

export type ExcelModalTab = 'import' | 'export';

interface ExcelDataModalProps {
  isOpen: boolean;
  initialTab?: ExcelModalTab;
  onClose: () => void;
  records: LedgerRecord[];
  incomeCategories: string[];
  expenseCategories: string[];
  subCategories: Record<string, string[]>;
  organizationName: string;
  lastExcelAction: LastExcelAction | null;
  onExportExcel: (fiscalYear?: number) => string;
  onApplyImport: (
    result: ExcelImportResult,
    options: {
      mode: 'replace' | 'append';
      applyCategories: boolean;
      applyOrganizationName: boolean;
    }
  ) => void;
}

export const ExcelDataModal: React.FC<ExcelDataModalProps> = ({
  isOpen,
  initialTab = 'import',
  onClose,
  records,
  incomeCategories,
  expenseCategories,
  organizationName,
  lastExcelAction,
  onExportExcel,
  onApplyImport,
}) => {
  const [activeTab, setActiveTab] = useState<ExcelModalTab>(initialTab);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Import state
  const [parsedResult, setParsedResult] = useState<ExcelImportResult | null>(null);
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');
  const [applyCategories, setApplyCategories] = useState<boolean>(true);
  const [applyOrganizationName, setApplyOrganizationName] = useState<boolean>(true);

  // Export state
  const [exportScope, setExportScope] = useState<'all' | 'fiscalYear'>('all');
  const [selectedFiscalYear, setSelectedFiscalYear] = useState<number>(() => {
    const now = new Date();
    return now.getMonth() + 1 >= 4 ? now.getFullYear() : now.getFullYear() - 1;
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setErrorMsg(null);
      setSuccessMsg(null);
      setParsedResult(null);
      setImportMode('replace');
      setApplyCategories(true);
      setApplyOrganizationName(true);
    }
  }, [isOpen, initialTab]);

  const availableFiscalYears = useMemo(() => {
    const years = new Set<number>();
    records.forEach((r) => {
      if (r.date) {
        const fy = getFiscalYear(r.date);
        if (!isNaN(fy) && fy > 1990 && fy < 2100) {
          years.add(fy);
        }
      }
    });
    const currentNow = new Date();
    const currentFy =
      currentNow.getMonth() + 1 >= 4
        ? currentNow.getFullYear()
        : currentNow.getFullYear() - 1;
    years.add(currentFy);
    return Array.from(years).sort((a, b) => b - a);
  }, [records]);

  useEffect(() => {
    if (
      availableFiscalYears.length > 0 &&
      !availableFiscalYears.includes(selectedFiscalYear)
    ) {
      setSelectedFiscalYear(availableFiscalYears[0]);
    }
  }, [availableFiscalYears, selectedFiscalYear]);

  const previewTotals = useMemo(() => {
    if (!parsedResult) return { income: 0, expense: 0 };
    return parsedResult.records.reduce(
      (acc, r) => ({
        income: acc.income + (r.incomeAmount || 0),
        expense: acc.expense + (r.expenseAmount || 0),
      }),
      { income: 0, expense: 0 }
    );
  }, [parsedResult]);

  if (!isOpen) return null;

  const handleFileSelected = async (file: File) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsParsing(true);
    try {
      const result = await parseExcelFile(file, incomeCategories);
      setParsedResult(result);
      setApplyCategories(Boolean(result.categories));
      setApplyOrganizationName(result.organizationName !== null);
    } catch (err: any) {
      setParsedResult(null);
      setErrorMsg(err?.message || 'Excelファイルの読み込みに失敗しました。');
    } finally {
      setIsParsing(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelected(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelected(file);
    }
  };

  const handleConfirmImport = () => {
    if (!parsedResult) return;
    onApplyImport(parsedResult, {
      mode: importMode,
      applyCategories: Boolean(parsedResult.categories) && applyCategories,
      applyOrganizationName:
        parsedResult.organizationName !== null && applyOrganizationName,
    });
    onClose();
  };

  const handleTriggerExport = () => {
    setErrorMsg(null);
    try {
      const fy = exportScope === 'fiscalYear' ? selectedFiscalYear : undefined;
      const fileName = onExportExcel(fy);
      setSuccessMsg(`「${fileName}」をダウンロードしました。`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Excelファイルの書き出しに失敗しました。');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold tracking-tight">
                Excel データ管理（インポート / エクスポート）
              </h2>
              <p className="text-[11px] text-slate-300">
                帳簿データ・伝票明細・科目マスタ・組織名を .xlsx 形式で一括保存・復元
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
            title="閉じる"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 bg-slate-50 border-b border-slate-200 flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('import');
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'import'
                ? 'bg-white text-indigo-700 border-indigo-600 shadow-2xs'
                : 'text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-100/70'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Excel インポート（読み込み）</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('export');
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'export'
                ? 'bg-white text-emerald-700 border-emerald-600 shadow-2xs'
                : 'text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-100/70'
            }`}
          >
            <Download className="h-3.5 w-3.5" />
            <span>Excel エクスポート（書き出し）</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* IMPORT TAB */}
          {activeTab === 'import' && (
            <div className="space-y-4">
              {/* Drop Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer ${
                  isDragging
                    ? 'border-indigo-500 bg-indigo-50/70'
                    : 'border-slate-300 bg-slate-50/70 hover:border-indigo-400 hover:bg-indigo-50/30'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleInputChange}
                  className="hidden"
                />
                {isParsing ? (
                  <div className="flex flex-col items-center gap-2 py-2">
                    <RefreshCw className="h-7 w-7 text-indigo-600 animate-spin" />
                    <p className="text-xs font-bold text-slate-700">
                      Excelファイルを解析中...
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-11 h-11 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center">
                      <FileUp className="h-5 w-5" />
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-slate-800">
                      Excelファイル (.xlsx / .xls / .csv) をドロップ、またはクリックして選択
                    </p>
                    <p className="text-[11px] text-slate-500">
                      本アプリで書き出したExcelファイルや、過去のGoogleスプレッドシートからのダウンロードファイルにも対応しています。
                    </p>
                  </div>
                )}
              </div>

              {/* Parsed Preview */}
              {parsedResult && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3.5">
                  <div className="flex items-center justify-between gap-2 border-b border-indigo-100 pb-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileSpreadsheet className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span className="text-xs font-bold text-slate-800 truncate">
                        {parsedResult.fileName}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded shrink-0">
                      読み込み準備完了
                    </span>
                  </div>

                  {/* Summary metrics */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-white rounded-lg p-2.5 border border-slate-200">
                      <div className="text-[10px] text-slate-500 font-medium">帳簿レコード</div>
                      <div className="text-sm font-bold text-slate-900 mt-0.5">
                        {parsedResult.records.length} 件
                      </div>
                    </div>
                    <div className="bg-white rounded-lg p-2.5 border border-slate-200">
                      <div className="text-[10px] text-slate-500 font-medium">収入合計</div>
                      <div className="text-xs sm:text-sm font-bold text-emerald-700 font-mono mt-0.5">
                        ¥{formatCurrency(previewTotals.income)}
                      </div>
                    </div>
                    <div className="bg-white rounded-lg p-2.5 border border-slate-200">
                      <div className="text-[10px] text-slate-500 font-medium">支出合計</div>
                      <div className="text-xs sm:text-sm font-bold text-rose-700 font-mono mt-0.5">
                        ¥{formatCurrency(previewTotals.expense)}
                      </div>
                    </div>
                  </div>

                  {/* Import Mode */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-700">
                      帳簿データの取り込み方法
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <label
                        className={`flex items-start gap-2 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                          importMode === 'replace'
                            ? 'bg-white border-indigo-500 ring-1 ring-indigo-500/30'
                            : 'bg-white/60 border-slate-200 hover:bg-white'
                        }`}
                      >
                        <input
                          type="radio"
                          name="importMode"
                          checked={importMode === 'replace'}
                          onChange={() => setImportMode('replace')}
                          className="mt-0.5 accent-indigo-600"
                        />
                        <div>
                          <div className="font-bold text-slate-800">現在のデータを上書き</div>
                          <div className="text-[10px] text-slate-500">
                            現在の帳簿をすべて入れ替えます
                          </div>
                        </div>
                      </label>
                      <label
                        className={`flex items-start gap-2 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                          importMode === 'append'
                            ? 'bg-white border-indigo-500 ring-1 ring-indigo-500/30'
                            : 'bg-white/60 border-slate-200 hover:bg-white'
                        }`}
                      >
                        <input
                          type="radio"
                          name="importMode"
                          checked={importMode === 'append'}
                          onChange={() => setImportMode('append')}
                          className="mt-0.5 accent-indigo-600"
                        />
                        <div>
                          <div className="font-bold text-slate-800">現在の帳簿に追加</div>
                          <div className="text-[10px] text-slate-500">
                            既存データの末尾に追記します
                          </div>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Additional sheets detected */}
                  {(parsedResult.categories || parsedResult.organizationName !== null) && (
                    <div className="space-y-1.5 pt-1 border-t border-indigo-100">
                      <div className="text-[11px] font-bold text-slate-700">
                        同時に取り込む設定シート
                      </div>
                      {parsedResult.categories && (
                        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={applyCategories}
                            onChange={(e) => setApplyCategories(e.target.checked)}
                            className="rounded accent-indigo-600"
                          />
                          <Tag className="h-3.5 w-3.5 text-indigo-500" />
                          <span>
                            科目マスタを反映（収入 {parsedResult.categories.incomeCategories.length} 件 / 支出 {parsedResult.categories.expenseCategories.length} 件）
                          </span>
                        </label>
                      )}
                      {parsedResult.organizationName !== null && (
                        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={applyOrganizationName}
                            onChange={(e) => setApplyOrganizationName(e.target.checked)}
                            className="rounded accent-indigo-600"
                          />
                          <Building2 className="h-3.5 w-3.5 text-indigo-500" />
                          <span>
                            組織名を反映（{parsedResult.organizationName || '未設定'}）
                          </span>
                        </label>
                      )}
                    </div>
                  )}

                  {/* Confirm Buttons */}
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setParsedResult(null)}
                      className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      選び直す
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmImport}
                      className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>この内容で取り込む</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* EXPORT TAB */}
          {activeTab === 'export' && (
            <div className="space-y-4">
              {/* Included Sheets Info */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Layers className="h-4 w-4 text-emerald-600" />
                  <span>書き出されるシート構成（.xlsx 形式）</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  <li className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-200/80">
                    <span className="font-semibold text-slate-800">1. 会計帳簿</span>
                    <span className="text-[11px] text-slate-500">
                      全 {records.length} 件（伝票明細 No.1〜10含む）
                    </span>
                  </li>
                  <li className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-200/80">
                    <span className="font-semibold text-slate-800">2. 科目マスタ</span>
                    <span className="text-[11px] text-slate-500">
                      収入 {incomeCategories.length} / 支出 {expenseCategories.length}（細目含む）
                    </span>
                  </li>
                  <li className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-200/80">
                    <span className="font-semibold text-slate-800">3. 基本設定</span>
                    <span className="text-[11px] text-slate-500">
                      組織名：{organizationName || '未設定'}
                    </span>
                  </li>
                </ul>
              </div>

              {/* Scope Selection */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700">出力範囲</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label
                    className={`flex items-start gap-2 p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                      exportScope === 'all'
                        ? 'bg-emerald-50/60 border-emerald-500 ring-1 ring-emerald-500/30'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="exportScope"
                      checked={exportScope === 'all'}
                      onChange={() => setExportScope('all')}
                      className="mt-0.5 accent-emerald-600"
                    />
                    <div>
                      <div className="font-bold text-slate-800">すべてのデータ（推奨）</div>
                      <div className="text-[10px] text-slate-500">
                        バックアップ・別PCへの移行に最適
                      </div>
                    </div>
                  </label>

                  <label
                    className={`flex items-start gap-2 p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                      exportScope === 'fiscalYear'
                        ? 'bg-emerald-50/60 border-emerald-500 ring-1 ring-emerald-500/30'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="exportScope"
                      checked={exportScope === 'fiscalYear'}
                      onChange={() => setExportScope('fiscalYear')}
                      className="mt-0.5 accent-emerald-600"
                    />
                    <div className="w-full">
                      <div className="font-bold text-slate-800">指定年度のみ</div>
                      <div className="mt-1.5">
                        <select
                          value={selectedFiscalYear}
                          onChange={(e) => {
                            setExportScope('fiscalYear');
                            setSelectedFiscalYear(Number(e.target.value));
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500"
                        >
                          {availableFiscalYears.map((fy) => (
                            <option key={fy} value={fy}>
                              {fy}年度（{fy}/4/1〜{fy + 1}/3/31）
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              <button
                type="button"
                onClick={handleTriggerExport}
                className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white rounded-xl text-xs sm:text-sm font-bold shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>
                  {exportScope === 'all'
                    ? 'Excelファイル (.xlsx) をエクスポート'
                    : `${selectedFiscalYear}年度のExcelファイル (.xlsx) をエクスポート`}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500 shrink-0">
          <span>
            {lastExcelAction
              ? `前回${lastExcelAction.type === 'export' ? '書出' : '読込'}: ${lastExcelAction.timestamp}`
              : 'ブラウザ内に自動保存されます（定期的なExcel保存をおすすめします）'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-600 hover:text-slate-900 font-semibold cursor-pointer"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
};
