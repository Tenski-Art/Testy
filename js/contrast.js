/* Checker kontrastu WCAG 2.x z automatyczną poprawką koloru tekstu. */
(() => {
  const { $, contrast, hexToHsl, hslToHex, bindColorPair, copy } = window.U;
  const root = $('#panel-contrast');

  const state = { fg: '#767688', bg: '#ffffff' };

  const CHECKS = [
    ['Tekst normalny, AA', 4.5],
    ['Tekst normalny, AAA', 7],
    ['Tekst duży, AA', 3],
    ['Tekst duży, AAA', 4.5],
    ['Elementy UI i ikony', 3],
  ];

  root.innerHTML = `
    <div class="tool">
      <div class="controls card">
        <div class="field">
          <span class="lbl">Kolor tekstu</span>
          <div class="row">
            <input type="color" data-fg-picker aria-label="Kolor tekstu">
            <input type="text" data-fg-text maxlength="7" spellcheck="false" aria-label="Hex koloru tekstu">
          </div>
        </div>
        <div class="field">
          <span class="lbl">Kolor tła</span>
          <div class="row">
            <input type="color" data-bg-picker aria-label="Kolor tła">
            <input type="text" data-bg-text maxlength="7" spellcheck="false" aria-label="Hex koloru tła">
          </div>
        </div>
        <div class="btns">
          <button type="button" class="btn ghost" data-swap>Zamień kolory</button>
          <button type="button" class="btn" data-fix>Popraw tekst do AA</button>
        </div>
        <p data-hint style="margin:0;color:var(--muted);font-size:13px"></p>
      </div>
      <div class="stage">
        <div class="card">
          <div class="ratio"><span data-ratio>0</span><small>:1</small></div>
        </div>
        <div class="badges" data-badges></div>
        <div class="contrast-preview" data-preview>
          <h2>Czytelność ma znaczenie</h2>
          <p>Ten akapit pokazuje, jak wygląda zwykły tekst w wybranej parze kolorów.</p>
          <small>Mały tekst pomocniczy, np. przypis albo podpis pod zdjęciem.</small>
        </div>
        <div class="codebox">
          <pre><code data-code></code></pre>
          <button type="button" class="btn" data-copy>Kopiuj</button>
        </div>
      </div>
    </div>`;

  const els = {
    fgPicker: $('[data-fg-picker]', root),
    fgText: $('[data-fg-text]', root),
    bgPicker: $('[data-bg-picker]', root),
    bgText: $('[data-bg-text]', root),
    swap: $('[data-swap]', root),
    fix: $('[data-fix]', root),
    hint: $('[data-hint]', root),
    ratio: $('[data-ratio]', root),
    badges: $('[data-badges]', root),
    preview: $('[data-preview]', root),
    code: $('[data-code]', root),
    copy: $('[data-copy]', root),
  };

  CHECKS.forEach(([label]) => {
    const badge = document.createElement('div');
    badge.className = 'badge';
    badge.innerHTML = `<span>${label}</span><b></b>`;
    els.badges.appendChild(badge);
  });

  /** Zaokrągla do 2 miejsc, ale 4.496 nie może wyglądać jak zaliczone 4.50 – wtedy obcina. */
  function displayRatio(ratio) {
    let shown = Math.round(ratio * 100) / 100;
    if ([3, 4.5, 7].some((t) => ratio < t && shown >= t)) shown = Math.floor(ratio * 100) / 100;
    return shown.toFixed(2);
  }

  function update() {
    const ratio = contrast(state.fg, state.bg);
    els.ratio.textContent = displayRatio(ratio);
    [...els.badges.children].forEach((badge, i) => {
      const pass = ratio >= CHECKS[i][1];
      badge.classList.toggle('pass', pass);
      badge.classList.toggle('fail', !pass);
      badge.lastElementChild.textContent = pass ? 'Zalicza' : 'Nie zalicza';
    });
    els.preview.style.background = state.bg;
    els.preview.style.color = state.fg;
    els.code.textContent = `color: ${state.fg};\nbackground-color: ${state.bg};`;
    els.hint.textContent = ratio >= 4.5 ? '' : 'Kontrast poniżej 4.5:1, więc zwykły tekst nie spełnia AA.';
  }

  function setColors(fg, bg) {
    state.fg = fg;
    state.bg = bg;
    els.fgPicker.value = els.fgText.value = fg;
    els.bgPicker.value = els.bgText.value = bg;
    update();
  }

  /** Zmienia tylko jasność tekstu (odcień i nasycenie zostają), szukając najmniejszej zmiany do celu. */
  function fixedForeground(target) {
    const { h, s, l } = hexToHsl(state.fg);
    let best = null;
    for (const dir of [1, -1]) {
      for (let step = 0; step <= 200; step++) {
        const nl = l + dir * step * 0.5;
        if (nl < 0 || nl > 100) break;
        const candidate = hslToHex(h, s, nl);
        if (contrast(candidate, state.bg) >= target) {
          if (!best || step < best.step) best = { step, hex: candidate };
          break;
        }
      }
    }
    return best && best.hex;
  }

  bindColorPair(els.fgPicker, els.fgText, (hex) => { state.fg = hex; update(); });
  bindColorPair(els.bgPicker, els.bgText, (hex) => { state.bg = hex; update(); });
  els.swap.addEventListener('click', () => setColors(state.bg, state.fg));
  els.fix.addEventListener('click', () => {
    if (contrast(state.fg, state.bg) >= 4.5) { window.U.toast('Kontrast już spełnia AA'); return; }
    const hex = fixedForeground(4.5);
    if (hex) setColors(hex, state.bg);
    else window.U.toast('Nie da się poprawić samym tekstem');
  });
  els.copy.addEventListener('click', () => copy(els.code.textContent, 'Skopiowano CSS'));

  setColors(state.fg, state.bg);
})();
