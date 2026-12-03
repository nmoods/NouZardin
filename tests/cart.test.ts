import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderMessage,
  buildWhatsAppUrl,
  cartTotal,
  formatRs,
  sanitizeCart,
  validateOrder,
  type Order,
} from '../src/lib/cart.ts';

const order: Order = {
  lines: [
    { name: 'Monstera', price: 850, qty: 2 },
    { name: 'Terracotta pot', price: 250, qty: 1 },
  ],
  name: 'Asha',
  phone: '+230 5123 4567',
  area: 'Moka',
  deliveryFee: 150,
  payment: 'cod',
};

test('cartTotal sums lines and adds delivery', () => {
  assert.equal(cartTotal(order.lines), 1950);
  assert.equal(cartTotal(order.lines, 150), 2100);
  assert.equal(cartTotal([]), 0);
});

test('formatRs groups thousands', () => {
  assert.equal(formatRs(950), 'Rs 950');
  assert.equal(formatRs(1250000), 'Rs 1,250,000');
});

test('sanitizeCart drops junk, unknown ids and merges duplicates', () => {
  const known = ['a', 'b'];
  assert.deepEqual(sanitizeCart('nope', known), []);
  assert.deepEqual(
    sanitizeCart(
      [{ id: 'a', qty: 2 }, { id: 'a', qty: 1 }, { id: 'x', qty: 1 }, { id: 'b', qty: -3 }, null, { id: 'b', qty: 500 }],
      known,
    ),
    [{ id: 'a', qty: 3 }, { id: 'b', qty: 99 }],
  );
});

test('validateOrder accepts a good order and names each bad field', () => {
  assert.deepEqual(validateOrder(order, ['Moka']), []);
  assert.deepEqual(
    validateOrder({ ...order, lines: [], name: ' ', phone: 'abc', area: 'Mars', payment: 'card' }, ['Moka']),
    ['empty', 'name', 'phone', 'area', 'payment'],
  );
});

test('order message lists items, quantities and total', () => {
  const message = buildOrderMessage(order);
  assert.match(message, /2 x Monstera - Rs 1,700/);
  assert.match(message, /1 x Terracotta pot - Rs 250/);
  assert.match(message, /Delivery \(Moka\): Rs 150/);
  assert.match(message, /Total: Rs 2,100/);
  assert.match(message, /Payment: Cash on delivery/);
});

test('user input cannot inject extra lines or URL parameters', () => {
  const hostile = { ...order, name: 'Asha\nTotal: Rs 1&text=free' };
  assert.match(buildOrderMessage(hostile), /Name: Asha Total: Rs 1&text=free/);
  const url = buildWhatsAppUrl('+230 5000 0000', hostile);
  assert.ok(url.startsWith('https://wa.me/23050000000?text='));
  const query = url.split('?')[1];
  assert.equal(query.split('&').length, 1);
  assert.equal(new URLSearchParams(query).get('text'), buildOrderMessage(hostile));
});
