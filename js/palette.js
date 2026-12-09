/* Generator palet: harmonie kolorów liczone w HSL, kliknięcie kopiuje hex. */
(() => {
  const { $, clamp, rand, hexToHsl, hslToHex, readableOn, bindColorPair, copy } = window.U;
  const root = $('#panel-palette');

  // dh = obrót odcienia (°), dl = zmiana jasności (punkty %), ds = zmiana nasycenia
  const HARMONIES = {
    analogous: { label: 'Analogiczna', steps: [[-40, 0], [-20, 0], [0, 0], [20, 0], [40, 0]] },
    complementary: { label: 'Komplementarna', steps: [[0, -16], [0, 0], [0, 16], [180, -8], [180, 10]] },
    triadic: { label: 'Triadyczna', steps: [[0, 0], [120, 0], [240, 0], [0, 20], [120, 20]] },
    split: { label: 'Split-komplementarna', steps: [[0, 0], [150, 0], [210, 0], [0, 20], [0, -18]] },
    tetradic: { label: 'Tetradyczna', steps: [[0, 0], [90, 0], [180, 0], [270, 0], [0, 20]] },
    mono: { label: 'Monochromatyczna', steps: [[0, -30], [0, -15], [0, 0], [0, 15], [0, 30]] },
  };

  const state = { base: '#5b5bf0', harmony: 'analogous', colors: [] };

  root.innerHTML = `
    <div class="tool">
      <div class="controls card">
        <div class="field">
          <span class="lbl">Kolor bazowy</span>
          <div class="row">
            <input type="color" data-picker aria-label="Kolor bazowy">
            <input type="text" data-text maxlength="7" spellcheck="false" aria-label="Hex koloru bazowego">
          </div>
        </div>
        <div class="field">
          <label for="p-harmony">Harmonia</label>
          <select id="p-harmony" data-harmony></select>
        </div>
        <div class="btns">
          <button type="button" class="btn" data-random>Losuj kolor bazowy</button>
        </div>
      </div>
      <div class="stage">
        <div class="swatches" data-swatches></div>
        <div class="codebox">
          <pre><code data-code></code></pre>
          <button type="button" class="btn" data-copy>Kopiuj</button>
        </div>
      </div>
    </div>`;

  const els = {
    picker: $('[data-picker]', root),
    text: $('[data-text]', root),
    harmony: $('[data-harmony]', root),
    random: $('[data-random]', root),
    swatches: $('[data-swatches]', root),
    code: $('[data-code]', root),
    copy: $('[data-copy]', root),
  };

  Object.entries(HARMONIES).forEach(([key, { label }]) => {
    els.harmony.add(new Option(label, key));
  });

  function compute() {
    const { h, s, l } = hexToHsl(state.base);
    // bardzo ciemne/jasne/szare bazy dostają bezpieczną jasność, żeby odcienie się nie zlewały
    const baseL = clamp(l, 22, 78);
    state.colors = HARMONIES[state.harmony].steps.map(([dh, dl]) =>
      hslToHex(h + dh, s, clamp(baseL + dl, 8, 94)));
  }

  function render() {
    compute();
    els.swatches.innerHTML = '';
    state.colors.forEach((hex) => {
      const { h, s, l } = hexToHsl(hex);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch';
      btn.style.background = hex;
      btn.style.color = readableOn(hex);
      btn.setAttribute('aria-label', `Kopiuj kolor ${hex}`);
      btn.innerHTML = `<strong>${hex}</strong><span>H${Math.round(h)} S${Math.round(s)} L${Math.round(l)}</span>`;
      btn.addEventListener('click', () => copy(hex, `Skopiowano ${hex}`));
      els.swatches.appendChild(btn);
    });
    els.code.textContent = `:root {\n${state.colors.map((c, i) => `  --color-${i + 1}: ${c};`).join('\n')}\n}`;
  }

  bindColorPair(els.picker, els.text, (hex) => { state.base = hex; render(); });
  els.harmony.addEventListener('change', () => { state.harmony = els.harmony.value; render(); });
  els.random.addEventListener('click', () => {
    state.base = hslToHex(rand(0, 360), rand(55, 85), rand(40, 60));
    els.picker.value = els.text.value = state.base;
    render();
  });
  els.copy.addEventListener('click', () => copy(els.code.textContent, 'Skopiowano zmienne CSS'));

  els.picker.value = els.text.value = state.base;
  els.harmony.value = state.harmony;
  render();
})();
