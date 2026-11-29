'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function item(name, price, qty, hsn, gstRate) {
  return { name, price, qty, hsn, gstRate };
}

function compare(order) {
  const invoiceFigures = invoice.computeInvoiceFigures(order);
  const ledgerFigures = pricing.computeTotals(order.items, order.coupon);
  return { invoiceFigures, ledgerFigures };
}

test('Invoice GST matches pricing for decimal 5% and 12% rates without a coupon', () => {
  const order = {
    id: 1001,
    coupon: '',
    items: [
      item('Indrayani Basmati Rice 5kg', 640, 1, '1006', 0.05),
      item('Pasteurized Table Butter 500g', 260, 1, '0405', 0.12)
    ]
  };
  const { invoiceFigures, ledgerFigures } = compare(order);

  assert.deepEqual(
    [invoiceFigures.subtotal, invoiceFigures.tax, invoiceFigures.cgst, invoiceFigures.sgst, invoiceFigures.discount, invoiceFigures.total],
    [900, 63.2, 31.6, 31.6, 0, 963.2]
  );
  assert.deepEqual([ledgerFigures.tax, ledgerFigures.total], [63.2, 963.2]);
});

test('Invoice figures match pricing for #1002 SAVE10 after discount', () => {
  const order = {
    id: 1002,
    coupon: 'SAVE10',
    items: [
      item('Indrayani Basmati Rice 5kg', 640, 1, '1006', 5),
      item('Cold-Pressed Sunflower Oil 1L', 190, 2, '1512', 5)
    ]
  };
  const { invoiceFigures, ledgerFigures } = compare(order);

  assert.deepEqual(
    [invoiceFigures.subtotal, invoiceFigures.tax, invoiceFigures.cgst, invoiceFigures.sgst, invoiceFigures.discount, invoiceFigures.total],
    [1020, 45.9, 22.95, 22.95, 102, 963.9]
  );
  assert.deepEqual(invoiceFigures.rows.map((row) => [row.line, row.lineDiscount, row.taxable, row.lineTax]), [
    [640, 64, 576, 28.8],
    [380, 38, 342, 17.1]
  ]);
  assert.deepEqual([ledgerFigures.discount, ledgerFigures.tax, ledgerFigures.total], [102, 45.9, 963.9]);
});

test('Invoice figures match pricing and the ₹150 SAVE10 cap for #1004', () => {
  const order = {
    id: 1004,
    coupon: 'SAVE10',
    items: [item('Cold-Pressed Groundnut Oil 5L', 1120, 2, '1508', 5)]
  };
  const { invoiceFigures, ledgerFigures } = compare(order);

  assert.deepEqual(
    [invoiceFigures.subtotal, invoiceFigures.tax, invoiceFigures.cgst, invoiceFigures.sgst, invoiceFigures.discount, invoiceFigures.total],
    [2240, 104.5, 52.25, 52.25, 150, 2194.5]
  );
  assert.deepEqual(invoiceFigures.rows.map((row) => [row.line, row.lineDiscount, row.taxable, row.lineTax]), [
    [2240, 150, 2090, 104.5]
  ]);
  assert.deepEqual([ledgerFigures.discount, ledgerFigures.tax, ledgerFigures.total], [150, 104.5, 2194.5]);
});

test('Invoice figures match pricing for #1008 at 18% with no coupon', () => {
  const order = {
    id: 1008,
    coupon: '',
    items: [
      item('Assam CTC Masala Chai 250g', 140, 1, '0902', 18),
      item('Kokum Sherbet Concentrate 750ml', 180, 2, '2106', 18)
    ]
  };
  const { invoiceFigures, ledgerFigures } = compare(order);

  assert.deepEqual(
    [invoiceFigures.subtotal, invoiceFigures.tax, invoiceFigures.cgst, invoiceFigures.sgst, invoiceFigures.discount, invoiceFigures.total],
    [500, 90, 45, 45, 0, 590]
  );
  assert.deepEqual([ledgerFigures.tax, ledgerFigures.total], [90, 590]);
});
