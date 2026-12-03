// The only JavaScript on the site: cart badge, add-to-cart buttons, cart page.
import {
  buildWhatsAppUrl,
  cartTotal,
  formatRs,
  sanitizeCart,
  validateOrder,
  type CartLine,
  type Order,
  type OrderError,
} from '../lib/cart';

const KEY = 'nz-cart';

// Ids are only checked against the catalogue on the cart page, where it is embedded.
function read(knownIds?: string[]): CartLine[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    const ids = knownIds ?? (Array.isArray(raw) ? raw.map((item) => String(item?.id)) : []);
    return sanitizeCart(raw, ids);
  } catch {
    return [];
  }
}

function write(lines: CartLine[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // Storage blocked (private mode): the cart just does not persist.
  }
  updateCount(lines);
}

function updateCount(lines: CartLine[]) {
  const count = lines.reduce((sum, line) => sum + line.qty, 0);
  document.querySelectorAll('[data-cart-count]').forEach((el) => (el.textContent = String(count)));
}

document.addEventListener('click', (event) => {
  // A click outside the language menu closes it.
  document.querySelectorAll<HTMLDetailsElement>('details.lang[open]').forEach((menu) => {
    if (!menu.contains(event.target as Node)) menu.open = false;
  });
  const button = (event.target as Element).closest<HTMLButtonElement>('[data-add]');
  if (!button) return;
  const id = button.dataset.add!;
  const lines = read();
  // sanitizeCart merges a repeated id into one line.
  write(sanitizeCart([...lines, { id, qty: 1 }], [...lines.map((line) => line.id), id]));
  const toast = document.getElementById('toast');
  if (!toast) return;
  // Text is set on every add so screen readers announce it each time.
  toast.firstElementChild!.textContent = toast.dataset.added ?? '';
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.hidden = true), 4000);
});

let toastTimer: ReturnType<typeof setTimeout>;

type CartData = {
  whatsapp: string;
  products: Record<string, { name: string; price: number; url: string }>;
  areas: { name: string; fee: number }[];
  strings: { qty: string; remove: string; errors: Record<OrderError, string> };
};

// View transitions swap the page without reloading scripts, so set up on every page load.
document.addEventListener('astro:page-load', () => {
  updateCount(read());

  // Mauritius summer runs November to April; the home page tip follows the visitor's date.
  const summer = [10, 11, 0, 1, 2, 3].includes(new Date().getMonth());
  document
    .querySelectorAll<HTMLElement>('[data-season]')
    .forEach((tip) => (tip.hidden = (tip.dataset.season === 'summer') !== summer));

  if (!document.getElementById('cart-root')) return;
  const data: CartData = JSON.parse(document.getElementById('cart-data')!.textContent!);
  const ids = Object.keys(data.products);
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const form = $<HTMLFormElement>('checkout-form');
  const areaSelect = $<HTMLSelectElement>('area');

  const priced = () =>
    read(ids).map((line) => ({ ...data.products[line.id], id: line.id, qty: line.qty }));
  const fee = () => data.areas.find((area) => area.name === areaSelect.value)?.fee ?? 0;

  const setQty = (id: string, qty: number) =>
    write(read(ids).flatMap((line) => (line.id !== id ? [line] : qty >= 1 ? [{ id, qty: Math.min(qty, 99) }] : [])));

  function el<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function renderTotals() {
    const lines = priced();
    $('subtotal').textContent = formatRs(cartTotal(lines));
    $('delivery-fee').textContent = formatRs(fee());
    $('total').textContent = formatRs(cartTotal(lines, fee()));
  }

  function render() {
    const lines = priced();
    $('cart-empty').hidden = lines.length > 0;
    $('cart-full').hidden = lines.length === 0;

    // textContent only: nothing from storage is ever parsed as HTML.
    $('cart-lines').replaceChildren(
      ...lines.map((line) => {
        const item = el('li');
        const link = el('a', line.name);
        link.href = line.url;
        const controls = el('div', '', 'controls');
        const label = el('label', data.strings.qty);
        label.htmlFor = `qty-${line.id}`;
        const input = el('input');
        input.type = 'number';
        input.id = `qty-${line.id}`;
        input.min = '1';
        input.max = '99';
        input.value = String(line.qty);
        input.addEventListener('change', () => {
          setQty(line.id, Math.floor(Number(input.value)) || 1);
          render();
        });
        const remove = el('button', data.strings.remove, 'btn-plain');
        remove.type = 'button';
        remove.setAttribute('aria-label', `${data.strings.remove}: ${line.name}`);
        remove.addEventListener('click', () => {
          setQty(line.id, 0);
          render();
        });
        controls.append(label, input, remove);
        item.append(link, el('span', formatRs(line.price * line.qty), 'price'), controls);
        return item;
      }),
    );
    renderTotals();
  }

  areaSelect.addEventListener('change', renderTotals);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const fields = new FormData(form);
    const order: Order = {
      lines: priced(),
      name: String(fields.get('name') ?? ''),
      phone: String(fields.get('phone') ?? ''),
      area: String(fields.get('area') ?? ''),
      deliveryFee: fee(),
      payment: String(fields.get('payment') ?? ''),
    };
    const errors = validateOrder(order, data.areas.map((area) => area.name));
    const list = el('ul');
    list.append(...errors.map((error) => el('li', data.strings.errors[error])));
    $('form-errors').replaceChildren(...(errors.length ? [list] : []));
    if (errors.length) {
      form.querySelector<HTMLElement>(`[name="${errors.find((e) => e !== 'empty') ?? 'name'}"]`)?.focus();
      return;
    }
    window.location.href = buildWhatsAppUrl(data.whatsapp, order);
  });

  render();
});
