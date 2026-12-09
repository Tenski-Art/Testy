/* Generator gradientów CSS: linear / radial / conic, do 6 punktów koloru. */
(() => {
  const { $, $$, clamp, rand, hslToHex, normHex, copy } = window.U;
  const root = $('#panel-gradient');

  const MAX_STOPS = 6;
  const MIN_STOPS = 2;

  const PRESETS = [
    { name: 'Zmierzch', angle: 135, stops: [['#ff7e5f', 0], ['#feb47b', 100]] },
    { name: 'Ocean', angle: 160, stops: [['#2193b0', 0], ['#6dd5ed', 100]] },
    { name: 'Neon', angle: 90, stops: [['#7f00ff', 0], ['#e100ff', 100]] },
    { name: 'Mięta', angle: 120, stops: [['#11998e', 0], ['#38ef7d', 100]] },
    { name: 'Zorza', angle: 180, stops: [['#0f2027', 0], ['#2c5364', 50], ['#6dd5ed', 100]] },
    { name: 'Brzoskwinia', angle: 45, stops: [['#fbc2eb', 0], ['#a6c1ee', 100]] },
  ];

  const state = {
    type: 'linear',
    angle: 135,
    stops: [{ c: '#6366f1', p: 0 }, { c: '#ec4899', p: 100 }],
  };

  root.innerHTML = `
    <div class="tool">
      <div class="controls card">
        <div class="field">
          <span class="lbl">Typ</span>
          <div class="seg" role="radiogroup" aria-label="Typ gradientu">
            <button type="button" role="radio" data-type="linear">Liniowy</button>
            <button type="button" role="radio" data-type="radial">Radialny</button>
            <button type="button" role="radio" data-type="conic">Stożkowy</button>
          </div>
        </div>
        <div class="field" data-angle>
          <label for="g-angle">Kąt <output id="g-angle-out"></output></label>
          <input id="g-angle" type="range" min="0" max="360" step="1">
        </div>
        <div class="field">
          <span class="lbl">Punkty koloru</span>
          <div class="stops" data-stops></div>
          <div class="btns"><button type="button" class="btn ghost" data-add>+ Dodaj punkt</button></div>
        </div>
        <div class="field">
          <span class="lbl">Gotowe</span>
          <div class="chips" data-presets></div>
        </div>
        <div class="btns"><button type="button" class="btn" data-random>Losuj gradient</button></div>
      </div>
      <div class="stage">
        <div class="preview" data-preview aria-label="Podgląd gradientu" role="img"></div>
        <div class="codebox">
          <pre><code data-code></code></pre>
          <button type="button" class="btn" data-copy>Kopiuj</button>
        </div>
      </div>
    </div>`;

  const els = {
    seg: $$('[data-type]', root),
    angleField: $('[data-angle]', root),
    angle: $('#g-angle', root),
    angleOut: $('#g-angle-out', root),
    stops: $('[data-stops]', root),
    add: $('[data-add]', root),
    presets: $('[data-presets]', root),
    random: $('[data-random]', root),
    preview: $('[data-preview]', root),
    code: $('[data-code]', root),
    copy: $('[data-copy]', root),
  };

  function gradientValue() {
    const list = [...state.stops]
      .sort((a, b) => a.p - b.p)
      .map((s) => `${s.c} ${s.p}%`)
      .join(', ');
    switch (state.type) {
      case 'radial': return `radial-gradient(circle at center, ${list})`;
      case 'conic': return `conic-gradient(from ${state.angle}deg at 50% 50%, ${list})`;
      default: return `linear-gradient(${state.angle}deg, ${list})`;
    }
  }

  function update() {
    const value = gradientValue();
    els.preview.style.background = value;
    els.code.textContent = `background: ${value};`;
    els.angleOut.textContent = `${state.angle}°`;
    els.angleField.hidden = state.type === 'radial';
    els.seg.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.type === state.type)));
    els.add.disabled = state.stops.length >= MAX_STOPS;
    $$('.icon', els.stops).forEach((b) => { b.disabled = state.stops.length <= MIN_STOPS; });
  }

  function renderStops() {
    els.stops.innerHTML = '';
    state.stops.forEach((stop, i) => {
      const row = document.createElement('div');
      row.className = 'stop';
      row.innerHTML = `
        <input type="color" aria-label="Kolor punktu ${i + 1}">
        <input type="range" min="0" max="100" aria-label="Pozycja punktu ${i + 1}">
        <output></output>
        <button type="button" class="icon" aria-label="Usuń punkt ${i + 1}">×</button>`;
      const [color, pos] = $$('input', row);
      const out = $('output', row);
      color.value = stop.c;
      pos.value = stop.p;
      out.textContent = `${stop.p}%`;
      color.addEventListener('input', () => { stop.c = color.value; update(); });
      pos.addEventListener('input', () => {
        stop.p = Number(pos.value);
        out.textContent = `${stop.p}%`;
        update();
      });
      $('.icon', row).addEventListener('click', () => {
        if (state.stops.length <= MIN_STOPS) return;
        state.stops.splice(i, 1);
        renderStops();
        update();
      });
      els.stops.appendChild(row);
    });
  }

  function applyPreset(preset) {
    state.angle = preset.angle;
    state.stops = preset.stops.map(([c, p]) => ({ c, p }));
    els.angle.value = state.angle;
    renderStops();
    update();
  }

  // --- zdarzenia ---
  els.seg.forEach((b) => b.addEventListener('click', () => { state.type = b.dataset.type; update(); }));
  els.angle.addEventListener('input', () => { state.angle = Number(els.angle.value); update(); });
  els.add.addEventListener('click', () => {
    if (state.stops.length >= MAX_STOPS) return;
    const sorted = [...state.stops].sort((a, b) => a.p - b.p);
    // nowy punkt ląduje w środku największej luki
    let best = { gap: -1, at: 50, color: sorted[sorted.length - 1].c };
    for (let i = 0; i < sorted.length - 1; i++) {
      const gap = sorted[i + 1].p - sorted[i].p;
      if (gap > best.gap) best = { gap, at: Math.round(sorted[i].p + gap / 2), color: sorted[i + 1].c };
    }
    state.stops.push({ c: normHex(best.color), p: clamp(best.at, 0, 100) });
    renderStops();
    update();
  });
  els.random.addEventListener('click', () => {
    const h = rand(0, 360);
    const h2 = (h + rand(40, 150)) % 360;
    state.angle = Math.round(rand(0, 360));
    state.stops = [
      { c: hslToHex(h, 78, 56), p: 0 },
      { c: hslToHex(h2, 78, 56), p: 100 },
    ];
    els.angle.value = state.angle;
    renderStops();
    update();
  });
  els.copy.addEventListener('click', () => copy(els.code.textContent, 'Skopiowano CSS'));

  PRESETS.forEach((preset) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.textContent = preset.name;
    chip.addEventListener('click', () => applyPreset(preset));
    els.presets.appendChild(chip);
  });

  els.angle.value = state.angle;
  renderStops();
  update();
})();
