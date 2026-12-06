import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  assertPass,
  BASE_PALETTE_HEXES,
  CLIENT_DIR,
  compositeOver,
  contrastRatio,
  esbuildCheck,
  formatViolations,
  loadVite,
  parseColor,
  REPO_ROOT,
  resolveThemeColor,
  runCheck,
  scanPaletteHexViolations,
  scanTailwindColorViolations,
  stripCommentsAndDataUris,
  VITE_CONFIG_PATH,
} from '../lib/test-utils.mjs';

const SPA_ROUTES = [
  '/',
  '/login',
  '/register',
  '/app/overview',
  '/app/board',
  '/app/backlog',
  '/app/analytics',
  '/app/team',
  '/app/settings',
];

const BACKEND_DIR_NAMES = new Set([
  'server',
  'backend',
  'api',
  'routes',
  'models',
  'controllers',
  'middleware',
  'middlewares',
]);

const BACKEND_PACKAGES = [
  'express',
  'mongoose',
  'mongodb',
  'cors',
  'dotenv',
  'jsonwebtoken',
  'bcryptjs',
  'pg',
  'sequelize',
  'prisma',
];

const EXPECTED_ROOT_ENTRIES = new Set(['client', 'README.md', 'BACKEND_API_CONTRACT.md', '.gitignore']);

export async function runTier4(ctx) {
  const { paths, jsxIssuesCache, cssThemes, buildResult } = ctx;
  const results = [];
  const getFile = (rel) => paths.byRelPath[rel];

  // T4-01: Clean Production Vite Build & Asset Manifest
  results.push(
    await runCheck({ id: 'T4-01', tier: 4, feature: 'Scenario-1', name: 'Clean production Vite build & asset manifest integrity' }, () => {
      if (!buildResult?.ok) {
        return assertPass(false, `Vite build failed: ${buildResult?.error || 'unknown error'}`);
      }
      const indexHtmlPath = path.join(buildResult.outDir, 'index.html');
      const assetsDir = path.join(buildResult.outDir, 'assets');
      if (!fs.existsSync(indexHtmlPath) || !fs.existsSync(assetsDir)) {
        return assertPass(false, `Missing index.html or assets/ in ${buildResult.outDir}`);
      }
      const assetFiles = fs.readdirSync(assetsDir);
      const jsFiles = assetFiles.filter((f) => f.endsWith('.js'));
      const cssFiles = assetFiles.filter((f) => f.endsWith('.css'));
      if (jsFiles.length === 0 || cssFiles.length === 0) {
        return assertPass(false, `Missing compiled JS/CSS assets (js=${jsFiles.length}, css=${cssFiles.length})`);
      }
      const emptyAssets = [...jsFiles, ...cssFiles].filter((f) => fs.statSync(path.join(assetsDir, f)).size === 0);
      return assertPass(
        emptyAssets.length === 0,
        emptyAssets.length === 0
          ? `Built index.html + ${jsFiles.length} JS + ${cssFiles.length} CSS asset(s) in ${path.basename(buildResult.outDir)}`
          : `Empty built assets: ${emptyAssets.join(', ')}`
      );
    })
  );

  // T4-02: Live vite preview HTTP smoke across all 9 SPA routes + asset Content-Type assertions
  results.push(
    await runCheck({ id: 'T4-02', tier: 4, feature: 'Scenario-2', name: 'Live vite preview HTTP 200 & Content-Type across all 9 SPA routes + assets' }, async () => {
      if (!buildResult?.ok) {
        return assertPass(false, `Skipped preview smoke because build failed: ${buildResult?.error}`);
      }
      const vite = await loadVite();
      const logger = vite.createLogger('silent', { allowClearScreen: false });
      const server = await vite.preview({
        root: CLIENT_DIR,
        configFile: VITE_CONFIG_PATH,
        customLogger: logger,
        logLevel: 'silent',
        preview: { port: 0, host: '127.0.0.1', open: false },
        build: { outDir: buildResult.outDir },
      });

      try {
        const addr = server.httpServer?.address();
        const port = typeof addr === 'object' && addr ? addr.port : null;
        if (!port) return assertPass(false, 'vite.preview did not bind a valid TCP port');
        const baseUrl = `http://127.0.0.1:${port}`;
        const failures = [];
        let rootHtml = '';

        for (const route of SPA_ROUTES) {
          const res = await fetch(`${baseUrl}${route}`);
          const ct = res.headers.get('content-type') || '';
          const body = await res.text();
          if (route === '/') rootHtml = body;
          if (res.status !== 200) failures.push(`${route}->HTTP ${res.status}`);
          else if (!ct.includes('text/html')) failures.push(`${route}->Content-Type "${ct}"`);
          else if (!body.includes('<div id="root"></div>')) failures.push(`${route}->missing #root mount`);
        }

        const scriptSrcs = [...rootHtml.matchAll(/<script[^>]+src=["']([^"']+\.js[^"']*)["']/gi)].map((m) => m[1]);
        const styleHrefs = [...rootHtml.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]+href=["']([^"']+\.css[^"']*)["']/gi)].map((m) => m[1]);
        const styleHrefsAlt = [...rootHtml.matchAll(/<link[^>]+href=["']([^"']+\.css[^"']*)["'][^>]+rel=["']stylesheet["']/gi)].map((m) => m[1]);
        const cssPaths = [...new Set([...styleHrefs, ...styleHrefsAlt])];

        if (scriptSrcs.length === 0) failures.push('No <script src="...js"> found in built index.html');
        if (cssPaths.length === 0) failures.push('No <link rel="stylesheet" href="...css"> found in built index.html');

        for (const jsPath of scriptSrcs) {
          const res = await fetch(`${baseUrl}${jsPath.startsWith('/') ? jsPath : `/${jsPath}`}`);
          const ct = res.headers.get('content-type') || '';
          const text = await res.text();
          if (res.status !== 200 || !ct.includes('javascript') || text.length === 0) {
            failures.push(`asset ${jsPath}->status=${res.status}, ct="${ct}", len=${text.length}`);
          }
        }
        for (const cssPath of cssPaths) {
          const res = await fetch(`${baseUrl}${cssPath.startsWith('/') ? cssPath : `/${cssPath}`}`);
          const ct = res.headers.get('content-type') || '';
          const text = await res.text();
          if (res.status !== 200 || !ct.includes('text/css') || text.length === 0) {
            failures.push(`asset ${cssPath}->status=${res.status}, ct="${ct}", len=${text.length}`);
          }
        }

        return assertPass(
          failures.length === 0,
          failures.length === 0
            ? `All 9 SPA routes (text/html) + ${scriptSrcs.length} JS + ${cssPaths.length} CSS assets returned 200 OK on 127.0.0.1:${port}`
            : failures.join('; ')
        );
      } finally {
        server.httpServer?.closeAllConnections?.();
        await server.close();
      }
    })
  );

  // T4-03: Compiled CSS & JS Bundle Verification
  results.push(
    await runCheck({ id: 'T4-03', tier: 4, feature: 'Scenario-3', name: 'Compiled CSS & JS bundle token, route & utility verification' }, () => {
      if (!buildResult?.ok) {
        return assertPass(false, `Skipped bundle verification because build failed: ${buildResult?.error}`);
      }
      const assetsDir = path.join(buildResult.outDir, 'assets');
      const files = fs.readdirSync(assetsDir);
      const cssContent = files
        .filter((f) => f.endsWith('.css'))
        .map((f) => fs.readFileSync(path.join(assetsDir, f), 'utf8'))
        .join('\n');
      const jsContent = files
        .filter((f) => f.endsWith('.js'))
        .map((f) => fs.readFileSync(path.join(assetsDir, f), 'utf8'))
        .join('\n');

      const issues = [];
      for (const hex of BASE_PALETTE_HEXES) {
        if (!cssContent.toLowerCase().includes(hex)) issues.push(`CSS missing palette hex ${hex}`);
      }
      for (const cssVar of ['--accent-fg', '--header-bg', '--bg-base', '--bg-card', '--accent', '--sidebar-bg']) {
        if (!cssContent.includes(cssVar)) issues.push(`CSS missing ${cssVar}`);
      }
      for (const cls of ['.sf-card', '.btn-accent', '.divide-def', '.nav-active']) {
        if (!cssContent.includes(cls)) issues.push(`CSS missing ${cls}`);
      }

      const offThemeCssToken = cssContent.match(/--color-(?:indigo|violet|purple|fuchsia|pink|blue|sky|cyan|teal|emerald|green|lime|yellow|amber|orange|slate|zinc|neutral|stone|gray|red|rose)-\d+/);
      if (offThemeCssToken) issues.push(`Compiled CSS contains off-theme Tailwind token ${offThemeCssToken[0]}`);

      const legacyHexRe = /#(?:7c3aed|8b5cf6|6366f1|4e0128|f87171|09090b|fafaf9|a06040|4a6560|8a5540)\b/i;
      const cssLegacy = legacyHexRe.exec(cssContent);
      if (cssLegacy) issues.push(`Compiled CSS contains legacy hex ${cssLegacy[0]}`);
      const jsLegacy = legacyHexRe.exec(jsContent);
      if (jsLegacy) issues.push(`Compiled JS contains legacy hex ${jsLegacy[0]}`);

      const allJsxSrc = paths.jsFiles.map((f) => stripCommentsAndDataUris(f.content, f.ext)).join('\n');
      const customClasses = ['bg-surface', 'bg-subtle', 'hover:bg-subtle', 'border-line', 'text-ink', 'text-ink-muted', 'ring-accent', 'divide-def', 'sf-card', 'sf-input', 'btn-accent', 'btn-ghost'];
      for (const cls of customClasses) {
        const escapedUsage = cls.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp(`(?:^|[\\s\`'"(])${escapedUsage}(?=$|[\\s\`'")])`).test(allJsxSrc)) {
          const cssEscaped = cls.replace(':', '\\:');
          if (!cssContent.includes(`.${cssEscaped}`)) {
            issues.push(`Used class "${cls}" missing from compiled CSS`);
          }
        }
      }

      for (const seg of ['/login', '/register', 'overview', 'board', 'backlog', 'analytics', 'team', 'settings']) {
        if (!jsContent.includes(seg)) issues.push(`Compiled JS missing route segment "${seg}"`);
      }

      return assertPass(issues.length === 0, issues.length === 0 ? 'Compiled CSS & JS bundles verified cleanly' : issues.join('; '));
    })
  );

  // T4-04: Global Zero-Off-Theme Palette Audit Across All 29 Files + index.html
  results.push(
    await runCheck({ id: 'T4-04', tier: 4, feature: 'Scenario-4', name: 'Global zero-off-theme palette audit across all 29 src files & index.html' }, () => {
      const tw = scanTailwindColorViolations(paths.jsFiles);
      const hex = scanPaletteHexViolations(
        [...paths.srcFiles, { filePath: paths.indexHtmlPath, relPath: 'index.html', ext: '.html', content: paths.indexHtml }],
        cssThemes
      );
      const all = [...tw, ...hex];
      return assertPass(all.length === 0, all.length === 0 ? `All ${paths.srcFiles.length + 1} files strictly on 5-color palette` : formatViolations(all, 8));
    })
  );

  // T4-05: Anti-AI-Cliché Visual Rubric Audit
  results.push(
    await runCheck({ id: 'T4-05', tier: 4, feature: 'Scenario-5', name: 'Anti-AI-cliché visual rubric audit across all pages & components' }, () => {
      const hits = [];
      for (const f of paths.srcFiles) {
        const cleaned = stripCommentsAndDataUris(f.content, f.ext);
        if (/\bblur-(?:2xl|3xl)\b/.test(cleaned)) hits.push(`${f.relPath}: blur-2xl/3xl`);
        if (/\banimate-(?:pulse|ping|bounce)\b/.test(cleaned)) hits.push(`${f.relPath}: animate-pulse/ping/bounce`);
        if (/bg-red-400/.test(cleaned) && /bg-yellow-400/.test(cleaned)) hits.push(`${f.relPath}: macOS traffic-light dots`);
        if (/\bbg-gradient-to-/.test(cleaned)) hits.push(`${f.relPath}: bg-gradient-to-*`);
        const gradMatches = cleaned.matchAll(/(?:linear|radial)-gradient\(([^)]+)\)/gi);
        for (const gm of gradMatches) {
          const stopCount = (gm[1].match(/#[0-9a-f]{3,8}|rgba?\([^)]+\)|var\(--[^)]+\)/gi) || []).length;
          if (stopCount >= 3) hits.push(`${f.relPath}: multi-stop (${stopCount}) gradient`);
        }
      }
      return assertPass(hits.length === 0, hits.length === 0 ? '0 AI visual clichés detected across client/src/' : hits.join('; '));
    })
  );

  // T4-06: Full-App Light & Dark Mode WCAG 2.1 Contrast & Header Polarity
  results.push(
    await runCheck({ id: 'T4-06', tier: 4, feature: 'Scenario-6', name: 'Full-app light & dark WCAG 2.1 contrast & header polarity audit' }, () => {
      const issues = [];
      for (const [mode, scope] of [['light', cssThemes.rootVars], ['dark', cssThemes.darkVars]]) {
        const bgBase = resolveThemeColor('--bg-base', scope, cssThemes.rootVars);
        const bgCard = resolveThemeColor('--bg-card', scope, cssThemes.rootVars);
        const txt = resolveThemeColor('--text-primary', scope, cssThemes.rootVars);
        const accent = resolveThemeColor('--accent', scope, cssThemes.rootVars);
        const accentFg = resolveThemeColor('--accent-fg', scope, cssThemes.rootVars);
        const sbBg = resolveThemeColor('--sidebar-bg', scope, cssThemes.rootVars);
        const sbTxt = resolveThemeColor('--sidebar-text', scope, cssThemes.rootVars);
        const sbActBg = resolveThemeColor('--sidebar-active', scope, cssThemes.rootVars);
        const sbActTxt = resolveThemeColor('--sidebar-active-text', scope, cssThemes.rootVars);

        const checks = [
          ['text-primary/bg-base', txt && bgBase ? contrastRatio(txt, bgBase) : null],
          ['text-primary/bg-card', txt && bgCard ? contrastRatio(txt, bgCard) : null],
          ['accent-fg/accent', accentFg && accent ? contrastRatio(accentFg, accent) : null],
          ['sidebar-text/sidebar-bg', sbTxt && sbBg ? contrastRatio(sbTxt, sbBg) : null],
          [
            'sidebar-active-text/sidebar-active',
            sbActTxt && sbBg && sbActBg ? contrastRatio(sbActTxt, sbActBg.a < 1 ? compositeOver(sbActBg, sbBg) : sbActBg) : null,
          ],
        ];
        for (const [label, cr] of checks) {
          if (!cr || cr < 4.5) issues.push(`${mode} ${label}=${cr?.toFixed(2) ?? 'missing'}`);
        }
      }

      for (const f of paths.jsFiles) {
        const j = jsxIssuesCache.get(f.relPath);
        if (j?.hardcodedAccentWhiteText?.length) issues.push(formatViolations(j.hardcodedAccentWhiteText));
      }

      const lpHeader = /<header[\s\S]*?>/.exec(stripCommentsAndDataUris(getFile('src/pages/LandingPage.jsx').content, '.jsx'))?.[0] || '';
      if (/rgba\(\s*236\s*,\s*235\s*,\s*228/.test(lpHeader)) issues.push('LandingPage header hardcodes light background');

      return assertPass(issues.length === 0, issues.length === 0 ? 'All light/dark WCAG >=4.5:1 pairs & header polarities pass' : issues.join('; '));
    })
  );

  // T4-07: Issue Lifecycle Visual Integrity
  results.push(
    await runCheck({ id: 'T4-07', tier: 4, feature: 'Scenario-7', name: 'End-to-end issue lifecycle visual integrity (constants->card->modals->charts)' }, () => {
      const files = [
        'src/utils/constants.js',
        'src/data/seedData.js',
        'src/components/issues/IssueCard.jsx',
        'src/components/issues/CreateIssueModal.jsx',
        'src/components/issues/IssueDetailModal.jsx',
        'src/components/charts/BurndownChart.jsx',
        'src/components/charts/VelocityChart.jsx',
        'src/components/charts/DistributionBar.jsx',
      ].map(getFile);
      const tw = scanTailwindColorViolations(files);
      const hex = scanPaletteHexViolations(files, cssThemes);
      const issues = [...tw.map((v) => `${v.file}:${v.line} ${v.token}`), ...hex.map((v) => `${v.file}:${v.line} ${v.token}`)];
      for (const f of files) {
        const esb = esbuildCheck(f.content, f.filePath);
        if (!esb.ok) issues.push(`${f.relPath}:${esb.line} ${esb.message}`);
        const j = jsxIssuesCache.get(f.relPath);
        if (j?.borderShorthandOverwrites?.length) issues.push(formatViolations(j.borderShorthandOverwrites));
      }
      return assertPass(issues.length === 0, issues.length === 0 ? 'Issue lifecycle components & charts visually coherent' : issues.slice(0, 6).join('; '));
    })
  );

  // T4-08: Legacy localStorage State Resilience
  results.push(
    await runCheck({ id: 'T4-08', tier: 4, feature: 'Scenario-8', name: 'Legacy localStorage state resilience (from-indigo-*/bg-indigo-* sanitization)' }, () => {
      const av = getFile('src/components/ui/Avatar.jsx').content;
      const wc = getFile('src/context/WorkspaceContext.jsx').content;
      const sp = getFile('src/pages/SettingsPage.jsx').content;
      const al = getFile('src/components/layout/AppLayout.jsx').content;
      const op = getFile('src/pages/OverviewPage.jsx').content;

      const avatarSafe =
        (/startsWith\(['"]from-['"]\)|indigo|LEGACY|sanitizeAvatar|resolveAvatar/i.test(av) ||
          /loadInitialWorkspace[\s\S]*?(?:from-|avatarColor|migrate)/i.test(wc)) &&
        !/from-indigo-500|bg-gradient-to-br/.test(av);

      const projectColorSafe =
        /loadInitialWorkspace[\s\S]*?(?:proj|projects|color|migrate)/i.test(wc) ||
        (/resolveProjectColor|sanitizeProjectColor|LEGACY_PROJECT|startsWith\(['"]bg-['"]\)/i.test(sp) &&
          /resolveProjectColor|sanitizeProjectColor|LEGACY_PROJECT|startsWith\(['"]bg-['"]\)/i.test(al) &&
          /resolveProjectColor|sanitizeProjectColor|LEGACY_PROJECT|startsWith\(['"]bg-['"]\)/i.test(op));

      const issues = [];
      if (!avatarSafe) issues.push('Missing legacy from-* avatarColor sanitizer');
      if (!projectColorSafe) issues.push('Missing legacy bg-indigo-*/bg-emerald-* proj.color migration/fallback');
      return assertPass(issues.length === 0, issues.length === 0 ? 'Legacy localStorage avatar & project colors safely handled' : issues.join('; '));
    })
  );

  // T4-09: Document Shell & Font Integrity
  results.push(
    await runCheck({ id: 'T4-09', tier: 4, feature: 'Scenario-9', name: 'Document shell & Google Fonts integrity (source + built index.html)' }, () => {
      const srcHtml = paths.indexHtml;
      const builtHtmlPath = buildResult?.ok ? path.join(buildResult.outDir, 'index.html') : null;
      const builtHtml = builtHtmlPath && fs.existsSync(builtHtmlPath) ? fs.readFileSync(builtHtmlPath, 'utf8') : null;
      const issues = [];
      if (!/<title>.*SprintForge.*<\/title>/i.test(srcHtml)) issues.push('Missing SprintForge <title>');
      if (!srcHtml.includes('<div id="root"></div>')) issues.push('Missing #root in client/index.html');
      const inter = /family=Inter:wght@([0-9;]+)/.exec(srcHtml);
      const mono = /family=JetBrains\+Mono:wght@([0-9;]+)/.exec(srcHtml);
      if (!inter || !mono) issues.push('Missing Inter/JetBrains Mono link');
      else {
        const w = new Set(inter[1].split(';'));
        const allJsx = paths.jsFiles.map((f) => stripCommentsAndDataUris(f.content, f.ext)).join('\n');
        if (/\bfont-black\b/.test(allJsx) && !w.has('900')) issues.push('Inter missing 900 weight');
        if (/\bfont-extrabold\b/.test(allJsx) && !w.has('800')) issues.push('Inter missing 800 weight');
        if (/\bfont-light\b/.test(allJsx) && !w.has('300')) issues.push('Inter missing 300 weight');
      }
      if (builtHtml && !builtHtml.includes('<div id="root"></div>')) issues.push('Built index.html missing #root');
      return assertPass(issues.length === 0, issues.length === 0 ? 'Document shell & Google Font weights verified' : issues.join('; '));
    })
  );

  // T4-10: Strict Frontend-Only Boundary Verification
  results.push(
    await runCheck({ id: 'T4-10', tier: 4, feature: 'Scenario-10', name: 'Strict frontend-only boundary verification (filesystem + conditional git)' }, () => {
      const violations = [];
      const rootEntries = fs.readdirSync(REPO_ROOT, { withFileTypes: true });
      for (const entry of rootEntries) {
        if (entry.isDirectory() && BACKEND_DIR_NAMES.has(entry.name.toLowerCase())) {
          violations.push(`Backend directory at root: ${entry.name}/`);
        } else if (!EXPECTED_ROOT_ENTRIES.has(entry.name) && !entry.name.startsWith('.')) {
          violations.push(`Unexpected root entry: ${entry.name}`);
        }
      }

      const clientEntries = fs.readdirSync(CLIENT_DIR, { withFileTypes: true });
      for (const entry of clientEntries) {
        if (entry.isDirectory() && BACKEND_DIR_NAMES.has(entry.name.toLowerCase())) {
          violations.push(`Backend directory in client/: ${entry.name}/`);
        }
      }

      for (const f of paths.srcFiles) {
        if (/\.(controller|model|route|server)\.(js|ts|mjs|cjs)$/i.test(f.relPath)) {
          violations.push(`Backend-named file in client/src: ${f.relPath}`);
        }
      }

      const pkg = JSON.parse(fs.readFileSync(path.join(CLIENT_DIR, 'package.json'), 'utf8'));
      const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
      for (const dep of BACKEND_PACKAGES) {
        if (dep in allDeps) violations.push(`Backend package "${dep}" in client/package.json`);
      }

      let gitNote = 'no .git repository (filesystem boundary verified)';
      try {
        const inside = execFileSync('git', ['rev-parse', '--is-inside-work-tree'], { cwd: REPO_ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
        if (inside === 'true') {
          const status = execFileSync('git', ['status', '--porcelain'], { cwd: REPO_ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
          const badPaths = status
            .split('\n')
            .map((l) => l.slice(3).trim())
            .filter((p) => p && !p.startsWith('client/'));
          if (badPaths.length) violations.push(`git modified outside client/: ${badPaths.join(', ')}`);
          gitNote = 'git status + filesystem verified';
        }
      } catch {
        // Not a git repository; filesystem scan is primary
      }

      return assertPass(violations.length === 0, violations.length === 0 ? `Frontend-only boundary intact (${gitNote})` : violations.join('; '));
    })
  );

  return results;
}
