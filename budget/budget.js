(() => {
  'use strict';

  const root = document.querySelector('#budget');
  if (!root) return;

  const $ = selector => root.querySelector(selector);
  const all = selector => Array.from(root.querySelectorAll(selector));
  const fmt = cents => (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });

  const names = ['Kean', 'Trinh'];
  // Field order must match the sample rows and totals().
  const groups = [
    ['Income', ['Take-home pay', 'Other income']],
    ['Expenses', ['Housing', 'Groceries', 'Transport', 'Utilities', 'Other spending']],
    ['Savings', ['Savings goal']]
  ];
  const samples = [
    [3800, 200, 1200, 430, 180, 140, 360, 750],
    [3300, 100, 1200, 380, 120, 140, 240, 600]
  ];

  // Match the end of the path so the page also works below a site subfolder.
  const route = location.pathname.match(/\/(?:(kean|trinh)\/)?budget(?:\/[^/]*)?$/i);
  let view = route && route[1] ? (route[1].toLowerCase() === 'kean' ? 1 : 2) : 0;


  // All amounts are integer cents.
  function totals(rows) {
    let income = 0, expenses = 0, savings = 0;
    for (const [pay, other, ...out] of rows) {
      income += pay + other;
      savings += out.pop();
      expenses += out.reduce((sum, amount) => sum + amount, 0);
    }
    return { income, expenses, savings, left: income - expenses - savings };
  }

  names.forEach((name, person) => {
    let field = 0;
    const card = document.createElement('section');
    const headingId = 'person-' + name.toLowerCase();
    card.className = 'person';
    card.setAttribute('aria-labelledby', headingId);
    card.innerHTML =
      '<div class="person-head"><h2 id="' + headingId + '">' + name + '</h2><span class="person-left"></span></div>' +
      '<div class="groups">' + groups.map(([title, fields]) =>
        '<div class="group"><div class="group-head"><h3>' + title + '</h3><span>USD per month</span></div>' +
        fields.map(label =>
          '<label class="entry"><span>' + label + '</span><span class="money"><span aria-hidden="true">$</span>' +
          '<input type="number" min="0" max="99999999" step="0.01" inputmode="decimal" autocomplete="off" value="' +
          samples[person][field++] + '"></span></label>'
        ).join('') + '</div>'
      ).join('') + '</div>';
    $('#people').append(card);
  });

  function render() {
    all('#views button').forEach((button, i) => button.setAttribute('aria-pressed', String(i === view)));
    $('#people').classList.toggle('is-single', view !== 0);

    const rows = [];
    all('.person').forEach((card, i) => {
      card.hidden = view !== 0 && view !== i + 1;
      const inputs = Array.from(card.querySelectorAll('input'));
      const row = inputs.map(input => Math.round(Number(input.value) * 100));
      inputs.forEach(input => input.setAttribute('aria-invalid', String(!input.validity.valid)));
      const valid = inputs.every(input => input.validity.valid);
      card.querySelector('.person-left').textContent = valid ? fmt(totals([row]).left) + ' left' : 'Check amounts';
      if (!card.hidden) rows.push(valid ? row : null);
    });

    const ok = rows.every(Boolean);
    const { income, expenses, savings, left } = totals(ok ? rows : []);
    const show = amount => ok ? fmt(amount) : '—';
    $('#total-left').textContent = show(left);
    $('#total-income').textContent = show(income);
    $('#total-expenses').textContent = show(expenses);
    $('#legend-expenses').textContent = show(expenses);
    $('#legend-savings').textContent = show(savings);

    // When over budget, the bar scales to total outflow instead of income.
    const scale = Math.max(1, income, expenses + savings);
    $('#bar-expenses').style.width = 100 * expenses / scale + '%';
    $('#bar-savings').style.width = 100 * savings / scale + '%';

    $('#open-swatch').hidden = !ok || left < 0 || !income;
    $('#hint').textContent = !ok ? 'Use nonnegative amounts with up to two decimal places.'
      : left < 0 ? fmt(-left) + ' over budget'
      : income ? Math.round(100 * left / income) + '% unallocated'
      : 'Enter income to start';
  }

  const paths = ['/budget/', '/kean/budget/', '/trinh/budget/'];
  function switchView(i, push = true) {
    view = i;
    $('#private-link').href = 'https://glimmer.keantrinh.me' + paths[i];
    if (route && location.protocol !== 'file:' && push && location.pathname !== paths[i]) {
      history.pushState(null, '', paths[i]);
    }
    document.title = (i ? names[i - 1] : 'Combined') + ' budget · Kean & Trinh';
    render();
  }
  window.addEventListener('popstate', () => switchView(Math.max(0, paths.indexOf(location.pathname)), false));
  all('#views button').forEach((button, i) => button.addEventListener('click', () => {
    switchView(i);
  }));
  $('#people').addEventListener('input', render);
  $('#clear').addEventListener('click', () => {
    if (confirm('Clear amounts in this view?')) {
      all('.person:not([hidden]) input').forEach(input => { input.value = ''; });
      render();
    }
  });

  switchView(view, false);
})();
