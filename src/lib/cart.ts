// Pure cart logic. No imports, no DOM, so Node can test it directly.

export type CartLine = { id: string; qty: number };
export type PricedLine = { name: string; price: number; qty: number };
export type Payment = 'cod' | 'juice';
export type Order = {
  lines: PricedLine[];
  name: string;
  phone: string;
  area: string;
  deliveryFee: number;
  payment: string;
};
export type OrderError = 'empty' | 'name' | 'phone' | 'area' | 'payment';

const MAX_QTY = 99;
const PAYMENT_LABELS: Record<Payment, string> = {
  cod: 'Cash on delivery',
  juice: 'Juice transfer',
};

// localStorage is user-editable, so never trust its shape.
export function sanitizeCart(raw: unknown, knownIds: string[]): CartLine[] {
  if (!Array.isArray(raw)) return [];
  const merged = new Map<string, number>();
  for (const item of raw) {
    const id = item?.id;
    const qty = Math.floor(Number(item?.qty));
    if (typeof id !== 'string' || !knownIds.includes(id) || !(qty >= 1)) continue;
    merged.set(id, Math.min(MAX_QTY, (merged.get(id) ?? 0) + qty));
  }
  return [...merged].map(([id, qty]) => ({ id, qty }));
}

export function cartTotal(lines: PricedLine[], deliveryFee = 0): number {
  return lines.reduce((sum, line) => sum + line.price * line.qty, 0) + deliveryFee;
}

export function formatRs(amount: number): string {
  return 'Rs ' + String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function validateOrder(order: Order, knownAreas: string[]): OrderError[] {
  const errors: OrderError[] = [];
  if (order.lines.length === 0) errors.push('empty');
  if (order.name.trim().length < 2) errors.push('name');
  if (!/^\+?[0-9 ]{7,15}$/.test(order.phone.trim())) errors.push('phone');
  if (!knownAreas.includes(order.area)) errors.push('area');
  if (!(order.payment in PAYMENT_LABELS)) errors.push('payment');
  return errors;
}

// Collapses whitespace so typed input cannot add fake lines to the message.
const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim();

export function buildOrderMessage(order: Order): string {
  const subtotal = cartTotal(order.lines);
  return [
    'New order - NouZardin',
    '',
    ...order.lines.map(
      (line) => `${line.qty} x ${oneLine(line.name)} - ${formatRs(line.price * line.qty)}`,
    ),
    '',
    `Subtotal: ${formatRs(subtotal)}`,
    `Delivery (${oneLine(order.area)}): ${formatRs(order.deliveryFee)}`,
    `Total: ${formatRs(subtotal + order.deliveryFee)}`,
    '',
    `Name: ${oneLine(order.name)}`,
    `Phone: ${oneLine(order.phone)}`,
    `Payment: ${PAYMENT_LABELS[order.payment as Payment]}`,
  ].join('\n');
}

export function buildWhatsAppUrl(number: string, order: Order): string {
  return `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(buildOrderMessage(order))}`;
}
