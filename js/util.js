/* Wspólne funkcje: DOM, konwersje kolorów, kontrast WCAG, schowek, toast. */
window.U = (() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const rand = (min, max) => Math.random() * (max - min) + min;

  /** Zwraca '#rrggbb' (małe litery) albo null, gdy wejście nie jest poprawnym hexem. */
  function normHex(value) {
    if (typeof value !== 'string') return null;
    let h = value.trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(h)) h = [...h].map((c) => c + c).join('');
    return /^[0-9a-f]{6}$/i.test(h) ? '#' + h.toLowerCase() : null;
  }

  function hexToRgb(hex) {
    const n = parseInt(normHex(hex).slice(1), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgbToHex({ r, g, b }) {
    return '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  }

  function rgbToHsl({ r, g, b }) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;
    if (d) {
      s = d / (1 - Math.abs(2 * l - 1));
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    return { h, s: s * 100, l: l * 100 };
  }

  function hslToRgb({ h, s, l }) {
    h = ((h % 360) + 360) % 360;
    s = clamp(s, 0, 100) / 100;
    l = clamp(l, 0, 100) / 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let rgb;
    if (h < 60) rgb = [c, x, 0];
    else if (h < 120) rgb = [x, c, 0];
    else if (h < 180) rgb = [0, c, x];
    else if (h < 240) rgb = [0, x, c];
    else if (h < 300) rgb = [x, 0, c];
    else rgb = [c, 0, x];
    return { r: (rgb[0] + m) * 255, g: (rgb[1] + m) * 255, b: (rgb[2] + m) * 255 };
  }

  const hexToHsl = (hex) => rgbToHsl(hexToRgb(hex));
  const hslToHex = (h, s, l) => rgbToHex(hslToRgb({ h, s, l }));

  /** Luminancja względna wg WCAG 2.x. */
  function luminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }

  function contrast(a, b) {
    const la = luminance(a);
    const lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }

  /** Czarny lub biały – ten, który lepiej czytelny na danym tle. */
  function readableOn(bg) {
    return contrast('#000000', bg) >= contrast('#ffffff', bg) ? '#000000' : '#ffffff';
  }

  let toastTimer;
  function toast(message) {
    const el = $('#toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 1600);
  }

  async function copy(text, okMessage = 'Skopiowano do schowka') {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      ta.remove();
    }
    toast(ok ? okMessage : 'Nie udało się skopiować');
    return ok;
  }

  /** Para: <input type=color> + pole tekstowe z hexem, zsynchronizowane. */
  function bindColorPair(picker, text, onChange) {
    picker.addEventListener('input', () => {
      text.value = picker.value;
      text.removeAttribute('aria-invalid');
      onChange(picker.value);
    });
    text.addEventListener('input', () => {
      const hex = normHex(text.value);
      if (!hex) { text.setAttribute('aria-invalid', 'true'); return; }
      text.removeAttribute('aria-invalid');
      picker.value = hex;
      onChange(hex);
    });
    text.addEventListener('blur', () => {
      text.value = picker.value;
      text.removeAttribute('aria-invalid');
    });
  }

  return {
    $, $$, clamp, rand,
    normHex, hexToRgb, rgbToHex, rgbToHsl, hslToRgb, hexToHsl, hslToHex,
    luminance, contrast, readableOn,
    toast, copy, bindColorPair,
  };
})();
