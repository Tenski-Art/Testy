/* Generator box-shadow: wiele warstw, inset, presety, regulowane tło i kolor pudełka. */
(() => {
  const { $, $$, hexToRgb, bindColorPair, copy } = window.U;
  const root = $('#panel-shadow');

  const MAX_LAYERS = 4;
  const DEFAULT_LAYER = { x: 0, y: 8, blur: 24, spread: 0, color: '#000000', alpha: 0.2, inset: false };

  const PRESETS = [
    { name: 'Miękki', bg: '#f1f1f6', box: '#ffffff', layers: [{ x: 0, y: 10, blur: 30, spread: -5, color: '#000000', alpha: 0.25 }] },
    {
      name: 'Warstwowy', bg: '#f1f1f6', box: '#ffffff',
      layers: [
        { x: 0, y: 1, blur: 2, spread: 0, color: '#000000', alpha: 0.07 },
        { x: 0, y: 4, blur: 8, spread: 0, color: '#000000', alpha: 0.07 },
        { x: 0, y: 16, blur: 32, spread: 0, color: '#000000', alpha: 0.1 },
      ],
    },
    { name: 'Twardy', bg: '#ffd84d', box: '#ffffff', layers: [{ x: 8, y: 8, blur: 0, spread: 0, color: '#000000', alpha: 1 }] },
    {
      name: 'Neumorfizm', bg: '#e0e5ec', box: '#e0e5ec',
      layers: [
        { x: 9, y: 9, blur: 16, spread: 0, color: '#a3b1c6', alpha: 0.6 },
        { x: -9, y: -9, blur: 16, spread: 0, color: '#ffffff', alpha: 0.55 },
      ],
    },
    { name: 'Poświata', bg: '#0f0f14', box: '#1b1b26', layers: [{ x: 0, y: 0, blur: 40, spread: 4, color: '#6366f1', alpha: 0.6 }] },
    { name: 'Wciśnięty', bg: '#f1f1f6', box: '#f1f1f6', layers: [{ x: 0, y: 3, blur: 10, spread: 0, color: '#000000', alpha: 0.3, inset: true }] },
  ];

  const state = { bg: '#f1f1f6', box: '#ffffff', radius: 24, layers: [{ ...DEFAULT_LAYER }] };

  const SLIDERS = [
    ['x', 'Przesunięcie X', -60, 60, 1, 'px'],
    ['y', 'Przesunięcie Y', -60, 60, 1, 'px'],
    ['blur', 'Rozmycie', 0, 100, 1, 'px'],
    ['spread', 'Rozpiętość', -40, 40, 1, 'px'],
    ['alpha', 'Krycie', 0, 1, 0.01, ''],
  ];

  root.innerHTML = `
    <div class="tool">
      <div class="controls card">
        <div class="field">
          <span class="lbl">Warstwy cienia</span>
          <div class="field" data-layers></div>
          <div class="btns"><button type="button" class="btn ghost" data-add>+ Dodaj warstwę</button></div>
        </div>
        <div class="field">
          <span class="lbl">Gotowe</span>
          <div class="chips" data-presets></div>
        </div>
      </div>
      <div class="stage">
        <div class="shadow-stage" data-stage>
          <div class="shadow-box" data-box></div>
        </div>
        <div class="card stage-opts">
          <label>Tło <input type="color" data-bg aria-label="Kolor tła"></label>
          <label>Pudełko <input type="color" data-boxcolor aria-label="Kolor pudełka"></label>
          <label>Zaokrąglenie
            <input type="range" min="0" max="90" data-radius style="width:120px">
            <output data-radius-out></output>
          </label>
        </div>
        <div class="codebox">
          <pre><code data-code></code></pre>
          <button type="button" class="btn" data-copy>Kopiuj</button>
        </div>
      </div>
    </div>`;

  const els = {
    layers: $('[data-layers]', root),
    add: $('[data-add]', root),
    presets: $('[data-presets]', root),
    stage: $('[data-stage]', root),
    box: $('[data-box]', root),
    bg: $('[data-bg]', root),
    boxColor: $('[data-boxcolor]', root),
    radius: $('[data-radius]', root),
    radiusOut: $('[data-radius-out]', root),
    code: $('[data-code]', root),
    copy: $('[data-copy]', root),
  };

  const layerCss = (l) => {
    const { r, g, b } = hexToRgb(l.color);
    const a = Number(l.alpha.toFixed(2));
    return `${l.inset ? 'inset ' : ''}${l.x}px ${l.y}px ${l.blur}px ${l.spread}px rgba(${r}, ${g}, ${b}, ${a})`;
  };

  function update() {
    const shadows = state.layers.map(layerCss);
    els.box.style.boxShadow = shadows.join(', ');
    els.box.style.background = state.box;
    els.box.style.borderRadius = `${state.radius}px`;
    els.stage.style.background = state.bg;
    els.radiusOut.textContent = `${state.radius}px`;
    els.code.textContent = shadows.length > 1
      ? `box-shadow:\n  ${shadows.join(',\n  ')};`
      : `box-shadow: ${shadows[0]};`;
    els.add.disabled = state.layers.length >= MAX_LAYERS;
    $$('.icon', els.layers).forEach((b) => { b.disabled = state.layers.length <= 1; });
  }

  function renderLayers() {
    els.layers.innerHTML = '';
    state.layers.forEach((layer, i) => {
      const card = document.createElement('div');
      card.className = 'layer';
      card.innerHTML = `
        <div class="layer-head">
          <strong>Warstwa ${i + 1}</strong>
          <label><input type="checkbox" data-inset> inset</label>
          <input type="color" data-color aria-label="Kolor cienia, warstwa ${i + 1}">
          <button type="button" class="icon" aria-label="Usuń warstwę ${i + 1}">×</button>
        </div>
        ${SLIDERS.map(([key, label, min, max, step]) => `
          <div class="mini">
            <span>${label}</span>
            <input type="range" data-key="${key}" min="${min}" max="${max}" step="${step}" aria-label="${label}, warstwa ${i + 1}">
            <output></output>
          </div>`).join('')}`;

      const inset = $('[data-inset]', card);
      inset.checked = !!layer.inset;
      inset.addEventListener('change', () => { layer.inset = inset.checked; update(); });

      const color = $('[data-color]', card);
      color.value = layer.color;
      color.addEventListener('input', () => { layer.color = color.value; update(); });

      $$('[data-key]', card).forEach((range) => {
        const key = range.dataset.key;
        const out = range.parentElement.querySelector('output');
        const unit = SLIDERS.find((s) => s[0] === key)[5];
        const show = () => { out.textContent = key === 'alpha' ? layer[key].toFixed(2) : `${layer[key]}${unit}`; };
        range.value = layer[key];
        show();
        range.addEventListener('input', () => { layer[key] = Number(range.value); show(); update(); });
      });

      $('.icon', card).addEventListener('click', () => {
        if (state.layers.length <= 1) return;
        state.layers.splice(i, 1);
        renderLayers();
        update();
      });
      els.layers.appendChild(card);
    });
  }

  function syncStageInputs() {
    els.bg.value = state.bg;
    els.boxColor.value = state.box;
    els.radius.value = state.radius;
  }

  els.add.addEventListener('click', () => {
    if (state.layers.length >= MAX_LAYERS) return;
    state.layers.push({ ...DEFAULT_LAYER, y: 4 + state.layers.length * 6, blur: 12 + state.layers.length * 10, alpha: 0.12 });
    renderLayers();
    update();
  });
  els.bg.addEventListener('input', () => { state.bg = els.bg.value; update(); });
  els.boxColor.addEventListener('input', () => { state.box = els.boxColor.value; update(); });
  els.radius.addEventListener('input', () => { state.radius = Number(els.radius.value); update(); });
  els.copy.addEventListener('click', () => copy(els.code.textContent, 'Skopiowano CSS'));

  PRESETS.forEach((preset) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.textContent = preset.name;
    chip.addEventListener('click', () => {
      state.bg = preset.bg;
      state.box = preset.box;
      state.layers = preset.layers.map((l) => ({ ...DEFAULT_LAYER, ...l }));
      syncStageInputs();
      renderLayers();
      update();
    });
    els.presets.appendChild(chip);
  });

  syncStageInputs();
  renderLayers();
  update();
})();
