// sRGB values are stored as 8-bit channels in the exported tokens.
export const initial = ['#323080', '#8470F5', '#F2B7D8', '#FF6946', '#E5EC70'];
export const harmonies = ['Studio mix', 'Analogous', 'Complementary', 'Triadic', 'Monochrome'];

export function hex(input) {
  if (typeof input !== 'string') throw new Error('Enter a three- or six-digit hex color.');
  const digits = input.trim().replace(/^#/, '');
  if (!/^(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(digits)) throw new Error('Enter a three- or six-digit hex color.');
  return '#' + (digits.length === 3 ? [...digits].map(c => c + c).join('') : digits).toUpperCase();
}

function rgb(color) {
  return hex(color).slice(1).match(/../g).map(byte => parseInt(byte, 16));
}

function fromRGB(channels) {
  return '#' + channels.map(c => Math.round(c).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function fromHSL(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const a = s / 100 * Math.min(l / 100, 1 - l / 100);
  return fromRGB([0, 8, 4].map(n => {
    const k = (n + hue / 30) % 12;
    return 255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  }));
}

export function hsl(color) {
  const [r, g, b] = rgb(color).map(c => c / 255);
  const hi = Math.max(r, g, b), lo = Math.min(r, g, b), delta = hi - lo;
  const l = (hi + lo) / 2;
  if (!delta) return [0, 0, Math.round(l * 100)];
  const hue = hi === r ? (g - b) / delta : hi === g ? 2 + (b - r) / delta : 4 + (r - g) / delta;
  return [Math.round((hue * 60 + 360) % 360) % 360,
    Math.round(delta / (1 - Math.abs(2 * l - 1)) * 100), Math.round(l * 100)];
}

function luminance(color) {
  const lin = rgb(color).map(c => c / 255).map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export function contrast(first, second) {
  const a = luminance(first), b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function readable(background) {
  return contrast(background, '#000') >= contrast(background, '#fff') ? '#000000' : '#FFFFFF';
}

// Test the actual quantized export color before reporting a pass.
export function improve(text, surface) {
  if (contrast(text, surface) >= 4.5) return hex(text);
  const start = rgb(text);
  for (let i = 1; i <= 255; i++) {
    for (const end of [0, 255]) {
      const proposed = fromRGB(start.map(c => c + (end - c) * i / 255));
      if (contrast(proposed, surface) >= 4.5) return proposed;
    }
  }
  return readable(surface);
}

export function generate(colors, locks, mode, random = Math.random) {
  if (!harmonies.includes(mode)) throw new Error('Unknown harmony.');
  const offsets = {
    'Studio mix': [0, 18, 83, 135, 181],
    Analogous: [0, 24, 48, 72, 96],
    Complementary: [0, 0, 180, 180, 0],
    Triadic: [0, 120, 240, 120, 0],
    Monochrome: [0, 0, 0, 0, 0]
  }[mode];
  const anchor = colors.findIndex((c, i) => locks[i] && hsl(c)[1] > 0);
  const hue = anchor < 0 ? random() * 360 : hsl(colors[anchor])[0] - offsets[anchor];
  const lightSteps = mode === 'Monochrome' ? [17, 35, 53, 72, 89] : [22, 58, 85, 53, 74];
  return colors.map((color, i) => {
    if (locks[i]) return color;
    const saturation = [48, 74, 55, 80, 58][i] + random() * 18;
    return fromHSL(hue + offsets[i], saturation, lightSteps[i] + random() * 8 - 4);
  });
}

export function colorName(color) {
  const [hue, saturation, light] = hsl(color);
  if (light < 4) return 'Ink';
  if (light > 97) return 'Porcelain';
  if (saturation < 8) return light < 40 ? 'Graphite' : light < 70 ? 'Pewter' : 'Mist';
  const names = ['Red', 'Coral', 'Tangerine', 'Amber', 'Citron', 'Lime', 'Leaf', 'Jade',
    'Mint', 'Teal', 'Lagoon', 'Cyan', 'Sky', 'Azure', 'Blue', 'Indigo', 'Violet', 'Iris',
    'Orchid', 'Plum', 'Magenta', 'Rose', 'Berry', 'Crimson'];
  const tone = light < 34 ? 'Deep ' : light > 72 ? 'Soft ' : saturation > 82 ? 'Vivid ' : '';
  return tone + names[Math.floor(hue / 15)];
}

export function exportPalette(colors, format) {
  const tokens = Object.fromEntries(colors.map((color, i) => ['color-' + (i + 1), hex(color)]));
  if (format === 'json') return JSON.stringify(tokens, null, 2) + '\n';
  if (format !== 'css') throw new Error('Choose CSS or JSON.');
  return ':root {\n' + Object.entries(tokens).map(([key, value]) => '  --' + key + ': ' + value + ';').join('\n') + '\n}\n';
}
