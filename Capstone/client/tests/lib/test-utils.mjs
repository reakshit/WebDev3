import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const TESTS_DIR = path.resolve(__dirname, '..');
export const CLIENT_DIR = path.resolve(TESTS_DIR, '..');
export const REPO_ROOT = path.resolve(CLIENT_DIR, '..');
export const SRC_DIR = path.join(CLIENT_DIR, 'src');
export const INDEX_HTML_PATH = path.join(CLIENT_DIR, 'index.html');
export const INDEX_CSS_PATH = path.join(SRC_DIR, 'index.css');
export const PACKAGE_JSON_PATH = path.join(CLIENT_DIR, 'package.json');
export const VITE_CONFIG_PATH = path.join(CLIENT_DIR, 'vite.config.js');

const require = createRequire(PACKAGE_JSON_PATH);
export const esbuild = require('esbuild');
export const babelParser = require('@babel/parser');

let _vitePromise = null;
export async function loadVite() {
  if (!_vitePromise) {
    const viteEntry = path.join(CLIENT_DIR, 'node_modules', 'vite', 'dist', 'node', 'index.js');
    _vitePromise = import(pathToFileURL(viteEntry).href);
  }
  return _vitePromise;
}

export const BASE_PALETTE_HEXES = ['#ecebe4', '#cc998d', '#6a0136', '#3a4e48', '#6a7b76'];

export const OFF_THEME_HEX_DENYLIST = new Set([
  '#6366f1', '#4f46e5', '#818cf8', '#4338ca', '#7c3aed',
  '#3b82f6', '#2563eb', '#0ea5e9', '#38bdf8',
  '#10b981', '#059669', '#34d399', '#22c55e', '#4ade80',
  '#f59e0b', '#d97706', '#fbbf24',
  '#f87171', '#ef4444', '#f43f5e', '#e11d48', '#fb7185',
  '#8b5cf6', '#a855f7', '#d946ef', '#ec4899',
  '#4e0128', '#a06040', '#4a6560', '#8a5540',
  '#09090b', '#fafaf9',
]);

export const OFF_THEME_HUES =
  'indigo|violet|purple|blue|sky|cyan|teal|emerald|green|amber|orange|yellow|rose|pink|fuchsia|red|slate|zinc|gray|neutral|stone';

export const TAILWIND_COLOR_CLASS_RE = new RegExp(
  `^(?:[a-z0-9-]+:)*!?(?:bg|text|border(?:-[tblrxy])?|ring(?:-offset)?|divide|fill|stroke|from|via|to|decoration|outline|shadow|accent|caret|placeholder)-(?:${OFF_THEME_HUES})(?:-(?:\\d{2,3}|950))?(?:\\/\\d{1,3})?$`
);

export const TAILWIND_COLOR_TOKEN_GLOBAL_RE = new RegExp(
  `(?:^|[\\s\`'"(])((?:[a-z0-9-]+:)*!?(?:bg|text|border(?:-[tblrxy])?|ring(?:-offset)?|divide|fill|stroke|from|via|to|decoration|outline|shadow|accent|caret|placeholder)-(?:${OFF_THEME_HUES})(?:-(?:\\d{2,3}|950))?(?:\\/\\d{1,3})?)(?=$|[\\s\`'"),;])`,
  'g'
);

const SEED_PROSE_KEYS = new Set(['title', 'description', 'goal', 'body', 'message', 'action', 'target']);

export function resolveClientPaths() {
  const srcFiles = [];
  function walk(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (/\.(js|jsx|css)$/i.test(entry.name)) {
        const relPath = path.relative(CLIENT_DIR, fullPath).replace(/\\/g, '/');
        srcFiles.push({
          filePath: fullPath,
          relPath,
          ext: path.extname(entry.name).toLowerCase(),
          content: fs.readFileSync(fullPath, 'utf8'),
        });
      }
    }
  }
  walk(SRC_DIR);
  const indexHtml = fs.existsSync(INDEX_HTML_PATH) ? fs.readFileSync(INDEX_HTML_PATH, 'utf8') : '';
  return {
    repoRoot: REPO_ROOT,
    clientDir: CLIENT_DIR,
    srcDir: SRC_DIR,
    indexHtmlPath: INDEX_HTML_PATH,
    indexHtml,
    indexCssPath: INDEX_CSS_PATH,
    srcFiles,
    jsFiles: srcFiles.filter((f) => f.ext === '.js' || f.ext === '.jsx'),
    cssFiles: srcFiles.filter((f) => f.ext === '.css'),
    byRelPath: Object.fromEntries(srcFiles.map((f) => [f.relPath, f])),
  };
}

export function getLineNumber(text, offset) {
  let line = 1;
  for (let i = 0; i < offset && i < text.length; i++) {
    if (text.charCodeAt(i) === 10) line++;
  }
  return line;
}

function blankPreservingNewlines(str) {
  return str.replace(/[^\n]/g, ' ');
}

export function stripCommentsAndDataUris(code, ext, ast = null) {
  let out = code;
  if (ext === '.css') {
    out = out.replace(/\/\*[\s\S]*?\*\//g, blankPreservingNewlines);
    out = out.replace(/url\(\s*(["']?)data:image\/svg\+xml[\s\S]*?\1\s*\)/gi, (m) => `url(${blankPreservingNewlines(m.slice(4, -1))})`);
    return out;
  }
  if (ext === '.html') {
    out = out.replace(/<!--[\s\S]*?-->/g, blankPreservingNewlines);
    out = out.replace(/data:image\/svg\+xml[^"'\s)]*/gi, blankPreservingNewlines);
    return out;
  }
  if (ast && Array.isArray(ast.comments) && ast.comments.length > 0) {
    const chars = out.split('');
    for (const c of ast.comments) {
      for (let i = c.start; i < c.end && i < chars.length; i++) {
        if (chars[i] !== '\n') chars[i] = ' ';
      }
    }
    out = chars.join('');
  } else {
    out = out.replace(/(["'`])(?:\\.|(?!\1)[\s\S])*\1|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (match, quote) => {
      if (quote) return match;
      return blankPreservingNewlines(match);
    });
  }
  out = out.replace(/data:image\/svg\+xml[^"'\s`)]*/gi, blankPreservingNewlines);
  return out;
}

export function parseAst(code, filePath = 'unknown.jsx') {
  try {
    const ast = babelParser.parse(code, {
      sourceType: 'module',
      plugins: ['jsx'],
      errorRecovery: false,
    });
    return { ast, error: null };
  } catch (err) {
    return {
      ast: null,
      error: {
        message: err.message,
        line: err.loc?.line ?? null,
        column: err.loc?.column ?? null,
        filePath,
      },
    };
  }
}

export function esbuildCheck(code, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const loader = ext === '.jsx' ? 'jsx' : 'js';
  try {
    esbuild.transformSync(code, {
      loader,
      jsx: 'automatic',
      sourcefile: filePath,
    });
    return { ok: true, error: null };
  } catch (err) {
    const first = err.errors?.[0];
    return {
      ok: false,
      message: first?.text || err.message,
      line: first?.location?.line ?? null,
      column: first?.location?.column ?? null,
      lineText: first?.location?.lineText ?? '',
      filePath,
    };
  }
}

export function normalizeHex(hex) {
  const h = hex.toLowerCase();
  if (h.length === 4 || h.length === 5) {
    const r = h[1];
    const g = h[2];
    const b = h[3];
    const a = h.length === 5 ? h[4] : '';
    return `#${r}${r}${g}${g}${b}${b}${a ? a + a : ''}`;
  }
  return h;
}

export function rgbToHex6(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) {
    return { h: 0, s: 0, l: l * 100 };
  }
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  h *= 60;
  return { h, s: s * 100, l: l * 100 };
}

export function isPaletteFamilyColor(r, g, b) {
  const hex6 = rgbToHex6(r, g, b);
  if (OFF_THEME_HEX_DENYLIST.has(hex6)) return false;
  if (BASE_PALETTE_HEXES.includes(hex6) || hex6 === '#ffffff' || hex6 === '#000000') return true;
  const { h, s } = rgbToHsl(r, g, b);
  if (s <= 28) return true;
  if ((h <= 25 || h >= 340) && s <= 60) return true;
  if (h >= 315 && h <= 350 && s <= 98.5) return true;
  if (h >= 135 && h <= 185 && s <= 30) return true;
  return false;
}

function oklabToSrgb(L, a, b) {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  const linR = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const linG = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const linB = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
  const toSrgb = (c) => {
    const clamped = Math.max(0, Math.min(1, c));
    return clamped <= 0.0031308
      ? clamped * 12.92
      : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  };
  return {
    r: Math.round(toSrgb(linR) * 255),
    g: Math.round(toSrgb(linG) * 255),
    b: Math.round(toSrgb(linB) * 255),
  };
}

function srgbToOklab(r, g, b) {
  const toLin = (c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const lr = toLin(r);
  const lg = toLin(g);
  const lb = toLin(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return {
    L: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  };
}

function splitTopLevelCommas(str) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      parts.push(str.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(str.slice(start).trim());
  return parts;
}

export function parseColor(input) {
  if (!input || typeof input !== 'string') return null;
  const s = input.trim().toLowerCase();
  if (s === 'white') return { r: 255, g: 255, b: 255, a: 1 };
  if (s === 'black') return { r: 0, g: 0, b: 0, a: 1 };
  if (s === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };

  if (s.startsWith('#')) {
    const norm = normalizeHex(s);
    if (/^#[0-9a-f]{6}$/.test(norm)) {
      return {
        r: parseInt(norm.slice(1, 3), 16),
        g: parseInt(norm.slice(3, 5), 16),
        b: parseInt(norm.slice(5, 7), 16),
        a: 1,
      };
    }
    if (/^#[0-9a-f]{8}$/.test(norm)) {
      return {
        r: parseInt(norm.slice(1, 3), 16),
        g: parseInt(norm.slice(3, 5), 16),
        b: parseInt(norm.slice(5, 7), 16),
        a: parseInt(norm.slice(7, 9), 16) / 255,
      };
    }
    return null;
  }

  const rgbMatch = s.match(/^rgba?\((.+)\)$/);
  if (rgbMatch) {
    const inner = rgbMatch[1].trim();
    if (inner.includes(',')) {
      const parts = inner.split(',').map((p) => p.trim());
      if (parts.length < 3 || parts.length > 4) return null;
      const r = Number(parts[0]);
      const g = Number(parts[1]);
      const b = Number(parts[2]);
      const a = parts.length === 4 ? (parts[3].endsWith('%') ? parseFloat(parts[3]) / 100 : Number(parts[3])) : 1;
      if ([r, g, b, a].some(Number.isNaN)) return null;
      return { r, g, b, a };
    }
    const [rgbPart, alphaPart] = inner.split('/').map((p) => p.trim());
    const nums = rgbPart.split(/\s+/).map(Number);
    if (nums.length !== 3 || nums.some(Number.isNaN)) return null;
    const a = alphaPart !== undefined ? (alphaPart.endsWith('%') ? parseFloat(alphaPart) / 100 : Number(alphaPart)) : 1;
    if (Number.isNaN(a)) return null;
    return { r: nums[0], g: nums[1], b: nums[2], a };
  }

  const mixMatch = s.match(/^color-mix\(\s*in\s+(srgb|oklab)\s*,(.+)\)$/);
  if (mixMatch) {
    const space = mixMatch[1];
    const args = splitTopLevelCommas(mixMatch[2]);
    if (args.length !== 2) return null;
    const parseMixStop = (stop) => {
      const pctTail = stop.match(/^(.*)\s+(\d+(?:\.\d+)?)%$/);
      if (pctTail) return { color: parseColor(pctTail[1]), pct: parseFloat(pctTail[2]) };
      const pctHead = stop.match(/^(\d+(?:\.\d+)?)%\s+(.*)$/);
      if (pctHead) return { color: parseColor(pctHead[2]), pct: parseFloat(pctHead[1]) };
      return { color: parseColor(stop), pct: null };
    };
    const s1 = parseMixStop(args[0]);
    const s2 = parseMixStop(args[1]);
    if (!s1.color || !s2.color) return null;
    let p1 = s1.pct;
    let p2 = s2.pct;
    if (p1 === null && p2 === null) { p1 = 50; p2 = 50; }
    else if (p1 === null) p1 = Math.max(0, 100 - p2);
    else if (p2 === null) p2 = Math.max(0, 100 - p1);
    const total = p1 + p2;
    if (total <= 0) return null;
    const w1 = p1 / total;
    const w2 = p2 / total;
    const a = s1.color.a * w1 + s2.color.a * w2;
    if (space === 'oklab') {
      const o1 = srgbToOklab(s1.color.r, s1.color.g, s1.color.b);
      const o2 = srgbToOklab(s2.color.r, s2.color.g, s2.color.b);
      const mixed = oklabToSrgb(o1.L * w1 + o2.L * w2, o1.a * w1 + o2.a * w2, o1.b * w1 + o2.b * w2);
      return { ...mixed, a };
    }
    return {
      r: s1.color.r * w1 + s2.color.r * w2,
      g: s1.color.g * w1 + s2.color.g * w2,
      b: s1.color.b * w1 + s2.color.b * w2,
      a,
    };
  }

  return null;
}

export function compositeOver(fg, bg) {
  const a = fg.a ?? 1;
  if (a >= 1) return { r: fg.r, g: fg.g, b: fg.b, a: 1 };
  const bgA = bg.a ?? 1;
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
    a: a + bgA * (1 - a),
  };
}

export function relativeLuminance(rgb) {
  const lin = (c) => {
    const v = Math.max(0, Math.min(1, c / 255));
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
}

export function contrastRatio(fgInput, bgInput) {
  const bg = typeof bgInput === 'string' ? parseColor(bgInput) : bgInput;
  const fgRaw = typeof fgInput === 'string' ? parseColor(fgInput) : fgInput;
  if (!fgRaw || !bg) return null;
  const fg = (fgRaw.a ?? 1) < 1 ? compositeOver(fgRaw, bg) : fgRaw;
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function extractCssBlockBody(cssText, headerRegex) {
  const blocks = [];
  let match;
  while ((match = headerRegex.exec(cssText)) !== null) {
    const openBrace = cssText.indexOf('{', match.index);
    if (openBrace === -1) continue;
    let depth = 1;
    let i = openBrace + 1;
    while (i < cssText.length && depth > 0) {
      if (cssText[i] === '{') depth++;
      else if (cssText[i] === '}') depth--;
      i++;
    }
    if (depth === 0) {
      blocks.push(cssText.slice(openBrace + 1, i - 1));
    }
  }
  return blocks;
}

function parseDeclarations(body) {
  const map = new Map();
  const clean = body.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const decl of clean.split(';')) {
    const idx = decl.indexOf(':');
    if (idx === -1) continue;
    const prop = decl.slice(0, idx).trim();
    const val = decl.slice(idx + 1).trim();
    if (prop && val) map.set(prop, val);
  }
  return map;
}

export function parseCssThemes(cssText) {
  const stripped = stripCommentsAndDataUris(cssText, '.css');
  const rootBodies = extractCssBlockBody(stripped, /(?:^|\n)\s*:root\s*\{/g);
  const darkBodies = extractCssBlockBody(stripped, /(?:^|\n)\s*\.dark\s*\{/g);
  const themeBodies = extractCssBlockBody(stripped, /(?:^|\n)\s*@theme(?:\s+inline)?\s*\{/g);

  const rootVars = new Map();
  for (const b of rootBodies) {
    for (const [k, v] of parseDeclarations(b)) rootVars.set(k, v);
  }
  const darkVars = new Map();
  for (const b of darkBodies) {
    for (const [k, v] of parseDeclarations(b)) darkVars.set(k, v);
  }
  const themeVars = new Map();
  for (const b of themeBodies) {
    for (const [k, v] of parseDeclarations(b)) themeVars.set(k, v);
  }

  const ruleBodies = {};
  const ruleMatchers = [
    ['btnAccent', /(?:^|\n)\s*\.btn-accent\s*\{/g],
    ['btnGhost', /(?:^|\n)\s*\.btn-ghost\s*\{/g],
    ['sfCard', /(?:^|\n)\s*\.sf-card\s*\{/g],
    ['sfCardHover', /(?:^|\n)\s*\.sf-card-hover\s*\{/g],
    ['sfInput', /(?:^|\n)\s*\.sf-input\s*\{/g],
    ['divideDef', /(?:^|\n)\s*\.divide-def[^{]*\{/g],
    ['navActive', /(?:^|\n)\s*\.nav-active\s*\{/g],
    ['darkNavActive', /(?:^|\n)\s*\.dark\s+\.nav-active\s*\{/g],
  ];
  for (const [name, rx] of ruleMatchers) {
    const bodies = extractCssBlockBody(stripped, rx);
    ruleBodies[name] = bodies.map((b) => parseDeclarations(b));
  }

  return {
    stripped,
    rootVars,
    darkVars,
    themeVars,
    ruleBodies,
    hasCustomVariantDark: /@custom-variant\s+dark\b/.test(stripped),
  };
}

export function resolveCssVar(expr, scopeVars, rootVars, seen = new Set()) {
  if (!expr || typeof expr !== 'string') return { value: expr, cycle: false, unresolved: [] };
  let cycle = false;
  const unresolved = [];

  function resolveOne(input, stack) {
    let result = '';
    let i = 0;
    while (i < input.length) {
      if (input.startsWith('var(', i)) {
        let depth = 1;
        let j = i + 4;
        while (j < input.length && depth > 0) {
          if (input[j] === '(') depth++;
          else if (input[j] === ')') depth--;
          j++;
        }
        if (depth === 0) {
          const inner = input.slice(i + 4, j - 1);
          const commaIdx = (() => {
            let d = 0;
            for (let k = 0; k < inner.length; k++) {
              if (inner[k] === '(') d++;
              else if (inner[k] === ')') d--;
              else if (inner[k] === ',' && d === 0) return k;
            }
            return -1;
          })();
          const varName = (commaIdx === -1 ? inner : inner.slice(0, commaIdx)).trim();
          const fallback = commaIdx === -1 ? null : inner.slice(commaIdx + 1).trim();

          if (stack.has(varName)) {
            cycle = true;
            result += input.slice(i, j);
          } else {
            const rawVal = scopeVars?.get(varName) ?? rootVars?.get(varName);
            if (rawVal !== undefined) {
              const nextStack = new Set(stack);
              nextStack.add(varName);
              result += resolveOne(rawVal, nextStack);
            } else if (fallback !== null) {
              result += resolveOne(fallback, stack);
            } else {
              unresolved.push(varName);
              result += input.slice(i, j);
            }
          }
          i = j;
          continue;
        }
      }
      result += input[i];
      i++;
    }
    return result;
  }

  const value = resolveOne(expr.trim(), seen);
  return { value, cycle, unresolved };
}

export function resolveThemeColor(varName, scopeVars, rootVars) {
  const res = resolveCssVar(`var(${varName})`, scopeVars, rootVars);
  if (res.cycle || res.unresolved.length > 0) return null;
  return parseColor(res.value);
}

export function extractUsedCssVars(text) {
  const vars = [];
  const re = /var\(\s*(--[a-zA-Z0-9-_]+)\s*(?:,|\))/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    vars.push({ name: m[1], line: getLineNumber(text, m.index) });
  }
  return vars;
}

export function scanPaletteHexViolations(files, cssThemes = null) {
  const violations = [];
  const indexCssFile = files.find((f) => f.relPath === 'src/index.css');
  const parsedThemes = cssThemes || (indexCssFile ? parseCssThemes(indexCssFile.content) : null);

  const allowedResolvedHexes = new Set([...BASE_PALETTE_HEXES, '#ffffff', '#000000']);
  if (parsedThemes) {
    for (const map of [parsedThemes.rootVars, parsedThemes.darkVars, parsedThemes.themeVars]) {
      for (const [, val] of map) {
        const res = resolveCssVar(val, map, parsedThemes.rootVars);
        const c = parseColor(res.value);
        if (c && isPaletteFamilyColor(c.r, c.g, c.b)) {
          allowedResolvedHexes.add(rgbToHex6(c.r, c.g, c.b));
        }
      }
    }
  }

  for (const file of files) {
    const parsed = file.ext === '.js' || file.ext === '.jsx' ? parseAst(file.content, file.filePath) : null;
    const cleaned = stripCommentsAndDataUris(file.content, file.ext, parsed?.ast);

    const hexRe = /(?:^|[\s:,(["'`])(#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8}))\b/g;
    let m;
    while ((m = hexRe.exec(cleaned)) !== null) {
      const rawHex = m[1];
      const norm = normalizeHex(rawHex);
      const rgbHex = norm.length >= 7 ? norm.slice(0, 7) : norm;
      const line = getLineNumber(cleaned, m.index + (m[0].length - rawHex.length));
      const c = parseColor(norm);
      if (!c) continue;

      if (OFF_THEME_HEX_DENYLIST.has(rgbHex)) {
        violations.push({
          file: file.relPath,
          line,
          token: rawHex,
          reason: 'explicit off-theme hex denylist',
        });
        continue;
      }

      if (file.ext === '.css') {
        if (!isPaletteFamilyColor(c.r, c.g, c.b)) {
          violations.push({
            file: file.relPath,
            line,
            token: rawHex,
            reason: 'off-palette hue/saturation in CSS',
          });
        }
      } else {
        if (!allowedResolvedHexes.has(rgbHex) && !isPaletteFamilyColor(c.r, c.g, c.b)) {
          violations.push({
            file: file.relPath,
            line,
            token: rawHex,
            reason: 'off-palette hex literal in JS/JSX',
          });
        } else if (!allowedResolvedHexes.has(rgbHex)) {
          violations.push({
            file: file.relPath,
            line,
            token: rawHex,
            reason: 'hex not in 5-color palette or index.css theme tokens',
          });
        }
      }
    }

    const rgbRe = /rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*[\d.]+)?\s*\)/gi;
    while ((m = rgbRe.exec(cleaned)) !== null) {
      const r = Number(m[1]);
      const g = Number(m[2]);
      const b = Number(m[3]);
      if ([r, g, b].some((n) => Number.isNaN(n) || n > 255)) continue;
      if (!isPaletteFamilyColor(r, g, b)) {
        violations.push({
          file: file.relPath,
          line: getLineNumber(cleaned, m.index),
          token: m[0],
          reason: `off-palette RGB (${rgbToHex6(r, g, b)})`,
        });
      }
    }
  }

  return violations;
}

export function walkAst(node, visitor, parent = null, grandparent = null) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) walkAst(item, visitor, parent, grandparent);
    return;
  }
  if (!node.type) return;
  visitor(node, parent, grandparent);
  for (const key of Object.keys(node)) {
    if (key === 'loc' || key === 'start' || key === 'end' || key === 'comments' || key === 'extra') continue;
    const child = node[key];
    if (child && typeof child === 'object') {
      walkAst(child, visitor, node, parent);
    }
  }
}

function getPropertyKeyName(prop) {
  if (!prop || prop.type !== 'ObjectProperty') return null;
  if (prop.key.type === 'Identifier') return prop.key.name;
  if (prop.key.type === 'StringLiteral') return prop.key.value;
  return null;
}

function isInsideSkippedContext(node, parent, _grandparent, relPath) {
  if (relPath.endsWith('seedData.js') && parent?.type === 'ObjectProperty' && parent.value === node) {
    const keyName = getPropertyKeyName(parent);
    if (keyName && SEED_PROSE_KEYS.has(keyName)) return true;
  }
  if (parent?.type === 'ObjectProperty' && parent.key === node && !parent.computed) {
    return true;
  }
  if (parent?.type === 'BinaryExpression' && (parent.operator === '===' || parent.operator === '!==' || parent.operator === '==' || parent.operator === '!=')) {
    return true;
  }
  if (
    parent?.type === 'CallExpression' &&
    parent.callee?.type === 'MemberExpression' &&
    parent.callee.property?.type === 'Identifier' &&
    ['startsWith', 'endsWith', 'includes', 'replace', 'replaceAll', 'match', 'indexOf'].includes(parent.callee.property.name) &&
    parent.arguments.includes(node)
  ) {
    return true;
  }
  return false;
}

export function scanTailwindColorViolations(files) {
  const violations = [];

  for (const file of files) {
    if (file.ext !== '.js' && file.ext !== '.jsx') continue;
    const { ast } = parseAst(file.content, file.filePath);

    if (ast) {
      walkAst(ast, (node, parent, grandparent) => {
        if (node.type !== 'StringLiteral' && node.type !== 'TemplateElement') return;
        if (isInsideSkippedContext(node, parent, grandparent, file.relPath)) return;

        const text = node.type === 'StringLiteral' ? node.value : (node.value?.raw ?? '');
        if (!text || typeof text !== 'string') return;
        const baseLine = node.loc?.start?.line ?? 1;
        const lines = text.split('\n');
        lines.forEach((lineText, idx) => {
          const tokens = lineText.trim().split(/\s+/);
          for (const tok of tokens) {
            const cleanTok = tok.replace(/^["'`(]+|["'`),;]+$/g, '');
            if (cleanTok && TAILWIND_COLOR_CLASS_RE.test(cleanTok)) {
              violations.push({
                file: file.relPath,
                line: baseLine + idx,
                token: cleanTok,
              });
            }
          }
        });
      });
    } else {
      const cleaned = stripCommentsAndDataUris(file.content, file.ext, null);
      let m;
      TAILWIND_COLOR_TOKEN_GLOBAL_RE.lastIndex = 0;
      while ((m = TAILWIND_COLOR_TOKEN_GLOBAL_RE.exec(cleaned)) !== null) {
        violations.push({
          file: file.relPath,
          line: getLineNumber(cleaned, m.index),
          token: m[1],
        });
      }
    }
  }

  return violations;
}

function extractTextFromAttrValue(valNode) {
  if (!valNode) return '';
  if (valNode.type === 'StringLiteral') return valNode.value;
  if (valNode.type === 'JSXExpressionContainer') {
    const expr = valNode.expression;
    if (expr.type === 'StringLiteral') return expr.value;
    if (expr.type === 'TemplateLiteral') {
      return expr.quasis.map((q) => q.value.raw).join(' ');
    }
  }
  return '';
}

function getAllStringsInNode(node) {
  const parts = [];
  walkAst(node, (n) => {
    if (n.type === 'StringLiteral') parts.push(n.value);
    else if (n.type === 'TemplateElement') parts.push(n.value.raw);
  });
  return parts.join(' ');
}

export function inspectJsxIssues(ast, filePath, code = '') {
  const issues = {
    stringStyles: [],
    nonObjectStyles: [],
    mangledClassNames: [],
    classAttrs: [],
    darkLayoutVariants: [],
    ringColorProps: [],
    divideYWithBorderColor: [],
    borderShorthandOverwrites: [],
    invisibleWhiteButtons: [],
    hardcodedAccentWhiteText: [],
  };

  if (!ast) {
    const cleaned = stripCommentsAndDataUris(code, '.jsx', null);
    let m;
    const strStyleRe = /\bstyle=(["'])([^"']*)\1/g;
    while ((m = strStyleRe.exec(cleaned)) !== null) {
      issues.stringStyles.push({ file: filePath, line: getLineNumber(cleaned, m.index), token: m[0] });
    }
    const mangledRe = /className=(["'`])[^"'`\n]*style=\{\{/g;
    while ((m = mangledRe.exec(cleaned)) !== null) {
      issues.mangledClassNames.push({ file: filePath, line: getLineNumber(cleaned, m.index), token: m[0] });
    }
    const darkLayoutRe = /\bdark:(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|flex|grid|rounded|w-|h-|text-(?:xs|sm|base|lg|xl|2xl))[a-zA-Z0-9-]*\b/g;
    while ((m = darkLayoutRe.exec(cleaned)) !== null) {
      issues.darkLayoutVariants.push({ file: filePath, line: getLineNumber(cleaned, m.index), token: m[0] });
    }
    const ringColorRe = /\bringColor\s*:/g;
    while ((m = ringColorRe.exec(cleaned)) !== null) {
      issues.ringColorProps.push({ file: filePath, line: getLineNumber(cleaned, m.index), token: 'ringColor' });
    }
    return issues;
  }

  walkAst(ast, (node) => {
    if (node.type === 'JSXAttribute') {
      const attrName = node.name?.name;
      if (attrName === 'class') {
        issues.classAttrs.push({
          file: filePath,
          line: node.loc?.start?.line ?? 1,
          token: 'class="..."',
        });
      }

      if (attrName === 'style') {
        if (node.value?.type === 'StringLiteral') {
          issues.stringStyles.push({
            file: filePath,
            line: node.loc?.start?.line ?? 1,
            token: `style="${node.value.value}"`,
          });
        } else if (node.value?.type === 'JSXExpressionContainer') {
          const expr = node.value.expression;
          if (
            expr.type === 'StringLiteral' ||
            expr.type === 'TemplateLiteral' ||
            expr.type === 'NumericLiteral' ||
            expr.type === 'BooleanLiteral'
          ) {
            issues.nonObjectStyles.push({
              file: filePath,
              line: node.loc?.start?.line ?? 1,
              token: `style={${expr.type}}`,
            });
          }
        }
      }

      if (attrName === 'className') {
        const allText = getAllStringsInNode(node.value);
        if (/style=\{\{|style=["']|background\s*:\s*var\(/i.test(allText)) {
          issues.mangledClassNames.push({
            file: filePath,
            line: node.loc?.start?.line ?? 1,
            token: allText.slice(0, 80),
          });
        }
        const darkMatch = allText.match(
          /\bdark:(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|flex|grid|rounded|w-|h-|text-(?:xs|sm|base|lg|xl|2xl))[a-zA-Z0-9-]*/g
        );
        if (darkMatch) {
          for (const tok of darkMatch) {
            issues.darkLayoutVariants.push({
              file: filePath,
              line: node.loc?.start?.line ?? 1,
              token: tok,
            });
          }
        }
      }
    }

    if (node.type === 'ObjectProperty') {
      const k = getPropertyKeyName(node);
      if (k === 'ringColor') {
        issues.ringColorProps.push({
          file: filePath,
          line: node.loc?.start?.line ?? 1,
          token: 'ringColor',
        });
      }
    }

    if (node.type === 'JSXOpeningElement') {
      const tagName = node.name?.type === 'JSXIdentifier' ? node.name.name : null;
      const classAttr = node.attributes.find((a) => a.type === 'JSXAttribute' && a.name?.name === 'className');
      const styleAttr = node.attributes.find((a) => a.type === 'JSXAttribute' && a.name?.name === 'style');

      const classStr = classAttr ? getAllStringsInNode(classAttr.value) : '';
      const styleProps = new Map();
      if (styleAttr?.value?.type === 'JSXExpressionContainer') {
        walkAst(styleAttr.value.expression, (n) => {
          if (n.type === 'ObjectProperty') {
            const k = getPropertyKeyName(n);
            if (k) {
              const v = n.value?.type === 'StringLiteral' ? n.value.value : getAllStringsInNode(n.value);
              styleProps.set(k, v);
            }
          }
        });
      }

      if (/\bdivide-y\b/.test(classStr) && styleProps.has('borderColor')) {
        issues.divideYWithBorderColor.push({
          file: filePath,
          line: node.loc?.start?.line ?? 1,
          token: 'divide-y + style.borderColor',
        });
      }

      if (/\bborder-l-(?:\d+|\[|[a-z]+)/.test(classStr) && styleProps.has('border')) {
        issues.borderShorthandOverwrites.push({
          file: filePath,
          line: node.loc?.start?.line ?? 1,
          token: 'border-l-* overwritten by style.border',
        });
      }

      const hasBgClass =
        /\bbg-[^\s]+|\bbtn-accent\b|\bbtn-ghost\b/.test(classStr) ||
        /\bbg-[a-z]/.test(extractTextFromAttrValue(classAttr?.value));
      const hasInlineBg = styleProps.has('background') || styleProps.has('backgroundColor');
      const hasTextWhiteClass = /\btext-white\b/.test(classStr);
      const inlineColor = (styleProps.get('color') || '').toLowerCase().trim();
      const hasInlineWhite = inlineColor === '#fff' || inlineColor === '#ffffff' || inlineColor === 'white';

      if (tagName === 'button' && hasTextWhiteClass && !hasBgClass && !hasInlineBg) {
        const hasDynamicExpr =
          classAttr?.value?.type === 'JSXExpressionContainer' &&
          classAttr.value.expression?.type === 'TemplateLiteral' &&
          classAttr.value.expression.expressions.length > 0;
        if (!hasDynamicExpr) {
          issues.invisibleWhiteButtons.push({
            file: filePath,
            line: node.loc?.start?.line ?? 1,
            token: classStr.trim().slice(0, 80),
          });
        }
      }

      const usesAccentBg =
        /\bbg-accent\b|\bbtn-accent\b/.test(classStr) ||
        (styleProps.get('background') || '').includes('var(--accent)') ||
        (styleProps.get('backgroundColor') || '').includes('var(--accent)');
      if (usesAccentBg && (hasTextWhiteClass || hasInlineWhite)) {
        issues.hardcodedAccentWhiteText.push({
          file: filePath,
          line: node.loc?.start?.line ?? 1,
          token: hasTextWhiteClass ? 'text-white on var(--accent)' : `color: ${inlineColor} on var(--accent)`,
        });
      }
    }

    if (node.type === 'JSXElement') {
      const opening = node.openingElement;
      const classAttr = opening.attributes.find((a) => a.type === 'JSXAttribute' && a.name?.name === 'className');
      const styleAttr = opening.attributes.find((a) => a.type === 'JSXAttribute' && a.name?.name === 'style');
      const classStr = classAttr ? getAllStringsInNode(classAttr.value) : '';
      let inlineBg = '';
      if (styleAttr?.value?.type === 'JSXExpressionContainer') {
        walkAst(styleAttr.value.expression, (n) => {
          if (n.type === 'ObjectProperty') {
            const k = getPropertyKeyName(n);
            if (k === 'background' || k === 'backgroundColor') {
              inlineBg += ' ' + getAllStringsInNode(n.value);
            }
          }
        });
      }
      const usesAccentBg = /\bbg-accent\b|\bbtn-accent\b/.test(classStr) || inlineBg.includes('var(--accent)');
      if (usesAccentBg) {
        for (const child of node.children || []) {
          if (child.type === 'JSXElement') {
            const cClassAttr = child.openingElement.attributes.find((a) => a.type === 'JSXAttribute' && a.name?.name === 'className');
            const cClassStr = cClassAttr ? getAllStringsInNode(cClassAttr.value) : '';
            if (/\btext-white\b/.test(cClassStr) && !/\bbg-/.test(cClassStr)) {
              issues.hardcodedAccentWhiteText.push({
                file: filePath,
                line: child.openingElement.loc?.start?.line ?? 1,
                token: 'child text-white inside var(--accent)',
              });
            }
          }
        }
      }
    }
  });

  return issues;
}

export function formatViolations(items, max = 5) {
  if (!items || items.length === 0) return 'none';
  const shown = items.slice(0, max).map((v) => `${v.file}:${v.line} [${v.token}${v.reason ? ` - ${v.reason}` : ''}]`);
  return items.length > max ? `${shown.join('; ')} (+${items.length - max} more)` : shown.join('; ');
}

export async function runCheck(meta, fn) {
  try {
    const result = await fn();
    if (result && typeof result === 'object' && 'status' in result) {
      return { ...meta, status: result.status, details: result.details || '' };
    }
    return { ...meta, status: 'PASS', details: typeof result === 'string' ? result : 'OK' };
  } catch (err) {
    return { ...meta, status: 'FAIL', details: err?.message || String(err) };
  }
}

export function assertPass(cond, details) {
  return { status: cond ? 'PASS' : 'FAIL', details };
}
