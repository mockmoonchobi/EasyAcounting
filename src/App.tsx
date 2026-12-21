import React, { useState, useEffect, useMemo } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { LedgerRecord, SortField, SortOrder } from './types';
import {
  INITIAL_LEDGER_RECORDS,
  recalculateBalances,
  loadLocalIncomeCategories,
  saveLocalIncomeCategories,
  loadLocalExpenseCategories,
  saveLocalExpenseCategories,
  loadLocalSubCategories,
  saveLocalSubCategories,
  loadLocalOrganizationName,
  saveLocalOrganizationName,
  isIncomeCategory,
  formatDateStr,
  getTodayDateStr,
  compareDates,
} from './constants';
import {
  loadLocalRecords,
  saveLocalRecords,
  loadLastExcelAction,
  saveLastExcelAction,
  exportToExcel,
  ExcelImportResult,
  LastExcelAction,
} from './lib/excelStorage';
import { Header } from './components/Header';
import { NavBar } from './components/NavBar';
import { LedgerTable } from './components/LedgerTable';
import { YearModal } from './components/YearModal';
import { SearchModal } from './components/SearchModal';
import { ReportModal } from './components/ReportModal';
import { DetailedReportModal } from './components/DetailedReportModal';
import { PrintLedgerModal } from './components/PrintLedgerModal';
import { VoucherModal } from './components/VoucherModal';
import { ExcelDataModal, ExcelModalTab } from './components/ExcelDataModal';
import { CategoryModal } from './components/CategoryModal';

export default function App() {
  // Core Ledger Records State
  const [records, setRecords] = useState<LedgerRecord[]>(() =>
    loadLocalRecords(INITIAL_LEDGER_RECORDS)
  );
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(
    records.length > 0 ? records[records.length - 1].id : null
  );

  // Categories & Organization State
  const [incomeCategories, setIncomeCategories] = useState<string[]>(() =>
    loadLocalIncomeCategories()
  );
  const [expenseCategories, setExpenseCategories] = useState<string[]>(() =>
    loadLocalExpenseCategories()
  );
  const [subCategories, setSubCategories] = useState<Record<string, string[]>>(() =>
    loadLocalSubCategories()
  );
  const [organizationName, setOrganizationName] = useState<string>(() =>
    loadLocalOrganizationName()
  );

  // Excel Action History & Toast Notification
  const [lastExcelAction, setLastExcelAction] = useState<LastExcelAction | null>(() =>
    loadLastExcelAction()
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const handleUpdateOrganizationName = (name: string) => {
    setOrganizationName(name);
    saveLocalOrganizationName(name);
  };

  const handleUpdateSubCategories = (newSubCategories: Record<string, string[]>) => {
    setSubCategories(newSubCategories);
    saveLocalSubCategories(newSubCategories);
  };

  const allCategories = useMemo(
    () => [...incomeCategories, ...expenseCategories],
    [incomeCategories, expenseCategories]
  );

  const handleUpdateCategories = (
    newIncome: string[],
    newExpense: string[],
    renamedMap?: Record<string, string>
  ) => {
    setIncomeCategories(newIncome);
    setExpenseCategories(newExpense);
    saveLocalIncomeCategories(newIncome);
    saveLocalExpenseCategories(newExpense);

    if (renamedMap && Object.keys(renamedMap).length > 0) {
      const updated = records.map((r) => {
        if (renamedMap[r.category]) {
          return { ...r, category: renamedMap[r.category] };
        }
        return r;
      });
      handleUpdateRecords(updated);
    }
  };

  // Sorting & Filtering State
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [quickSearchText, setQuickSearchText] = useState<string>('');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string | null>(
    null
  );

  // Modal Open States
  const [isSearchModalOpen, setIsSearchModalOpen] = useState<boolean>(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState<boolean>(false);
  const [isYearModalOpen, setIsYearModalOpen] = useState<boolean>(false);
  const [yearModalPurpose, setYearModalPurpose] = useState<
    'report' | 'detailed_report' | 'print_ledger' | null
  >(null);

  const [activeReportYear, setActiveReportYear] = useState<number | null>(null);
  const [isReportOpen, setIsReportOpen] = useState<boolean>(false);
  const [isDetailedReportOpen, setIsDetailedReportOpen] = useState<boolean>(false);
  const [isPrintLedgerOpen, setIsPrintLedgerOpen] = useState<boolean>(false);
  const [isVoucherOpen, setIsVoucherOpen] = useState<boolean>(false);
  const [isExcelModalOpen, setIsExcelModalOpen] = useState<boolean>(false);
  const [excelModalTab, setExcelModalTab] = useState<ExcelModalTab>('import');

  // Auto-save local storage whenever records change
  useEffect(() => {
    saveLocalRecords(records);
  }, [records]);

  // Recalculate balances whenever raw records change
  const handleUpdateRecords = (newRecords: LedgerRecord[]) => {
    const recalculated = recalculateBalances(newRecords);
    setRecords(recalculated);
  };

  // Add new record
  const handleAddRecord = (
    newRecordData: Omit<LedgerRecord, 'id' | 'balance'>
  ) => {
    const newRecord: LedgerRecord = {
      ...newRecordData,
      date: formatDateStr(newRecordData.date) || getTodayDateStr(),
      id: `rec-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      balance: 0,
    };
    const updated = [...records, newRecord];
    handleUpdateRecords(updated);
    setSelectedRecordId(newRecord.id);
  };

  // Update existing record
  const handleUpdateRecord = (updatedRecord: LedgerRecord) => {
    const formatted: LedgerRecord = {
      ...updatedRecord,
      date: formatDateStr(updatedRecord.date) || updatedRecord.date,
    };
    const updated = records.map((r) =>
      r.id === formatted.id ? formatted : r
    );
    handleUpdateRecords(updated);
  };

  // Delete record by ID
  const handleDeleteRecord = (id: string) => {
    const updated = records.filter((r) => r.id !== id);
    handleUpdateRecords(updated);
    if (selectedRecordId === id) {
      setSelectedRecordId(
        updated.length > 0 ? updated[updated.length - 1].id : null
      );
    }
  };

  // Excel Export Handler
  const handleExportExcel = (fiscalYear?: number): string => {
    const fileName = exportToExcel({
      records,
      incomeCategories,
      expenseCategories,
      subCategories,
      organizationName,
      fiscalYear,
    });
    const action: LastExcelAction = {
      type: 'export',
      timestamp: new Date().toLocaleString('ja-JP'),
      fileName,
    };
    setLastExcelAction(action);
    saveLastExcelAction(action);
    showToast(`「${fileName}」をエクスポートしました`);
    return fileName;
  };

  // Excel Import Handler (always clears all existing records before importing)
  const handleApplyExcelImport = (
    result: ExcelImportResult,
    options: {
      applyCategories: boolean;
      applyOrganizationName: boolean;
    }
  ) => {
    // 1. Delete all existing records first, then load imported records
    saveLocalRecords([]);
    const recalculated = recalculateBalances(result.records);
    setRecords(recalculated);
    saveLocalRecords(recalculated);
    setSelectedRecordId(
      recalculated.length > 0 ? recalculated[recalculated.length - 1].id : null
    );
    setActiveCategoryFilter(null);
    setQuickSearchText('');

    if (options.applyCategories && result.categories) {
      setIncomeCategories(result.categories.incomeCategories);
      saveLocalIncomeCategories(result.categories.incomeCategories);
      setExpenseCategories(result.categories.expenseCategories);
      saveLocalExpenseCategories(result.categories.expenseCategories);
      setSubCategories(result.categories.subCategories);
      saveLocalSubCategories(result.categories.subCategories);
    }

    if (options.applyOrganizationName && result.organizationName !== null) {
      setOrganizationName(result.organizationName);
      saveLocalOrganizationName(result.organizationName);
    }

    const action: LastExcelAction = {
      type: 'import',
      timestamp: new Date().toLocaleString('ja-JP'),
      fileName: result.fileName,
    };
    setLastExcelAction(action);
    saveLastExcelAction(action);
    showToast(
      `既存の全レコードを削除し、「${result.fileName}」から ${result.records.length} 件を取り込みました`
    );
  };

  // Toggle sorting (Cycle: ASC -> DESC -> reset to Input Order)
  const handleToggleSort = (field: SortField) => {
    if (sortField === field) {
      if (sortOrder === 'asc') {
        setSortOrder('desc');
      } else {
        setSortField(null);
        setSortOrder('asc');
      }
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  // Processed Records (Filtered & Sorted)
  const displayedRecords = useMemo(() => {
    let result = [...records];
    const isFiltered = Boolean(activeCategoryFilter || quickSearchText.trim());

    if (activeCategoryFilter) {
      result = result.filter((r) => r.category === activeCategoryFilter);
    }

    if (quickSearchText.trim()) {
      const query = quickSearchText.toLowerCase().trim();
      result = result.filter(
        (r) =>
          r.category.toLowerCase().includes(query) ||
          (r.subCategory && r.subCategory.toLowerCase().includes(query)) ||
          (r.passbookNumber && r.passbookNumber.toLowerCase().includes(query)) ||
          r.remarks.toLowerCase().includes(query)
      );
    }

    const effectiveSortField = sortField || (isFiltered ? 'date' : null);
    const effectiveSortOrder = sortField ? sortOrder : 'asc';

    if (effectiveSortField) {
      result.sort((a, b) => {
        if (effectiveSortField === 'date') {
          const cmp = compareDates(a.date, b.date);
          return effectiveSortOrder === 'asc' ? cmp : -cmp;
        }

        if (effectiveSortField === 'category') {
          const getCategoryIndex = (cat: string) => {
            const idx = allCategories.indexOf(cat);
            if (idx !== -1) return idx;
            if (isIncomeCategory(cat, incomeCategories))
              return incomeCategories.length;
            return allCategories.length + 100;
          };
          const indexA = getCategoryIndex(a.category);
          const indexB = getCategoryIndex(b.category);
          if (indexA !== indexB) {
            return effectiveSortOrder === 'asc'
              ? indexA - indexB
              : indexB - indexA;
          }
          return compareDates(a.date, b.date);
        }

        const valA = a[effectiveSortField] ?? '';
        const valB = b[effectiveSortField] ?? '';
        if (valA < valB) return effectiveSortOrder === 'asc' ? -1 : 1;
        if (valA > valB) return effectiveSortOrder === 'asc' ? 1 : -1;
        return compareDates(a.date, b.date);
      });
    }

    if (isFiltered || effectiveSortField) {
      result = recalculateBalances(result);
    }

    return result;
  }, [
    records,
    activeCategoryFilter,
    quickSearchText,
    sortField,
    sortOrder,
    allCategories,
    incomeCategories,
  ]);

  // Summary Totals
  const totalIncome = useMemo(
    () => displayedRecords.reduce((sum, r) => sum + (r.incomeAmount || 0), 0),
    [displayedRecords]
  );

  const totalExpense = useMemo(
    () => displayedRecords.reduce((sum, r) => sum + (r.expenseAmount || 0), 0),
    [displayedRecords]
  );

  const finalBalance = useMemo(() => {
    if (displayedRecords.length === 0) return 0;
    return displayedRecords[displayedRecords.length - 1].balance;
  }, [displayedRecords]);

  // Selected Record Object
  const selectedRecord = useMemo(
    () => records.find((r) => r.id === selectedRecordId) || null,
    [records, selectedRecordId]
  );

  // Year Modal Triggers
  const triggerYearModal = (
    purpose: 'report' | 'detailed_report' | 'print_ledger'
  ) => {
    setYearModalPurpose(purpose);
    setIsYearModalOpen(true);
  };

  const handleYearSubmitted = (year: number) => {
    setActiveReportYear(year);
    setIsYearModalOpen(false);

    if (yearModalPurpose === 'report') {
      setIsReportOpen(true);
    } else if (yearModalPurpose === 'detailed_report') {
      setIsDetailedReportOpen(true);
    } else if (yearModalPurpose === 'print_ledger') {
      setIsPrintLedgerOpen(true);
    }
  };

  const isAnyPrintModalOpen =
    isReportOpen || isDetailedReportOpen || isPrintLedgerOpen || isVoucherOpen;

  return (
    <div className="w-full h-screen bg-gradient-to-br from-slate-200 via-blue-50 to-slate-100 font-['Helvetica_Neue',Arial,'Hiragino_Kaku_Gothic_ProN','Meiryo',sans-serif] overflow-hidden flex flex-col text-slate-800 print:h-auto print:overflow-visible print:bg-none print:bg-white">
      <div
        className={`flex flex-col flex-1 min-h-0 overflow-hidden ${
          isAnyPrintModalOpen ? 'print:hidden' : ''
        }`}
      >
        {/* Top Header */}
        <Header
          organizationName={organizationName}
          onUpdateOrganizationName={handleUpdateOrganizationName}
          onOpenExcelImport={() => {
            setExcelModalTab('import');
            setIsExcelModalOpen(true);
          }}
          onOpenExcelExport={() => {
            setExcelModalTab('export');
            setIsExcelModalOpen(true);
          }}
        />

        {/* Navigation & Action Bar */}
        <NavBar
          onOpenSearchModal={() => setIsSearchModalOpen(true)}
          onOpenCategoryModal={() => setIsCategoryModalOpen(true)}
          onOpenReport={() => triggerYearModal('report')}
          onOpenDetailedReport={() => triggerYearModal('detailed_report')}
          onOpenPrintLedger={() => triggerYearModal('print_ledger')}
          onOpenVoucher={() => setIsVoucherOpen(true)}
          onAddNewRecord={() => {
            const today = getTodayDateStr();
            const defaultCat =
              expenseCategories[0] || incomeCategories[0] || '１．事務費';
            handleAddRecord({
              date: today,
              category: defaultCat,
              type: 'expense',
              remarks: '新規会計項目',
              incomeAmount: 0,
              expenseAmount: 0,
              unitPrice: 0,
              quantity: 1,
              subtotal: 0,
            });
          }}
          selectedRecordId={selectedRecordId}
          quickSearchText={quickSearchText}
          setQuickSearchText={setQuickSearchText}
          activeCategoryFilter={activeCategoryFilter}
          onClearCategoryFilter={() => setActiveCategoryFilter(null)}
        />

        {/* Main Content Area */}
        <main className="flex-1 p-2 sm:p-6 overflow-hidden relative flex flex-col">
          <LedgerTable
            records={displayedRecords}
            selectedRecordId={selectedRecordId}
            onSelectRecord={setSelectedRecordId}
            onUpdateRecord={handleUpdateRecord}
            onDeleteRecord={handleDeleteRecord}
            onAddRecord={handleAddRecord}
            sortField={sortField}
            sortOrder={sortOrder}
            onToggleSort={handleToggleSort}
            totalIncome={totalIncome}
            totalExpense={totalExpense}
            finalBalance={finalBalance}
            filteredCategory={activeCategoryFilter}
            incomeCategories={incomeCategories}
            expenseCategories={expenseCategories}
            allCategories={allCategories}
            subCategories={subCategories}
          />
        </main>

        {/* Bottom Bar */}
        <footer className="h-8 px-4 sm:px-6 bg-white/30 backdrop-blur-xl border-t border-white/20 flex items-center justify-between text-[10px] sm:text-xs text-slate-500 font-medium shrink-0">
          <div className="flex gap-3 items-center truncate">
            <span>ローカル自動保存</span>
            {lastExcelAction && (
              <span className="hidden sm:inline text-slate-400 truncate">
                最終Excel{lastExcelAction.type === 'export' ? '書出' : '読込'}:{' '}
                {lastExcelAction.timestamp}
              </span>
            )}
          </div>

          <div className="flex gap-3 items-center shrink-0">
            <span className="hidden sm:inline">Excel (.xlsx) 入出力対応</span>
            <span className="text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
              B5帳簿印刷・伝票出力対応
            </span>
          </div>
        </footer>

        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed bottom-12 right-4 z-50 flex items-center gap-2 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg border border-slate-700 text-xs font-medium print:hidden">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="ml-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Modals */}
      <SearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onApplyCategoryFilter={setActiveCategoryFilter}
        activeCategoryFilter={activeCategoryFilter}
        incomeCategories={incomeCategories}
        expenseCategories={expenseCategories}
      />

      <CategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        incomeCategories={incomeCategories}
        expenseCategories={expenseCategories}
        subCategories={subCategories}
        onUpdateCategories={handleUpdateCategories}
        onUpdateSubCategories={handleUpdateSubCategories}
        records={records}
        organizationName={organizationName}
        onUpdateOrganizationName={handleUpdateOrganizationName}
      />

      <YearModal
        isOpen={isYearModalOpen}
        onClose={() => setIsYearModalOpen(false)}
        onSubmitYear={handleYearSubmitted}
        title={
          yearModalPurpose === 'report'
            ? 'レポート作成'
            : yearModalPurpose === 'detailed_report'
            ? '詳細レポート作成'
            : '帳簿印刷'
        }
      />

      <ReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        year={activeReportYear || new Date().getFullYear()}
        records={records}
        incomeCategories={incomeCategories}
        expenseCategories={expenseCategories}
        organizationName={organizationName}
      />

      <DetailedReportModal
        isOpen={isDetailedReportOpen}
        onClose={() => setIsDetailedReportOpen(false)}
        year={activeReportYear || new Date().getFullYear()}
        records={records}
        allCategories={allCategories}
        incomeCategories={incomeCategories}
        expenseCategories={expenseCategories}
        organizationName={organizationName}
      />

      <PrintLedgerModal
        isOpen={isPrintLedgerOpen}
        onClose={() => setIsPrintLedgerOpen(false)}
        year={activeReportYear || new Date().getFullYear()}
        records={records}
        organizationName={organizationName}
      />

      <VoucherModal
        isOpen={isVoucherOpen}
        onClose={() => setIsVoucherOpen(false)}
        record={selectedRecord}
        onUpdateRecord={handleUpdateRecord}
        organizationName={organizationName}
      />

      <ExcelDataModal
        isOpen={isExcelModalOpen}
        initialTab={excelModalTab}
        onClose={() => setIsExcelModalOpen(false)}
        records={records}
        incomeCategories={incomeCategories}
        expenseCategories={expenseCategories}
        subCategories={subCategories}
        organizationName={organizationName}
        lastExcelAction={lastExcelAction}
        onExportExcel={handleExportExcel}
        onApplyImport={handleApplyExcelImport}
      />
    </div>
  );
}
