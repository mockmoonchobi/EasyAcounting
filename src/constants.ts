import { LedgerRecord } from './types';

export const INCOME_CATEGORIES: string[] = [
  '１．教区費',
  '２．手数料',
  '３．繰越金',
  '４．預金利子',
  '５．交付金',
  '６．雑入',
];

export const EXPENSE_CATEGORIES: string[] = [
  '１．事務費',
  '２．特別事業費',
  '３．負担金',
  '４．交際費',
  '５．育英費',
  '６．研修費',
  '７．伝導費',
  '８．積立金',
  '９．支所交付金',
  '１０．青年会助成金',
  '１１．予備費',
  '１２．繰越金',
];

export const ALL_CATEGORIES = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];

export const DEFAULT_SUB_CATEGORIES: Record<string, string[]> = {
  '１．教区費': ['第1分担', '第2分担', '特別分担'],
  '２．手数料': ['振込手数料', '証明書発行手数料'],
  '５．交付金': ['本部交付金', '地方交付金'],
  '１．事務費': ['文具消耗品', '印刷代', '通信運搬費', '新聞図書費', '光熱水費'],
  '２．特別事業費': ['会場借上費', '備品購入代', '広報宣伝費'],
  '３．負担金': ['本部負担金', '教区負担金'],
  '４．交際費': ['慶弔費', '贈答品代', '会議茶会代'],
  '６．研修費': ['会場費', '講師謝礼', '資料代'],
  '７．伝導費': ['印刷物制作', 'イベント開催費'],
};

const INCOME_CATS_STORAGE_KEY = 'accounting_income_categories_v1';
const EXPENSE_CATS_STORAGE_KEY = 'accounting_expense_categories_v1';
const SUB_CATS_STORAGE_KEY = 'accounting_sub_categories_v1';
const ORG_NAME_STORAGE_KEY = 'accounting_org_name_v1';

export function loadLocalOrganizationName(): string {
  try {
    const raw = localStorage.getItem(ORG_NAME_STORAGE_KEY);
    if (raw !== null) return raw;
  } catch (e) {
    console.warn('Failed to load organization name from localStorage', e);
  }
  return '教区会計';
}

export function saveLocalOrganizationName(name: string): void {
  try {
    localStorage.setItem(ORG_NAME_STORAGE_KEY, name);
  } catch (e) {
    console.warn('Failed to save organization name to localStorage', e);
  }
}

export function loadLocalIncomeCategories(): string[] {
  try {
    const raw = localStorage.getItem(INCOME_CATS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn('Failed to load income categories from localStorage', e);
  }
  return [...INCOME_CATEGORIES];
}

export function saveLocalIncomeCategories(categories: string[]): void {
  try {
    localStorage.setItem(INCOME_CATS_STORAGE_KEY, JSON.stringify(categories));
  } catch (e) {
    console.warn('Failed to save income categories to localStorage', e);
  }
}

export function loadLocalExpenseCategories(): string[] {
  try {
    const raw = localStorage.getItem(EXPENSE_CATS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn('Failed to load expense categories from localStorage', e);
  }
  return [...EXPENSE_CATEGORIES];
}

export function saveLocalExpenseCategories(categories: string[]): void {
  try {
    localStorage.setItem(EXPENSE_CATS_STORAGE_KEY, JSON.stringify(categories));
  } catch (e) {
    console.warn('Failed to save expense categories to localStorage', e);
  }
}

export function loadLocalSubCategories(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(SUB_CATS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {
    console.warn('Failed to load sub categories from localStorage', e);
  }
  return { ...DEFAULT_SUB_CATEGORIES };
}

export function saveLocalSubCategories(subCategories: Record<string, string[]>): void {
  try {
    localStorage.setItem(SUB_CATS_STORAGE_KEY, JSON.stringify(subCategories));
  } catch (e) {
    console.warn('Failed to save sub categories to localStorage', e);
  }
}

export function isIncomeCategory(category: string, incomeCategories?: string[]): boolean {
  const activeIncomeCats = incomeCategories || loadLocalIncomeCategories();
  return activeIncomeCats.includes(category);
}

/**
 * Format date string to YYYY/M/D without leading zeros in month or day.
 * Supports:
 *  - "20260401" -> "2026/4/1"
 *  - "20220205" -> "2022/2/5"
 *  - "2026/4/1", "2026/04/01" -> "2026/4/1"
 *  - "2026.4.1", "2026.04.01" -> "2026/4/1"
 *  - "2026-04-01", "2026-4-1" -> "2026/4/1"
 *  - "2026年4月1日", "2026年04月01日" -> "2026/4/1"
 */
export function formatDateStr(dateStr: string): string {
  if (!dateStr) return '';
  const trimmed = dateStr.trim();
  if (!trimmed) return '';

  // 1. Convert full-width numbers (０-９) and symbols (／, ．, ー) to half-width
  let str = trimmed.replace(/[０-９]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xfee0));
  str = str.replace(/／/g, '/').replace(/．/g, '.').replace(/ー/g, '-');

  // 2. Normalize Japanese kanji separators (年, 月, 日), dots, hyphens
  str = str.replace(/年|月|\.|-/g, '/').replace(/日/g, '');

  // 3. If slashes exist
  if (str.includes('/')) {
    const parts = str.split('/').map((p) => p.trim()).filter(Boolean);
    if (parts.length === 3) {
      let y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      const d = parseInt(parts[2], 10);
      if (!isNaN(y) && !isNaN(m) && !isNaN(d) && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        if (y < 100) {
          y = y < 50 ? 2000 + y : 1900 + y;
        }
        return `${y}/${m}/${d}`;
      }
    }
  }

  // 4. Pure digits without delimiters (8 digits YYYYMMDD)
  const digits = str.replace(/\D/g, '');
  if (digits.length === 8) {
    const y = parseInt(digits.slice(0, 4), 10);
    const m = parseInt(digits.slice(4, 6), 10);
    const d = parseInt(digits.slice(6, 8), 10);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}/${m}/${d}`;
    }
  }

  return trimmed;
}

/**
 * Get current date string in YYYY/M/D format (no leading zeros).
 */
export function getTodayDateStr(): string {
  const d = new Date();
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
}

/**
 * Compare two date strings (YYYY/M/D or YYYY/MM/DD) chronologically.
 */
export function compareDates(dateA: string, dateB: string): number {
  const parse = (d: string) => {
    if (!d) return 0;
    const parts = d.replace(/-/g, '/').split('/');
    if (parts.length === 3) {
      const y = parseInt(parts[0], 10) || 0;
      const m = parseInt(parts[1], 10) || 0;
      const day = parseInt(parts[2], 10) || 0;
      return y * 10000 + m * 100 + day;
    }
    return 0;
  };
  return parse(dateA) - parse(dateB);
}

// Initial sample records matching the image references
export const INITIAL_LEDGER_RECORDS: LedgerRecord[] = [
  {
    id: 'rec-1',
    date: '2023/4/1',
    category: '３．繰越金',
    type: 'income',
    remarks: '前年度より繰越し',
    incomeAmount: 1250400,
    expenseAmount: 0,
    balance: 1250400,
    unitPrice: 1250400,
    quantity: 1,
    subtotal: 1250400,
    voucherRemarks: '前年度決算繰越金',
  },
  {
    id: 'rec-2',
    date: '2023/4/5',
    category: '１．教区費',
    type: 'income',
    remarks: '4月分教区費納入（第1分担）',
    incomeAmount: 45000,
    expenseAmount: 0,
    balance: 1295400,
    unitPrice: 45000,
    quantity: 1,
    subtotal: 45000,
    voucherRemarks: '4月分教区費納入',
  },
  {
    id: 'rec-3',
    date: '2023/4/12',
    category: '１．事務費',
    type: 'expense',
    remarks: 'コピー用紙・文具代購入',
    incomeAmount: 0,
    expenseAmount: 12540,
    balance: 1282860,
    unitPrice: 1254,
    quantity: 10,
    subtotal: 12540,
    voucherRemarks: '事務用品消耗品費',
  },
  {
    id: 'rec-4',
    date: '2023/4/15',
    category: '５．交付金',
    type: 'income',
    remarks: '支所補助交付金受領',
    incomeAmount: 200000,
    expenseAmount: 0,
    balance: 1482860,
    unitPrice: 200000,
    quantity: 1,
    subtotal: 200000,
    voucherRemarks: '第1四半期支所補助金',
  },
  {
    id: 'rec-5',
    date: '2023/4/20',
    category: '４．交際費',
    type: 'expense',
    remarks: '総会慶弔費（花輪代）',
    incomeAmount: 0,
    expenseAmount: 5000,
    balance: 1477860,
    unitPrice: 5000,
    quantity: 1,
    subtotal: 5000,
    voucherRemarks: '総会祝花',
  },
  {
    id: 'rec-6',
    date: '2023/5/10',
    category: '６．研修費',
    type: 'expense',
    remarks: '春季幹部研修会参加費',
    incomeAmount: 0,
    expenseAmount: 25000,
    balance: 1452860,
    unitPrice: 5000,
    quantity: 5,
    subtotal: 25000,
    voucherRemarks: '参加者5名分',
  },
  {
    id: 'rec-7',
    date: '2023/6/1',
    category: '１．事務費',
    type: 'expense',
    remarks: '会報印刷代（500部）',
    incomeAmount: 0,
    expenseAmount: 38500,
    balance: 1414360,
    unitPrice: 77,
    quantity: 500,
    subtotal: 38500,
    voucherRemarks: '会報第42号印刷費',
  },
  {
    id: 'rec-8',
    date: '2023/7/15',
    category: '２．手数料',
    type: 'income',
    remarks: '証明書発行手数料',
    incomeAmount: 3000,
    expenseAmount: 0,
    balance: 1417360,
    unitPrice: 500,
    quantity: 6,
    subtotal: 3000,
    voucherRemarks: '各種証明書交付手数料',
  },
];

/**
 * Recalculate balances sequentially for a list of records sorted by date/order.
 */
export function recalculateBalances(records: LedgerRecord[]): LedgerRecord[] {
  let runningBalance = 0;
  return records.map((record) => {
    const inc = Number(record.incomeAmount) || 0;
    const exp = Number(record.expenseAmount) || 0;
    runningBalance = runningBalance + inc - exp;
    return {
      ...record,
      incomeAmount: inc,
      expenseAmount: exp,
      balance: runningBalance,
    };
  });
}

/**
 * Determine Fiscal Year (年度) for a given date string YYYY/MM/DD.
 * Fiscal year is April 1 to March 31.
 * e.g., 2023/04/01 => FY 2023
 * e.g., 2024/03/31 => FY 2023
 * e.g., 2024/04/01 => FY 2024
 */
export function getFiscalYear(dateStr: string): number {
  const parts = dateStr.split('/');
  if (parts.length < 3) return new Date().getFullYear();
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  if (month >= 4) {
    return year;
  } else {
    return year - 1;
  }
}

/**
 * Check if a date string falls inside fiscal year `fy` (4/1 ~ 3/31 next year).
 */
export function isInFiscalYear(dateStr: string, fy: number): boolean {
  return getFiscalYear(dateStr) === fy;
}

/**
 * Format currency to JPY (e.g. 1,250,400 or ¥1,250,400)
 */
export function formatCurrency(amount: number, withSymbol: boolean = false): string {
  if (isNaN(amount)) return '0';
  const formatted = amount.toLocaleString('ja-JP');
  return withSymbol ? `¥${formatted}` : formatted;
}
