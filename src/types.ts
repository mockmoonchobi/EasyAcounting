export type RecordType = 'income' | 'expense';

export interface VoucherItem {
  remarks: string;
  unitPrice: number;
  quantity: number;
}

export interface LedgerRecord {
  id: string;
  date: string; // YYYY/MM/DD
  passbookNumber?: string; // 通帳取扱番号
  category: string;
  subCategory?: string; // 細目
  type: RecordType;
  remarks: string;
  incomeAmount: number;
  expenseAmount: number;
  balance: number;
  // Voucher details (伝票用データ)
  unitPrice?: number;
  quantity?: number;
  subtotal?: number;
  voucherRemarks?: string;
  items?: VoucherItem[];
}

export type SortField = 'date' | 'category';
export type SortOrder = 'asc' | 'desc';

export interface CategorySummary {
  category: string;
  totalIncome: number;
  totalExpense: number;
  count: number;
}

export interface FiscalYearReportData {
  year: number; // e.g., 2023 for FY2023 (2023/04/01 ~ 2024/03/31)
  startDate: string; // 2023/04/01
  endDate: string; // 2024/03/31
  incomeSummaries: { category: string; amount: number }[];
  expenseSummaries: { category: string; amount: number }[];
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  carryoverFromPrevious: number; // 前期繰越金
  carryoverToNext: number; // 次期繰越金
}
