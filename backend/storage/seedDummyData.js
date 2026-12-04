import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import bcrypt from 'bcryptjs';

import { connectDatabase, isDatabaseConnected } from '../config/db.js';
import { store } from './store.js';

const DEMO_USER = {
  name: 'Maheshbhai Patel',
  businessName: 'Shree Ganesh Builders & Traders',
  number: '9999999999',
  password: 'demo1234',
};

const CUSTOMERS = [
  { name: 'Rajesh Patel (Shreeji Homes)', phone: '9825011101', type: 'customer' },
  { name: 'Amit Shah (Skyline Builders)', phone: '9825011102', type: 'customer' },
  { name: 'Vikram Desai (Desai Infra)', phone: '9825011103', type: 'customer' },
  { name: 'Suresh Mehta (Mehta Traders)', phone: '9825011104', type: 'customer' },
  { name: 'Karan Joshi (GreenValley Villas)', phone: '9825011105', type: 'customer' },
  { name: 'Neha Kapoor (Kapoor Interiors)', phone: '9825011106', type: 'customer' },
  { name: 'Prakash Verma (Metro Plaza)', phone: '9825011107', type: 'customer' },
  { name: 'Deepak Chauhan (Sunrise Residency)', phone: '9825011108', type: 'customer' },
];

const SUPPLIERS = [
  { name: 'Ambuja Cement Agency', phone: '9898022201', type: 'supplier' },
  { name: 'Tata Steel Distributors', phone: '9898022202', type: 'supplier' },
  { name: 'Asian Paints Depot', phone: '9898022203', type: 'supplier' },
  { name: 'Shakti Sand & Aggregates', phone: '9898022204', type: 'supplier' },
  { name: 'Havells Electricals Wholesale', phone: '9898022205', type: 'supplier' },
  { name: 'Finolex Plumbing Hardware', phone: '9898022206', type: 'supplier' },
];

const WORKING_DAYS = [
  1, 2, 3, 4, 5, 6,
  8, 9, 10, 11, 12, 13,
  15, 16, 17, 18, 19, 20,
  22, 23, 24, 25, 26, 27,
];

const METHODS = ['cash', 'upi', 'net_banking', 'card'];

function buildActiveDates(referenceDate = new Date()) {
  const dates = [];
  const refYear = referenceDate.getFullYear();
  const refMonth = referenceDate.getMonth();
  const refDay = referenceDate.getDate();

  for (const offset of [-3, -2, -1, 0]) {
    const base = new Date(refYear, refMonth + offset, 1);
    const year = base.getFullYear();
    const month = base.getMonth();

    if (offset < 0) {
      for (const day of WORKING_DAYS) {
        dates.push(new Date(year, month, day, 11, 30, 0, 0));
      }
    } else {
      for (let day = 1; day <= refDay; day += 1) {
        dates.push(new Date(year, month, day, 11, 30, 0, 0));
      }
    }
  }
  return dates;
}

export async function seedBackendDemoData() {
  await connectDatabase();

  let user = await store.findUserByNumber(DEMO_USER.number);
  if (!user) {
    const hashedPassword = await bcrypt.hash(DEMO_USER.password, 10);
    user = await store.createUser({
      name: DEMO_USER.name,
      businessName: DEMO_USER.businessName,
      number: DEMO_USER.number,
      password: hashedPassword,
    });
  }

  const existingParties = await store.listPartiesByUser(user.id);
  const existingByPhone = new Map(existingParties.map((p) => [p.phone, p]));

  const createdCustomers = [];
  for (const c of CUSTOMERS) {
    const party =
      existingByPhone.get(c.phone) ??
      (await store.createParty({ userId: user.id, ...c }));
    createdCustomers.push(party);
  }

  const createdSuppliers = [];
  for (const s of SUPPLIERS) {
    const party =
      existingByPhone.get(s.phone) ??
      (await store.createParty({ userId: user.id, ...s }));
    createdSuppliers.push(party);
  }

  const existingTx = await store.listTransactionsByUser(user.id);
  let txCount = 0;
  let cashbookCount = 0;

  if (existingTx.length === 0) {
    const activeDates = buildActiveDates(new Date());

    for (let i = 0; i < activeDates.length; i += 1) {
      const dayDate = activeDates[i];
      const custBill = createdCustomers[i % createdCustomers.length];

      const d1 = new Date(dayDate);
      d1.setHours(10, 15, 0, 0);
      await store.createTransaction({
        userId: user.id,
        partyId: custBill.id,
        type: 'gave',
        amount: 9500 + ((i * 3750) % 28000),
        paymentMethod: METHODS[i % METHODS.length],
        note: 'Building materials credit supply',
        date: d1.toISOString(),
      });
      txCount += 1;

      if (i % 5 !== 4) {
        const custPay = createdCustomers[(i + 2) % createdCustomers.length];
        const d2 = new Date(dayDate);
        d2.setHours(13, 30, 0, 0);
        await store.createTransaction({
          userId: user.id,
          partyId: custPay.id,
          type: 'got',
          amount: 6000 + ((i * 2850) % 21000),
          paymentMethod: METHODS[(i + 1) % METHODS.length],
          note: 'Running bill payment received',
          date: d2.toISOString(),
        });
        txCount += 1;
      }

      const supp = createdSuppliers[i % createdSuppliers.length];
      if (i % 2 === 0 || i % 3 === 0) {
        const d3 = new Date(dayDate);
        d3.setHours(15, 45, 0, 0);
        await store.createTransaction({
          userId: user.id,
          partyId: supp.id,
          type: 'got',
          amount: 11000 + ((i * 4100) % 32000),
          paymentMethod: METHODS[(i + 2) % METHODS.length],
          note: 'Supplier stock purchase invoice',
          date: d3.toISOString(),
        });
        txCount += 1;
      }

      if (i % 2 === 1 || i % 3 === 0) {
        const paySupp = createdSuppliers[(i + 1) % createdSuppliers.length];
        const d4 = new Date(dayDate);
        d4.setHours(16, 40, 0, 0);
        await store.createTransaction({
          userId: user.id,
          partyId: paySupp.id,
          type: 'gave',
          amount: 8500 + ((i * 3300) % 26000),
          paymentMethod: METHODS[(i + 1) % 3],
          note: 'Supplier invoice settlement',
          date: d4.toISOString(),
        });
        txCount += 1;
      }

      if (i % 2 === 1) {
        const d5 = new Date(dayDate);
        d5.setHours(18, 10, 0, 0);
        await store.createCashbookEntry({
          userId: user.id,
          type: i % 4 === 1 ? 'in' : 'out',
          amount: i % 4 === 1 ? 3500 + ((i * 800) % 5500) : 1600 + ((i * 550) % 3800),
          paymentMode: 'cash',
          note: i % 4 === 1 ? 'Counter cash retail receipt' : 'Freight & site wages',
          date: d5.toISOString(),
        });
        cashbookCount += 1;
      }
    }
  }

  return {
    storage: isDatabaseConnected() ? 'mongodb' : 'file-fallback',
    userId: user.id,
    customers: createdCustomers.length,
    suppliers: createdSuppliers.length,
    transactionsCreated: txCount,
    cashbookEntriesCreated: cashbookCount,
  };
}

if (process.argv[1] && import.meta.url.toLowerCase() === pathToFileURL(process.argv[1]).href.toLowerCase()) {
  seedBackendDemoData()
    .then((summary) => {
      console.log('Seeded backend demo data:', summary);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Failed to seed backend demo data:', err);
      process.exit(1);
    });
}
