import * as XLSX from 'xlsx';
import { LedgerRecord, RecordType, VoucherItem } from '../types';
import {
  recalculateBalances,
  isIncomeCategory,
  formatDateStr,
  isInFiscalYear,
} from '../constants';

const LOCAL_STORAGE_KEY = 'accounting_ledger_records_v1';
const LAST_EXCEL_ACTION_KEY = 'accounting_last_excel_action_v1';

export interface LastExcelAction {
  type: 'export' | 'import';
  timestamp: string;
  fileName: string;
}

export interface ExcelExportPayload {
  records: LedgerRecord[];
  incomeCategories: string[];
  expenseCategories: string[];
  subCategories: Record<string, string[]>;
  organizationName: string;
  fiscalYear?: number;
}

export interface ExcelImportCategories {
  incomeCategories: string[];
  expenseCategories: string[];
  subCategories: Record<string, string[]>;
}

export interface ExcelImportResult {
  fileName: string;
  records: LedgerRecord[];
  categories: ExcelImportCategories | null;
  organizationName: string | null;
  sheetNames: string[];
}

export function loadLocalRecords(defaultRecords: LedgerRecord[]): LedgerRecord[] {
  try {
    const data = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (data) {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        return recalculateBalances(parsed);
      }
    }
  } catch (e) {
    console.error('Error loading local records:', e);
  }
  return defaultRecords;
}

export function saveLocalRecords(records: LedgerRecord[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(records));
  } catch (e) {
    console.error('Error saving local records:', e);
  }
}

export function loadLastExcelAction(): LastExcelAction | null {
  try {
    const raw = localStorage.getItem(LAST_EXCEL_ACTION_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.warn('Failed to load last Excel action:', e);
  }
  return null;
}

export function saveLastExcelAction(action: LastExcelAction): void {
  try {
    localStorage.setItem(LAST_EXCEL_ACTION_KEY, JSON.stringify(action));
  } catch (e) {
    console.warn('Failed to save last Excel action:', e);
  }
}

function sanitizeFileNamePart(name: string): string {
  return name.replace(/[\\/:*?"<>|\s]+/g, '_').replace(/^_+|_+$/g, '');
}

function getDateStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function normalizeExcelDate(val: unknown): string {
  if (val === null || val === undefined || val === '') return '';

  // Handle Excel serial date numbers (e.g., 46113 -> 2026/4/1)
  if (typeof val === 'number' && val > 1 && val < 2958466) {
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${parsed.y}/${parsed.m}/${parsed.d}`;
    }
  }

  if (val instanceof Date && !isNaN(val.getTime())) {
    return `${val.getFullYear()}/${val.getMonth() + 1}/${val.getDate()}`;
  }

  return formatDateStr(String(val));
}

function parseExcelNumber(val: unknown): number {
  if (typeof val === 'number') {
    return isNaN(val) ? 0 : Math.round(val);
  }
  if (val === null || val === undefined || val === '') return 0;
  const normalized = String(val)
    .replace(/[０-９]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xfee0))
    .replace(/[,，¥￥円\s]/g, '');
  const num = Number(normalized);
  return isNaN(num) ? 0 : Math.round(num);
}

/**
 * Export ledger records, category master, and organization settings into a single .xlsx workbook.
 */
export function exportToExcel(payload: ExcelExportPayload): string {
  const {
    records,
    incomeCategories,
    expenseCategories,
    subCategories,
    organizationName,
    fiscalYear,
  } = payload;

  const targetRecords = fiscalYear
    ? recalculateBalances(records.filter((r) => isInFiscalYear(r.date, fiscalYear)))
    : recalculateBalances(records);

  const wb = XLSX.utils.book_new();

  // --- Sheet 1: 会計帳簿 ---
  const ledgerHeaders: string[] = [
    '年月日',
    '通帳取扱番号',
    '科目',
    '細目',
    '摘要・備考',
    '収入金額',
    '支出金額',
    '残高',
    '単価',
    '数量',
    '小計',
    '伝票備考',
  ];

  for (let i = 1; i <= 10; i++) {
    ledgerHeaders.push(`明細${i}_摘要`, `明細${i}_単価`, `明細${i}_数量`);
  }

  const ledgerRows: (string | number)[][] = [
    ledgerHeaders,
    ...targetRecords.map((r) => {
      const inc = Number(r.incomeAmount) || 0;
      const exp = Number(r.expenseAmount) || 0;
      const amount = inc > 0 ? inc : exp;
      const price = r.unitPrice !== undefined ? Number(r.unitPrice) || 0 : amount;
      const qty = r.quantity !== undefined ? Number(r.quantity) || 0 : amount > 0 ? 1 : 0;
      const sub = r.subtotal !== undefined ? Number(r.subtotal) || 0 : amount;

      const itemsToSave: VoucherItem[] =
        r.items && r.items.length > 0
          ? r.items
          : [
              {
                remarks: r.remarks || '',
                unitPrice: price,
                quantity: qty,
              },
            ];

      const itemCols: (string | number)[] = [];
      for (let i = 0; i < 10; i++) {
        const item = itemsToSave[i];
        if (item && (item.remarks || item.unitPrice || item.quantity)) {
          itemCols.push(
            item.remarks || '',
            Number(item.unitPrice) || 0,
            Number(item.quantity) || 0
          );
        } else {
          itemCols.push('', '', '');
        }
      }

      return [
        formatDateStr(r.date) || r.date || '',
        r.passbookNumber || '',
        r.category || '',
        r.subCategory || '',
        r.remarks || '',
        inc,
        exp,
        Number(r.balance) || 0,
        price,
        qty,
        sub,
        r.voucherRemarks || '',
        ...itemCols,
      ];
    }),
  ];

  const ledgerSheet = XLSX.utils.aoa_to_sheet(ledgerRows);
  const ledgerCols: XLSX.ColInfo[] = [
    { wch: 12 }, // 年月日
    { wch: 15 }, // 通帳取扱番号
    { wch: 18 }, // 科目
    { wch: 16 }, // 細目
    { wch: 30 }, // 摘要・備考
    { wch: 13 }, // 収入金額
    { wch: 13 }, // 支出金額
    { wch: 14 }, // 残高
    { wch: 11 }, // 単価
    { wch: 8 },  // 数量
    { wch: 13 }, // 小計
    { wch: 24 }, // 伝票備考
  ];
  for (let i = 0; i < 10; i++) {
    ledgerCols.push({ wch: 20 }, { wch: 10 }, { wch: 8 });
  }
  ledgerSheet['!cols'] = ledgerCols;
  XLSX.utils.book_append_sheet(wb, ledgerSheet, '会計帳簿');

  // --- Sheet 2: 科目マスタ ---
  const categoryRows: string[][] = [['区分', '科目名', '細目一覧(カンマ区切り)']];
  incomeCategories.forEach((cat) => {
    const subs = subCategories[cat] ? subCategories[cat].join(', ') : '';
    categoryRows.push(['収入', cat, subs]);
  });
  expenseCategories.forEach((cat) => {
    const subs = subCategories[cat] ? subCategories[cat].join(', ') : '';
    categoryRows.push(['支出', cat, subs]);
  });

  const categorySheet = XLSX.utils.aoa_to_sheet(categoryRows);
  categorySheet['!cols'] = [{ wch: 10 }, { wch: 24 }, { wch: 48 }];
  XLSX.utils.book_append_sheet(wb, categorySheet, '科目マスタ');

  // --- Sheet 3: 基本設定 ---
  const settingsRows: string[][] = [
    ['項目', '設定値'],
    ['組織名', organizationName || ''],
  ];
  const settingsSheet = XLSX.utils.aoa_to_sheet(settingsRows);
  settingsSheet['!cols'] = [{ wch: 16 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(wb, settingsSheet, '基本設定');

  // Build filename
  const orgPart = organizationName ? `_${sanitizeFileNamePart(organizationName)}` : '';
  const fyPart = fiscalYear ? `_${fiscalYear}年度` : '';
  const fileName = `会計帳簿${orgPart}${fyPart}_${getDateStamp()}.xlsx`;

  XLSX.writeFile(wb, fileName);
  return fileName;
}

/**
 * Parse an uploaded .xlsx / .xls / .csv file back into records, categories, and organization name.
 */
export async function parseExcelFile(
  file: File,
  fallbackIncomeCategories: string[]
): Promise<ExcelImportResult> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });

  if (!wb.SheetNames || wb.SheetNames.length === 0) {
    throw new Error('ファイル内にシートが見つかりませんでした。');
  }

  // 1. Parse 基本設定 (Organization Name)
  let organizationName: string | null = null;
  if (wb.SheetNames.includes('基本設定')) {
    const settingsSheet = wb.Sheets['基本設定'];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(settingsSheet, {
      header: 1,
      defval: '',
    });
    for (const row of rows) {
      if (String(row[0] || '').trim() === '組織名') {
        organizationName = String(row[1] || '').trim();
        break;
      }
    }
  }

  // 2. Parse 科目マスタ (Categories & Subcategories)
  let categories: ExcelImportCategories | null = null;
  if (wb.SheetNames.includes('科目マスタ')) {
    const catSheet = wb.Sheets['科目マスタ'];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(catSheet, {
      header: 1,
      defval: '',
    });
    const incomeCategories: string[] = [];
    const expenseCategories: string[] = [];
    const subCategories: Record<string, string[]> = {};

    rows.slice(1).forEach((row) => {
      const typeStr = String(row[0] || '').trim();
      const catName = String(row[1] || '').trim();
      const subsStr = String(row[2] || '').trim();

      if (!catName) return;

      if (typeStr === '収入') {
        if (!incomeCategories.includes(catName)) incomeCategories.push(catName);
      } else if (typeStr === '支出') {
        if (!expenseCategories.includes(catName)) expenseCategories.push(catName);
      }

      if (subsStr) {
        const subsList = subsStr
          .split(/[,、]/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (subsList.length > 0) {
          subCategories[catName] = subsList;
        }
      }
    });

    if (incomeCategories.length > 0 || expenseCategories.length > 0) {
      categories = { incomeCategories, expenseCategories, subCategories };
    }
  }

  const activeIncomeCategories =
    categories && categories.incomeCategories.length > 0
      ? categories.incomeCategories
      : fallbackIncomeCategories;

  // 3. Parse 会計帳簿 (or first sheet)
  const ledgerSheetName = wb.SheetNames.includes('会計帳簿')
    ? '会計帳簿'
    : wb.SheetNames[0];
  const ledgerSheet = wb.Sheets[ledgerSheetName];
  const allRows = XLSX.utils.sheet_to_json<unknown[]>(ledgerSheet, {
    header: 1,
    defval: '',
  });

  if (allRows.length === 0) {
    throw new Error(`シート「${ledgerSheetName}」にデータがありません。`);
  }

  const firstRow = allRows[0].map((c) => String(c || '').trim());
  const hasHeader =
    firstRow.some((h) => h.includes('年月日') || h.includes('日付')) ||
    firstRow.some((h) => h.includes('科目'));

  const dataRows = hasHeader ? allRows.slice(1) : allRows;

  // Header index helper
  const findCol = (candidates: string[]): number => {
    if (!hasHeader) return -1;
    for (const candidate of candidates) {
      const exact = firstRow.findIndex((h) => h === candidate);
      if (exact !== -1) return exact;
    }
    for (const candidate of candidates) {
      const partial = firstRow.findIndex((h) => h.includes(candidate));
      if (partial !== -1) return partial;
    }
    return -1;
  };

  const colDate = findCol(['年月日', '日付']);
  const colPassbookNumber = findCol(['通帳取扱番号', '取扱番号', '通帳番号']);
  const colCategory = findCol(['科目', '勘定科目']);
  const colSubCategory = findCol(['細目']);
  const colRemarks = findCol(['摘要・備考', '備考', '摘要', 'メモ']);
  const colIncome = findCol(['収入金額', '収入']);
  const colExpense = findCol(['支出金額', '支出']);
  const colUnitPrice = findCol(['単価']);
  const colQuantity = findCol(['数量']);
  const colSubtotal = findCol(['小計']);
  const colVoucherRemarks = findCol(['伝票備考']);
  const colItemsJson = findCol(['明細データ(JSON)', '明細データ']);

  // Detect 明細1_摘要 ~ 明細10_数量 columns by header name
  const itemColIndices: { remarks: number; unitPrice: number; quantity: number }[] = [];
  for (let i = 1; i <= 10; i++) {
    const rIdx = findCol([`明細${i}_摘要`]);
    const pIdx = findCol([`明細${i}_単価`]);
    const qIdx = findCol([`明細${i}_数量`]);
    if (rIdx !== -1 || pIdx !== -1 || qIdx !== -1) {
      itemColIndices.push({ remarks: rIdx, unitPrice: pIdx, quantity: qIdx });
    }
  }

  const isLegacy7Col =
    hasHeader && colSubCategory === -1 && colVoucherRemarks === -1 && firstRow.length <= 8;

  const baseTimestamp = Date.now();
  const parsedRecords: LedgerRecord[] = [];

  dataRows.forEach((row, index) => {
    if (!row || row.every((cell) => cell === '' || cell === null || cell === undefined)) {
      return;
    }

    const getCell = (colIdx: number, fallbackIdx: number): unknown => {
      if (colIdx !== -1) return row[colIdx];
      return fallbackIdx >= 0 ? row[fallbackIdx] : '';
    };

    const date = normalizeExcelDate(getCell(colDate, 0));
    const passbookNumber =
      colPassbookNumber !== -1 ? String(row[colPassbookNumber] || '').trim() : '';
    const category = String(getCell(colCategory, 1) || '').trim();
    const subCategory = isLegacy7Col
      ? ''
      : String(getCell(colSubCategory, 2) || '').trim();
    const remarks = String(getCell(colRemarks, isLegacy7Col ? 2 : 3) || '').trim();
    const inc = parseExcelNumber(getCell(colIncome, isLegacy7Col ? 3 : 4));
    const exp = parseExcelNumber(getCell(colExpense, isLegacy7Col ? 4 : 5));
    const amount = inc > 0 ? inc : exp;

    const unitPriceRaw = parseExcelNumber(
      getCell(colUnitPrice, isLegacy7Col ? 6 : 7)
    );
    const unitPrice = unitPriceRaw || amount;
    const quantityRaw = isLegacy7Col ? 1 : parseExcelNumber(getCell(colQuantity, 8));
    const quantity = quantityRaw || (amount > 0 ? 1 : 0);
    const subtotalRaw = isLegacy7Col ? amount : parseExcelNumber(getCell(colSubtotal, 9));
    const subtotal = subtotalRaw || amount;
    const voucherRemarks = isLegacy7Col
      ? ''
      : String(getCell(colVoucherRemarks, 10) || '').trim();

    if (!date && !category && !remarks && inc === 0 && exp === 0) {
      return;
    }

    // Extract voucher detail items (No.1 ~ No.10)
    let extractedItems: VoucherItem[] = [];

    // Priority 1: Individual item columns (明細1_摘要 ~ 明細10_数量)
    if (itemColIndices.length > 0) {
      itemColIndices.forEach((cols) => {
        const itemRemarks =
          cols.remarks !== -1 ? String(row[cols.remarks] || '').trim() : '';
        const itemPrice =
          cols.unitPrice !== -1 ? parseExcelNumber(row[cols.unitPrice]) : 0;
        const itemQty =
          cols.quantity !== -1 ? parseExcelNumber(row[cols.quantity]) : 0;

        if (itemRemarks || itemPrice > 0 || itemQty > 0) {
          extractedItems.push({
            remarks: itemRemarks,
            unitPrice: itemPrice,
            quantity: itemQty,
          });
        }
      });
    }

    // Priority 2: JSON column (for compatibility with older Google Sheets exports)
    if (extractedItems.length === 0 && colItemsJson !== -1) {
      const rawJson = String(row[colItemsJson] || '').trim();
      if (rawJson.startsWith('[')) {
        try {
          const parsed = JSON.parse(rawJson);
          if (Array.isArray(parsed) && parsed.length > 0) {
            extractedItems = parsed
              .map((it: any) => ({
                remarks: String(it?.remarks || ''),
                unitPrice: parseExcelNumber(it?.unitPrice),
                quantity: parseExcelNumber(it?.quantity),
              }))
              .filter((it) => it.remarks || it.unitPrice > 0 || it.quantity > 0);
          }
        } catch {
          // ignore malformed JSON
        }
      }
    }

    // Priority 3: Fallback from single record fields
    if (extractedItems.length === 0) {
      extractedItems = [
        {
          remarks,
          unitPrice,
          quantity: quantity || 1,
        },
      ];
    }

    let recType: RecordType;
    if (inc > 0 && exp === 0) {
      recType = 'income';
    } else if (exp > 0 && inc === 0) {
      recType = 'expense';
    } else {
      recType = isIncomeCategory(category, activeIncomeCategories) ? 'income' : 'expense';
    }

    parsedRecords.push({
      id: `xls-${baseTimestamp}-${index + 1}`,
      date,
      passbookNumber: passbookNumber || undefined,
      category,
      subCategory: subCategory || undefined,
      type: recType,
      remarks,
      incomeAmount: inc,
      expenseAmount: exp,
      balance: 0,
      unitPrice: extractedItems[0]?.unitPrice ?? unitPrice,
      quantity: extractedItems[0]?.quantity ?? quantity,
      subtotal,
      voucherRemarks: voucherRemarks || undefined,
      items: extractedItems,
    });
  });

  if (parsedRecords.length === 0 && !categories && organizationName === null) {
    throw new Error('取り込める会計データが見つかりませんでした。ファイル形式をご確認ください。');
  }

  return {
    fileName: file.name,
    records: recalculateBalances(parsedRecords),
    categories,
    organizationName,
    sheetNames: wb.SheetNames,
  };
}
