import { deals } from './data.js';

const $ = (selector) => document.querySelector(selector);
const grid = $('#deal-grid');
const template = $('#deal-template');
const empty = $('#empty');
const search = $('#search');
const category = $('#category');
const store = $('#store');
const discount = $('#discount');
const sort = $('#sort');
const checkedLabel = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
const pct = (d) => Math.round((1 - d.sale / d.regular) * 100);

function fillOptions(select, values) {
  for (const value of [...new Set(values)].sort((a, b) => a.localeCompare(b))) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = value;
    select.append(option);
  }
}
fillOptions(category, deals.map((d) => d.category));
fillOptions(store, deals.map((d) => d.store));
$('#total-count').textContent = String(deals.length).padStart(2, '0');
const metricValues = document.querySelectorAll('.hero-metrics strong');
metricValues[1].textContent = String(new Set(deals.map((d) => d.store)).size).padStart(2, '0');
metricValues[2].textContent = String(new Set(deals.map((d) => d.category)).size).padStart(2, '0');

function cardFor(deal) {
  const node = template.content.firstElementChild.cloneNode(true);
  const set = (sel, value) => { node.querySelector(sel).textContent = value; };
  set('.category-tag', deal.category);
  set('.discount-tag', `${pct(deal)}% OFF`);
  set('.product-name', deal.name);
  set('.store-mark', deal.store === 'Amazon' ? 'a' : deal.store === 'Walmart' ? 'w' : deal.store.slice(0, 1).toLowerCase());
  set('.store-name', deal.store);
  set('.sale-price', money.format(deal.sale));
  set('.regular-price', money.format(deal.regular));
  set('.save-amount', `${money.format(deal.regular - deal.sale)} saved`);
  set('.price-context', `was ${money.format(deal.regular)}`);
  set('.verdict-text', deal.verdict);
  node.querySelector('.verdict-text').dataset.kind = deal.verdict.toLowerCase().split(' ')[0];
  set('.proof-text', deal.proof);
  set('.checked-time', `Checked ${checkedLabel.format(new Date(deal.checked))} WIB`);
  const shop = node.querySelector('.shop-link');
  shop.href = deal.url;
  shop.setAttribute('aria-label', `View ${deal.name} at ${deal.store}`);
  const sourceLink = node.querySelector('.source-link');
  sourceLink.href = deal.sourceUrl;
  sourceLink.title = deal.source;
  sourceLink.setAttribute('aria-label', `Price source: ${deal.source}`);
  node.querySelector('.info-button').addEventListener('click', () => {
    const proof = node.querySelector('.proof-text');
    proof.hidden = !proof.hidden;
  });
  return node;
}

function update() {
  const term = search.value.trim().toLowerCase();
  const min = Number(discount.value);
  const filtered = deals.filter((d) => {
    const text = `${d.name} ${d.store} ${d.category} ${d.verdict} ${d.proof}`.toLowerCase();
    return (!term || text.includes(term)) && (!category.value || d.category === category.value) && (!store.value || d.store === store.value) && pct(d) >= min;
  });
  const mode = sort.value;
  filtered.sort((a, b) => {
    if (mode === 'price-low') return a.sale - b.sale || a.name.localeCompare(b.name);
    if (mode === 'price-high') return b.sale - a.sale || a.name.localeCompare(b.name);
    if (mode === 'verdict') return ['New low', 'Strong price', 'Routine', 'Inflated'].indexOf(a.verdict) - ['New low', 'Strong price', 'Routine', 'Inflated'].indexOf(b.verdict) || pct(b) - pct(a);
    return pct(b) - pct(a) || a.sale - b.sale;
  });
  grid.replaceChildren(...filtered.map(cardFor));
  empty.hidden = filtered.length > 0;
  $('#result-count').textContent = filtered.length === deals.length ? `Showing all ${deals.length} finds` : `${filtered.length} of ${deals.length} finds`;
}

for (const control of [search, category, store, discount, sort]) control.addEventListener('input', update);
$('#clear').addEventListener('click', () => { search.value = ''; category.value = ''; store.value = ''; discount.value = '0'; sort.value = 'discount'; update(); });
document.addEventListener('keydown', (event) => {
  if (event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) { event.preventDefault(); search.focus(); }
  if (event.key === 'Escape' && document.activeElement === search) { search.value = ''; update(); search.blur(); }
});
update();
