import {
  formatPaymentMethodLabel,
  PAYMENT_METHODS,
} from './ledgerSummary.js';

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function csvRow(cells) {
  return cells.map(escapeCsvCell).join(',');
}

function formatDateText(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso ?? '');
  return d.toISOString().slice(0, 10);
}

function formatRs(amount) {
  const num = Number(amount || 0);
  return `Rs. ${num.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function buildExcelCsvReport({
  user,
  periodLabel = 'All Time',
  summary,
  cashbookSummary,
  paymentMethodBreakdown,
  monthlyBreakdown,
  parties,
  transactions,
  cashbookEntries,
}) {
  const partyById = {};
  for (const party of parties) {
    partyById[party.id] = party;
  }

  const lines = [
    csvRow(['Khatabook Business Report']),
    csvRow(['Report Period', periodLabel]),
    csvRow(['Business', user.businessName]),
    csvRow(['Owner', user.name]),
    csvRow(['Mobile', user.number]),
    csvRow(['Generated On', formatDateText(new Date().toISOString())]),
    '',
    csvRow(['Summary Metric', 'Amount (INR)']),
    csvRow(['Customer Receivable', summary.youWillGet]),
    csvRow(['Total Payable', summary.youWillGive]),
    csvRow(['Total Paid to Suppliers', summary.totalPaidToSuppliers]),
    csvRow(['Cashbook Total In', cashbookSummary.totalIn]),
    csvRow(['Cashbook Total Out', cashbookSummary.totalOut]),
    csvRow(['Net Cash in Hand', cashbookSummary.netCash]),
    '',
    csvRow(['Month-wise Breakdown']),
    csvRow(['Month', 'Received', 'Paid (Suppliers & Cash Out)', 'Customer Credit Given']),
    ...monthlyBreakdown.map((m) =>
      csvRow([m.label, m.received, m.paid, m.customerCredit])
    ),
    '',
    csvRow(['Payment Method Breakdown']),
    csvRow(['Method', 'Received', 'Paid']),
    ...PAYMENT_METHODS.map((method) =>
      csvRow([
        formatPaymentMethodLabel(method),
        paymentMethodBreakdown.received[method] ?? 0,
        paymentMethodBreakdown.paid[method] ?? 0,
      ])
    ),
    '',
    csvRow(['Party Transactions']),
    csvRow(['Date', 'Party', 'Party Type', 'Entry Type', 'Payment Method', 'Amount', 'Note']),
    ...transactions.map((tx) => {
      const party = partyById[tx.partyId];
      const actionLabel =
        party?.type === 'supplier'
          ? 'You Paid'
          : tx.type === 'gave'
            ? 'You Gave'
            : 'You Got';
      return csvRow([
        formatDateText(tx.date),
        party?.name ?? 'Unknown',
        party?.type ?? 'customer',
        actionLabel,
        formatPaymentMethodLabel(tx.paymentMethod),
        tx.amount,
        tx.note ?? '',
      ]);
    }),
    '',
    csvRow(['Cashbook Entries']),
    csvRow(['Date', 'Type', 'Payment Method', 'Amount', 'Note']),
    ...cashbookEntries.map((entry) =>
      csvRow([
        formatDateText(entry.date),
        entry.type === 'in' ? 'Cash In' : 'Cash Out',
        formatPaymentMethodLabel(entry.paymentMode),
        entry.amount,
        entry.note ?? '',
      ])
    ),
  ];

  // UTF-8 BOM ensures Excel opens currency/Unicode text cleanly
  return Buffer.from(`\uFEFF${lines.join('\r\n')}`, 'utf8');
}

// --- Styled PDF 1.4 Builder ---

const PAGE_W = 612;
const PAGE_H = 792;
const MARGIN_X = 36;
const CONTENT_W = PAGE_W - MARGIN_X * 2; // 540
const BOTTOM_LIMIT = 740;

const PALETTE = {
  brandBlue: [0.059, 0.322, 0.729], // #0F52BA
  darkHeader: [0.118, 0.161, 0.231], // #1E293B
  white: [1, 1, 1],
  textDark: [0.067, 0.094, 0.153], // #111827
  textMuted: [0.392, 0.435, 0.494], // #64748B
  border: [0.855, 0.882, 0.918], // #DAE1EA
  zebraBg: [0.973, 0.98, 0.988], // #F8FAFC
  green: [0.086, 0.639, 0.29], // #16A34A
  greenBg: [0.941, 0.992, 0.957], // #F0FDF4
  greenBorder: [0.525, 0.937, 0.675], // #86EFAC
  red: [0.863, 0.149, 0.149], // #DC2626
  redBg: [0.996, 0.949, 0.949], // #FEF2F2
  redBorder: [0.988, 0.647, 0.647], // #FCA5A5
  blueBg: [0.937, 0.965, 1], // #EFF6FF
  blueBorder: [0.576, 0.773, 0.992], // #93C5FD
};

function escapePdfText(text) {
  return String(text ?? '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function estimateTextWidth(text, size, bold = false) {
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

function truncateText(text, maxWidth, size, bold = false) {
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

class StyledPdfCanvas {
  constructor(businessName) {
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

  ensureSpace(neededHeight, onNewPage) {
    if (this.top + neededHeight > BOTTOM_LIMIT) {
      this.newPage();
      if (onNewPage) onNewPage();
    }
  }

  pdfY(top) {
    return PAGE_H - top;
  }

  rect(x, top, w, h, { fill, stroke, lineWidth = 0.75 } = {}) {
    const yBottom = this.pdfY(top + h);
    this.cmds.push('q');
    if (fill) {
      this.cmds.push(`${fill[0]} ${fill[1]} ${fill[2]} rg`);
    }
    if (stroke) {
      this.cmds.push(`${lineWidth} w`);
      this.cmds.push(`${stroke[0]} ${stroke[1]} ${stroke[2]} RG`);
    }
    this.cmds.push(`${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`);
    if (fill && stroke) this.cmds.push('B');
    else if (fill) this.cmds.push('f');
    else if (stroke) this.cmds.push('S');
    this.cmds.push('Q');
  }

  line(x1, top1, x2, top2, color = PALETTE.border, lineWidth = 0.75) {
    this.cmds.push('q');
    this.cmds.push(`${lineWidth} w`);
    this.cmds.push(`${color[0]} ${color[1]} ${color[2]} RG`);
    this.cmds.push(
      `${x1.toFixed(2)} ${this.pdfY(top1).toFixed(2)} m ${x2.toFixed(2)} ${this.pdfY(top2).toFixed(2)} l S`
    );
    this.cmds.push('Q');
  }

  text(
    x,
    top,
    str,
    {
      size = 10,
      bold = false,
      color = PALETTE.textDark,
      align = 'left',
      maxWidth,
    } = {}
  ) {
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

  sectionHeading(title) {
    this.ensureSpace(36);
    this.rect(MARGIN_X, this.top, 4, 14, { fill: PALETTE.brandBlue });
    this.text(MARGIN_X + 12, this.top + 11, title, {
      size: 11.5,
      bold: true,
      color: PALETTE.textDark,
    });
    this.top += 22;
  }

  drawTable(columns, rows, emptyLabel) {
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

  toPdfBuffer() {
    const totalPages = this.pages.length;
    for (let i = 0; i < totalPages; i += 1) {
      const pageCmds = this.pages[i];
      const prevPages = this.pages;
      this.pages = [pageCmds];
      this.line(MARGIN_X, PAGE_H - 36, PAGE_W - MARGIN_X, PAGE_H - 36, PALETTE.border, 0.75);
      this.text(
        MARGIN_X,
        PAGE_H - 22,
        `Khatabook Business Report  |  ${this.businessName}`,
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

    const objects = [];
    const addObject = (body) => {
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
    const pageIds = [];

    for (const pageCmds of this.pages) {
      const streamStr = pageCmds.join('\n');
      const contentId = addObject(
        `<< /Length ${Buffer.byteLength(streamStr, 'utf8')} >>\nstream\n${streamStr}\nendstream`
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

    const chunks = ['%PDF-1.4\n'];
    const offsets = [0];
    let byteOffset = Buffer.byteLength(chunks[0], 'utf8');

    for (let i = 0; i < objects.length; i += 1) {
      offsets.push(byteOffset);
      const entry = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
      chunks.push(entry);
      byteOffset += Buffer.byteLength(entry, 'utf8');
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

    return Buffer.from(chunks.join(''), 'utf8');
  }
}

export function buildPdfReport({
  user,
  periodLabel = 'All Time',
  summary,
  cashbookSummary,
  paymentMethodBreakdown,
  monthlyBreakdown,
  parties,
  transactions,
  cashbookEntries = [],
}) {
  const partyById = {};
  for (const party of parties) {
    partyById[party.id] = party;
  }

  const pdf = new StyledPdfCanvas(user.businessName);

  // Header Banner
  pdf.rect(0, 0, PAGE_W, 88, { fill: PALETTE.brandBlue });
  pdf.text(MARGIN_X, 32, 'KHATABOOK BUSINESS REPORT', {
    size: 16,
    bold: true,
    color: PALETTE.white,
  });
  pdf.text(MARGIN_X, 51, user.businessName, {
    size: 12,
    bold: true,
    color: [0.85, 0.92, 1],
  });
  pdf.text(MARGIN_X, 69, `Period: ${periodLabel}`, {
    size: 9.5,
    bold: true,
    color: PALETTE.white,
  });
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

  // 4 Summary KPI Cards
  const cardGap = 10;
  const cardW = (CONTENT_W - cardGap * 3) / 4;
  const cardH = 54;
  const kpis = [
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
    {
      label: 'PAID TO SUPPLIERS',
      value: formatRs(summary.totalPaidToSuppliers),
      fill: PALETTE.blueBg,
      stroke: PALETTE.blueBorder,
      color: PALETTE.brandBlue,
    },
    {
      label: 'NET CASHBOOK',
      value: formatRs(cashbookSummary.netCash),
      fill: PALETTE.zebraBg,
      stroke: PALETTE.border,
      color: PALETTE.textDark,
    },
  ];

  kpis.forEach((kpi, idx) => {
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

  // Month-wise Table
  pdf.sectionHeading('MONTH-WISE BREAKDOWN');
  pdf.drawTable(
    [
      { label: 'MONTH', x: MARGIN_X, w: 120 },
      { label: 'RECEIVED', x: MARGIN_X + 120, w: 105, align: 'right' },
      { label: 'PAID', x: MARGIN_X + 225, w: 105, align: 'right' },
      { label: 'CREDIT GIVEN', x: MARGIN_X + 330, w: 105, align: 'right' },
      { label: 'NET CASHFLOW', x: MARGIN_X + 435, w: 105, align: 'right' },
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
    'No monthly entries recorded yet.'
  );

  // Payment Method Breakdown Table
  pdf.sectionHeading('PAYMENT METHOD BREAKDOWN');
  const totalReceived = paymentMethodBreakdown.received.total || 0;
  pdf.drawTable(
    [
      { label: 'METHOD', x: MARGIN_X, w: 160 },
      { label: 'RECEIVED', x: MARGIN_X + 160, w: 140, align: 'right' },
      { label: 'RECEIVED SHARE', x: MARGIN_X + 300, w: 100, align: 'right' },
      { label: 'PAID', x: MARGIN_X + 400, w: 140, align: 'right' },
    ],
    PAYMENT_METHODS.map((method) => {
      const rec = paymentMethodBreakdown.received[method] ?? 0;
      const pd = paymentMethodBreakdown.paid[method] ?? 0;
      const share = totalReceived > 0 ? `${Math.round((rec / totalReceived) * 100)}%` : '0%';
      return [
        { text: formatPaymentMethodLabel(method), bold: true },
        { text: formatRs(rec), color: rec > 0 ? PALETTE.green : PALETTE.textMuted, bold: rec > 0 },
        { text: share, color: PALETTE.textMuted },
        { text: formatRs(pd), color: pd > 0 ? PALETTE.brandBlue : PALETTE.textMuted, bold: pd > 0 },
      ];
    }),
    'No payment methods recorded.'
  );

  // Party Transactions Table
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
        ? 'You Paid'
        : tx.type === 'gave'
          ? 'You Gave'
          : 'You Got';
      const color = isSupplier
        ? PALETTE.brandBlue
        : tx.type === 'gave'
          ? PALETTE.red
          : PALETTE.green;
      return [
        formatDateText(tx.date),
        { text: party?.name ?? 'Party', bold: true },
        { text: action, color, bold: true },
        formatPaymentMethodLabel(tx.paymentMethod),
        { text: formatRs(tx.amount), color, bold: true },
        { text: tx.note || '-', color: PALETTE.textMuted },
      ];
    }),
    'No party transactions recorded yet.'
  );

  // Cashbook Table
  if (cashbookEntries.length > 0) {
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
          formatPaymentMethodLabel(entry.paymentMode),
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

  return pdf.toPdfBuffer();
}
