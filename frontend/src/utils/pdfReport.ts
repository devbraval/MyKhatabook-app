import {
  CashbookEntry,
  MonthlyBreakdownItem,
  Party,
  PaymentMethodTotals,
  ReportFilterSpec,
  Site,
  SiteEntry,
  Transaction,
  UserProfile,
} from '@/types/khatabook';
import { formatPaymentMethod } from '@/utils/format';
import { VALID_PAYMENT_METHODS } from '@/utils/ledgerAnalytics';

const PAGE_W = 612;
const PAGE_H = 792;
const MARGIN_X = 36;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const BOTTOM_LIMIT = 740;

type RGB = [number, number, number];

const PALETTE: Record<string, RGB> = {
  brandBlue: [0.059, 0.322, 0.729],
  darkHeader: [0.118, 0.161, 0.231],
  white: [1, 1, 1],
  textDark: [0.067, 0.094, 0.153],
  textMuted: [0.392, 0.435, 0.494],
  border: [0.855, 0.882, 0.918],
  zebraBg: [0.973, 0.98, 0.988],
  green: [0.086, 0.639, 0.29],
  greenBg: [0.941, 0.992, 0.957],
  greenBorder: [0.525, 0.937, 0.675],
  red: [0.863, 0.149, 0.149],
  redBg: [0.996, 0.949, 0.949],
  redBorder: [0.988, 0.647, 0.647],
  blueBg: [0.937, 0.965, 1],
  blueBorder: [0.576, 0.773, 0.992],
};

function encodeUtf8Bytes(input: string): Uint8Array {
  const bytes: number[] = [];
  for (let i = 0; i < input.length; i += 1) {
    let code = input.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else {
      if (code >= 0xd800 && code <= 0xdbff && i + 1 < input.length) {
        const next = input.charCodeAt(i + 1);
        if (next >= 0xdc00 && next <= 0xdfff) {
          code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
          i += 1;
          bytes.push(
            0xf0 | (code >> 18),
            0x80 | ((code >> 12) & 0x3f),
            0x80 | ((code >> 6) & 0x3f),
            0x80 | (code & 0x3f)
          );
          continue;
        }
      }
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    }
  }
  return new Uint8Array(bytes);
}

function escapePdfText(text: string): string {
  return String(text ?? '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function estimateTextWidth(text: string, size: number, bold = false): number {
  let width = 0;
  for (const ch of String(text ?? '')) {
    if (ch === ' ' || ch === 'i' || ch === 'l' || ch === '.' || ch === ',') {
      width += 0.28;
    } else if (ch >= '0' && ch <= '9') {
      width += 0.56;
    } else if (ch >= 'A' && ch <= 'Z') {
      width += 0.68;
    } else if (ch === 'm' || ch === 'w' || ch === 'M' || ch === 'W') {
      width += 0.82;
    } else {
      width += 0.52;
    }
  }
  return width * size * (bold ? 1.05 : 1);
}

function truncateText(
  text: string,
  maxWidth: number,
  size: number,
  bold = false
): string {
  const clean = String(text ?? '').trim();
  if (estimateTextWidth(clean, size, bold) <= maxWidth) return clean;
  let result = clean;
  while (
    result.length > 3 &&
    estimateTextWidth(`${result}...`, size, bold) > maxWidth
  ) {
    result = result.slice(0, -1);
  }
  return `${result}...`;
}

function formatDateText(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso ?? '');
  return d.toISOString().slice(0, 10);
}

function formatRs(amount: number): string {
  const num = Number(amount || 0);
  return `Rs. ${num.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

interface TableColumn {
  label: string;
  x: number;
  w: number;
  align?: 'left' | 'right';
}

type CellSpec =
  | string
  | {
      text: string;
      color?: RGB;
      bold?: boolean;
    };

class StyledPdfCanvas {
  businessName: string;
  pages: string[][];
  top: number;

  constructor(businessName: string) {
    this.businessName = businessName;
    this.pages = [[]];
    this.top = 36;
  }

  get cmds() {
    return this.pages[this.pages.length - 1];
  }

  newPage() {
    this.pages.push([]);
    this.top = 42;
  }

  ensureSpace(neededHeight: number, onNewPage?: () => void) {
    if (this.top + neededHeight > BOTTOM_LIMIT) {
      this.newPage();
      if (onNewPage) onNewPage();
    }
  }

  pdfY(top: number) {
    return PAGE_H - top;
  }

  rect(
    x: number,
    top: number,
    w: number,
    h: number,
    opts: { fill?: RGB; stroke?: RGB; lineWidth?: number } = {}
  ) {
    const { fill, stroke, lineWidth = 0.75 } = opts;
    const yBottom = this.pdfY(top + h);
    this.cmds.push('q');
    if (fill) this.cmds.push(`${fill[0]} ${fill[1]} ${fill[2]} rg`);
    if (stroke) {
      this.cmds.push(`${lineWidth} w`);
      this.cmds.push(`${stroke[0]} ${stroke[1]} ${stroke[2]} RG`);
    }
    this.cmds.push(
      `${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`
    );
    if (fill && stroke) this.cmds.push('B');
    else if (fill) this.cmds.push('f');
    else if (stroke) this.cmds.push('S');
    this.cmds.push('Q');
  }

  line(
    x1: number,
    top1: number,
    x2: number,
    top2: number,
    color = PALETTE.border,
    lineWidth = 0.75
  ) {
    this.cmds.push('q');
    this.cmds.push(`${lineWidth} w`);
    this.cmds.push(`${color[0]} ${color[1]} ${color[2]} RG`);
    this.cmds.push(
      `${x1.toFixed(2)} ${this.pdfY(top1).toFixed(2)} m ${x2.toFixed(2)} ${this.pdfY(top2).toFixed(2)} l S`
    );
    this.cmds.push('Q');
  }

  text(
    x: number,
    top: number,
    str: string,
    opts: {
      size?: number;
      bold?: boolean;
      color?: RGB;
      align?: 'left' | 'right' | 'center';
      maxWidth?: number;
    } = {}
  ) {
    const {
      size = 10,
      bold = false,
      color = PALETTE.textDark,
      align = 'left',
      maxWidth,
    } = opts;
    const output = maxWidth
      ? truncateText(str, maxWidth, size, bold)
      : String(str ?? '');
    const textW = estimateTextWidth(output, size, bold);
    let drawX = x;
    if (align === 'right') drawX = x - textW;
    else if (align === 'center') drawX = x - textW / 2;

    const fontRef = bold ? 'F2' : 'F1';
    this.cmds.push('BT');
    this.cmds.push(`${color[0]} ${color[1]} ${color[2]} rg`);
    this.cmds.push(`/${fontRef} ${size} Tf`);
    this.cmds.push(`1 0 0 1 ${drawX.toFixed(2)} ${this.pdfY(top).toFixed(2)} Tm`);
    this.cmds.push(`(${escapePdfText(output)}) Tj`);
    this.cmds.push('ET');
  }

  sectionHeading(title: string) {
    this.ensureSpace(36);
    this.rect(MARGIN_X, this.top, 4, 14, { fill: PALETTE.brandBlue });
    this.text(MARGIN_X + 12, this.top + 11, title, {
      size: 11.5,
      bold: true,
      color: PALETTE.textDark,
    });
    this.top += 22;
  }

  drawTable(columns: TableColumn[], rows: CellSpec[][], emptyLabel: string) {
    const headerH = 22;
    const rowH = 20;

    const drawHeader = () => {
      this.rect(MARGIN_X, this.top, CONTENT_W, headerH, {
        fill: PALETTE.darkHeader,
      });
      for (const col of columns) {
        const xPos = col.align === 'right' ? col.x + col.w - 8 : col.x + 8;
        this.text(xPos, this.top + 14.5, col.label, {
          size: 8.5,
          bold: true,
          color: PALETTE.white,
          align: col.align || 'left',
        });
      }
      this.top += headerH;
    };

    this.ensureSpace(headerH + rowH);
    drawHeader();

    if (rows.length === 0) {
      this.rect(MARGIN_X, this.top, CONTENT_W, 24, {
        fill: PALETTE.zebraBg,
        stroke: PALETTE.border,
        lineWidth: 0.5,
      });
      this.text(MARGIN_X + 10, this.top + 15.5, emptyLabel, {
        size: 9,
        color: PALETTE.textMuted,
      });
      this.top += 34;
      return;
    }

    rows.forEach((rowCells, idx) => {
      this.ensureSpace(rowH, drawHeader);
      const fill = idx % 2 === 1 ? PALETTE.zebraBg : PALETTE.white;
      this.rect(MARGIN_X, this.top, CONTENT_W, rowH, { fill });
      this.line(
        MARGIN_X,
        this.top + rowH,
        MARGIN_X + CONTENT_W,
        this.top + rowH,
        PALETTE.border,
        0.5
      );

      columns.forEach((col, cIdx) => {
        const cell = rowCells[cIdx];
        const value = typeof cell === 'object' && cell !== null ? cell.text : cell;
        const color =
          typeof cell === 'object' && cell !== null && cell.color
            ? cell.color
            : PALETTE.textDark;
        const bold =
          typeof cell === 'object' && cell !== null ? Boolean(cell.bold) : false;
        const xPos = col.align === 'right' ? col.x + col.w - 8 : col.x + 8;
        this.text(xPos, this.top + 13.5, value, {
          size: 8.5,
          bold,
          color,
          align: col.align || 'left',
          maxWidth: col.w - 16,
        });
      });

      this.top += rowH;
    });

    this.top += 14;
  }

  toUint8Array(): Uint8Array {
    const totalPages = this.pages.length;
    for (let i = 0; i < totalPages; i += 1) {
      const pageCmds = this.pages[i];
      const prevPages = this.pages;
      this.pages = [pageCmds];
      this.line(
        MARGIN_X,
        PAGE_H - 36,
        PAGE_W - MARGIN_X,
        PAGE_H - 36,
        PALETTE.border,
        0.75
      );
      this.text(
        MARGIN_X,
        PAGE_H - 22,
        `MyKhata Offline Report  |  ${this.businessName}`,
        { size: 8, color: PALETTE.textMuted }
      );
      this.text(
        PAGE_W - MARGIN_X,
        PAGE_H - 22,
        `Page ${i + 1} of ${totalPages}`,
        { size: 8, bold: true, color: PALETTE.textMuted, align: 'right' }
      );
      this.pages = prevPages;
    }

    const objects: string[] = [];
    const addObject = (body: string) => {
      objects.push(body);
      return objects.length;
    };

    const fontRegularId = addObject(
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
    );
    const fontBoldId = addObject(
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'
    );
    const pagesPlaceholderId = addObject('');
    const pageIds: number[] = [];

    for (const pageCmds of this.pages) {
      const streamStr = pageCmds.join('\n');
      const streamByteLen = encodeUtf8Bytes(streamStr).byteLength;
      const contentId = addObject(
        `<< /Length ${streamByteLen} >>\nstream\n${streamStr}\nendstream`
      );
      const pageId = addObject(
        `<< /Type /Page /Parent ${pagesPlaceholderId} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
      );
      pageIds.push(pageId);
    }

    objects[pagesPlaceholderId - 1] = `<< /Type /Pages /Count ${pageIds.length} /Kids [${pageIds
      .map((id) => `${id} 0 R`)
      .join(' ')}] >>`;

    const catalogId = addObject(
      `<< /Type /Catalog /Pages ${pagesPlaceholderId} 0 R >>`
    );

    const chunks: string[] = ['%PDF-1.4\n'];
    const offsets = [0];
    let byteOffset = encodeUtf8Bytes(chunks[0]).byteLength;

    for (let i = 0; i < objects.length; i += 1) {
      offsets.push(byteOffset);
      const entry = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
      chunks.push(entry);
      byteOffset += encodeUtf8Bytes(entry).byteLength;
    }

    const xrefOffset = byteOffset;
    chunks.push(`xref\n0 ${objects.length + 1}\n`);
    chunks.push('0000000000 65535 f \n');
    for (let i = 1; i < offsets.length; i += 1) {
      chunks.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    }
    chunks.push(
      `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
    );

    return encodeUtf8Bytes(chunks.join(''));
  }
}

export type PdfReportScope = 'parties' | 'cashbook' | 'all';

export function buildPdfReportBytes(params: {
  user: UserProfile;
  periodLabel: string;
  scope?: PdfReportScope;
  reportFilter?: ReportFilterSpec;
  scopeLabel?: string;
  sites?: Site[];
  siteEntries?: SiteEntry[];
  sitesTotalAmount?: number;
  summary: {
    youWillGet: number;
    youWillGive: number;
    totalPaidToSuppliers: number;
  };
  cashbookSummary: {
    totalIn: number;
    totalOut: number;
    netCash: number;
  };
  paymentMethodBreakdown: {
    received: PaymentMethodTotals;
    paid: PaymentMethodTotals;
    creditGiven?: PaymentMethodTotals;
  };
  monthlyBreakdown: MonthlyBreakdownItem[];
  cashbookPaymentMethodBreakdown?: {
    received: PaymentMethodTotals;
    paid: PaymentMethodTotals;
  };
  cashbookMonthlyBreakdown?: MonthlyBreakdownItem[];
  parties: Party[];
  transactions: Transaction[];
  cashbookEntries: CashbookEntry[];
}): Uint8Array {
  const {
    user,
    periodLabel,
    scope = 'all',
    reportFilter,
    scopeLabel,
    sites = [],
    siteEntries = [],
    sitesTotalAmount = 0,
    summary,
    cashbookSummary,
    paymentMethodBreakdown,
    monthlyBreakdown,
    cashbookPaymentMethodBreakdown,
    cashbookMonthlyBreakdown,
    parties,
    transactions,
    cashbookEntries,
  } = params;

  const includeParties = scope === 'parties' || scope === 'all';
  const includeCashbook =
    (scope === 'cashbook' || scope === 'all') && !reportFilter;
  const isSinglePartyReport =
    reportFilter?.scope === 'customer' || reportFilter?.scope === 'supplier';
  const cbMethodBreakdown = cashbookPaymentMethodBreakdown ?? paymentMethodBreakdown;
  const cbMonthlyBreakdown = cashbookMonthlyBreakdown ?? monthlyBreakdown;

  const partyById: Record<string, Party> = {};
  for (const party of parties) {
    partyById[party.id] = party;
  }
  const siteById: Record<string, Site> = {};
  for (const s of sites) {
    siteById[s.id] = s;
  }

  const pdf = new StyledPdfCanvas(user.businessName);

  const titleText = reportFilter
    ? `MYKHATA ${(scopeLabel ?? 'REPORT').toUpperCase()}`
    : scope === 'parties'
      ? 'MYKHATA PARTIES REPORT'
      : scope === 'cashbook'
        ? 'MYKHATA CASHBOOK REPORT'
        : 'MYKHATA BUSINESS REPORT';

  pdf.rect(0, 0, PAGE_W, 88, { fill: PALETTE.brandBlue });
  pdf.text(MARGIN_X, 32, titleText, {
    size: 15,
    bold: true,
    color: PALETTE.white,
    maxWidth: 340,
  });
  pdf.text(MARGIN_X, 51, user.businessName, {
    size: 12,
    bold: true,
    color: [0.85, 0.92, 1],
  });
  pdf.text(
    MARGIN_X,
    69,
    scopeLabel
      ? `Period: ${periodLabel}  |  Filter: ${scopeLabel}`
      : `Period: ${periodLabel}`,
    {
      size: 9,
      bold: true,
      color: PALETTE.white,
      maxWidth: 360,
    }
  );
  pdf.text(PAGE_W - MARGIN_X, 34, `Owner: ${user.name}`, {
    size: 9.5,
    color: PALETTE.white,
    align: 'right',
  });
  pdf.text(PAGE_W - MARGIN_X, 49, `Mobile: +91 ${user.number}`, {
    size: 9.5,
    color: [0.85, 0.92, 1],
    align: 'right',
  });
  pdf.text(
    PAGE_W - MARGIN_X,
    64,
    `Generated: ${formatDateText(new Date().toISOString())}`,
    {
      size: 9,
      color: [0.85, 0.92, 1],
      align: 'right',
    }
  );

  pdf.top = 104;

  const showSitesKpi =
    Boolean(reportFilter) &&
    (reportFilter?.scope === 'all' ||
      reportFilter?.scope === 'site' ||
      reportFilter?.scope === 'all_customers' ||
      reportFilter?.scope === 'customer' ||
      reportFilter?.scope === 'all_suppliers' ||
      reportFilter?.scope === 'supplier');

  const allKpis = [
    ...(includeParties
      ? [
          ...(reportFilter?.scope !== 'all_suppliers' &&
          reportFilter?.scope !== 'supplier'
            ? [
                {
                  label: 'CUSTOMER RECEIVABLE',
                  value: formatRs(summary.youWillGet),
                  fill: PALETTE.greenBg,
                  stroke: PALETTE.greenBorder,
                  color: PALETTE.green,
                },
                {
                  label: 'TOTAL PAYABLE',
                  value: formatRs(summary.youWillGive),
                  fill: PALETTE.redBg,
                  stroke: PALETTE.redBorder,
                  color: PALETTE.red,
                },
              ]
            : [
                {
                  label: 'ADVANCE PAID',
                  value: formatRs(summary.totalPaidToSuppliers),
                  fill: PALETTE.greenBg,
                  stroke: PALETTE.greenBorder,
                  color: PALETTE.green,
                },
                {
                  label: 'TOTAL PAYABLE',
                  value: formatRs(summary.youWillGive),
                  fill: PALETTE.redBg,
                  stroke: PALETTE.redBorder,
                  color: PALETTE.red,
                },
              ]),
          ...(showSitesKpi
            ? [
                {
                  label: 'SITES TOTAL',
                  value: formatRs(sitesTotalAmount),
                  fill: PALETTE.blueBg,
                  stroke: PALETTE.blueBorder,
                  color: PALETTE.brandBlue,
                },
              ]
            : []),
        ]
      : []),
    ...(includeCashbook
      ? scope === 'cashbook'
        ? [
            {
              label: 'TOTAL CASH IN',
              value: formatRs(cashbookSummary.totalIn),
              fill: PALETTE.greenBg,
              stroke: PALETTE.greenBorder,
              color: PALETTE.green,
            },
            {
              label: 'TOTAL CASH OUT',
              value: formatRs(cashbookSummary.totalOut),
              fill: PALETTE.redBg,
              stroke: PALETTE.redBorder,
              color: PALETTE.red,
            },
            {
              label: 'NET CASH IN HAND',
              value: formatRs(cashbookSummary.netCash),
              fill: PALETTE.blueBg,
              stroke: PALETTE.blueBorder,
              color: PALETTE.brandBlue,
            },
          ]
        : [
            {
              label: 'NET CASHBOOK',
              value: formatRs(cashbookSummary.netCash),
              fill: PALETTE.zebraBg,
              stroke: PALETTE.border,
              color: PALETTE.textDark,
            },
          ]
      : []),
  ];

  const cardGap = 10;
  const cardW = (CONTENT_W - cardGap * Math.max(0, allKpis.length - 1)) / Math.max(1, allKpis.length);
  const cardH = 54;

  allKpis.forEach((kpi, idx) => {
    const x = MARGIN_X + idx * (cardW + cardGap);
    pdf.rect(x, pdf.top, cardW, cardH, {
      fill: kpi.fill,
      stroke: kpi.stroke,
      lineWidth: 0.9,
    });
    pdf.text(x + 9, pdf.top + 18, kpi.label, {
      size: 7,
      bold: true,
      color: PALETTE.textMuted,
      maxWidth: cardW - 18,
    });
    pdf.text(x + 9, pdf.top + 40, kpi.value, {
      size: 12,
      bold: true,
      color: kpi.color,
      maxWidth: cardW - 18,
    });
  });

  pdf.top += cardH + 20;

  const txIdSet = new Set(transactions.map((t) => t.id));
  const linkedSiteEntryByTxId: Record<string, SiteEntry> = {};
  for (const entry of siteEntries) {
    if (entry.transactionId) {
      linkedSiteEntryByTxId[entry.transactionId] = entry;
    }
  }
  const unlinkedSiteEntries = siteEntries.filter(
    (entry) => !entry.transactionId || !txIdSet.has(entry.transactionId)
  );

  interface UnifiedLedgerRow {
    id: string;
    date: string;
    partyId: string;
    siteId?: string;
    type: 'got' | 'gave';
    methodLabel: string;
    amount: number;
    noteText: string;
    billName: string;
  }

  const buildDeduplicatedRows = (
    txList: Transaction[],
    extraUnlinked: SiteEntry[]
  ): UnifiedLedgerRow[] => {
    const merged: UnifiedLedgerRow[] = [
      ...txList.map((tx) => {
        const linked = linkedSiteEntryByTxId[tx.id];
        return {
          id: tx.id,
          date: tx.date,
          partyId: tx.partyId,
          siteId: tx.siteId ?? linked?.siteId,
          type: tx.type,
          methodLabel: formatPaymentMethod(tx.paymentMethod),
          amount: tx.amount,
          noteText: tx.note || linked?.note || linked?.billName || '-',
          billName: linked?.billName || '',
        };
      }),
      ...extraUnlinked.map((entry) => ({
        id: entry.id,
        date: entry.date,
        partyId: entry.customerId,
        siteId: entry.siteId,
        type: (entry.type === 'got' ? 'got' : 'gave') as 'got' | 'gave',
        methodLabel: 'Site Bill',
        amount: entry.amount,
        noteText: entry.note || entry.billName || '-',
        billName: entry.billName || '',
      })),
    ];
    merged.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    return merged;
  };

  if (includeParties) {
    pdf.sectionHeading('PARTIES — MONTH-WISE BREAKDOWN');
    pdf.drawTable(
      [
        { label: 'MONTH', x: MARGIN_X, w: 120 },
        { label: 'RECEIVED', x: MARGIN_X + 120, w: 105, align: 'right' },
        { label: 'PAID', x: MARGIN_X + 225, w: 105, align: 'right' },
        { label: 'CREDIT GIVEN', x: MARGIN_X + 330, w: 105, align: 'right' },
        { label: 'NET FLOW', x: MARGIN_X + 435, w: 105, align: 'right' },
      ],
      monthlyBreakdown.map((m) => {
        const net = m.received - m.paid;
        return [
          { text: m.label, bold: true },
          { text: formatRs(m.received), color: PALETTE.green, bold: true },
          { text: formatRs(m.paid), color: PALETTE.brandBlue, bold: true },
          { text: formatRs(m.customerCredit), color: PALETTE.red },
          {
            text: `${net >= 0 ? '+' : '-'}${formatRs(Math.abs(net))}`,
            color: net >= 0 ? PALETTE.green : PALETTE.red,
            bold: true,
          },
        ];
      }),
      'No party monthly entries recorded yet.'
    );

    const isFocusedSingleScope =
      reportFilter?.scope === 'customer' ||
      reportFilter?.scope === 'supplier' ||
      reportFilter?.scope === 'site';

    if (
      isSinglePartyReport &&
      reportFilter?.reportMode === 'site_wise' &&
      sites.length > 0
    ) {
      const isSupplierParty = reportFilter.scope === 'supplier';
      const dedupRows = buildDeduplicatedRows(transactions, unlinkedSiteEntries);
      const siteSummaryMap: Record<
        string,
        { name: string; count: number; positive: number; negative: number }
      > = {};
      for (const s of sites) {
        siteSummaryMap[s.id] = {
          name: s.name,
          count: 0,
          positive: 0,
          negative: 0,
        };
      }
      for (const row of dedupRows) {
        if (!row.siteId) continue;
        const bucket = (siteSummaryMap[row.siteId] ??= {
          name: siteById[row.siteId]?.name ?? 'Site',
          count: 0,
          positive: 0,
          negative: 0,
        });
        const isGot = row.type === 'got';
        const isPos = isSupplierParty ? !isGot : isGot;
        bucket.count += 1;
        if (isPos) bucket.positive += row.amount;
        else bucket.negative += row.amount;
      }
      pdf.sectionHeading('SITE-WISE SUMMARY');
      pdf.drawTable(
        [
          { label: 'SITE', x: MARGIN_X, w: 170 },
          { label: 'ENTRIES', x: MARGIN_X + 170, w: 60, align: 'right' },
          {
            label: isSupplierParty ? 'PAYMENT' : 'YOU GOT',
            x: MARGIN_X + 230,
            w: 100,
            align: 'right',
          },
          {
            label: isSupplierParty ? 'PURCHASE' : 'YOU GAVE',
            x: MARGIN_X + 330,
            w: 100,
            align: 'right',
          },
          { label: 'NET BALANCE', x: MARGIN_X + 430, w: 110, align: 'right' },
        ],
        Object.values(siteSummaryMap).map((row) => {
          const net = row.positive - row.negative;
          return [
            { text: row.name, bold: true },
            { text: String(row.count), color: PALETTE.textMuted },
            { text: formatRs(row.positive), color: PALETTE.green, bold: true },
            { text: formatRs(row.negative), color: PALETTE.red, bold: true },
            {
              text: `${net >= 0 ? '+' : '-'}${formatRs(Math.abs(net))}`,
              color: net >= 0 ? PALETTE.green : PALETTE.red,
              bold: true,
            },
          ];
        }),
        'No site-wise entries recorded yet.'
      );
    }

    const formatUnifiedRows = (rows: UnifiedLedgerRow[], showSiteCol: boolean) =>
      rows.slice(0, 60).map((row) => {
        const party = row.partyId ? partyById[row.partyId] : undefined;
        const siteObj = row.siteId ? siteById[row.siteId] : undefined;
        const isSupplier = party?.type === 'supplier';
        const action = isSupplier
          ? row.type === 'got'
            ? 'Purchase'
            : 'Payment'
          : row.type === 'gave'
            ? 'You Gave'
            : 'You Got';
        const color = isSupplier
          ? row.type === 'got'
            ? PALETTE.red
            : PALETTE.green
          : row.type === 'gave'
            ? PALETTE.red
            : PALETTE.green;
        return [
          formatDateText(row.date),
          {
            text: showSiteCol
              ? siteObj?.name ?? '-'
              : party?.name ?? 'Party',
            bold: true,
          },
          { text: action, color, bold: true },
          row.methodLabel,
          { text: formatRs(row.amount), color, bold: true },
          { text: row.noteText, color: PALETTE.textMuted },
        ];
      });

    if (isFocusedSingleScope) {
      const unifiedAll = buildDeduplicatedRows(transactions, unlinkedSiteEntries);
      const isSiteAllSections =
        reportFilter?.scope === 'site' &&
        (!reportFilter.siteSubFilter || reportFilter.siteSubFilter === 'all');

      if (isSiteAllSections) {
        const custRows = unifiedAll.filter(
          (r) => !r.partyId || partyById[r.partyId]?.type !== 'supplier'
        );
        const suppRows = unifiedAll.filter(
          (r) => r.partyId && partyById[r.partyId]?.type === 'supplier'
        );
        const sitePartyCols: TableColumn[] = [
          { label: 'DATE', x: MARGIN_X, w: 72 },
          { label: 'PARTY', x: MARGIN_X + 72, w: 138 },
          { label: 'ENTRY', x: MARGIN_X + 210, w: 75 },
          { label: 'METHOD', x: MARGIN_X + 285, w: 80 },
          { label: 'AMOUNT', x: MARGIN_X + 365, w: 90, align: 'right' },
          { label: 'NOTE / BILL', x: MARGIN_X + 455, w: 85 },
        ];

        pdf.sectionHeading('SECTION 1: CUSTOMER TRANSACTIONS');
        pdf.drawTable(
          sitePartyCols,
          formatUnifiedRows(custRows, false),
          'No customer transactions recorded for this site.'
        );

        pdf.sectionHeading('SECTION 2: SUPPLIER TRANSACTIONS');
        pdf.drawTable(
          sitePartyCols,
          formatUnifiedRows(suppRows, false),
          'No supplier transactions recorded for this site.'
        );
      } else if (reportFilter?.scope === 'site') {
        const isSubSupplier = reportFilter.siteSubFilter === 'supplier';
        pdf.sectionHeading(
          isSubSupplier
            ? 'SUPPLIER SITE TRANSACTIONS'
            : 'CUSTOMER SITE TRANSACTIONS'
        );
        pdf.drawTable(
          [
            { label: 'DATE', x: MARGIN_X, w: 72 },
            { label: 'PARTY', x: MARGIN_X + 72, w: 138 },
            { label: 'ENTRY', x: MARGIN_X + 210, w: 75 },
            { label: 'METHOD', x: MARGIN_X + 285, w: 80 },
            { label: 'AMOUNT', x: MARGIN_X + 365, w: 90, align: 'right' },
            { label: 'NOTE / BILL', x: MARGIN_X + 455, w: 85 },
          ],
          formatUnifiedRows(unifiedAll, false),
          'No transactions recorded for this filter.'
        );
      } else {
        pdf.sectionHeading(
          reportFilter?.reportMode === 'site_wise'
            ? 'SITE-WISE TRANSACTIONS'
            : 'PARTY TRANSACTIONS'
        );
        pdf.drawTable(
          [
            { label: 'DATE', x: MARGIN_X, w: 72 },
            { label: 'SITE', x: MARGIN_X + 72, w: 138 },
            { label: 'ENTRY', x: MARGIN_X + 210, w: 75 },
            { label: 'METHOD', x: MARGIN_X + 285, w: 80 },
            { label: 'AMOUNT', x: MARGIN_X + 365, w: 90, align: 'right' },
            { label: 'NOTE / BILL', x: MARGIN_X + 455, w: 85 },
          ],
          formatUnifiedRows(unifiedAll, true),
          'No transactions recorded yet.'
        );
      }
    } else {
      pdf.sectionHeading('PARTY TRANSACTIONS');
      pdf.drawTable(
        [
          { label: 'DATE', x: MARGIN_X, w: 72 },
          { label: 'PARTY', x: MARGIN_X + 72, w: 138 },
          { label: 'ENTRY', x: MARGIN_X + 210, w: 75 },
          { label: 'METHOD', x: MARGIN_X + 285, w: 80 },
          { label: 'AMOUNT', x: MARGIN_X + 365, w: 90, align: 'right' },
          { label: 'NOTE', x: MARGIN_X + 455, w: 85 },
        ],
        transactions.slice(0, 60).map((tx) => {
          const party = partyById[tx.partyId];
          const isSupplier = party?.type === 'supplier';
          const action = isSupplier
            ? tx.type === 'got'
              ? 'Purchase'
              : 'Payment'
            : tx.type === 'gave'
              ? 'You Gave'
              : 'You Got';
          const color = isSupplier
            ? tx.type === 'got'
              ? PALETTE.red
              : PALETTE.green
            : tx.type === 'gave'
              ? PALETTE.red
              : PALETTE.green;
          return [
            formatDateText(tx.date),
            { text: party?.name ?? 'Party', bold: true },
            { text: action, color, bold: true },
            formatPaymentMethod(tx.paymentMethod),
            { text: formatRs(tx.amount), color, bold: true },
            { text: tx.note || '-', color: PALETTE.textMuted },
          ];
        }),
        'No party transactions recorded yet.'
      );

      if (siteEntries.length > 0 || showSitesKpi) {
        pdf.sectionHeading('SITE TRANSACTIONS & BILLS');
        pdf.drawTable(
          [
            { label: 'DATE', x: MARGIN_X, w: 72 },
            { label: 'SITE', x: MARGIN_X + 72, w: 120 },
            { label: 'PARTY', x: MARGIN_X + 192, w: 118 },
            { label: 'TYPE', x: MARGIN_X + 310, w: 65 },
            { label: 'AMOUNT', x: MARGIN_X + 375, w: 80, align: 'right' },
            { label: 'NOTE / BILL', x: MARGIN_X + 455, w: 85 },
          ],
          siteEntries.slice(0, 60).map((entry) => {
            const s = siteById[entry.siteId];
            const linkedParty = entry.customerId ? partyById[entry.customerId] : undefined;
            const isGot = entry.type === 'got';
            const isSupplierParty = linkedParty?.type === 'supplier';
            const typeLabel = isSupplierParty
              ? isGot
                ? 'Purchase'
                : 'Payment'
              : isGot
                ? 'You Got'
                : 'You Gave';
            const typeColor = isSupplierParty
              ? isGot
                ? PALETTE.red
                : PALETTE.green
              : isGot
                ? PALETTE.green
                : PALETTE.red;
            return [
              formatDateText(entry.date),
              { text: s?.name ?? 'Site', bold: true },
              linkedParty?.name ?? '-',
              {
                text: typeLabel,
                color: typeColor,
                bold: true,
              },
              {
                text: formatRs(entry.amount),
                color: typeColor,
                bold: true,
              },
              { text: entry.note || entry.billName || '-', color: PALETTE.textMuted },
            ];
          }),
          'No site transactions recorded.'
        );
      }
    }
  }

  if (includeCashbook) {
    pdf.sectionHeading('CASHBOOK — MONTH-WISE BREAKDOWN');
    pdf.drawTable(
      [
        { label: 'MONTH', x: MARGIN_X, w: 150 },
        { label: 'CASH IN', x: MARGIN_X + 150, w: 130, align: 'right' },
        { label: 'CASH OUT', x: MARGIN_X + 280, w: 130, align: 'right' },
        { label: 'NET CASH', x: MARGIN_X + 410, w: 130, align: 'right' },
      ],
      cbMonthlyBreakdown.map((m) => {
        const net = m.received - m.paid;
        return [
          { text: m.label, bold: true },
          { text: formatRs(m.received), color: PALETTE.green, bold: true },
          { text: formatRs(m.paid), color: PALETTE.red, bold: true },
          {
            text: `${net >= 0 ? '+' : '-'}${formatRs(Math.abs(net))}`,
            color: net >= 0 ? PALETTE.green : PALETTE.red,
            bold: true,
          },
        ];
      }),
      'No cashbook monthly entries recorded yet.'
    );

    pdf.sectionHeading('CASHBOOK ENTRIES');
    pdf.drawTable(
      [
        { label: 'DATE', x: MARGIN_X, w: 85 },
        { label: 'TYPE', x: MARGIN_X + 85, w: 85 },
        { label: 'METHOD', x: MARGIN_X + 170, w: 105 },
        { label: 'AMOUNT', x: MARGIN_X + 275, w: 110, align: 'right' },
        { label: 'NOTE', x: MARGIN_X + 385, w: 155 },
      ],
      cashbookEntries.slice(0, 40).map((entry) => {
        const isIn = entry.type === 'in';
        return [
          formatDateText(entry.date),
          {
            text: isIn ? 'Cash In' : 'Cash Out',
            color: isIn ? PALETTE.green : PALETTE.red,
            bold: true,
          },
          formatPaymentMethod(entry.paymentMode),
          {
            text: formatRs(entry.amount),
            color: isIn ? PALETTE.green : PALETTE.red,
            bold: true,
          },
          { text: entry.note || '-', color: PALETTE.textMuted },
        ];
      }),
      'No cashbook entries recorded.'
    );
  }

  return pdf.toUint8Array();
}
