import {
  CashbookEntry,
  Party,
  PartyType,
  PaymentMethod,
  Product,
  Site,
  SiteEntry,
  Transaction,
} from '@/types/khatabook';

export const DEMO_USER_CREDENTIALS = {
  name: 'Maheshbhai Patel',
  businessName: 'Shree Ganesh Builders & Traders',
  number: '9999999999',
  password: 'demo1234',
} as const;

interface SeedPartyTemplate {
  key: string;
  name: string;
  phone: string;
  type: PartyType;
}

interface SeedSiteTemplate {
  key: string;
  customerKey: string;
  name: string;
  location: string;
}

interface SeedProductTemplate {
  key: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  unit: string;
}

export const DEMO_CUSTOMER_TEMPLATES: SeedPartyTemplate[] = [
  { key: 'cust_0', name: 'Rajesh Patel (Shreeji Homes)', phone: '9825011101', type: 'customer' },
  { key: 'cust_1', name: 'Amit Shah (Skyline Builders)', phone: '9825011102', type: 'customer' },
  { key: 'cust_2', name: 'Vikram Desai (Desai Infra)', phone: '9825011103', type: 'customer' },
  { key: 'cust_3', name: 'Suresh Mehta (Mehta Traders)', phone: '9825011104', type: 'customer' },
  { key: 'cust_4', name: 'Karan Joshi (GreenValley Villas)', phone: '9825011105', type: 'customer' },
  { key: 'cust_5', name: 'Neha Kapoor (Kapoor Interiors)', phone: '9825011106', type: 'customer' },
  { key: 'cust_6', name: 'Prakash Verma (Metro Plaza)', phone: '9825011107', type: 'customer' },
  { key: 'cust_7', name: 'Deepak Chauhan (Sunrise Residency)', phone: '9825011108', type: 'customer' },
];

export const DEMO_SUPPLIER_TEMPLATES: SeedPartyTemplate[] = [
  { key: 'supp_0', name: 'Ambuja Cement Agency', phone: '9898022201', type: 'supplier' },
  { key: 'supp_1', name: 'Tata Steel Distributors', phone: '9898022202', type: 'supplier' },
  { key: 'supp_2', name: 'Asian Paints Depot', phone: '9898022203', type: 'supplier' },
  { key: 'supp_3', name: 'Shakti Sand & Aggregates', phone: '9898022204', type: 'supplier' },
  { key: 'supp_4', name: 'Havells Electricals Wholesale', phone: '9898022205', type: 'supplier' },
  { key: 'supp_5', name: 'Finolex Plumbing Hardware', phone: '9898022206', type: 'supplier' },
];

export const DEMO_SITE_TEMPLATES: SeedSiteTemplate[] = [
  { key: 'site_0', customerKey: 'cust_0', name: 'Shreeji Residency Phase 2', location: 'Vasna Road, Vadodara' },
  { key: 'site_1', customerKey: 'cust_1', name: 'Skyline Tower A', location: 'SG Highway, Ahmedabad' },
  { key: 'site_2', customerKey: 'cust_2', name: 'Desai Commercial Hub', location: 'Ring Road, Surat' },
  { key: 'site_3', customerKey: 'cust_4', name: 'GreenValley Duplexes', location: 'Bopal, Ahmedabad' },
  { key: 'site_4', customerKey: 'cust_6', name: 'Metro Plaza Fitout', location: 'Alkapuri, Vadodara' },
  { key: 'site_5', customerKey: '', name: 'Sunrise Villa #14', location: 'Kalawad Road, Rajkot' },
  { key: 'site_6', customerKey: 'supp_0', name: 'Ambuja Cement Bulk Yard', location: 'GIDC Makarpura, Vadodara' },
  { key: 'site_7', customerKey: 'supp_1', name: 'Tata Steel Supply Depot', location: 'Sanand Chokdi, Ahmedabad' },
];

const SUPPLIER_SITE_KEY_MAP: Record<string, string> = {
  supp_0: 'site_6',
  supp_1: 'site_7',
  supp_2: 'site_0',
  supp_3: 'site_1',
  supp_4: 'site_2',
  supp_5: 'site_3',
};

export const DEMO_PRODUCT_TEMPLATES: SeedProductTemplate[] = [
  { key: 'prod_0', name: 'UltraTech Cement 50kg', sku: 'CEM-50', price: 395, stock: 240, unit: 'bags' },
  { key: 'prod_1', name: 'TMT Steel Bar 12mm', sku: 'STL-12', price: 680, stock: 185, unit: 'pcs' },
  { key: 'prod_2', name: 'Red Clay Bricks (1000)', sku: 'BRK-1K', price: 7200, stock: 28, unit: 'lots' },
  { key: 'prod_3', name: 'Washed River Sand', sku: 'SND-BR', price: 4800, stock: 42, unit: 'brass' },
  { key: 'prod_4', name: 'Birla White Putty 40kg', sku: 'PTY-40', price: 890, stock: 95, unit: 'bags' },
  { key: 'prod_5', name: 'Finolex PVC Pipe 4 inch', sku: 'PVC-04', price: 640, stock: 130, unit: 'pipes' },
  { key: 'prod_6', name: 'Havells 12-Way MCB Box', sku: 'MCB-12', price: 2450, stock: 34, unit: 'boxes' },
  { key: 'prod_7', name: 'Kajaria Vitrified Tiles', sku: 'TIL-KV', price: 1180, stock: 160, unit: 'boxes' },
];

const WORKING_DAYS_PATTERN = [
  1, 2, 3, 4, 5, 6,
  8, 9, 10, 11, 12, 13,
  15, 16, 17, 18, 19, 20,
  22, 23, 24, 25, 26, 27,
];

const PAYMENT_METHODS: PaymentMethod[] = ['cash', 'upi', 'net_banking', 'card'];

const CUSTOMER_BILL_NOTES = [
  'Cement & TMT steel lot',
  'Slab casting material bill',
  'Masonry bricks & river sand',
  'Electrical wiring & MCB supply',
  'Plumbing pipes & fittings lot',
  'Putty & exterior paint drums',
  'Vitrified floor tiles delivery',
  'Centering & shuttering charges',
];

const CUSTOMER_PAYMENT_NOTES = [
  'Part payment against bill',
  'UPI settlement received',
  'NEFT invoice transfer',
  'Weekly running bill recovery',
  'Site stage payment received',
  'Cash collection at site',
];

const SUPPLIER_PURCHASE_NOTES = [
  'Bulk cement bags purchase',
  'TMT steel bar consignment',
  'Interior & primer paint stock',
  'Sand & black trap dumpers',
  'Switches & copper wire lot',
  'PVC pipe & elbow inventory',
];

const SUPPLIER_PAYMENT_NOTES = [
  'Supplier bill NEFT payment',
  'UPI transfer to agency',
  'Weekly supplier settlement',
  'Cash advance against order',
];

const STANDALONE_SITE_GAVE_NOTES = [
  'Mason & labor weekly wages',
  'Sand & gravel unloading bill',
  'Plumbing rough-in work',
  'Electrical conduit & boxes',
  'Waterproofing chemical coat',
];

const STANDALONE_SITE_GOT_NOTES = [
  'Plinth stage owner receipt',
  'Slab milestone advance',
  'Plaster stage settlement',
];

const CASHBOOK_IN_NOTES = [
  'Counter cash retail sales',
  'Scrap steel & empty bags sale',
  'Misc repair & cutting receipt',
];

const CASHBOOK_OUT_NOTES = [
  'Tempo & loader freight charges',
  'Tea & snacks for site crew',
  'Godown rent & electricity bill',
  'Diesel for generator & mixer',
];

export interface DemoLedgerDataset {
  parties: Party[];
  sites: Site[];
  products: Product[];
  transactions: Transaction[];
  siteEntries: SiteEntry[];
  cashbookEntries: CashbookEntry[];
}

function demoId(userPrefix: string, segment: string): string {
  return `demo_${userPrefix}_${segment}`;
}

function buildActiveDates(referenceDate: Date): Date[] {
  const dates: Date[] = [];
  const refYear = referenceDate.getFullYear();
  const refMonth = referenceDate.getMonth();
  const refDay = referenceDate.getDate();

  // Three full previous months with 24 active days each, plus current month through today
  for (const offset of [-3, -2, -1, 0]) {
    const base = new Date(refYear, refMonth + offset, 1);
    const year = base.getFullYear();
    const month = base.getMonth();

    if (offset < 0) {
      for (const day of WORKING_DAYS_PATTERN) {
        dates.push(new Date(year, month, day, 11, 30, 0, 0));
      }
    } else {
      for (let day = 1; day <= refDay; day += 1) {
        const hour = day === refDay ? Math.min(referenceDate.getHours(), 18) : 11;
        const minute = day === refDay ? Math.min(referenceDate.getMinutes(), 45) : 30;
        dates.push(new Date(year, month, day, Math.max(9, hour), minute, 0, 0));
      }
    }
  }

  return dates;
}

export function buildDemoLedgerDataset(
  userId: string,
  referenceDate = new Date()
): DemoLedgerDataset {
  const prefix = userId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12) || 'user';
  const nowIso = referenceDate.toISOString();

  const partyIdByKey: Record<string, string> = {};
  const parties: Party[] = [
    ...DEMO_CUSTOMER_TEMPLATES,
    ...DEMO_SUPPLIER_TEMPLATES,
  ].map((tpl, idx) => {
    const id = demoId(prefix, tpl.key);
    partyIdByKey[tpl.key] = id;
    const updated = new Date(referenceDate.getTime() - idx * 3600_000).toISOString();
    return {
      id,
      userId,
      name: tpl.name,
      phone: tpl.phone,
      type: tpl.type,
      createdAt: nowIso,
      updatedAt: updated,
    };
  });

  const siteIdByCustomerKey: Record<string, string> = {};
  const siteIdByKey: Record<string, string> = {};
  const sites: Site[] = DEMO_SITE_TEMPLATES.map((tpl, idx) => {
    const id = demoId(prefix, tpl.key);
    const customerId = tpl.customerKey ? partyIdByKey[tpl.customerKey] ?? '' : '';
    siteIdByKey[tpl.key] = id;
    if (tpl.customerKey) {
      siteIdByCustomerKey[tpl.customerKey] = id;
    }
    const updated = new Date(referenceDate.getTime() - idx * 7200_000).toISOString();
    return {
      id,
      userId,
      customerId,
      name: tpl.name,
      location: tpl.location,
      createdAt: nowIso,
      updatedAt: updated,
    };
  });

  const products: Product[] = DEMO_PRODUCT_TEMPLATES.map((tpl) => ({
    id: demoId(prefix, tpl.key),
    userId,
    name: tpl.name,
    sku: tpl.sku,
    price: tpl.price,
    stock: tpl.stock,
    unit: tpl.unit,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const transactions: Transaction[] = [];
  const siteEntries: SiteEntry[] = [];
  const cashbookEntries: CashbookEntry[] = [];

  const activeDates = buildActiveDates(referenceDate);

  activeDates.forEach((dayDate, dayIdx) => {
    const custBillIdx = dayIdx % DEMO_CUSTOMER_TEMPLATES.length;
    const custBillTpl = DEMO_CUSTOMER_TEMPLATES[custBillIdx];
    const custBillPartyId = partyIdByKey[custBillTpl.key];
    const linkedSiteId = siteIdByCustomerKey[custBillTpl.key] ?? '';
    const attachToSite = Boolean(linkedSiteId) && dayIdx % 2 === 0;

    const billTime = new Date(dayDate);
    billTime.setHours(10, 15 + (dayIdx % 4) * 10, 0, 0);
    const billIso = billTime.toISOString();
    const billAmount = 9500 + ((dayIdx * 3750) % 28000);
    const billTxId = demoId(prefix, `tx_cgave_${dayIdx}`);

    transactions.push({
      id: billTxId,
      userId,
      partyId: custBillPartyId,
      type: 'gave',
      amount: billAmount,
      paymentMethod: PAYMENT_METHODS[dayIdx % PAYMENT_METHODS.length],
      note: CUSTOMER_BILL_NOTES[dayIdx % CUSTOMER_BILL_NOTES.length],
      date: billIso,
      siteId: attachToSite ? linkedSiteId : '',
      billUri: '',
      billName: '',
      billMime: '',
    });

    if (attachToSite) {
      siteEntries.push({
        id: demoId(prefix, `se_cgave_${dayIdx}`),
        userId,
        siteId: linkedSiteId,
        customerId: custBillPartyId,
        type: 'gave',
        transactionId: billTxId,
        amount: billAmount,
        note: CUSTOMER_BILL_NOTES[dayIdx % CUSTOMER_BILL_NOTES.length],
        billUri: '',
        billName: '',
        billMime: '',
        date: billIso,
      });
    }

    // Customer payment collection on ~80% of active days
    if (dayIdx % 5 !== 4) {
      const payCustIdx = (dayIdx + 2) % DEMO_CUSTOMER_TEMPLATES.length;
      const payCustTpl = DEMO_CUSTOMER_TEMPLATES[payCustIdx];
      const payCustId = partyIdByKey[payCustTpl.key];
      const paySiteId = siteIdByCustomerKey[payCustTpl.key] ?? '';
      const attachPayToSite = Boolean(paySiteId) && dayIdx % 3 === 0;

      const payTime = new Date(dayDate);
      payTime.setHours(13, 20 + (dayIdx % 3) * 12, 0, 0);
      const payIso = payTime.toISOString();
      const payAmount = 6000 + ((dayIdx * 2850) % 21000);
      const payTxId = demoId(prefix, `tx_cgot_${dayIdx}`);

      transactions.push({
        id: payTxId,
        userId,
        partyId: payCustId,
        type: 'got',
        amount: payAmount,
        paymentMethod: PAYMENT_METHODS[(dayIdx + 1) % PAYMENT_METHODS.length],
        note: CUSTOMER_PAYMENT_NOTES[dayIdx % CUSTOMER_PAYMENT_NOTES.length],
        date: payIso,
        siteId: attachPayToSite ? paySiteId : '',
        billUri: '',
        billName: '',
        billMime: '',
      });

      if (attachPayToSite) {
        siteEntries.push({
          id: demoId(prefix, `se_cgot_${dayIdx}`),
          userId,
          siteId: paySiteId,
          customerId: payCustId,
          type: 'got',
          transactionId: payTxId,
          amount: payAmount,
          note: CUSTOMER_PAYMENT_NOTES[dayIdx % CUSTOMER_PAYMENT_NOTES.length],
          billUri: '',
          billName: '',
          billMime: '',
          date: payIso,
        });
      }
    }

    // Supplier purchase (type: 'got') and payment (type: 'gave') every active day, rotating all suppliers cleanly across sites
    const suppIdx = dayIdx % DEMO_SUPPLIER_TEMPLATES.length;
    const suppTpl = DEMO_SUPPLIER_TEMPLATES[suppIdx];
    const suppId = partyIdByKey[suppTpl.key];
    const suppSiteKey = SUPPLIER_SITE_KEY_MAP[suppTpl.key] ?? `site_${suppIdx % DEMO_SITE_TEMPLATES.length}`;
    const suppSiteId =
      dayIdx % 2 === 0
        ? siteIdByKey[suppSiteKey] ?? ''
        : siteIdByKey[`site_${(dayIdx + suppIdx) % DEMO_SITE_TEMPLATES.length}`] ?? '';
    const suppTime = new Date(dayDate);
    suppTime.setHours(15, 45, 0, 0);
    const suppIso = suppTime.toISOString();

    const suppTxId = demoId(prefix, `tx_sgot_${dayIdx}`);
    const suppPurchaseAmt = 11000 + ((dayIdx * 4100) % 32000);
    const suppNote = SUPPLIER_PURCHASE_NOTES[suppIdx % SUPPLIER_PURCHASE_NOTES.length];
    transactions.push({
      id: suppTxId,
      userId,
      partyId: suppId,
      type: 'got',
      amount: suppPurchaseAmt,
      paymentMethod: PAYMENT_METHODS[(dayIdx + 2) % PAYMENT_METHODS.length],
      note: suppNote,
      date: suppIso,
      siteId: suppSiteId,
      billUri: '',
      billName: '',
      billMime: '',
    });

    if (suppSiteId) {
      siteEntries.push({
        id: demoId(prefix, `se_sgot_${dayIdx}`),
        userId,
        siteId: suppSiteId,
        customerId: suppId,
        type: 'got',
        transactionId: suppTxId,
        amount: suppPurchaseAmt,
        note: suppNote,
        billUri: '',
        billName: '',
        billMime: '',
        date: suppIso,
      });
    }

    if (dayIdx % 4 !== 3) {
      const paySuppTpl =
        DEMO_SUPPLIER_TEMPLATES[(suppIdx + 3) % DEMO_SUPPLIER_TEMPLATES.length];
      const paySuppId = partyIdByKey[paySuppTpl.key];
      const paySuppSiteKey = SUPPLIER_SITE_KEY_MAP[paySuppTpl.key] ?? 'site_0';
      const attachPaySite = dayIdx % 2 === 1;
      const paySuppSiteId = attachPaySite ? siteIdByKey[paySuppSiteKey] ?? '' : '';
      const suppPayTime = new Date(dayDate);
      suppPayTime.setHours(16, 40, 0, 0);
      const suppPayIso = suppPayTime.toISOString();
      const suppPayTxId = demoId(prefix, `tx_sgave_${dayIdx}`);
      const suppPayAmt = 8500 + ((dayIdx * 3300) % 26000);
      const suppPayNote = SUPPLIER_PAYMENT_NOTES[dayIdx % SUPPLIER_PAYMENT_NOTES.length];

      transactions.push({
        id: suppPayTxId,
        userId,
        partyId: paySuppId,
        type: 'gave',
        amount: suppPayAmt,
        paymentMethod: PAYMENT_METHODS[(dayIdx + 1) % 3],
        note: suppPayNote,
        date: suppPayIso,
        siteId: paySuppSiteId,
        billUri: '',
        billName: '',
        billMime: '',
      });

      if (paySuppSiteId) {
        siteEntries.push({
          id: demoId(prefix, `se_sgave_${dayIdx}`),
          userId,
          siteId: paySuppSiteId,
          customerId: paySuppId,
          type: 'gave',
          transactionId: suppPayTxId,
          amount: suppPayAmt,
          note: suppPayNote,
          billUri: '',
          billName: '',
          billMime: '',
          date: suppPayIso,
        });
      }
    }

    // Standalone site activity on Sunrise Villa #14
    if (dayIdx % 2 === 0) {
      const standaloneSiteId = siteIdByKey.site_5;
      const isGot = dayIdx % 6 === 0;
      const siteTime = new Date(dayDate);
      siteTime.setHours(17, 15, 0, 0);
      siteEntries.push({
        id: demoId(prefix, `se_solo_${dayIdx}`),
        userId,
        siteId: standaloneSiteId,
        customerId: '',
        type: isGot ? 'got' : 'gave',
        transactionId: '',
        amount: isGot ? 25000 + ((dayIdx * 2000) % 20000) : 4200 + ((dayIdx * 1350) % 9500),
        note: isGot
          ? STANDALONE_SITE_GOT_NOTES[dayIdx % STANDALONE_SITE_GOT_NOTES.length]
          : STANDALONE_SITE_GAVE_NOTES[dayIdx % STANDALONE_SITE_GAVE_NOTES.length],
        billUri: '',
        billName: '',
        billMime: '',
        date: siteTime.toISOString(),
      });
    }

    // Cashbook daily shop entries
    if (dayIdx % 2 === 1) {
      const isIn = dayIdx % 4 === 1;
      const cbTime = new Date(dayDate);
      cbTime.setHours(18, 10, 0, 0);
      cashbookEntries.push({
        id: demoId(prefix, `cb_${dayIdx}`),
        userId,
        type: isIn ? 'in' : 'out',
        amount: isIn ? 3200 + ((dayIdx * 950) % 6800) : 1400 + ((dayIdx * 650) % 4500),
        paymentMode: isIn ? 'cash' : dayIdx % 3 === 0 ? 'upi' : 'cash',
        note: isIn
          ? CASHBOOK_IN_NOTES[dayIdx % CASHBOOK_IN_NOTES.length]
          : CASHBOOK_OUT_NOTES[dayIdx % CASHBOOK_OUT_NOTES.length],
        date: cbTime.toISOString(),
      });
    }
  });

  return {
    parties,
    sites,
    products,
    transactions,
    siteEntries,
    cashbookEntries,
  };
}
