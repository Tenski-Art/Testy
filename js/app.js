/* Zakładki: wybór narzędzia, adres #hash i obsługa strzałek na klawiaturze. */
(() => {
  const { $$ } = window.U;
  const tabs = $$('.tab');
  const panels = $$('.panel');
  const names = tabs.map((t) => t.dataset.tab);

  function show(name, { focus = false, updateHash = true } = {}) {
    if (!names.includes(name)) name = names[0];
    tabs.forEach((tab) => {
      const active = tab.dataset.tab === name;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && focus) tab.focus();
    });
    panels.forEach((p) => { p.hidden = p.id !== `panel-${name}`; });
    if (updateHash && location.hash !== `#${name}`) {
      // w piaskownicy (np. podgląd artefaktu) zapis adresu może być zabroniony: to tylko wygoda
      try { history.replaceState(null, '', `#${name}`); } catch (_) { /* pomijamy */ }
    }
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => show(tab.dataset.tab));
    tab.addEventListener('keydown', (e) => {
      const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (move) {
        e.preventDefault();
        show(names[(i + move + names.length) % names.length], { focus: true });
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        show(names[e.key === 'Home' ? 0 : names.length - 1], { focus: true });
      }
    });
  });

  window.addEventListener('hashchange', () => show(location.hash.slice(1), { updateHash: false }));
  show(location.hash.slice(1), { updateHash: false });
})();
