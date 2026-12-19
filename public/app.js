(() => {
  'use strict';
  const dataNode = document.getElementById('page-data');
  if (!dataNode) return;
  const { locale, t, business } = JSON.parse(dataNode.textContent);
  const en = locale === 'en-US';
  const index = en ? 1 : 0;
  const money = value => new Intl.NumberFormat(locale, { style: 'currency', currency: 'BRL' }).format(value);
  const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  try { localStorage.setItem('vitrine.language', locale); } catch {}
  document.querySelectorAll('[data-language]').forEach(link => link.addEventListener('click', () => {
    try { localStorage.setItem('vitrine.language', link.dataset.language); } catch {}
  }));

  const menu = document.querySelector('.menu-toggle');
  const nav = document.getElementById('main-navigation');
  function closeMenu() { menu?.setAttribute('aria-expanded', 'false'); menu?.setAttribute('aria-label', t.menu); nav?.classList.remove('open'); }
  menu?.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? t.close : t.menu);
    nav.classList.toggle('open', open);
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && nav?.classList.contains('open')) { closeMenu(); menu.focus(); } });
  document.addEventListener('click', event => { if (nav?.classList.contains('open') && !event.target.closest('.header-inner')) closeMenu(); });
  nav?.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
  matchMedia('(max-width: 1050px)').addEventListener('change', event => { if (!event.matches) closeMenu(); });

  function make(tag, text, className = '') {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  }
  function showResult(target, heading, rows, note) {
    target.replaceChildren(make('h3', heading));
    if (rows.length) {
      const dl = make('dl');
      rows.forEach(([label, value]) => { const pair = make('div'); pair.append(make('dt', label), make('dd', value)); dl.append(pair); });
      target.append(dl);
    }
    if (note) target.append(make('p', note));
    target.hidden = false;
  }
  function validate(form) {
    const fields = [...form.querySelectorAll('[required]')];
    const invalid = fields.find(field => !field.value);
    fields.forEach(field => field.removeAttribute('aria-invalid'));
    const message = form.querySelector('.form-error');
    message.textContent = invalid ? t.required : '';
    if (invalid) { invalid.setAttribute('aria-invalid', 'true'); invalid.focus(); return false; }
    return true;
  }

  const filters = document.getElementById('directory-filters');
  if (filters) {
    const search = document.getElementById('search');
    const category = document.getElementById('category');
    const region = document.getElementById('region');
    const cards = [...document.querySelectorAll('[data-business]')];
    const apply = () => {
      const words = normalize(search.value).split(/\s+/).filter(Boolean);
      let count = 0;
      cards.forEach(card => {
        const visible = words.every(word => normalize(card.dataset.search).includes(word)) && (!category.value || card.dataset.category === category.value) && (!region.value || card.dataset.region === region.value);
        card.hidden = !visible;
        if (visible) count++;
      });
      document.getElementById('result-count').textContent = `${new Intl.NumberFormat(locale).format(count)} ${t.results}`;
      document.getElementById('empty-results').hidden = count !== 0;
    };
    filters.addEventListener('input', apply);
    filters.addEventListener('change', apply);
    filters.addEventListener('submit', event => { event.preventDefault(); apply(); });
    document.getElementById('clear-filters').addEventListener('click', () => { filters.reset(); apply(); search.focus(); });
  }

  const contact = document.getElementById('contact-form');
  let inquiryText = '';
  contact?.addEventListener('submit', event => {
    event.preventDefault();
    if (!validate(contact)) return;
    showResult(document.getElementById('contact-result'), t.contactSuccess, [
      [t.sector, t.sectors[contact.elements.sector.value]], [t.goal, t.goals[contact.elements.goal.value]],
    ], t.contactNext);
    inquiryText = `${t.inquirySummary}\n\n${t.sector}: ${t.sectors[contact.elements.sector.value]}\n${t.goal}: ${t.goals[contact.elements.goal.value]}\n\n${t.contactSuccess}\n${t.contactNext}`;
    document.getElementById('copy-summary').hidden = false;
    document.getElementById('inquiry-summary').value = inquiryText;
    document.getElementById('copy-status').textContent = '';
    document.getElementById('copy-fallback').hidden = true;
  });
  document.getElementById('copy-inquiry')?.addEventListener('click', async () => {
    if (!inquiryText) return;
    try {
      await navigator.clipboard.writeText(inquiryText);
      document.getElementById('copy-status').textContent = t.copiedInquiry;
    } catch {
      document.getElementById('copy-status').textContent = t.copyFallback;
      document.getElementById('copy-fallback').hidden = false;
      const summary = document.getElementById('inquiry-summary');
      summary.focus(); summary.select();
    }
  });

  // A changed selection invalidates its previous preview, rather than displaying
  // a stale request next to a newly selected service, vehicle, date or goal.
  document.querySelectorAll('.demo-form').forEach(form => form.addEventListener('input', event => {
    form.querySelector('.form-error').textContent = '';
    event.target.removeAttribute('aria-invalid');
    const result = form.parentElement.querySelector('.result');
    if (result) result.hidden = true;
    if (form === contact) {
      inquiryText = '';
      document.getElementById('copy-summary').hidden = true;
    }
  }));

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const localDate = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  document.querySelectorAll('[data-booking]').forEach(form => {
    form.elements.date.min = localDate(tomorrow);
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!validate(form)) return;
      const date = form.elements.date.value;
      if (date < localDate(tomorrow) || !form.elements.date.validity.valid) {
        form.querySelector('.form-error').textContent = t.pastDate;
        form.elements.date.setAttribute('aria-invalid', 'true'); form.elements.date.focus(); return;
      }
      const selected = business.items.find(item => item.id === form.elements.service.value);
      if (!selected) return;
      const formatted = new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(`${date}T12:00:00`));
      const slot = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(new Date(`${date}T${form.elements.time.value}:00`));
      const rows = [[t.customer, t.demoClient], [t.service, selected[en ? 'en' : 'pt']], [t.date, formatted], [t.time, slot]];
      if (selected.price) rows.push([t.total, money(selected.price)]);
      showResult(form.parentElement.querySelector('[data-booking-result]'), t.bookingSuccess, rows, t.simulationNotice);
    });
  });

  const message = document.getElementById('message-preview');
  message?.addEventListener('click', () => {
    const expanded = message.getAttribute('aria-expanded') !== 'true';
    message.setAttribute('aria-expanded', String(expanded));
    document.getElementById('message-output').hidden = !expanded;
  });

  if (business?.theme === 'pizza' && document.getElementById('cart-items')) {
    const cart = new Map();
    const cartTarget = document.getElementById('cart-items');
    const submit = document.getElementById('order-submit');
    const result = document.getElementById('order-result');
    const getItem = id => business.items.find(item => item.id === id);
    const total = () => [...cart].reduce((sum, [id, qty]) => sum + getItem(id).price * qty, 0);
    function drawCart() {
      cartTarget.replaceChildren();
      if (!cart.size) cartTarget.append(make('p', t.emptyCart));
      cart.forEach((quantity, id) => {
        const item = getItem(id), name = item[en ? 'en' : 'pt'];
        const row = make('div', undefined, 'cart-row');
        const label = make('div'); label.append(make('strong', name), make('small', `${quantity} × ${money(item.price)}`));
        const remove = make('button', '−'); remove.type = 'button'; remove.setAttribute('aria-label', `${t.remove} ${name}`);
        remove.addEventListener('click', () => {
          if (quantity === 1) cart.delete(id); else cart.set(id, quantity - 1);
          result.hidden = true; drawCart();
          const remaining = [...cartTarget.querySelectorAll('button')].find(button => button.getAttribute('aria-label') === `${t.remove} ${name}`);
          (remaining || cartTarget.querySelector('button') || [...document.querySelectorAll('[data-add]')].find(button => button.getClientRects().length))?.focus();
        });
        row.append(label, remove); cartTarget.append(row);
      });
      document.getElementById('cart-total').textContent = money(total());
      submit.disabled = !cart.size;
    }
    document.querySelectorAll('[data-add]').forEach(button => button.addEventListener('click', () => {
      const id = button.dataset.add;
      cart.set(id, (cart.get(id) || 0) + 1); result.hidden = true; drawCart();
    }));
    document.querySelectorAll('[data-menu-category]').forEach(button => button.addEventListener('click', () => {
      document.querySelectorAll('[data-menu-category]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      document.querySelectorAll('[data-menu-item]').forEach(item => { item.hidden = button.dataset.menuCategory !== '0' && item.dataset.itemCategory !== button.dataset.menuCategory; });
    }));
    submit.addEventListener('click', () => {
      if (!cart.size) return;
      const rows = [...cart].map(([id, qty]) => [`${qty} × ${getItem(id)[en ? 'en' : 'pt']}`, money(getItem(id).price * qty)]);
      rows.push([t.total, money(total())]);
      showResult(result, t.cartSuccess, rows, t.simulationNotice);
    });
  }

  const quote = document.getElementById('quote-form');
  quote?.addEventListener('submit', event => {
    event.preventDefault();
    if (!validate(quote)) return;
    showResult(document.getElementById('quote-result'), t.quoteSuccess, [
      [t.customer, t.demoClient], [t.vehicle, t.vehicles[quote.elements.vehicle.value]], [t.concern, t.concerns[quote.elements.concern.value]],
    ], t.quoteDisclaimer);
  });
  document.querySelectorAll('[data-prompt]').forEach(button => button.addEventListener('click', () => {
    const id = Number(button.dataset.prompt);
    const log = document.getElementById('chat-log');
    const customer = make('p', undefined, 'user'); customer.append(make('strong', t.you), document.createTextNode(t.receptionPrompts[id]));
    const response = make('p', undefined, 'bot'); response.append(make('strong', t.assistant), document.createTextNode(t.receptionReplies[id]));
    log.append(customer, response);
    // Bound the local transcript so repeated demonstrations do not grow indefinitely.
    while (log.children.length > 9) { log.children[1].remove(); log.children[1].remove(); }
    log.scrollTop = log.scrollHeight;
  }));
})();
