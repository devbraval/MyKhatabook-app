import {
  CashbookEntry,
  CashbookType,
  CsvEntityType,
  Party,
  PartyType,
  PaymentMethod,
  Product,
  Site,
  SiteEntry,
  Transaction,
  TransactionType,
} from '@/types/khatabook';
import { matrixToParsedCsv, parseCsv, parseCsvMatrix, ParsedCsvTable } from '@/utils/csv';
import { normalizePaymentMethod } from '@/utils/ledgerAnalytics';

export interface ExistingLedgerSnapshot {
  parties: Party[];
  transactions: Transaction[];
  payments: CashbookEntry[];
  products: Product[];
  sites?: Site[];
  siteEntries?: SiteEntry[];
}

export interface ReservedIdSets {
  parties: Set<string>;
  transactions: Set<string>;
  payments: Set<string>;
  products: Set<string>;
  sites?: Set<string>;
  siteEntries?: Set<string>;
}

export interface ImportRowError {
  rowNumber: number;
  message: string;
}

export interface PreparedPartyRow {
  id: string;
  name: string;
  phone: string;
  type: PartyType;
  createdAt: string;
  updatedAt: string;
}

export interface PreparedTransactionRow {
  id: string;
  partyId: string;
  partyName: string;
  type: TransactionType;
  amount: number;
  paymentMethod: PaymentMethod;
  note: string;
  date: string;
  siteId: string;
  billUri: string;
  billName: string;
  billMime: string;
  attachmentPath: string;
}

export interface PreparedPaymentRow {
  id: string;
  type: CashbookType;
  amount: number;
  paymentMode: PaymentMethod;
  note: string;
  date: string;
}

export interface PreparedProductRow {
  id: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  unit: string;
  createdAt: string;
  updatedAt: string;
}

export interface PreparedSiteRow {
  id: string;
  customerId: string;
  name: string;
  location: string;
  createdAt: string;
  updatedAt: string;
}

export interface PreparedSiteEntryRow {
  id: string;
  siteId: string;
  siteName: string;
  customerId: string;
  type: TransactionType;
  transactionId: string;
  amount: number;
  note: string;
  billUri: string;
  billName: string;
  billMime: string;
  attachmentPath: string;
  date: string;
}

export interface CsvImportPreview {
  entityType: CsvEntityType | 'complete';
  totalRows: number;
  validCount: number;
  duplicateCount: number;
  errorCount: number;
  autoCreateParties: PreparedPartyRow[];
  partiesToInsert: PreparedPartyRow[];
  transactionsToInsert: PreparedTransactionRow[];
  paymentsToInsert: PreparedPaymentRow[];
  productsToInsert: PreparedProductRow[];
  sitesToInsert: PreparedSiteRow[];
  siteEntriesToInsert: PreparedSiteEntryRow[];
  partyIdRemap: Record<string, string>;
  siteIdRemap: Record<string, string>;
  transactionIdRemap: Record<string, string>;
  errors: ImportRowError[];
  sampleLabels: string[];
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '');
}

function partyNaturalKey(name: string, phone: string): string {
  return `${name.trim().toLowerCase()}|${normalizePhone(phone)}`;
}

function txNaturalKey(
  partyId: string,
  type: string,
  amount: number,
  date: string,
  note: string
): string {
  const day = date.slice(0, 10);
  return `${partyId}|${type}|${amount}|${day}|${note.trim().toLowerCase()}`;
}

function paymentNaturalKey(
  type: string,
  amount: number,
  date: string,
  note: string
): string {
  const day = date.slice(0, 10);
  return `${type}|${amount}|${day}|${note.trim().toLowerCase()}`;
}

function productNaturalKey(name: string, sku: string): string {
  return `${name.trim().toLowerCase()}|${sku.trim().toLowerCase()}`;
}

function siteNaturalKey(name: string, location: string): string {
  return `${name.trim().toLowerCase()}|${location.trim().toLowerCase()}`;
}

function siteEntryNaturalKey(
  siteId: string,
  customerId: string,
  type: string,
  amount: number,
  date: string,
  note: string
): string {
  const day = date.slice(0, 10);
  return `${siteId}|${customerId}|${type}|${amount}|${day}|${note.trim().toLowerCase()}`;
}

function parseIsoOrFallback(raw: string): string | null {
  if (!raw.trim()) return new Date().toISOString();
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

function makeErrorPreview(
  entityType: CsvEntityType | 'complete',
  totalRows: number,
  message: string
): CsvImportPreview {
  return {
    entityType,
    totalRows,
    validCount: 0,
    duplicateCount: 0,
    errorCount: 1,
    autoCreateParties: [],
    partiesToInsert: [],
    transactionsToInsert: [],
    paymentsToInsert: [],
    productsToInsert: [],
    sitesToInsert: [],
    siteEntriesToInsert: [],
    partyIdRemap: {},
    siteIdRemap: {},
    transactionIdRemap: {},
    errors: [{ rowNumber: 1, message }],
    sampleLabels: [],
  };
}

export function detectCsvEntityType(headers: string[]): CsvEntityType | null {
  const set = new Set(headers.map((h) => h.trim().toLowerCase()));
  if (
    set.has('party_id') ||
    set.has('party_name') ||
    set.has('party_phone')
  ) {
    return 'transactions';
  }
  if ((set.has('site_id') || set.has('site_name')) && set.has('amount')) {
    return 'site_entries';
  }
  if (
    set.has('payment_mode') ||
    (set.has('type') && set.has('amount') && !set.has('party_id'))
  ) {
    return 'payments';
  }
  if (
    set.has('price') &&
    (set.has('stock') || set.has('sku') || set.has('unit'))
  ) {
    return 'products';
  }
  if (
    set.has('name') &&
    !set.has('phone') &&
    (set.has('location') || set.has('customer_id') || set.has('customer_name'))
  ) {
    return 'sites';
  }
  if (set.has('name') && set.has('phone')) {
    return 'customers';
  }
  return null;
}

function validateRequiredColumns(
  entityType: CsvEntityType,
  headers: string[]
): string | null {
  const set = new Set(headers.map((h) => h.trim().toLowerCase()));
  if (set.size === 0) {
    return 'CSV header row is missing or empty.';
  }

  if (entityType === 'customers') {
    const missing: string[] = [];
    if (!set.has('name')) missing.push('name');
    if (!set.has('phone')) missing.push('phone');
    if (missing.length > 0) {
      return `Missing required column(s) for Customers CSV: ${missing.join(', ')}.`;
    }
    return null;
  }

  if (entityType === 'transactions') {
    const missing: string[] = [];
    if (!set.has('type')) missing.push('type');
    if (!set.has('amount')) missing.push('amount');
    if (!set.has('party_id') && !set.has('party_name') && !set.has('party_phone')) {
      missing.push('party_id or party_name/party_phone');
    }
    if (missing.length > 0) {
      return `Missing required column(s) for Transactions CSV: ${missing.join(', ')}.`;
    }
    return null;
  }

  if (entityType === 'payments') {
    const missing: string[] = [];
    if (!set.has('type')) missing.push('type');
    if (!set.has('amount')) missing.push('amount');
    if (missing.length > 0) {
      return `Missing required column(s) for Payments CSV: ${missing.join(', ')}.`;
    }
    return null;
  }

  if (entityType === 'sites') {
    if (!set.has('name')) {
      return 'Missing required column(s) for Sites CSV: name.';
    }
    return null;
  }

  if (entityType === 'site_entries') {
    const missing: string[] = [];
    if (!set.has('amount')) missing.push('amount');
    if (!set.has('site_id') && !set.has('site_name')) {
      missing.push('site_id or site_name');
    }
    if (missing.length > 0) {
      return `Missing required column(s) for Site Bills CSV: ${missing.join(', ')}.`;
    }
    return null;
  }

  const missing: string[] = [];
  if (!set.has('name')) missing.push('name');
  if (!set.has('price') && !set.has('stock')) missing.push('price or stock');
  if (missing.length > 0) {
    return `Missing required column(s) for Products CSV: ${missing.join(', ')}.`;
  }
  return null;
}

function allocateSafeId(
  rawId: string,
  userSeenIds: Set<string>,
  globalReservedIds: Set<string> | undefined,
  idGenerator: () => string
): string {
  if (rawId && !userSeenIds.has(rawId) && !globalReservedIds?.has(rawId)) {
    return rawId;
  }
  let candidate = idGenerator();
  while (userSeenIds.has(candidate) || globalReservedIds?.has(candidate)) {
    candidate = idGenerator();
  }
  return candidate;
}

const SECTION_MARKERS: Record<string, CsvEntityType> = {
  'CUSTOMERS & SUPPLIERS': 'customers',
  'BUILDER SITES': 'sites',
  'PARTY TRANSACTIONS': 'transactions',
  'SITE BILLS': 'site_entries',
  'PAYMENTS / CASHBOOK': 'payments',
  PRODUCTS: 'products',
};

function extractCompleteCsvSections(
  matrix: string[][]
): Partial<Record<CsvEntityType, ParsedCsvTable>> | null {
  let foundAnySection = false;
  const sections: Partial<Record<CsvEntityType, ParsedCsvTable>> = {};
  let currentKey: CsvEntityType | null = null;
  let buffer: string[][] = [];

  const flush = () => {
    if (currentKey && buffer.length > 0) {
      sections[currentKey] = matrixToParsedCsv(buffer);
    }
    currentKey = null;
    buffer = [];
  };

  for (const row of matrix) {
    const isBlank = row.every((c) => !c.trim());
    if (isBlank) {
      flush();
      continue;
    }

    const firstCell = (row[0] ?? '').trim().toUpperCase();
    const nonEmptyCount = row.filter((c) => c.trim() !== '').length;
    if (nonEmptyCount === 1 && SECTION_MARKERS[firstCell]) {
      flush();
      foundAnySection = true;
      currentKey = SECTION_MARKERS[firstCell];
      continue;
    }

    if (currentKey) {
      buffer.push(row);
    }
  }
  flush();

  return foundAnySection ? sections : null;
}

export function previewCsvImport(params: {
  csvText: string;
  existing: ExistingLedgerSnapshot;
  forcedType?: CsvEntityType;
  idGenerator: () => string;
  reservedIds?: ReservedIdSets;
  partyIdRemap?: Record<string, string>;
  siteIdRemap?: Record<string, string>;
  transactionIdRemap?: Record<string, string>;
  allowEmptyRows?: boolean;
  parsedOverride?: ParsedCsvTable;
}): CsvImportPreview {
  const {
    csvText,
    existing,
    forcedType,
    idGenerator,
    reservedIds,
    partyIdRemap: incomingPartyIdRemap = {},
    siteIdRemap: incomingSiteIdRemap = {},
    transactionIdRemap: incomingTransactionIdRemap = {},
    allowEmptyRows = false,
    parsedOverride,
  } = params;

  if (!parsedOverride) {
    if (!csvText || !csvText.trim()) {
      return makeErrorPreview(
        forcedType ?? 'customers',
        0,
        'The selected CSV file is empty.'
      );
    }

    if (csvText.includes('\u0000')) {
      return makeErrorPreview(
        forcedType ?? 'customers',
        0,
        'The selected file does not look like a valid UTF-8/text CSV.'
      );
    }
  }

  if (!forcedType && !parsedOverride) {
    const matrix = parseCsvMatrix(csvText);
    const sections = extractCompleteCsvSections(matrix);
    if (sections) {
      const customersPreview = sections.customers
        ? previewCsvImport({
            csvText: '',
            parsedOverride: sections.customers,
            existing,
            forcedType: 'customers',
            idGenerator,
            reservedIds,
            allowEmptyRows: true,
          })
        : makeErrorPreview('customers', 0, '');

      const augmentedParties = [
        ...existing.parties,
        ...customersPreview.partiesToInsert.map((p) => ({
          ...p,
          userId: undefined,
        })),
      ];

      const sitesPreview = sections.sites
        ? previewCsvImport({
            csvText: '',
            parsedOverride: sections.sites,
            existing: { ...existing, parties: augmentedParties },
            forcedType: 'sites',
            idGenerator,
            reservedIds,
            partyIdRemap: customersPreview.partyIdRemap,
            allowEmptyRows: true,
          })
        : makeErrorPreview('sites', 0, '');

      const augmentedSites = [
        ...(existing.sites ?? []),
        ...sitesPreview.sitesToInsert.map((s) => ({
          ...s,
          userId: undefined,
        })),
      ];

      const transactionsPreview = sections.transactions
        ? previewCsvImport({
            csvText: '',
            parsedOverride: sections.transactions,
            existing: {
              ...existing,
              parties: augmentedParties,
              sites: augmentedSites,
            },
            forcedType: 'transactions',
            idGenerator,
            reservedIds,
            partyIdRemap: customersPreview.partyIdRemap,
            siteIdRemap: sitesPreview.siteIdRemap,
            allowEmptyRows: true,
          })
        : makeErrorPreview('transactions', 0, '');

      const partiesAfterTx = [
        ...augmentedParties,
        ...transactionsPreview.autoCreateParties.map((p) => ({
          ...p,
          userId: undefined,
        })),
      ];

      const siteEntriesPreview = sections.site_entries
        ? previewCsvImport({
            csvText: '',
            parsedOverride: sections.site_entries,
            existing: {
              ...existing,
              parties: partiesAfterTx,
              sites: augmentedSites,
            },
            forcedType: 'site_entries',
            idGenerator,
            reservedIds,
            partyIdRemap: {
              ...customersPreview.partyIdRemap,
              ...transactionsPreview.partyIdRemap,
            },
            siteIdRemap: sitesPreview.siteIdRemap,
            transactionIdRemap: transactionsPreview.transactionIdRemap,
            allowEmptyRows: true,
          })
        : makeErrorPreview('site_entries', 0, '');

      const paymentsPreview = sections.payments
        ? previewCsvImport({
            csvText: '',
            parsedOverride: sections.payments,
            existing,
            forcedType: 'payments',
            idGenerator,
            reservedIds,
            allowEmptyRows: true,
          })
        : makeErrorPreview('payments', 0, '');

      const productsPreview = sections.products
        ? previewCsvImport({
            csvText: '',
            parsedOverride: sections.products,
            existing,
            forcedType: 'products',
            idGenerator,
            reservedIds,
            allowEmptyRows: true,
          })
        : makeErrorPreview('products', 0, '');

      const activePreviews = [
        sections.customers ? customersPreview : null,
        sections.sites ? sitesPreview : null,
        sections.transactions ? transactionsPreview : null,
        sections.site_entries ? siteEntriesPreview : null,
        sections.payments ? paymentsPreview : null,
        sections.products ? productsPreview : null,
      ].filter((p): p is CsvImportPreview => p !== null);

      const combinedErrors: ImportRowError[] = [];
      for (const p of activePreviews) {
        for (const err of p.errors) {
          combinedErrors.push({
            rowNumber: err.rowNumber,
            message: `[${p.entityType}] ${err.message}`,
          });
        }
      }

      return {
        entityType: 'complete',
        totalRows: activePreviews.reduce((s, p) => s + p.totalRows, 0),
        validCount: activePreviews.reduce((s, p) => s + p.validCount, 0),
        duplicateCount: activePreviews.reduce((s, p) => s + p.duplicateCount, 0),
        errorCount: combinedErrors.length,
        autoCreateParties: transactionsPreview.autoCreateParties,
        partiesToInsert: customersPreview.partiesToInsert,
        transactionsToInsert: transactionsPreview.transactionsToInsert,
        paymentsToInsert: paymentsPreview.paymentsToInsert,
        productsToInsert: productsPreview.productsToInsert,
        sitesToInsert: sitesPreview.sitesToInsert,
        siteEntriesToInsert: siteEntriesPreview.siteEntriesToInsert,
        partyIdRemap: {
          ...customersPreview.partyIdRemap,
          ...transactionsPreview.partyIdRemap,
        },
        siteIdRemap: sitesPreview.siteIdRemap,
        transactionIdRemap: transactionsPreview.transactionIdRemap,
        errors: combinedErrors,
        sampleLabels: [
          ...customersPreview.sampleLabels,
          ...sitesPreview.sampleLabels,
          ...transactionsPreview.sampleLabels,
          ...siteEntriesPreview.sampleLabels,
          ...paymentsPreview.sampleLabels,
          ...productsPreview.sampleLabels,
        ].slice(0, 6),
      };
    }
  }

  const parsed = parsedOverride ?? parseCsv(csvText);
  const detectedType = forcedType ?? detectCsvEntityType(parsed.headers);

  if (!detectedType) {
    return makeErrorPreview(
      'customers',
      parsed.rows.length,
      'Unable to recognize CSV columns. Select the matching CSV type or export a CSV from MyKhata.'
    );
  }

  const structureError = validateRequiredColumns(detectedType, parsed.headers);
  if (structureError) {
    return makeErrorPreview(detectedType, parsed.rows.length, structureError);
  }

  if (parsed.rows.length === 0 && !allowEmptyRows) {
    return makeErrorPreview(
      detectedType,
      0,
      'CSV headers are valid, but the file contains no data rows to import.'
    );
  }

  const errors: ImportRowError[] = [];
  let duplicateCount = 0;
  const sampleLabels: string[] = [];

  const partiesToInsert: PreparedPartyRow[] = [];
  const autoCreateParties: PreparedPartyRow[] = [];
  const transactionsToInsert: PreparedTransactionRow[] = [];
  const paymentsToInsert: PreparedPaymentRow[] = [];
  const productsToInsert: PreparedProductRow[] = [];
  const sitesToInsert: PreparedSiteRow[] = [];
  const siteEntriesToInsert: PreparedSiteEntryRow[] = [];
  const partyIdRemap: Record<string, string> = { ...incomingPartyIdRemap };
  const siteIdRemap: Record<string, string> = { ...incomingSiteIdRemap };
  const transactionIdRemap: Record<string, string> = {
    ...incomingTransactionIdRemap,
  };

  if (detectedType === 'customers') {
    const seenIds = new Set(existing.parties.map((p) => p.id));
    const seenKeys = new Set(
      existing.parties.map((p) => partyNaturalKey(p.name, p.phone))
    );

    parsed.rows.forEach((row, index) => {
      const rowNumber = index + 2;
      const name = (row.name ?? '').trim();
      const phone = normalizePhone(row.phone ?? '');
      const rawType = (row.type ?? 'customer').trim().toLowerCase() || 'customer';

      if (!name) {
        errors.push({ rowNumber, message: 'Customer/Supplier name is required.' });
        return;
      }
      if (phone.length < 10) {
        errors.push({
          rowNumber,
          message: `Invalid mobile number for "${name}" (need at least 10 digits).`,
        });
        return;
      }
      if (rawType !== 'customer' && rawType !== 'supplier') {
        errors.push({
          rowNumber,
          message: `Invalid party type "${row.type}" (must be customer or supplier).`,
        });
        return;
      }

      const createdAt = parseIsoOrFallback(row.created_at ?? '');
      const updatedAt = parseIsoOrFallback(row.updated_at ?? '');
      if (!createdAt || !updatedAt) {
        errors.push({
          rowNumber,
          message: `Invalid timestamp for "${name}".`,
        });
        return;
      }

      const rawId = (row.id ?? '').trim();
      const nKey = partyNaturalKey(name, phone);
      if ((rawId && seenIds.has(rawId)) || seenKeys.has(nKey)) {
        const existingParty = existing.parties.find(
          (p) => (rawId && p.id === rawId) || partyNaturalKey(p.name, p.phone) === nKey
        );
        if (rawId && existingParty) {
          partyIdRemap[rawId] = existingParty.id;
        }
        duplicateCount += 1;
        return;
      }

      const id = allocateSafeId(rawId, seenIds, reservedIds?.parties, idGenerator);
      if (rawId && id !== rawId) {
        partyIdRemap[rawId] = id;
      }
      seenIds.add(id);
      seenKeys.add(nKey);

      const prepared: PreparedPartyRow = {
        id,
        name,
        phone,
        type: rawType,
        createdAt,
        updatedAt,
      };
      partiesToInsert.push(prepared);
      if (sampleLabels.length < 5) {
        sampleLabels.push(`${prepared.name} (${prepared.type}, ${prepared.phone})`);
      }
    });
  } else if (detectedType === 'sites') {
    const existingSites = existing.sites ?? [];
    const partyById = new Map<string, Party>();
    const partyByNatural = new Map<string, Party>();
    const partyByPhone = new Map<string, Party>();
    const partiesByLowerName = new Map<string, Party[]>();

    for (const p of existing.parties) {
      partyById.set(p.id, p);
      partyByNatural.set(partyNaturalKey(p.name, p.phone), p);
      if (p.phone) partyByPhone.set(normalizePhone(p.phone), p);
      const lower = p.name.trim().toLowerCase();
      const bucket = partiesByLowerName.get(lower) ?? [];
      bucket.push(p);
      partiesByLowerName.set(lower, bucket);
    }

    const seenSiteIds = new Set(existingSites.map((s) => s.id));
    const existingSiteKeys = new Set(
      existingSites.map((s) => siteNaturalKey(s.name, s.location))
    );
    const seenBatchRawIds = new Set<string>();
    const seenBatchKeys = new Set<string>();

    parsed.rows.forEach((row, index) => {
      const rowNumber = index + 2;
      const name = (row.name ?? '').trim();
      const location = (row.location ?? '').trim();

      if (!name) {
        errors.push({ rowNumber, message: 'Site name is required.' });
        return;
      }

      const createdAt = parseIsoOrFallback(row.created_at ?? '');
      const updatedAt = parseIsoOrFallback(row.updated_at ?? '');
      if (!createdAt || !updatedAt) {
        errors.push({
          rowNumber,
          message: `Invalid timestamp for site "${name}".`,
        });
        return;
      }

      const rawCustomerId = (row.customer_id ?? '').trim();
      const mappedCustId = rawCustomerId
        ? partyIdRemap[rawCustomerId] ?? rawCustomerId
        : '';
      const custName = (row.customer_name ?? '').trim();
      const custPhone = normalizePhone(row.customer_phone ?? '');

      let resolvedCust = mappedCustId ? partyById.get(mappedCustId) : undefined;
      if (!resolvedCust && custName && custPhone) {
        resolvedCust = partyByNatural.get(partyNaturalKey(custName, custPhone));
      }
      if (!resolvedCust && custPhone.length >= 10) {
        resolvedCust = partyByPhone.get(custPhone);
      }
      if (!resolvedCust && custName) {
        const matches = partiesByLowerName.get(custName.toLowerCase()) ?? [];
        if (matches.length === 1) resolvedCust = matches[0];
      }

      const rawId = (row.id ?? '').trim();
      const sKey = siteNaturalKey(name, location);
      if (
        (rawId && (seenSiteIds.has(rawId) || seenBatchRawIds.has(rawId))) ||
        existingSiteKeys.has(sKey) ||
        seenBatchKeys.has(sKey)
      ) {
        const existingSite = existingSites.find(
          (s) =>
            (rawId && s.id === rawId) || siteNaturalKey(s.name, s.location) === sKey
        );
        if (rawId && existingSite) {
          siteIdRemap[rawId] = existingSite.id;
        }
        duplicateCount += 1;
        return;
      }

      const siteId = allocateSafeId(
        rawId,
        seenSiteIds,
        reservedIds?.sites,
        idGenerator
      );
      if (rawId) {
        seenBatchRawIds.add(rawId);
        if (siteId !== rawId) {
          siteIdRemap[rawId] = siteId;
        }
      }
      seenSiteIds.add(siteId);
      seenBatchKeys.add(sKey);

      const prepared: PreparedSiteRow = {
        id: siteId,
        customerId: resolvedCust?.id ?? '',
        name,
        location,
        createdAt,
        updatedAt,
      };
      sitesToInsert.push(prepared);
      if (sampleLabels.length < 5) {
        sampleLabels.push(
          location ? `${name} (${location})` : name
        );
      }
    });
  } else if (detectedType === 'transactions') {
    const existingSites = existing.sites ?? [];
    const siteById = new Map<string, Site>();
    const sitesByLowerName = new Map<string, Site[]>();
    for (const s of existingSites) {
      siteById.set(s.id, s);
      const lower = s.name.trim().toLowerCase();
      const bucket = sitesByLowerName.get(lower) ?? [];
      bucket.push(s);
      sitesByLowerName.set(lower, bucket);
    }

    const partyById = new Map<string, Party>();
    const partyByNatural = new Map<string, Party>();
    const partyByPhone = new Map<string, Party>();
    const partiesByLowerName = new Map<string, Party[]>();

    const indexParty = (p: Party) => {
      partyById.set(p.id, p);
      partyByNatural.set(partyNaturalKey(p.name, p.phone), p);
      if (p.phone) partyByPhone.set(normalizePhone(p.phone), p);
      const lower = p.name.trim().toLowerCase();
      const bucket = partiesByLowerName.get(lower) ?? [];
      bucket.push(p);
      partiesByLowerName.set(lower, bucket);
    };

    for (const p of existing.parties) {
      indexParty(p);
    }

    const seenPartyIds = new Set(existing.parties.map((p) => p.id));
    const seenTxIds = new Set(existing.transactions.map((t) => t.id));
    const existingTxByNatural = new Map<string, Transaction>();
    const existingTxKeys = new Set<string>();
    for (const t of existing.transactions) {
      const k = txNaturalKey(t.partyId, t.type, t.amount, t.date, t.note);
      existingTxKeys.add(k);
      if (!existingTxByNatural.has(k)) {
        existingTxByNatural.set(k, t);
      }
    }
    const seenBatchRawIds = new Set<string>();
    const seenBatchNoIdKeys = new Set<string>();

    parsed.rows.forEach((row, index) => {
      const rowNumber = index + 2;
      const rawType = (row.type ?? '').trim().toLowerCase();
      const amount = Number(row.amount);
      const isoDate = parseIsoOrFallback(row.date ?? '');

      if (rawType !== 'gave' && rawType !== 'got') {
        errors.push({
          rowNumber,
          message: `Invalid transaction type "${row.type}" (expected gave or got).`,
        });
        return;
      }
      if (Number.isNaN(amount) || amount <= 0) {
        errors.push({
          rowNumber,
          message: `Invalid amount "${row.amount}".`,
        });
        return;
      }
      if (!isoDate) {
        errors.push({
          rowNumber,
          message: `Invalid date "${row.date}".`,
        });
        return;
      }

      const rawPartyId = (row.party_id ?? '').trim();
      const mappedPartyId = rawPartyId ? (partyIdRemap[rawPartyId] ?? rawPartyId) : '';
      const partyName = (row.party_name ?? '').trim();
      const partyPhone = normalizePhone(row.party_phone ?? '');
      const rawPartyType = (row.party_type ?? 'customer').trim().toLowerCase();
      const partyType: PartyType =
        rawPartyType === 'supplier' ? 'supplier' : 'customer';

      let resolvedParty = mappedPartyId ? partyById.get(mappedPartyId) : undefined;
      if (!resolvedParty && partyName && partyPhone) {
        resolvedParty = partyByNatural.get(partyNaturalKey(partyName, partyPhone));
      }
      if (!resolvedParty && partyPhone.length >= 10) {
        resolvedParty = partyByPhone.get(partyPhone);
      }
      if (!resolvedParty && partyName) {
        const nameMatches = partiesByLowerName.get(partyName.toLowerCase()) ?? [];
        if (nameMatches.length === 1) {
          resolvedParty = nameMatches[0];
        }
      }

      if (!resolvedParty) {
        if (!partyName || partyPhone.length < 10) {
          errors.push({
            rowNumber,
            message:
              'Missing matching customer/supplier. Import Customers CSV first or provide party_name & 10-digit party_phone.',
          });
          return;
        }
        const now = new Date().toISOString();
        const newPartyId = allocateSafeId(
          mappedPartyId,
          seenPartyIds,
          reservedIds?.parties,
          idGenerator
        );
        if (rawPartyId && newPartyId !== rawPartyId) {
          partyIdRemap[rawPartyId] = newPartyId;
        }
        seenPartyIds.add(newPartyId);
        const createdParty: PreparedPartyRow = {
          id: newPartyId,
          name: partyName,
          phone: partyPhone,
          type: partyType,
          createdAt: now,
          updatedAt: now,
        };
        autoCreateParties.push(createdParty);
        resolvedParty = createdParty;
        indexParty(createdParty);
      }

      const rawSiteId = (row.site_id ?? '').trim();
      const mappedSiteId = rawSiteId ? siteIdRemap[rawSiteId] ?? rawSiteId : '';
      const siteName = (row.site_name ?? '').trim();
      let resolvedSite = mappedSiteId ? siteById.get(mappedSiteId) : undefined;
      if (!resolvedSite && siteName) {
        const siteMatches = sitesByLowerName.get(siteName.toLowerCase()) ?? [];
        if (siteMatches.length === 1) resolvedSite = siteMatches[0];
      }

      const note = (row.note ?? '').trim();
      const rawTxId = (row.id ?? row.transaction_id ?? '').trim();
      const tKey = txNaturalKey(resolvedParty.id, rawType, amount, isoDate, note);
      if (
        (rawTxId && (seenTxIds.has(rawTxId) || seenBatchRawIds.has(rawTxId))) ||
        existingTxKeys.has(tKey) ||
        (!rawTxId && seenBatchNoIdKeys.has(tKey))
      ) {
        if (rawTxId) {
          const matchedExisting =
            existing.transactions.find((t) => t.id === rawTxId) ??
            existingTxByNatural.get(tKey);
          if (matchedExisting) {
            transactionIdRemap[rawTxId] = matchedExisting.id;
          }
        }
        duplicateCount += 1;
        return;
      }

      const txId = allocateSafeId(
        rawTxId,
        seenTxIds,
        reservedIds?.transactions,
        idGenerator
      );
      if (rawTxId) {
        seenBatchRawIds.add(rawTxId);
        if (txId !== rawTxId) {
          transactionIdRemap[rawTxId] = txId;
        }
      } else {
        seenBatchNoIdKeys.add(tKey);
      }
      seenTxIds.add(txId);

      const prepared: PreparedTransactionRow = {
        id: txId,
        partyId: resolvedParty.id,
        partyName: resolvedParty.name,
        type: rawType,
        amount,
        paymentMethod: normalizePaymentMethod(row.payment_method),
        note,
        date: isoDate,
        siteId: resolvedSite?.id ?? '',
        billUri: (row.bill_uri ?? '').trim(),
        billName: (row.bill_name ?? '').trim(),
        billMime: (row.bill_mime ?? '').trim(),
        attachmentPath: (row.attachment_path ?? '').trim(),
      };
      transactionsToInsert.push(prepared);
      if (sampleLabels.length < 5) {
        sampleLabels.push(
          `${resolvedParty.name}: ${rawType === 'gave' ? 'Gave/Paid' : 'Got'} ₹${amount} (${prepared.paymentMethod.toUpperCase()})`
        );
      }
    });
  } else if (detectedType === 'site_entries') {
    const existingSites = existing.sites ?? [];
    const existingEntries = existing.siteEntries ?? [];
    const siteById = new Map<string, Site>();
    const sitesByLowerName = new Map<string, Site[]>();
    for (const s of existingSites) {
      siteById.set(s.id, s);
      const lower = s.name.trim().toLowerCase();
      const bucket = sitesByLowerName.get(lower) ?? [];
      bucket.push(s);
      sitesByLowerName.set(lower, bucket);
    }

    const partyById = new Map<string, Party>();
    const partyByNatural = new Map<string, Party>();
    const partyByPhone = new Map<string, Party>();
    const partiesByLowerName = new Map<string, Party[]>();
    for (const p of existing.parties) {
      partyById.set(p.id, p);
      partyByNatural.set(partyNaturalKey(p.name, p.phone), p);
      if (p.phone) partyByPhone.set(normalizePhone(p.phone), p);
      const lower = p.name.trim().toLowerCase();
      const bucket = partiesByLowerName.get(lower) ?? [];
      bucket.push(p);
      partiesByLowerName.set(lower, bucket);
    }

    const seenEntryIds = new Set(existingEntries.map((e) => e.id));
    const existingEntryKeys = new Set(
      existingEntries.map((e) =>
        siteEntryNaturalKey(
          e.siteId,
          e.customerId,
          e.type === 'got' ? 'got' : 'gave',
          e.amount,
          e.date,
          e.note
        )
      )
    );
    const seenBatchRawIds = new Set<string>();
    const seenBatchNoIdKeys = new Set<string>();

    parsed.rows.forEach((row, index) => {
      const rowNumber = index + 2;
      const rawSiteId = (row.site_id ?? '').trim();
      const mappedSiteId = rawSiteId ? siteIdRemap[rawSiteId] ?? rawSiteId : '';
      const siteName = (row.site_name ?? '').trim();
      let resolvedSite = mappedSiteId ? siteById.get(mappedSiteId) : undefined;
      if (!resolvedSite && siteName) {
        const matches = sitesByLowerName.get(siteName.toLowerCase()) ?? [];
        if (matches.length === 1) resolvedSite = matches[0];
      }
      if (!resolvedSite) {
        errors.push({
          rowNumber,
          message: `Missing matching site (${siteName || rawSiteId || 'unknown'}). Import Sites CSV first.`,
        });
        return;
      }

      const amount = Number(row.amount);
      const isoDate = parseIsoOrFallback(row.date ?? '');
      const rawType = (row.type ?? 'gave').trim().toLowerCase();
      const entryType: TransactionType = rawType === 'got' ? 'got' : 'gave';
      const billUri = (row.bill_uri ?? '').trim();
      const billName = (row.bill_name ?? '').trim();
      const billMime = (row.bill_mime ?? '').trim();
      const attachmentPath = (row.attachment_path ?? '').trim();
      const hasAttachment = Boolean(billUri || billName || attachmentPath);

      if (Number.isNaN(amount) || (amount <= 0 && !hasAttachment) || amount < 0) {
        errors.push({
          rowNumber,
          message: `Invalid site bill amount "${row.amount}".`,
        });
        return;
      }
      if (!isoDate) {
        errors.push({
          rowNumber,
          message: `Invalid date "${row.date}".`,
        });
        return;
      }

      const rawCustId = (row.customer_id ?? '').trim();
      const mappedCustId = rawCustId ? partyIdRemap[rawCustId] ?? rawCustId : '';
      const custName = (row.customer_name ?? '').trim();
      const custPhone = normalizePhone(row.customer_phone ?? '');
      let resolvedCust = mappedCustId ? partyById.get(mappedCustId) : undefined;
      if (!resolvedCust && custName && custPhone) {
        resolvedCust = partyByNatural.get(partyNaturalKey(custName, custPhone));
      }
      if (!resolvedCust && custPhone.length >= 10) {
        resolvedCust = partyByPhone.get(custPhone);
      }
      if (!resolvedCust && custName) {
        const matches = partiesByLowerName.get(custName.toLowerCase()) ?? [];
        if (matches.length === 1) resolvedCust = matches[0];
      }

      const customerId = resolvedCust?.id ?? '';
      const rawTxId = (row.transaction_id ?? '').trim();
      const transactionId = rawTxId
        ? transactionIdRemap[rawTxId] ?? rawTxId
        : '';
      const note = (row.note ?? '').trim();
      const rawId = (row.id ?? '').trim();
      const eKey = siteEntryNaturalKey(
        resolvedSite.id,
        customerId,
        entryType,
        amount,
        isoDate,
        note
      );

      if (
        (rawId && (seenEntryIds.has(rawId) || seenBatchRawIds.has(rawId))) ||
        existingEntryKeys.has(eKey) ||
        (!rawId && seenBatchNoIdKeys.has(eKey))
      ) {
        duplicateCount += 1;
        return;
      }

      const entryId = allocateSafeId(
        rawId,
        seenEntryIds,
        reservedIds?.siteEntries,
        idGenerator
      );
      if (rawId) {
        seenBatchRawIds.add(rawId);
      } else {
        seenBatchNoIdKeys.add(eKey);
      }
      seenEntryIds.add(entryId);

      const prepared: PreparedSiteEntryRow = {
        id: entryId,
        siteId: resolvedSite.id,
        siteName: resolvedSite.name,
        customerId,
        type: entryType,
        transactionId,
        amount,
        note,
        billUri,
        billName,
        billMime,
        attachmentPath,
        date: isoDate,
      };
      siteEntriesToInsert.push(prepared);
      if (sampleLabels.length < 5) {
        sampleLabels.push(
          `${resolvedSite.name}: ₹${amount}${note ? ` (${note})` : ''}`
        );
      }
    });
  } else if (detectedType === 'payments') {
    const seenIds = new Set(existing.payments.map((p) => p.id));
    const existingKeys = new Set(
      existing.payments.map((p) =>
        paymentNaturalKey(p.type, p.amount, p.date, p.note)
      )
    );
    const seenBatchRawIds = new Set<string>();
    const seenBatchNoIdKeys = new Set<string>();

    parsed.rows.forEach((row, index) => {
      const rowNumber = index + 2;
      const rawType = (row.type ?? '').trim().toLowerCase();
      const amount = Number(row.amount);
      const isoDate = parseIsoOrFallback(row.date ?? '');

      if (rawType !== 'in' && rawType !== 'out') {
        errors.push({
          rowNumber,
          message: `Invalid payment type "${row.type}" (expected in or out).`,
        });
        return;
      }
      if (Number.isNaN(amount) || amount <= 0) {
        errors.push({
          rowNumber,
          message: `Invalid payment amount "${row.amount}".`,
        });
        return;
      }
      if (!isoDate) {
        errors.push({
          rowNumber,
          message: `Invalid date "${row.date}".`,
        });
        return;
      }

      const note = (row.note ?? '').trim();
      const rawId = (row.id ?? '').trim();
      const pKey = paymentNaturalKey(rawType, amount, isoDate, note);
      if (
        (rawId && (seenIds.has(rawId) || seenBatchRawIds.has(rawId))) ||
        existingKeys.has(pKey) ||
        (!rawId && seenBatchNoIdKeys.has(pKey))
      ) {
        duplicateCount += 1;
        return;
      }

      const id = allocateSafeId(rawId, seenIds, reservedIds?.payments, idGenerator);
      if (rawId) {
        seenBatchRawIds.add(rawId);
      } else {
        seenBatchNoIdKeys.add(pKey);
      }
      seenIds.add(id);

      const paymentMode = normalizePaymentMethod(
        row.payment_mode ?? row.payment_method
      );

      const prepared: PreparedPaymentRow = {
        id,
        type: rawType,
        amount,
        paymentMode,
        note,
        date: isoDate,
      };
      paymentsToInsert.push(prepared);
      if (sampleLabels.length < 5) {
        sampleLabels.push(
          `${rawType === 'in' ? 'Cash In' : 'Cash Out'}: ₹${amount} (${paymentMode.toUpperCase()})`
        );
      }
    });
  } else if (detectedType === 'products') {
    const seenIds = new Set(existing.products.map((p) => p.id));
    const seenKeys = new Set(
      existing.products.map((p) => productNaturalKey(p.name, p.sku))
    );

    parsed.rows.forEach((row, index) => {
      const rowNumber = index + 2;
      const name = (row.name ?? '').trim();
      const sku = (row.sku ?? '').trim();
      const price = row.price?.trim() ? Number(row.price) : 0;
      const stock = row.stock?.trim() ? Number(row.stock) : 0;
      const unit = (row.unit ?? 'pcs').trim() || 'pcs';

      if (!name) {
        errors.push({ rowNumber, message: 'Product name is required.' });
        return;
      }
      if (Number.isNaN(price) || price < 0) {
        errors.push({ rowNumber, message: `Invalid price "${row.price}".` });
        return;
      }
      if (Number.isNaN(stock) || stock < 0) {
        errors.push({ rowNumber, message: `Invalid stock "${row.stock}".` });
        return;
      }

      const createdAt = parseIsoOrFallback(row.created_at ?? '');
      const updatedAt = parseIsoOrFallback(row.updated_at ?? '');
      if (!createdAt || !updatedAt) {
        errors.push({
          rowNumber,
          message: `Invalid timestamp for product "${name}".`,
        });
        return;
      }

      const rawId = (row.id ?? '').trim();
      const pKey = productNaturalKey(name, sku);
      if ((rawId && seenIds.has(rawId)) || seenKeys.has(pKey)) {
        duplicateCount += 1;
        return;
      }

      const id = allocateSafeId(rawId, seenIds, reservedIds?.products, idGenerator);
      seenIds.add(id);
      seenKeys.add(pKey);

      const prepared: PreparedProductRow = {
        id,
        name,
        sku,
        price,
        stock: Math.round(stock),
        unit,
        createdAt,
        updatedAt,
      };
      productsToInsert.push(prepared);
      if (sampleLabels.length < 5) {
        sampleLabels.push(
          `${prepared.name} (₹${prepared.price}, Stock: ${prepared.stock} ${prepared.unit})`
        );
      }
    });
  }

  const validCount =
    partiesToInsert.length +
    transactionsToInsert.length +
    paymentsToInsert.length +
    productsToInsert.length +
    sitesToInsert.length +
    siteEntriesToInsert.length;

  return {
    entityType: detectedType,
    totalRows: parsed.rows.length,
    validCount,
    duplicateCount,
    errorCount: errors.length,
    autoCreateParties,
    partiesToInsert,
    transactionsToInsert,
    paymentsToInsert,
    productsToInsert,
    sitesToInsert,
    siteEntriesToInsert,
    partyIdRemap,
    siteIdRemap,
    transactionIdRemap,
    errors,
    sampleLabels,
  };
}
