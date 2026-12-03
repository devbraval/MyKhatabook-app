import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { Duplex } from 'node:stream';
import test from 'node:test';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'khatabook-test-'));
process.env.USE_FILE_DB = 'true';
process.env.FILE_DB_PATH = path.join(tempDir, 'store.json');
process.env.JWT_SECRET = 'test-secret';

const { default: app } = await import('../app.js');

test.after(() => {
  fs.rmSync(tempDir, { recursive: true, force: true });
});

function createMockSocket() {
  const chunks = [];
  const socket = new Duplex({
    read() {},
    write(chunk, _enc, callback) {
      chunks.push(Buffer.from(chunk));
      callback();
    },
  });
  socket.remoteAddress = '127.0.0.1';
  socket.encrypted = false;
  socket._destroy = (_err, cb) => cb();
  socket.getOutput = () => Buffer.concat(chunks).toString('utf8');
  return socket;
}

function api(pathname, options = {}) {
  return new Promise((resolve, reject) => {
    const method = (options.method || 'GET').toUpperCase();
    const bodyString = options.body ? JSON.stringify(options.body) : '';
    const socket = createMockSocket();

    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = pathname;
    req.headers = {
      host: 'localhost',
      'content-type': 'application/json',
      ...(bodyString ? { 'content-length': String(Buffer.byteLength(bodyString)) } : {}),
      ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
    };

    const res = new http.ServerResponse(req);
    res.assignSocket(socket);

    const bodyChunks = [];
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    res.write = (chunk, encoding, cb) => {
      if (chunk) bodyChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      return origWrite(chunk, encoding, cb);
    };

    res.end = (chunk, encoding, cb) => {
      if (chunk && typeof chunk !== 'function') {
        bodyChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      }
      const result = origEnd(chunk, encoding, cb);
      const rawBuffer = Buffer.concat(bodyChunks);
      const rawBody = rawBuffer.toString('utf8');
      try {
        const json = options.raw ? null : rawBody ? JSON.parse(rawBody) : null;
        resolve({
          status: res.statusCode,
          json,
          rawBuffer,
          rawBody,
          headers: res.getHeaders(),
        });
      } catch (err) {
        reject(err);
      }
      return result;
    };

    app(req, res);

    if (bodyString) {
      req.push(bodyString);
    }
    req.push(null);
  });
}

test('health, auth, parties, transactions, cashbook, and reports flow', async () => {
  const health = await api('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.success, true);

  const unauth = await api('/api/parties');
  assert.equal(unauth.status, 401);

  const reg = await api('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Ravi Verma',
      businessName: 'Verma Stores',
      number: '9988776655',
      password: 'secret123',
    },
  });
  assert.equal(reg.status, 201);
  assert.ok(reg.json.data.token);
  assert.equal(reg.json.data.user.businessName, 'Verma Stores');

  const token = reg.json.data.token;

  const login = await api('/api/auth/login', {
    method: 'POST',
    body: {
      number: '9988776655',
      password: 'secret123',
    },
  });
  assert.equal(login.status, 200);
  assert.ok(login.json.data.token);

  const createParty = await api('/api/parties', {
    method: 'POST',
    token,
    body: {
      name: 'Kiran Traders',
      phone: '9123456780',
      type: 'customer',
      openingBalance: 1000,
    },
  });
  assert.equal(createParty.status, 201);
  const partyId = createParty.json.data.party.id;

  // 6. Add customer transactions ("You Got 400" via UPI)
  const addTx = await api('/api/transactions', {
    method: 'POST',
    token,
    body: {
      partyId,
      type: 'got',
      amount: 400,
      paymentMethod: 'upi',
      note: 'UPI received',
    },
  });
  assert.equal(addTx.status, 201);
  assert.equal(addTx.json.data.transaction.paymentMethod, 'upi');
  const txId = addTx.json.data.transaction.id;

  // 7. Verify party detail balance = 1000 - 400 = 600
  const detail = await api(`/api/parties/${partyId}`, { token });
  assert.equal(detail.status, 200);
  assert.equal(detail.json.data.balance, 600);
  assert.equal(detail.json.data.transactions.length, 2);

  // 8. Delete transaction and verify balance reverts to 1000
  const delTx = await api(`/api/transactions/${txId}`, {
    method: 'DELETE',
    token,
  });
  assert.equal(delTx.status, 200);

  const detailAfterDel = await api(`/api/parties/${partyId}`, { token });
  assert.equal(detailAfterDel.json.data.balance, 1000);

  // 8b. Re-add customer payment via UPI and create supplier (only 'gave' allowed)
  const addCustomerUpi = await api('/api/transactions', {
    method: 'POST',
    token,
    body: {
      partyId,
      type: 'got',
      amount: 300,
      paymentMethod: 'upi',
      note: 'UPI part payment',
    },
  });
  assert.equal(addCustomerUpi.status, 201);

  const createSupplier = await api('/api/parties', {
    method: 'POST',
    token,
    body: {
      name: 'Mahavir Suppliers',
      phone: '9000011111',
      type: 'supplier',
    },
  });
  assert.equal(createSupplier.status, 201);
  const supplierId = createSupplier.json.data.party.id;

  const rejectSupplierGot = await api('/api/transactions', {
    method: 'POST',
    token,
    body: {
      partyId: supplierId,
      type: 'got',
      amount: 500,
      paymentMethod: 'cash',
    },
  });
  assert.equal(rejectSupplierGot.status, 400);

  const paySupplier = await api('/api/transactions', {
    method: 'POST',
    token,
    body: {
      partyId: supplierId,
      type: 'gave',
      amount: 1200,
      paymentMethod: 'net_banking',
      note: 'NEFT supplier payment',
    },
  });
  assert.equal(paySupplier.status, 201);
  assert.equal(paySupplier.json.data.transaction.paymentMethod, 'net_banking');

  // Edit supplier payment amount & method
  const editTx = await api(`/api/transactions/${paySupplier.json.data.transaction.id}`, {
    method: 'PATCH',
    token,
    body: {
      amount: 1500,
      paymentMethod: 'upi',
      note: 'Updated NEFT to UPI',
    },
  });
  assert.equal(editTx.status, 200);
  assert.equal(editTx.json.data.transaction.amount, 1500);
  assert.equal(editTx.json.data.transaction.paymentMethod, 'upi');

  // 9. Cashbook entries
  const cashIn = await api('/api/cashbook', {
    method: 'POST',
    token,
    body: { type: 'in', amount: 2500, note: 'Counter cash', paymentMode: 'cash' },
  });
  assert.equal(cashIn.status, 201);

  const cashOut = await api('/api/cashbook', {
    method: 'POST',
    token,
    body: { type: 'out', amount: 500, note: 'Card expense', paymentMode: 'card' },
  });
  assert.equal(cashOut.status, 201);

  const editCash = await api(`/api/cashbook/${cashOut.json.data.entry.id}`, {
    method: 'PATCH',
    token,
    body: { amount: 700, paymentMode: 'net_banking', note: 'Updated expense' },
  });
  assert.equal(editCash.status, 200);
  assert.equal(editCash.json.data.entry.amount, 700);
  assert.equal(editCash.json.data.entry.paymentMode, 'net_banking');

  const cashList = await api('/api/cashbook', { token });
  assert.equal(cashList.status, 200);
  assert.equal(cashList.json.data.summary.netCash, 1800);

  const report = await api('/api/reports/summary', { token });
  assert.equal(report.status, 200);
  assert.equal(report.json.data.summary.youWillGet, 700);
  assert.equal(report.json.data.summary.youWillGive, 0);
  assert.equal(report.json.data.summary.totalPaidToSuppliers, 1500);
  assert.equal(report.json.data.cashbookSummary.netCash, 1800);
  assert.equal(report.json.data.paymentMethodBreakdown.received.upi, 300);
  assert.equal(report.json.data.paymentMethodBreakdown.received.cash, 2500);
  assert.equal(report.json.data.paymentMethodBreakdown.paid.upi, 1500);
  assert.equal(report.json.data.paymentMethodBreakdown.paid.net_banking, 700);
  assert.ok(report.json.data.monthlyBreakdown.length >= 1);
  assert.equal(report.json.data.pendingReceivables.length, 1);
  assert.equal(report.json.data.pendingReceivables[0].id, partyId);

  // 10. Export PDF and Excel across periods (today, weekly, monthly, yearly)
  const pdfExport = await api('/api/reports/export?format=pdf&period=today', {
    token,
    raw: true,
  });
  assert.equal(pdfExport.status, 200);
  assert.equal(pdfExport.headers['content-type'], 'application/pdf');
  assert.ok(pdfExport.rawBody.startsWith('%PDF-1.4'));
  assert.ok(pdfExport.rawBody.includes('KHATABOOK BUSINESS REPORT'));
  assert.ok(pdfExport.rawBody.includes('Period: Today'));
  assert.ok(pdfExport.rawBody.includes('MONTH-WISE BREAKDOWN'));
  assert.ok(pdfExport.rawBody.includes('PAYMENT METHOD BREAKDOWN'));
  assert.ok(pdfExport.rawBody.includes('Page 1 of'));
  assert.ok(pdfExport.rawBody.trimEnd().endsWith('%%EOF'));

  for (const period of ['today', 'weekly', 'monthly', 'yearly']) {
    const excelExport = await api(
      `/api/reports/export?format=excel&period=${period}`,
      { token, raw: true }
    );
    assert.equal(excelExport.status, 200);
    assert.ok(excelExport.headers['content-type'].includes('text/csv'));
    assert.ok(excelExport.rawBody.includes('Report Period'));
    assert.ok(excelExport.rawBody.includes('Month-wise Breakdown'));
    assert.ok(excelExport.rawBody.includes('Payment Method Breakdown'));
  }

  const badPeriod = await api('/api/reports/export?format=pdf&period=invalid', {
    token,
  });
  assert.equal(badPeriod.status, 400);
});
