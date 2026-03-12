import JSZip from 'jszip';
import type { ProjectConfig } from '../types';
import { slugify } from './slugify';

// Import template files as raw strings
import templateHtml from '../../sorter-template/index.html?raw';
import templateStyles from '../../sorter-template/css/styles.css?raw';
import resetCss from '../../sorter-template/css/reset.css?raw';
import mainJs from '../../sorter-template/js/main.js?raw';
import seedrandomJs from '../../sorter-template/js/seedrandom.min.js?raw';
import html2canvasJs from '../../sorter-template/js/html2canvas.min.js?raw';
import lzStringJs from '../../sorter-template/js/lz-string.min.js?raw';

/** Generate the data.js file content from project config */
function generateDataJs(config: ProjectConfig): string {
  const version = new Date().toISOString().slice(0, 10);

  const options = config.filters.map(filter => ({
    name: filter.name,
    key: filter.key,
    tooltip: filter.tooltip || filter.name,
    checked: false,
    sub: filter.options.map(opt => ({
      name: opt.name,
      key: opt.key,
    })),
  }));

  const characterData = config.items.map(item => {
    const opts: Record<string, string[] | number> = {};
    for (const filter of config.filters) {
      const selectedKeys = item.filterKeys[filter.key] || [];
      if (selectedKeys.length > 0) {
        opts[filter.key] = selectedKeys;
      }
    }
    if (item.year) opts.year = item.year;

    return {
      name: item.name,
      img: item.image ? `images/${slugify(item.name)}.${getImageExtension(item.image.data)}` : '',
      quote: item.quote || '',
      opts,
    };
  });

  return [
    `const dataSet = {};`,
    `let dataSetVersion = '';`,
    `const imageRoot = './';`,
    ``,
    `dataSetVersion = "${version}";`,
    `dataSet[dataSetVersion] = {};`,
    `dataSet[dataSetVersion].options = ${JSON.stringify(options, null, 2)};`,
    `dataSet[dataSetVersion].characterData = ${JSON.stringify(characterData, null, 2)};`,
  ].join('\n');
}

/** Generate customized CSS with user's theme colors */
function generateStyles(config: ProjectConfig): string {
  const { background, text, accent, cardBorder } = config.theme;

  // Derive additional colors from the base theme
  const accentHover = adjustBrightness(accent, 20);
  const cardBg = adjustBrightness(background, -2);
  const cardHoverBg = adjustBrightness(background, -5);
  const cardActiveBg = adjustBrightness(background, -8);
  const progressBg = adjustBrightness(background, -12);
  const buttonBg = background;
  const buttonHoverBg = adjustBrightness(background, -3);
  const isLight = getLuminance(background) > 0.5;
  const resultHeaderBg = isLight ? text : adjustBrightness(background, -10);
  const resultHeaderText = isLight ? background : text;

  const themeBlock = [
    `/* THEME-START */`,
    `:root {`,
    `  --bg: ${background};`,
    `  --text: ${text};`,
    `  --accent: ${accent};`,
    `  --accent-hover: ${accentHover};`,
    `  --card-border: ${cardBorder};`,
    `  --card-bg: ${cardBg};`,
    `  --card-hover-bg: ${cardHoverBg};`,
    `  --card-active-bg: ${cardActiveBg};`,
    `  --progress-bg: ${progressBg};`,
    `  --progress-fill: #4caf50;`,
    `  --button-bg: ${buttonBg};`,
    `  --button-hover-bg: ${buttonHoverBg};`,
    `  --result-header-bg: ${resultHeaderBg};`,
    `  --result-header-text: ${resultHeaderText};`,
    `  --gold: #ffd700;`,
    `  --silver: #c0c0c0;`,
    `  --bronze: #cd7f32;`,
    `  --radius: 8px;`,
    `  --shadow: 0 2px 8px rgba(0, 0, 0, 0.1);`,
    `  --shadow-hover: 0 4px 16px rgba(0, 0, 0, 0.15);`,
    `  --transition: 0.2s ease;`,
    `}`,
    `/* THEME-END */`,
  ].join('\n');

  return templateStyles.replace(
    /\/\* THEME-START \*\/[\s\S]*?\/\* THEME-END \*\//,
    themeBlock
  );
}

/** Generate customized HTML with title, description, and logo */
function generateHtml(config: ProjectConfig): string {
  let html = templateHtml;
  html = html.replace(/<!-- TITLE -->/g, escapeHtml(config.title));
  html = html.replace(/<!-- DESCRIPTION -->/g, escapeHtml(config.description));

  // Add logo if present
  if (config.logo) {
    const ext = getImageExtension(config.logo.data);
    html = html.replace(
      '</head>',
      `  <link rel="icon" href="images/logo.${ext}" type="image/${ext === 'jpg' ? 'jpeg' : ext}">\n</head>`
    );
  }

  // Add hero images if present
  if (config.heroLeft) {
    const ext = getImageExtension(config.heroLeft.data);
    html = html.replace(
      'class="left sort image" alt="Left choice"',
      `class="left sort image" alt="Left choice" src="images/hero-left.${ext}"`
    );
  }
  if (config.heroRight) {
    const ext = getImageExtension(config.heroRight.data);
    html = html.replace(
      'class="right sort image" alt="Right choice"',
      `class="right sort image" alt="Right choice" src="images/hero-right.${ext}"`
    );
  }

  return html;
}

/** Generate a self-contained HTML string for preview (inline everything) */
export function generatePreviewHtml(config: ProjectConfig): string {
  const dataJs = generateDataJs(config);
  const styles = generateStyles(config);

  let html = templateHtml;
  html = html.replace(/<!-- TITLE -->/g, escapeHtml(config.title || 'Preview'));
  html = html.replace(/<!-- DESCRIPTION -->/g, escapeHtml(config.description || ''));

  // Inline CSS
  html = html.replace(
    /<link rel="stylesheet" href="css\/reset.css">/,
    `<style>${resetCss}</style>`
  );
  html = html.replace(
    /<link rel="stylesheet" href="css\/styles.css">/,
    `<style>${styles}</style>`
  );

  // Inline JS
  html = html.replace(
    /<script src="js\/data.js"><\/script>/,
    `<script>${dataJs}</script>`
  );
  html = html.replace(
    /<script src="js\/seedrandom.min.js"><\/script>/,
    `<script>${seedrandomJs}</script>`
  );
  html = html.replace(
    /<script src="js\/html2canvas.min.js"><\/script>/,
    `<script>${html2canvasJs}</script>`
  );
  html = html.replace(
    /<script src="js\/lz-string.min.js"><\/script>/,
    `<script>${lzStringJs}</script>`
  );
  html = html.replace(
    /<script src="js\/main.js"><\/script>/,
    `<script>${mainJs}</script>`
  );

  // Inline images as data URLs
  for (const item of config.items) {
    if (item.image) {
      const imgPath = `images/${slugify(item.name)}.${getImageExtension(item.image.data)}`;
      html = html.replace(new RegExp(escapeRegex(imgPath), 'g'), item.image.data);
    }
  }

  // Inline hero images
  if (config.heroLeft) {
    const ext = getImageExtension(config.heroLeft.data);
    html = html.replace(
      'class="left sort image" alt="Left choice"',
      `class="left sort image" alt="Left choice" src="${config.heroLeft.data}"`
    );
    // Also replace if already set by path
    html = html.replace(`images/hero-left.${ext}`, config.heroLeft.data);
  }
  if (config.heroRight) {
    const ext = getImageExtension(config.heroRight.data);
    html = html.replace(
      'class="right sort image" alt="Right choice"',
      `class="right sort image" alt="Right choice" src="${config.heroRight.data}"`
    );
    html = html.replace(`images/hero-right.${ext}`, config.heroRight.data);
  }
  if (config.logo) {
    const ext = getImageExtension(config.logo.data);
    html = html.replace(`images/logo.${ext}`, config.logo.data);
  }

  return html;
}

/** Generate and download the zip file */
export async function generateAndDownloadZip(config: ProjectConfig): Promise<void> {
  const zip = new JSZip();

  // HTML
  zip.file('index.html', generateHtml(config));

  // CSS
  zip.file('css/reset.css', resetCss);
  zip.file('css/styles.css', generateStyles(config));

  // JS
  zip.file('js/data.js', generateDataJs(config));
  zip.file('js/main.js', mainJs);
  zip.file('js/seedrandom.min.js', seedrandomJs);
  zip.file('js/html2canvas.min.js', html2canvasJs);
  zip.file('js/lz-string.min.js', lzStringJs);

  // Images
  for (const item of config.items) {
    if (item.image) {
      const ext = getImageExtension(item.image.data);
      const filename = `images/${slugify(item.name)}.${ext}`;
      const binary = base64ToBlob(item.image.data);
      zip.file(filename, binary);
    }
  }

  // Logo
  if (config.logo) {
    const ext = getImageExtension(config.logo.data);
    zip.file(`images/logo.${ext}`, base64ToBlob(config.logo.data));
  }

  // Hero images
  if (config.heroLeft) {
    const ext = getImageExtension(config.heroLeft.data);
    zip.file(`images/hero-left.${ext}`, base64ToBlob(config.heroLeft.data));
  }
  if (config.heroRight) {
    const ext = getImageExtension(config.heroRight.data);
    zip.file(`images/hero-right.${ext}`, base64ToBlob(config.heroRight.data));
  }

  // Generate and trigger download
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slugify(config.title) || 'sorter'}.zip`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Helpers ──

function getImageExtension(dataUrl: string): string {
  const match = dataUrl.match(/^data:image\/(\w+)/);
  if (!match) return 'png';
  const mime = match[1];
  if (mime === 'jpeg') return 'jpg';
  return mime;
}

function base64ToBlob(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Parse hex color to RGB */
function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

/** RGB to hex */
function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g).toString(16).padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`;
}

/** Adjust brightness of a hex color by a percentage (-100 to 100) */
function adjustBrightness(hex: string, percent: number): string {
  const { r, g, b } = hexToRgb(hex);
  const factor = percent / 100;
  if (factor > 0) {
    return rgbToHex(r + (255 - r) * factor, g + (255 - g) * factor, b + (255 - b) * factor);
  }
  return rgbToHex(r * (1 + factor), g * (1 + factor), b * (1 + factor));
}

/** Get relative luminance of a hex color (0 = dark, 1 = light) */
function getLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const srgb = [r, g, b].map(c => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}
