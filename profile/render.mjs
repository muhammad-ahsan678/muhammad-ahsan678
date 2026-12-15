import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import * as simpleIcons from 'simple-icons';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(await readFile(resolve(root, 'profile/config.json'), 'utf8'));
const dataPath = resolve(root, 'profile/data/github.json');
const fontUrl = 'https://raw.githubusercontent.com/google/fonts/main/ofl/jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf';
const themes = {
  light: {
    bg: '#FBF3EC',
    border: '#EAD3CC',
    text: '#1E0B0C',
    secondary: '#7A5E5A',
    empty: '#F1E2DD',
    shades: ['#F7C6BF', '#F08A80', '#E96560', '#E1141A', '#C31219', '#9A0B10', '#72070B']
  },
  dark: {
    bg: '#140A0B',
    border: '#2E1A1C',
    text: '#FBF3EC',
    secondary: '#A98F8B',
    empty: '#24100F',
    shades: ['#5A0D12', '#761017', '#9A1218', '#C5161D', '#E1141A', '#F43D45', '#FF5A5E']
  }
};

const iconNames = {
  C: 'siC',
  'C++': 'siCplusplus',
  Python: 'siPython',
  SQL: 'siSqlite',
  Linux: 'siLinux',
  'VS Code': 'siVisualstudiocode',
  Antigravity: 'siGoogle',
  Claude: 'siAnthropic',
  Codex: 'siOpenai',
  'GitHub Copilot': 'siGithubcopilot',
  'Next.js': 'siNextdotjs',
  NestJS: 'siNestjs',
  HTML: 'siHtml5',
  CSS: 'siCss3',
  instagram: 'siInstagram',
  github: 'siGithub',
  linkedin: 'siLinkedin'
};

const pixelGlyphs = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  _: ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000']
};

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function text(x, y, value, size, color, weight = 400, anchor = 'start', extra = '') {
  return `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" ${extra}>${escapeXml(value)}</text>`;
}

function tile(x, y, size, color, index, className = 'ripple', radius = 3) {
  return `<rect class="${className}" x="${x}" y="${y}" width="${size}" height="${size}" rx="${radius}" fill="${color}" style="animation-delay:${index * 2}ms"/>`;
}

function baseCard(width, height, theme, body, defs = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<defs>
  <linearGradient id="sweep-gradient"><stop offset="0" stop-color="${theme.shades[0]}" stop-opacity="0"/><stop offset=".5" stop-color="${theme.shades.at(-1)}" stop-opacity=".45"/><stop offset="1" stop-color="${theme.shades[0]}" stop-opacity="0"/></linearGradient>
${defs ? `  ${defs}\n` : ''}
</defs>
<style>
@font-face{font-family:JetBrainsMono;src:url(data:font/woff2;base64,@@FONT@@) format('woff2');font-weight:100 800}
text{font-family:JetBrainsMono,monospace}
.ripple{transform-box:fill-box;transform-origin:center;animation:square-cycle 12s steps(1,end) infinite}
.flip{transform-box:fill-box;transform-origin:center;animation:flip-cycle 12s steps(1,end) infinite}
.name-pixel{animation:name-cycle 12s steps(1,end) infinite}
.sweep{opacity:0;animation:sweep-cycle 12s ease-in-out infinite}
@keyframes square-cycle{0%,62%{opacity:1;transform:scale(1)}63%{opacity:0;transform:scale(.25)}76%{opacity:0;transform:scale(.25)}100%{opacity:1;transform:scale(1)}}
@keyframes flip-cycle{0%,62%{transform:rotateX(0)}64%{transform:rotateX(90deg)}76%{transform:rotateX(90deg)}100%{transform:rotateX(0)}}
@keyframes name-cycle{0%,61%{opacity:1}62%{opacity:0}76%{opacity:0}100%{opacity:1}}
@keyframes sweep-cycle{0%,65%{opacity:0;transform:translateX(-680px)}70%{opacity:.55}90%{opacity:.35;transform:translateX(760px)}96%,100%{opacity:0;transform:translateX(760px)}}
@media(prefers-reduced-motion:reduce){.ripple,.flip,.name-pixel{animation:none!important;opacity:1!important;transform:none!important}.sweep{animation:none!important;opacity:0!important;transform:none!important}}
</style>
<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="18" fill="${theme.bg}" stroke="${theme.border}" stroke-width="2"/>
${body}
</svg>`;
}

async function writeCard(themeName, fileName, width, height, body, glyphs = '') {
  const theme = themes[themeName];
  const visibleText = [...body.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)]
    .map(([, value]) => value
      .replaceAll('&amp;', '&')
      .replaceAll('&lt;', '<')
      .replaceAll('&gt;', '>')
      .replaceAll('&quot;', '"')
      .replaceAll('&apos;', "'"))
    .join('');
  const subset = await subsetFont(fontBuffer, [...new Set(`${visibleText}${glyphs}`)].join(''), {
    targetFormat: 'woff2'
  });
  const svg = baseCard(width, height, theme, body).replace('@@FONT@@', subset.toString('base64'));
  const output = resolve(root, 'profile/cards', themeName, `${fileName}.svg`);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, svg);
}

async function getBytes(url, label) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`Could not load ${label} (${response.status}): ${url}`);
  return Buffer.from(await response.arrayBuffer());
}

function faceGrid(raw, info, theme) {
  const { width, height, channels } = info;
  const colorAt = (x, y) => {
    const offset = (y * width + x) * channels;
    return [raw[offset], raw[offset + 1], raw[offset + 2]];
  };
  const corners = [[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1]].map(([x, y]) => colorAt(x, y));
  const background = [0, 1, 2].map((channel) => Math.round(corners.reduce((sum, pixel) => sum + pixel[channel], 0) / corners.length));
  const squares = [];

  for (let y = 0; y < 40; y += 1) {
    for (let x = 0; x < 40; x += 1) {
      const pixel = colorAt(x, y);
      const distance = Math.sqrt(pixel.reduce((sum, value, channel) => sum + (value - background[channel]) ** 2, 0));
      const luminance = (pixel[0] * 0.2126 + pixel[1] * 0.7152 + pixel[2] * 0.0722) / 255;
      const level = Math.min(theme.shades.length - 1, Math.floor((1 - luminance) * theme.shades.length));
      squares.push({ x, y, fill: distance < 30 ? theme.bg : theme.shades[level], index: y * 40 + x });
    }
  }
  return squares;
}

function makeHeader(themeName, face) {
  const theme = themes[themeName];
  const body = [];
  body.push(text(42, 34, 'PROFILE / 01', 13, theme.secondary, 700));
  const faceSize = 7;
  const facePitch = 9;
  for (const cell of face) {
    body.push(tile(40 + cell.x * facePitch, 42 + cell.y * facePitch, faceSize, cell.fill, cell.index));
  }

  const randomPalette = [theme.empty, theme.shades[0], theme.shades[2], theme.shades[4]];
  for (let row = 0; row < 9; row += 1) {
    for (let column = 0; column < 42; column += 1) {
      const value = (row * 17 + column * 31 + row * column * 7) % 19;
      const fill = value > 12 ? randomPalette[value % randomPalette.length] : theme.empty;
      body.push(tile(458 + column * 15, 50 + row * 15, 10, fill, 1600 + row * 42 + column, 'ripple', 3));
    }
  }

  let pixelIndex = 0;
  const pixelSize = 12;
  const pixelPitch = 14;
  const charPitch = 6 * pixelPitch;
  const name = config.name.toUpperCase();
  for (let charIndex = 0; charIndex < name.length; charIndex += 1) {
    const glyph = pixelGlyphs[name[charIndex]];
    if (!glyph) throw new Error(`Unsupported character in profile name: ${name[charIndex]}`);
    for (let row = 0; row < glyph.length; row += 1) {
      for (let column = 0; column < glyph[row].length; column += 1) {
        if (glyph[row][column] === '1') {
          body.push(`<rect class="name-pixel" x="${458 + charIndex * charPitch + column * pixelPitch}" y="${117 + row * pixelPitch}" width="${pixelSize}" height="${pixelSize}" rx="3" fill="${theme.shades.at(-1)}" style="animation-delay:${charIndex * 170 + pixelIndex * 4}ms"/>`);
          pixelIndex += 1;
        }
      }
    }
  }
  body.push('<rect class="sweep" x="0" y="84" width="160" height="128" fill="url(#sweep-gradient)"/>');
  body.push(text(458, 276, config.role.toUpperCase(), 20, theme.text, 700));
  body.push(text(458, 314, config.location, 16, theme.secondary));
  body.push(text(458, 365, `github.com/${config.username}`, 14, theme.secondary));
  const glyphs = `${config.name}${config.role}${config.location}${config.username}PROFILE`;
  return writeCard(themeName, 'header', 1280, 420, body.join('\n'), glyphs);
}

function makeAbout(themeName) {
  const theme = themes[themeName];
  const body = [
    text(36, 44, 'ABOUT ME', 17, theme.text, 700),
    text(160, 44, 'git log --graph --oneline', 14, theme.secondary),
    `<path d="M56 77 V${118 + (config.about.length - 1) * 45}" stroke="${theme.shades[3]}" stroke-width="3" stroke-linecap="round"/>`
  ];
  config.about.forEach((entry, index) => {
    const y = 100 + index * 45;
    const hash = createHash('sha1').update(`${entry.message}${entry.date}`).digest('hex').slice(0, 7);
    body.push(`<rect x="51" y="${y - 10}" width="10" height="10" rx="2" fill="${theme.shades[3]}" class="ripple" style="animation-delay:${index * 140}ms"/>`);
    body.push(text(78, y, `* ${hash}`, 14, theme.shades[3], 700));
    if (index === 0) body.push(text(183, y, '(HEAD -> main)', 13, theme.secondary, 700));
    const messageX = index === 0 ? 340 : 183;
    body.push(text(messageX, y, entry.message, 15, theme.text));
    body.push(text(1215, y, entry.date, 12, theme.secondary, 400, 'end'));
  });
  return writeCard(themeName, 'about', 1280, 250, body.join('\n'), config.about.map((item) => `${item.message}${item.date}`).join(''));
}

function iconPath(name) {
  const icon = simpleIcons[iconNames[name]];
  return icon ? { path: icon.path, viewBox: icon.viewBox, hex: icon.hex } : null;
}

function iconSvg(name, x, y, size, color) {
  const icon = iconPath(name);
  if (icon) {
    return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${icon.viewBox}" aria-hidden="true"><path d="${icon.path}" fill="${color}"/></svg>`;
  }

  if (name.toLowerCase() === 'email') {
    return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>`;
  }
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7 12h10M12 7v10"/></svg>`;
}

function contrastIconColor(hex, theme) {
  if (!hex) return theme.text;
  const value = Number.parseInt(hex, 16);
  const luminance = (((value >> 16) & 255) * 0.2126 + ((value >> 8) & 255) * 0.7152 + (value & 255) * 0.0722) / 255;
  return luminance < 0.26 ? theme.text : `#${hex}`;
}

function makeStack(themeName) {
  const theme = themes[themeName];
  const body = [text(36, 40, 'STACK', 17, theme.text, 700), text(120, 40, 'TOOLS I BUILD WITH', 13, theme.secondary)];
  const columns = 8;
  const tileWidth = 137;
  const tileHeight = 68;
  const gap = 14;
  const startX = 44;
  const startY = 62;
  config.stack.forEach((name, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = startX + column * (tileWidth + gap);
    const y = startY + row * (tileHeight + 10);
    body.push(`<g class="flip" style="animation-delay:${index * 180}ms"><rect x="${x}" y="${y}" width="${tileWidth}" height="${tileHeight}" rx="10" fill="${theme.bg}" stroke="${theme.border}"/><rect x="${x}" y="${y}" width="${tileWidth}" height="${tileHeight}" rx="10" fill="${theme.shades[0]}" opacity=".12"/>`);
    const icon = iconPath(name);
    body.push(iconSvg(name, x + 12, y + 20, 26, contrastIconColor(icon?.hex, theme)));
    body.push(text(x + 49, y + 41, name, name.length > 10 ? 10 : 12, theme.text, 600));
    body.push('</g>');
  });
  return writeCard(themeName, 'stack', 1280, 230, body.join('\n'), config.stack.join(''));
}

const sampleCalendar = Array.from({ length: 365 }, (_, index) => {
  const date = new Date(Date.now() - (364 - index) * 86400000).toISOString().slice(0, 10);
  const active = (index * 17 + Math.floor(index / 7) * 11) % 9;
  return { date, contributionCount: active < 5 ? 0 : (active % 4) + 1 };
});

const sampleData = {
  stats: { commits: 246, pullRequests: 18, issues: 11, stars: 37, repositories: 14, followers: 62 },
  contributionStats: { total: sampleCalendar.reduce((sum, day) => sum + day.contributionCount, 0) },
  calendar: sampleCalendar,
  languages: [
    { name: 'TypeScript', size: 42000, color: '#3178c6' },
    { name: 'JavaScript', size: 29000, color: '#f1e05a' },
    { name: 'Python', size: 19000, color: '#3572a5' },
    { name: 'Kotlin', size: 7000, color: '#a97bff' },
    { name: 'CSS', size: 3000, color: '#663399' }
  ]
};

let githubData = null;
try {
  githubData = JSON.parse(await readFile(dataPath, 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const isSample = githubData === null;
const data = githubData ?? sampleData;

function safeColor(value, fallback) {
  return /^#[0-9a-f]{6}$/i.test(value ?? '') ? value : fallback;
}

function makeStats(themeName) {
  const theme = themes[themeName];
  const stats = data.stats;
  const items = [
    ['COMMITS', stats.commits],
    ['PULL REQUESTS', stats.pullRequests],
    ['ISSUES', stats.issues],
    ['STARS', stats.stars],
    ['REPOS', stats.repositories]
  ];
  const values = items.map((item) => Number(item[1]) || 0);
  const max = Math.max(...values, 1);
  const body = [
    text(28, 38, 'GITHUB STATS', 15, theme.text, 700),
    text(28, 61, 'PUBLIC ACTIVITY', 11, theme.secondary)
  ];
  if (isSample) body.push(text(595, 34, 'SAMPLE DATA', 10, theme.secondary, 700, 'end'));
  const baseline = 262;
  const columnWidth = 94;
  const gap = 20;
  const startX = 30;
  items.forEach(([label, rawValue], index) => {
    const value = Number(rawValue) || 0;
    const x = startX + index * (columnWidth + gap);
    const count = value === 0 ? 0 : Math.max(1, Math.ceil((Math.log1p(value) / Math.log1p(max)) * 8));
    body.push(text(x + columnWidth / 2, baseline - count * 18 - 12, value.toLocaleString(), 16, theme.text, 700, 'middle'));
    for (let block = 0; block < count; block += 1) {
      const shade = theme.shades[Math.min(theme.shades.length - 1, 1 + Math.floor((block / Math.max(count - 1, 1)) * 5))];
      body.push(tile(x + columnWidth / 2 - 7, baseline - (block + 1) * 18, 14, shade, index * 30 + block, 'ripple', 3));
    }
    body.push(`<line x1="${x}" y1="${baseline + 1}" x2="${x + columnWidth}" y2="${baseline + 1}" stroke="${theme.border}" stroke-width="2"/>`);
    body.push(text(x + columnWidth / 2, 294, label, 10, theme.secondary, 600, 'middle'));
  });
  return writeCard(themeName, 'stats', 630, 320, body.join('\n'), `${items.map(([label]) => label).join('')}${isSample ? 'SAMPLE DATA' : ''}`);
}

function languagePercentages(languages) {
  const filtered = languages.filter((language) => Number(language.size) > 0).sort((a, b) => b.size - a.size);
  if (!filtered.length) return [];
  const total = filtered.reduce((sum, language) => sum + language.size, 0);
  const visible = filtered.slice(0, 5);
  const remainder = filtered.slice(5).reduce((sum, language) => sum + language.size, 0);
  if (remainder > 0) visible.push({ name: 'Other', size: remainder, color: null });
  const allocations = visible.map((language) => {
    const exact = (language.size / total) * 100;
    return { ...language, percent: Math.floor(exact), fraction: exact - Math.floor(exact) };
  });
  let remaining = 100 - allocations.reduce((sum, language) => sum + language.percent, 0);
  [...allocations].sort((a, b) => b.fraction - a.fraction).slice(0, remaining).forEach((language) => {
    language.percent += 1;
  });
  return allocations;
}

function makeLanguages(themeName) {
  const theme = themes[themeName];
  const languages = languagePercentages(data.languages);
  const cells = [];
  for (const language of languages) {
    const fallback = theme.shades[(cells.length + 2) % theme.shades.length];
    for (let count = 0; count < language.percent; count += 1) {
      cells.push({ name: language.name, color: safeColor(language.color, fallback) });
    }
  }
  const body = [
    text(28, 38, 'LANGUAGES', 15, theme.text, 700),
    text(28, 61, 'BY PUBLIC REPOSITORY BYTES', 10, theme.secondary)
  ];
  if (isSample) body.push(text(596, 34, 'SAMPLE DATA', 10, theme.secondary, 700, 'end'));

  const startX = 30;
  const startY = 83;
  for (let index = 0; index < 100; index += 1) {
    const x = startX + (index % 10) * 19;
    const y = startY + Math.floor(index / 10) * 19;
    const cell = cells[index];
    body.push(tile(x, y, 15, cell?.color ?? theme.empty, index * 3, 'ripple', 3));
  }
  if (!languages.length) {
    body.push(text(240, 108, 'No public language data', 12, theme.secondary));
  }
  languages.slice(0, 6).forEach((language, index) => {
    const x = 250;
    const y = 91 + index * 34;
    const color = safeColor(language.color, theme.shades[(index + 2) % theme.shades.length]);
    body.push(`<rect x="${x}" y="${y - 10}" width="12" height="12" rx="3" fill="${color}"/>`);
    body.push(text(x + 22, y, language.name, 11, theme.text, 500));
    body.push(text(592, y, `${language.percent}%`, 11, theme.secondary, 600, 'end'));
  });
  return writeCard(themeName, 'languages', 630, 320, body.join('\n'), `${languages.map((language) => language.name).join('')}${isSample ? 'SAMPLE DATA' : 'NO PUBLIC LANGUAGE DATA'}`);
}

function streakMetrics(calendar) {
  const days = [...calendar].sort((a, b) => a.date.localeCompare(b.date));
  let longest = { length: 0, start: '', end: '' };
  let current = { length: 0, start: '', end: '' };
  let run = { length: 0, start: '', end: '' };
  for (const day of days) {
    if (day.contributionCount > 0) {
      if (!run.length) run.start = day.date;
      run.length += 1;
      run.end = day.date;
      if (run.length > longest.length) longest = { ...run };
    } else {
      run = { length: 0, start: '', end: '' };
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const last = days.at(-1);
  const anchor = last?.date === today && last.contributionCount > 0 ? today : yesterday;
  let cursor = days.findIndex((day) => day.date === anchor);
  if (cursor >= 0 && days[cursor].contributionCount > 0) {
    let start = days[cursor].date;
    let end = start;
    let length = 0;
    while (cursor >= 0 && days[cursor].contributionCount > 0) {
      start = days[cursor].date;
      length += 1;
      cursor -= 1;
    }
    current = { length, start, end };
  }
  return { days, longest, current };
}

function makeStreak(themeName) {
  const theme = themes[themeName];
  const { days, longest, current } = streakMetrics(data.calendar);
  const weeks = Array.from({ length: 53 }, () => Array(7).fill(null));
  const firstDate = days[0]?.date;
  const firstDay = firstDate ? new Date(`${firstDate}T00:00:00Z`) : new Date();
  const firstSunday = new Date(firstDay);
  firstSunday.setUTCDate(firstSunday.getUTCDate() - firstSunday.getUTCDay());
  for (const day of days) {
    const date = new Date(`${day.date}T00:00:00Z`);
    const week = Math.floor((date - firstSunday) / (7 * 86400000));
    if (week >= 0 && week < weeks.length) weeks[week][date.getUTCDay()] = day;
  }

  const title = text(36, 42, 'CONTRIBUTION STREAK', 16, theme.text, 700);
  const body = [title];
  const graphX = 40;
  const graphY = 76;
  const pitch = 16;
  const longestStep = longest.length > 1 ? Math.min(24, 2400 / (longest.length - 1)) : 0;
  const maxCount = Math.max(1, ...days.map((day) => day.contributionCount));
  for (let week = 0; week < weeks.length; week += 1) {
    for (let weekday = 0; weekday < 7; weekday += 1) {
      const day = weeks[week][weekday];
      if (!day) continue;
      const count = day.contributionCount;
      const ratio = count / maxCount;
      const level = count === 0 ? -1 : Math.min(theme.shades.length - 1, Math.max(0, Math.ceil(ratio * 4) + 1));
      const color = level < 0 ? theme.empty : theme.shades[level];
      const isLongest = longest.length > 1 && day.date >= longest.start && day.date <= longest.end;
      const streakDay = isLongest ? Math.round((Date.parse(`${day.date}T00:00:00Z`) - Date.parse(`${longest.start}T00:00:00Z`)) / 86400000) : 0;
      const delay = isLongest ? streakDay * longestStep : week * 2 + weekday;
      body.push(`<rect class="ripple" x="${graphX + week * pitch}" y="${graphY + weekday * pitch}" width="12" height="12" rx="3" fill="${color}" style="animation-delay:${delay}ms"${isLongest ? ` stroke="${theme.shades.at(-1)}" stroke-width="1.5"` : ''}/>`);
    }
  }

  if (isSample) body.push(text(880, 42, 'SAMPLE DATA', 10, theme.secondary, 700, 'end'));
  const statX = 930;
  const contributionTotal = data.contributionStats?.total ?? days.reduce((sum, day) => sum + day.contributionCount, 0);
  body.push(text(statX, 100, 'CONTRIBUTIONS', 10, theme.secondary, 700));
  body.push(text(statX, 126, Number(contributionTotal).toLocaleString(), 21, theme.text, 700));
  body.push(text(statX, 169, 'CURRENT STREAK', 10, theme.secondary, 700));
  body.push(text(statX, 195, `${current.length} days`, 18, theme.text, 700));
  body.push(text(statX, 213, current.length ? `${current.start} - ${current.end}` : 'No active streak', 9, theme.secondary));
  body.push(text(statX, 251, 'LONGEST STREAK', 10, theme.secondary, 700));
  body.push(text(statX, 277, `${longest.length} days`, 18, theme.text, 700));
  body.push(text(statX, 295, longest.length ? `${longest.start} - ${longest.end}` : 'No contribution streak', 9, theme.secondary));
  const glyphs = `CONTRIBUTION STREAK CONTRIBUTIONS CURRENT STREAK LONGEST STREAK ${contributionTotal} ${current.length} ${longest.length} ${current.start} ${current.end} ${longest.start} ${longest.end}${isSample ? 'SAMPLE DATA' : ''}`;
  return writeCard(themeName, 'streak', 1280, 330, body.join('\n'), glyphs);
}

function wrapWords(value, maxLength) {
  const lines = [];
  let line = '';
  for (const word of value.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > maxLength && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function makeProjectHeading(themeName) {
  const theme = themes[themeName];
  const body = [
    text(36, 43, 'PROJECTS', 17, theme.text, 700),
    text(36, 69, 'SELECTED WORK / OPEN A CARD TO VISIT', 12, theme.secondary),
    `<path d="M36 82 H1244" stroke="${theme.border}" stroke-width="2"/>`
  ];
  return writeCard(themeName, 'projects-heading', 1280, 100, body.join('\n'), 'PROJECTS SELECTED WORK OPEN A CARD TO VISIT');
}

function makeProject(themeName, project, index) {
  const theme = themes[themeName];
  const body = [
    text(26, 39, project.name, 16, theme.text, 700),
    text(602, 39, String(index + 1).padStart(2, '0'), 11, theme.secondary, 700, 'end')
  ];
  const lines = wrapWords(project.description, 65);
  lines.slice(0, 2).forEach((line, lineIndex) => {
    body.push(text(26, 74 + lineIndex * 22, line, 12, theme.secondary));
  });
  const languageColors = { TypeScript: '#3178c6', Kotlin: '#a97bff', JavaScript: '#f1e05a', Python: '#3572a5' };
  const languageColor = languageColors[project.language] ?? theme.shades[3];
  body.push(`<circle cx="32" cy="127" r="5" fill="${languageColor}"/>`);
  body.push(text(47, 131, project.language, 11, theme.text, 600));
  let tagX = 26;
  for (const tag of project.tags) {
    const tagWidth = Math.max(52, tag.length * 7 + 18);
    if (tagX + tagWidth > 605) break;
    body.push(`<rect x="${tagX}" y="151" width="${tagWidth}" height="25" rx="12" fill="${theme.empty}" stroke="${theme.border}"/>`);
    body.push(text(tagX + tagWidth / 2, 168, tag, 9, theme.secondary, 600, 'middle'));
    tagX += tagWidth + 8;
  }
  const glyphs = `${project.name}${project.description}${project.language}${project.tags.join('')}`;
  return writeCard(themeName, `project-${['edgesql', 'senngo', 'dhaaga', 'echoforge'][index]}`, 630, 200, body.join('\n'), glyphs);
}

function makeLink(themeName, link, index) {
  const theme = themes[themeName];
  const body = [
    `<rect x="1" y="1" width="293" height="94" rx="16" fill="${theme.bg}" stroke="${theme.border}" stroke-width="2"/>`,
    `<rect x="1" y="1" width="293" height="94" rx="16" fill="${theme.shades[0]}" opacity=".13"/>`,
    iconSvg(link.icon, 24, 32, 30, theme.shades.at(-1)),
    text(70, 53, link.name.toUpperCase(), 13, theme.text, 700),
    text(70, 72, ['SOCIAL', 'CODE', 'NETWORK', 'CONTACT'][index], 9, theme.secondary, 500)
  ];
  return writeCard(themeName, `link-${link.icon}`, 296, 96, body.join('\n'), link.name);
}

function makeFooter(themeName) {
  const theme = themes[themeName];
  const body = [text(36, 34, '$ git push origin main', 14, theme.text, 600)];
  const total = 72;
  const pitch = 16;
  const size = 12;
  const startX = 36;
  for (let index = 0; index < total; index += 1) {
    const shade = theme.shades[Math.min(theme.shades.length - 1, 1 + Math.floor((index / total) * 5))];
    body.push(tile(startX + index * pitch, 52, size, shade, index * 10, 'ripple', 3));
  }
  body.push(text(36, 94, 'Everything up-to-date', 12, theme.secondary, 500));
  return writeCard(themeName, 'footer', 1280, 116, body.join('\n'), 'git push origin main Everything up-to-date');
}

function picture(name, alt, width = '100%') {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/dark/${name}.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/light/${name}.svg"><img src="profile/cards/light/${name}.svg" width="${width}" alt="${escapeXml(alt)}"></picture>`;
}

function linkedPicture(url, name, alt, width) {
  return `<a href="${escapeXml(url)}">${picture(name, alt, width)}</a>`;
}

function makeReadme() {
  const projects = config.projects.map((project, index) => linkedPicture(project.url, `project-${['edgesql', 'senngo', 'dhaaga', 'echoforge'][index]}`, `${project.name}: ${project.description}`, '49%'));
  const links = config.links.map((link, index) => linkedPicture(link.url, `link-${link.icon}`, `${link.name} link`, '23%'));
  return `<!-- Generated by profile/render.mjs. Edit profile/config.json instead. -->
${picture('header', `${config.name}, ${config.role} in ${config.location}`)}

${picture('about', 'About me shown as a git log graph')}

${picture('stack', 'Technology stack')}

<p>
${picture('stats', 'GitHub commits, pull requests, issues, stars, and repositories', '49%')}
${picture('languages', 'Programming language byte distribution', '49%')}
</p>

${picture('streak', 'GitHub contribution calendar and streaks')}

${picture('projects-heading', 'Selected projects')}

<p>${projects[0]} ${projects[1]}</p>
<p>${projects[2]} ${projects[3]}</p>

<p>${links.join(' ')}</p>

${picture('footer', 'Git push completed; everything up-to-date')}
`;
}

function makePreview() {
  const cardImage = (theme, file, alt, className = 'full') => `<img class="${className}" src="cards/${theme}/${file}.svg" alt="${escapeXml(alt)}">`;
  const imageAnchor = (theme, url, file, alt, className) => `<a href="${escapeXml(url)}">${cardImage(theme, file, alt, className)}</a>`;
  const content = [
    `<section class="theme light"><h1>Light theme</h1>${cardImage('light', 'header', 'Profile header')}${cardImage('light', 'about', 'About panel')}${cardImage('light', 'stack', 'Stack panel')}<div class="pair">${cardImage('light', 'stats', 'GitHub statistics', 'half')}${cardImage('light', 'languages', 'Language distribution', 'half')}</div>${cardImage('light', 'streak', 'Contribution streak')}${cardImage('light', 'projects-heading', 'Projects')}`,
    `<div class="pair">${config.projects.slice(0, 2).map((project, index) => imageAnchor('light', project.url, `project-${['edgesql', 'senngo', 'dhaaga', 'echoforge'][index]}`, project.name, 'half')).join('')}</div><div class="pair">${config.projects.slice(2).map((project, index) => imageAnchor('light', project.url, `project-${['dhaaga', 'echoforge'][index]}`, project.name, 'half')).join('')}</div><div class="links">${config.links.map((link) => imageAnchor('light', link.url, `link-${link.icon}`, link.name, 'button')).join('')}</div>${cardImage('light', 'footer', 'Footer')}</section>`,
    `<section class="theme dark"><h1>Dark theme</h1>${cardImage('dark', 'header', 'Profile header')}${cardImage('dark', 'about', 'About panel')}${cardImage('dark', 'stack', 'Stack panel')}<div class="pair">${cardImage('dark', 'stats', 'GitHub statistics', 'half')}${cardImage('dark', 'languages', 'Language distribution', 'half')}</div>${cardImage('dark', 'streak', 'Contribution streak')}${cardImage('dark', 'projects-heading', 'Projects')}`,
    `<div class="pair">${config.projects.slice(0, 2).map((project, index) => imageAnchor('dark', project.url, `project-${['edgesql', 'senngo', 'dhaaga', 'echoforge'][index]}`, project.name, 'half')).join('')}</div><div class="pair">${config.projects.slice(2).map((project, index) => imageAnchor('dark', project.url, `project-${['dhaaga', 'echoforge'][index]}`, project.name, 'half')).join('')}</div><div class="links">${config.links.map((link) => imageAnchor('dark', link.url, `link-${link.icon}`, link.name, 'button')).join('')}</div>${cardImage('dark', 'footer', 'Footer')}</section>`
  ].join('\n');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeXml(config.name)} profile cards preview</title>
  <style>
    *{box-sizing:border-box}body{margin:0;padding:24px 0;background:#e8e8e8;color:#222;font:14px system-ui,sans-serif}
    .theme{width:min(1012px,100%);margin:0 auto 32px;padding:12px 0}
    .theme h1{font-size:15px;font-weight:600;margin:0 0 12px}.light{background:#fff;color:#222}.dark{background:#0d1117;color:#e6edf3}
    img{height:auto;vertical-align:top}.full{display:block;width:100%;margin-bottom:10px}.pair{display:flex;justify-content:space-between;gap:2%;margin-bottom:10px}
    .half{width:49%;height:auto}.links{display:flex;justify-content:space-between;margin:10px 0}.button{width:23%;height:auto}
    a{display:contents}@media(max-width:600px){body{padding:8px 0}.theme{padding:8px 0}.pair{gap:2%}}
  </style>
</head>
<body>${content}</body>
</html>
`;
}

const fontBuffer = await getBytes(fontUrl, 'JetBrains Mono font');
const avatar = await getBytes(config.photoUrl, 'profile photo');
const photo = await sharp(avatar).resize(40, 40, { fit: 'cover', position: 'centre' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });

for (const themeName of Object.keys(themes)) {
  const face = faceGrid(photo.data, photo.info, themes[themeName]);
  await makeHeader(themeName, face);
  await makeAbout(themeName);
  await makeStack(themeName);
  await makeStats(themeName);
  await makeLanguages(themeName);
  await makeStreak(themeName);
  await makeProjectHeading(themeName);
  for (const [index, project] of config.projects.entries()) await makeProject(themeName, project, index);
  for (const [index, link] of config.links.entries()) await makeLink(themeName, link, index);
  await makeFooter(themeName);
}

await writeFile(resolve(root, 'README.md'), makeReadme());
await writeFile(resolve(root, 'profile/preview.html'), makePreview());
console.log(`Rendered light and dark cards for @${config.username}.`);
console.log(isSample ? 'GitHub cards use labeled sample data; run npm run fetch with GITHUB_TOKEN for live data.' : 'GitHub cards use fetched public data.');
