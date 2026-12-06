import { pathToFileURL } from 'node:url';
import {
  assertPass,
  esbuildCheck,
  formatViolations,
  inspectJsxIssues,
  parseAst,
  parseCssThemes,
  resolveCssVar,
  runCheck,
  scanPaletteHexViolations,
  scanTailwindColorViolations,
  stripCommentsAndDataUris,
} from '../lib/test-utils.mjs';

const REQUIRED_THEME_VARS = [
  '--color-canvas',
  '--color-surface',
  '--color-subtle',
  '--color-line',
  '--color-ink',
  '--color-ink-muted',
  '--color-accent',
  '--color-accent-fg',
  '--color-taupe',
  '--color-slate-deep',
];

const REQUIRED_MODE_VARS = [
  '--bg-base',
  '--bg-card',
  '--bg-subtle',
  '--header-bg',
  '--sidebar-bg',
  '--sidebar-hover',
  '--sidebar-active',
  '--sidebar-border',
  '--border',
  '--border-strong',
  '--text-primary',
  '--text-secondary',
  '--text-muted',
  '--sidebar-text',
  '--sidebar-muted',
  '--sidebar-active-text',
  '--accent',
  '--accent-fg',
  '--accent-hover',
  '--accent-soft',
  '--accent-border',
  '--accent-secondary',
];

export async function runTier1(ctx) {
  const { paths, astCache, jsxIssuesCache, cssThemes } = ctx;
  const results = [];

  const getFile = (rel) => paths.byRelPath[rel];
  const fileCheck = (rel) => {
    const f = getFile(rel);
    if (!f) return { file: null, tw: [], hex: [], ast: null, jsx: null, esb: null };
    const tw = scanTailwindColorViolations([f]);
    const hex = scanPaletteHexViolations([f], cssThemes);
    const ast = astCache.get(rel)?.ast ?? null;
    const jsx = jsxIssuesCache.get(rel) ?? inspectJsxIssues(ast, rel, f.content);
    const esb = esbuildCheck(f.content, f.filePath);
    return { file: f, tw, hex, ast, jsx, esb };
  };

  // ── F1: Build & JSX Syntax Unblock (7 checks) ─────────────────────────
  results.push(
    await runCheck({ id: 'T1-F1-01', tier: 1, feature: 'F1', name: 'All JS/JSX files pass esbuild JSX transform' }, () => {
      const fails = [];
      for (const f of paths.jsFiles) {
        const res = esbuildCheck(f.content, f.filePath);
        if (!res.ok) fails.push(`${f.relPath}:${res.line ?? '?'} [${res.message}]`);
      }
      return assertPass(fails.length === 0, fails.length === 0 ? `All ${paths.jsFiles.length} JS/JSX files compile` : fails.join('; '));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F1-02', tier: 1, feature: 'F1', name: 'All JS/JSX files parse cleanly with @babel/parser' }, () => {
      const fails = [];
      for (const f of paths.jsFiles) {
        const parsed = astCache.get(f.relPath) || parseAst(f.content, f.filePath);
        if (parsed.error) fails.push(`${f.relPath}:${parsed.error.line ?? '?'} [${parsed.error.message}]`);
      }
      return assertPass(fails.length === 0, fails.length === 0 ? `All ${paths.jsFiles.length} JS/JSX files parsed` : fails.join('; '));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F1-03', tier: 1, feature: 'F1', name: 'Zero JSX string style="..." attributes across client/src/' }, () => {
      const hits = [];
      for (const f of paths.jsFiles) {
        const j = jsxIssuesCache.get(f.relPath);
        if (j?.stringStyles?.length) hits.push(...j.stringStyles);
      }
      return assertPass(hits.length === 0, hits.length === 0 ? '0 string style="..." attrs' : formatViolations(hits));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F1-04', tier: 1, feature: 'F1', name: 'Zero mangled className with embedded style={{ or CSS props' }, () => {
      const hits = [];
      for (const f of paths.jsFiles) {
        const j = jsxIssuesCache.get(f.relPath);
        if (j?.mangledClassNames?.length) hits.push(...j.mangledClassNames);
      }
      return assertPass(hits.length === 0, hits.length === 0 ? '0 mangled className attrs' : formatViolations(hits));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F1-05', tier: 1, feature: 'F1', name: 'Zero invalid React style property ringColor' }, () => {
      const hits = [];
      for (const f of paths.jsFiles) {
        const j = jsxIssuesCache.get(f.relPath);
        if (j?.ringColorProps?.length) hits.push(...j.ringColorProps);
      }
      return assertPass(hits.length === 0, hits.length === 0 ? '0 ringColor style props' : formatViolations(hits));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F1-06', tier: 1, feature: 'F1', name: 'Zero dark:px-* / dark:py-* layout spacing typos' }, () => {
      const hits = [];
      for (const f of paths.jsFiles) {
        const j = jsxIssuesCache.get(f.relPath);
        if (j?.darkLayoutVariants?.length) hits.push(...j.darkLayoutVariants);
      }
      return assertPass(hits.length === 0, hits.length === 0 ? '0 dark:* layout variants' : formatViolations(hits));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F1-07', tier: 1, feature: 'F1', name: 'Core infra files (main, App, ThemeContext, apiClient, formatters) clean' }, () => {
      const targets = [
        'src/main.jsx',
        'src/App.jsx',
        'src/context/ThemeContext.jsx',
        'src/services/apiClient.js',
        'src/utils/formatters.js',
      ];
      const issues = [];
      for (const rel of targets) {
        const r = fileCheck(rel);
        if (!r.file) { issues.push(`Missing ${rel}`); continue; }
        if (!r.esb.ok) issues.push(`${rel}:${r.esb.line} ${r.esb.message}`);
        if (r.tw.length) issues.push(formatViolations(r.tw));
        if (r.hex.length) issues.push(formatViolations(r.hex));
      }
      return assertPass(issues.length === 0, issues.length === 0 ? 'All 5 core infra files clean' : issues.join('; '));
    })
  );

  // ── F2: Typography & Tailwind v4 Token Foundation (5 checks) ───────────
  results.push(
    await runCheck({ id: 'T1-F2-01', tier: 1, feature: 'F2', name: 'client/index.html Google Fonts covers all weights used in JSX' }, () => {
      const html = paths.indexHtml;
      const hasInter = /family=Inter:wght@([0-9;]+)/.exec(html);
      const hasMono = /family=JetBrains\+Mono:wght@([0-9;]+)/.exec(html);
      if (!hasInter || !hasMono) {
        return assertPass(false, 'Missing Inter or JetBrains Mono Google Fonts link in client/index.html');
      }
      const loadedInterWeights = new Set(hasInter[1].split(';'));
      const loadedMonoWeights = new Set(hasMono[1].split(';'));
      const missing = [];
      for (const w of ['400', '500', '600', '700']) {
        if (!loadedInterWeights.has(w)) missing.push(`Inter:${w}`);
        if (!loadedMonoWeights.has(w)) missing.push(`JetBrainsMono:${w}`);
      }
      const allSrc = paths.jsFiles.map((f) => stripCommentsAndDataUris(f.content, f.ext)).join('\n');
      if (/\bfont-black\b/.test(allSrc) && !loadedInterWeights.has('900')) missing.push('Inter:900 (used by font-black)');
      if (/\bfont-extrabold\b/.test(allSrc) && !loadedInterWeights.has('800')) missing.push('Inter:800 (used by font-extrabold)');
      if (/\bfont-light\b/.test(allSrc) && !loadedInterWeights.has('300')) missing.push('Inter:300 (used by font-light)');
      return assertPass(
        missing.length === 0,
        missing.length === 0
          ? `Inter [${[...loadedInterWeights].join(',')}] & JetBrains Mono [${[...loadedMonoWeights].join(',')}] cover all JSX weights`
          : `Missing weights in index.html: ${missing.join(', ')}`
      );
    })
  );

  results.push(
    await runCheck({ id: 'T1-F2-02', tier: 1, feature: 'F2', name: 'index.css registers Tailwind v4 @theme color tokens' }, () => {
      const missing = REQUIRED_THEME_VARS.filter((v) => !cssThemes.themeVars.has(v));
      const unresolved = [];
      for (const v of REQUIRED_THEME_VARS) {
        if (!cssThemes.themeVars.has(v)) continue;
        const res = resolveCssVar(cssThemes.themeVars.get(v), cssThemes.themeVars, cssThemes.rootVars);
        if (res.cycle || res.unresolved.length > 0) unresolved.push(`${v}->${res.unresolved.join(',') || 'cycle'}`);
      }
      return assertPass(
        missing.length === 0 && unresolved.length === 0,
        missing.length || unresolved.length
          ? `Missing @theme: [${missing.join(', ')}]; unresolved: [${unresolved.join(', ')}]`
          : `All ${REQUIRED_THEME_VARS.length} @theme color tokens defined & resolved`
      );
    })
  );

  results.push(
    await runCheck({ id: 'T1-F2-03', tier: 1, feature: 'F2', name: 'index.css defines all required :root and .dark CSS vars' }, () => {
      const missingRoot = REQUIRED_MODE_VARS.filter((v) => !cssThemes.rootVars.has(v));
      const missingDark = REQUIRED_MODE_VARS.filter((v) => !cssThemes.darkVars.has(v));
      return assertPass(
        missingRoot.length === 0 && missingDark.length === 0,
        missingRoot.length || missingDark.length
          ? `:root missing [${missingRoot.join(', ')}]; .dark missing [${missingDark.join(', ')}]`
          : `All ${REQUIRED_MODE_VARS.length} CSS vars present in both :root and .dark`
      );
    })
  );

  results.push(
    await runCheck({ id: 'T1-F2-04', tier: 1, feature: 'F2', name: 'index.css utility classes & .btn-accent contract' }, () => {
      const rb = cssThemes.ruleBodies;
      const missingRules = [];
      for (const [k, label] of [
        ['sfCard', '.sf-card'],
        ['sfCardHover', '.sf-card-hover'],
        ['sfInput', '.sf-input'],
        ['btnAccent', '.btn-accent'],
        ['btnGhost', '.btn-ghost'],
        ['divideDef', '.divide-def'],
        ['navActive', '.nav-active'],
      ]) {
        if (!rb[k] || rb[k].length === 0) missingRules.push(label);
      }
      const navDecl = rb.navActive?.[0];
      const navUsesVars =
        (navDecl?.get('background') || navDecl?.get('background-color') || '').includes('var(--sidebar-active)') &&
        (navDecl?.get('color') || '').includes('var(--sidebar-active-text)');
      if (!navUsesVars && (!rb.darkNavActive || rb.darkNavActive.length === 0)) {
        missingRules.push('.dark .nav-active (or CSS-var .nav-active)');
      }
      const btnAccentDecl = rb.btnAccent?.[0];
      const btnColor = btnAccentDecl?.get('color') || '';
      const btnBg = btnAccentDecl?.get('background') || btnAccentDecl?.get('background-color') || '';
      const badBtn =
        !btnAccentDecl ||
        !btnBg.includes('var(--accent)') ||
        !btnColor.includes('var(--accent-fg)') ||
        /#fff/i.test(btnColor);
      const issues = [];
      if (missingRules.length) issues.push(`Missing rules: ${missingRules.join(', ')}`);
      if (badBtn) issues.push(`.btn-accent must use var(--accent) + var(--accent-fg) (got bg="${btnBg}", color="${btnColor}")`);
      return assertPass(issues.length === 0, issues.length === 0 ? 'All utility classes & .btn-accent contract satisfied' : issues.join('; '));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F2-05', tier: 1, feature: 'F2', name: 'index.css uses strictly 5-color palette-derived values' }, () => {
      const indexCss = getFile('src/index.css');
      const violations = scanPaletteHexViolations([indexCss], cssThemes);
      return assertPass(violations.length === 0, violations.length === 0 ? '0 off-palette values in index.css' : formatViolations(violations));
    })
  );

  // ── F3: Semantic Constants & Seed Data Tokens (5 checks) ───────────────
  results.push(
    await runCheck({ id: 'T1-F3-01', tier: 1, feature: 'F3', name: 'constants.js exports valid statuses, priorities, types, labels, roles' }, async () => {
      const f = getFile('src/utils/constants.js');
      const mod = await import(`${pathToFileURL(f.filePath).href}?t=${Date.now()}`);
      const requiredArrays = ['ISSUE_STATUSES', 'BOARD_COLUMNS', 'ISSUE_PRIORITIES', 'ISSUE_TYPES', 'AVAILABLE_LABELS', 'WORKSPACE_ROLES', 'PERMISSION_LABELS'];
      const requiredMaps = ['STATUS_MAP', 'PRIORITY_MAP', 'TYPE_MAP', 'LABEL_MAP', 'ROLE_MAP', 'ROLE_PERMISSIONS'];
      const missing = [
        ...requiredArrays.filter((k) => !Array.isArray(mod[k]) || mod[k].length === 0),
        ...requiredMaps.filter((k) => !mod[k] || typeof mod[k] !== 'object'),
      ];
      return assertPass(missing.length === 0, missing.length === 0 ? 'All constants.js arrays & maps exported' : `Missing/empty: ${missing.join(', ')}`);
    })
  );

  results.push(
    await runCheck({ id: 'T1-F3-02', tier: 1, feature: 'F3', name: 'constants.js uses zero off-theme Tailwind color classes or hexes' }, () => {
      const r = fileCheck('src/utils/constants.js');
      const all = [...r.tw, ...r.hex];
      return assertPass(all.length === 0, all.length === 0 ? '0 off-theme tokens in constants.js' : formatViolations(all));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F3-03', tier: 1, feature: 'F3', name: 'seedData.js members & projects use 5-color palette tokens' }, async () => {
      const f = getFile('src/data/seedData.js');
      const r = fileCheck('src/data/seedData.js');
      const mod = await import(`${pathToFileURL(f.filePath).href}?t=${Date.now()}`);
      const data = mod.createInitialSeedData();
      const badRuntime = [];
      for (const m of data.members) {
        if (!m.avatarColor || /\bfrom-/.test(m.avatarColor) || /(indigo|sky|emerald|fuchsia|amber|violet|rose|slate)-/.test(m.avatarColor)) {
          badRuntime.push(`member ${m.id} avatarColor="${m.avatarColor}"`);
        }
      }
      for (const p of data.projects) {
        if (!p.color || /(indigo|emerald|fuchsia|sky|amber|rose|violet|slate)-/.test(p.color)) {
          badRuntime.push(`project ${p.id} color="${p.color}"`);
        }
      }
      const all = [...r.tw, ...r.hex];
      return assertPass(
        all.length === 0 && badRuntime.length === 0,
        all.length || badRuntime.length
          ? `${formatViolations(all)} ${badRuntime.join('; ')}`.trim()
          : 'seedData.js members & projects strictly on-theme'
      );
    })
  );

  results.push(
    await runCheck({ id: 'T1-F3-04', tier: 1, feature: 'F3', name: 'WorkspaceContext.jsx avatar palettes & default project color on-theme' }, () => {
      const r = fileCheck('src/context/WorkspaceContext.jsx');
      const all = [...r.tw, ...r.hex];
      return assertPass(all.length === 0, all.length === 0 ? '0 off-theme tokens in WorkspaceContext.jsx' : formatViolations(all));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F3-05', tier: 1, feature: 'F3', name: 'seedData.js entity keys match constants.js lookup maps' }, async () => {
      const cMod = await import(`${pathToFileURL(getFile('src/utils/constants.js').filePath).href}?t=${Date.now()}`);
      const sMod = await import(`${pathToFileURL(getFile('src/data/seedData.js').filePath).href}?t=${Date.now()}`);
      const data = sMod.createInitialSeedData();
      const mismatches = [];
      for (const m of data.members) {
        if (!cMod.ROLE_MAP[m.role]) mismatches.push(`member ${m.id} invalid role "${m.role}"`);
      }
      for (const i of data.issues) {
        if (!cMod.STATUS_MAP[i.status]) mismatches.push(`${i.key} status "${i.status}"`);
        if (!cMod.PRIORITY_MAP[i.priority]) mismatches.push(`${i.key} priority "${i.priority}"`);
        if (!cMod.TYPE_MAP[i.type]) mismatches.push(`${i.key} type "${i.type}"`);
        for (const l of i.labels || []) {
          if (!cMod.LABEL_MAP[l]) mismatches.push(`${i.key} label "${l}"`);
        }
      }
      return assertPass(mismatches.length === 0, mismatches.length === 0 ? `All ${data.issues.length} issues & ${data.members.length} members match constants` : mismatches.join('; '));
    })
  );

  // ── F4: App Shell & Navigation Layout (5 checks) ───────────────────────
  results.push(
    await runCheck({ id: 'T1-F4-01', tier: 1, feature: 'F4', name: 'AppLayout.jsx uses zero off-theme Tailwind classes or hex/RGB literals' }, () => {
      const r = fileCheck('src/components/layout/AppLayout.jsx');
      const all = [...r.tw, ...r.hex];
      return assertPass(all.length === 0, all.length === 0 ? '0 off-theme tokens in AppLayout.jsx' : formatViolations(all));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F4-02', tier: 1, feature: 'F4', name: 'AppLayout.jsx sidebar tokens unify with CSS variables' }, () => {
      const f = getFile('src/components/layout/AppLayout.jsx');
      const cleaned = stripCommentsAndDataUris(f.content, f.ext, astCache.get(f.relPath)?.ast);
      const requiredVars = ['--sidebar-bg', '--sidebar-text', '--sidebar-muted', '--sidebar-border', '--sidebar-hover', '--sidebar-active', '--sidebar-active-text'];
      const missingVars = requiredVars.filter((v) => !cleaned.includes(v));
      const hardcodedWhite = /#ffffff\b|#fff\b|rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*0\.(?:07|08|14)\s*\)/i.exec(cleaned);
      const issues = [];
      if (missingVars.length) issues.push(`Missing CSS vars: ${missingVars.join(', ')}`);
      if (hardcodedWhite) issues.push(`Hardcoded sidebar white token "${hardcodedWhite[0]}"`);
      return assertPass(issues.length === 0, issues.length === 0 ? 'Sidebar unified with CSS variables' : issues.join('; '));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F4-03', tier: 1, feature: 'F4', name: 'AppLayout.jsx accent buttons/badges use --accent-fg (no #fff/text-white)' }, () => {
      const r = fileCheck('src/components/layout/AppLayout.jsx');
      const hits = r.jsx.hardcodedAccentWhiteText;
      return assertPass(hits.length === 0, hits.length === 0 ? 'All accent controls use --accent-fg' : formatViolations(hits));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F4-04', tier: 1, feature: 'F4', name: 'AppLayout.jsx notification list uses .divide-def (no divide-y + borderColor)' }, () => {
      const r = fileCheck('src/components/layout/AppLayout.jsx');
      const hits = r.jsx.divideYWithBorderColor;
      const usesDivideDef = /\bdivide-def\b|\bdivide-line\b/.test(r.file.content);
      return assertPass(
        hits.length === 0 && usesDivideDef,
        hits.length ? formatViolations(hits) : usesDivideDef ? 'Notification list uses divide-def' : 'Missing divide-def on AppLayout notification list'
      );
    })
  );

  results.push(
    await runCheck({ id: 'T1-F4-05', tier: 1, feature: 'F4', name: 'AppLayout.jsx preserves all 6 app nav links, mobile drawer & overlays' }, () => {
      const content = getFile('src/components/layout/AppLayout.jsx').content;
      const required = ['/app/overview', '/app/board', '/app/backlog', '/app/analytics', '/app/team', '/app/settings', 'CommandPalette', 'CreateIssueModal', 'IssueDetailModal', 'ToastContainer'];
      const missing = required.filter((tok) => !content.includes(tok));
      return assertPass(missing.length === 0, missing.length === 0 ? 'All 6 routes & 4 global overlays present' : `Missing: ${missing.join(', ')}`);
    })
  );

  // ── F5: Shared UI Primitives (5 checks) ────────────────────────────────
  results.push(
    await runCheck({ id: 'T1-F5-01', tier: 1, feature: 'F5', name: 'Avatar.jsx & AvatarGroup use zero off-theme classes or gradients' }, () => {
      const r = fileCheck('src/components/ui/Avatar.jsx');
      const all = [...r.tw, ...r.hex];
      const hasGradient = /\bbg-gradient-to-/.test(stripCommentsAndDataUris(r.file.content, r.file.ext));
      const issues = [];
      if (all.length) issues.push(formatViolations(all));
      if (hasGradient) issues.push('Avatar.jsx still uses bg-gradient-to-*');
      return assertPass(issues.length === 0, issues.length === 0 ? 'Avatar.jsx uses flat 5-color palette tokens' : issues.join('; '));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F5-02', tier: 1, feature: 'F5', name: 'Badge.jsx (StatusIcon + all badges) uses zero off-theme classes' }, () => {
      const r = fileCheck('src/components/ui/Badge.jsx');
      const all = [...r.tw, ...r.hex];
      return assertPass(all.length === 0, all.length === 0 ? '0 off-theme tokens in Badge.jsx' : formatViolations(all));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F5-03', tier: 1, feature: 'F5', name: 'CommandPalette.jsx rethemed to 5-color palette tokens' }, () => {
      const r = fileCheck('src/components/ui/CommandPalette.jsx');
      const all = [...r.tw, ...r.hex];
      return assertPass(all.length === 0, all.length === 0 ? '0 off-theme tokens in CommandPalette.jsx' : formatViolations(all));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F5-04', tier: 1, feature: 'F5', name: 'Modal.jsx rethemed to 5-color palette tokens' }, () => {
      const r = fileCheck('src/components/ui/Modal.jsx');
      const all = [...r.tw, ...r.hex];
      return assertPass(all.length === 0, all.length === 0 ? '0 off-theme tokens in Modal.jsx' : formatViolations(all));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F5-05', tier: 1, feature: 'F5', name: 'ToastContainer.jsx rethemed to 5-color palette tokens' }, () => {
      const r = fileCheck('src/components/ui/ToastContainer.jsx');
      const all = [...r.tw, ...r.hex];
      return assertPass(all.length === 0, all.length === 0 ? '0 off-theme tokens in ToastContainer.jsx' : formatViolations(all));
    })
  );

  // ── F6: Issue Cards & Modals (5 checks) ────────────────────────────────
  results.push(
    await runCheck({ id: 'T1-F6-01', tier: 1, feature: 'F6', name: 'IssueCard.jsx uses zero off-theme Tailwind classes or hexes' }, () => {
      const r = fileCheck('src/components/issues/IssueCard.jsx');
      const all = [...r.tw, ...r.hex];
      return assertPass(all.length === 0, all.length === 0 ? '0 off-theme tokens in IssueCard.jsx' : formatViolations(all));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F6-02', tier: 1, feature: 'F6', name: 'IssueCard.jsx borderLeftColor not overwritten by border shorthand' }, () => {
      const r = fileCheck('src/components/issues/IssueCard.jsx');
      const hits = r.jsx.borderShorthandOverwrites;
      return assertPass(hits.length === 0, hits.length === 0 ? 'No border shorthand overwriting border-l-*' : formatViolations(hits));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F6-03', tier: 1, feature: 'F6', name: 'CreateIssueModal.jsx rethemed to 5-color palette tokens' }, () => {
      const r = fileCheck('src/components/issues/CreateIssueModal.jsx');
      const all = [...r.tw, ...r.hex];
      return assertPass(all.length === 0, all.length === 0 ? '0 off-theme tokens in CreateIssueModal.jsx' : formatViolations(all));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F6-04', tier: 1, feature: 'F6', name: 'IssueDetailModal.jsx rethemed to 5-color palette tokens' }, () => {
      const r = fileCheck('src/components/issues/IssueDetailModal.jsx');
      const all = [...r.tw, ...r.hex];
      return assertPass(all.length === 0, all.length === 0 ? '0 off-theme tokens in IssueDetailModal.jsx' : formatViolations(all));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F6-05', tier: 1, feature: 'F6', name: 'CreateIssueModal & IssueDetailModal accent CTAs use --accent-fg' }, () => {
      const r1 = fileCheck('src/components/issues/CreateIssueModal.jsx');
      const r2 = fileCheck('src/components/issues/IssueDetailModal.jsx');
      const hits = [...r1.jsx.hardcodedAccentWhiteText, ...r2.jsx.hardcodedAccentWhiteText, ...r1.jsx.invisibleWhiteButtons, ...r2.jsx.invisibleWhiteButtons];
      return assertPass(hits.length === 0, hits.length === 0 ? 'Issue modal CTAs contrast-safe' : formatViolations(hits));
    })
  );

  // ── F7: Data Visualization Charts (5 checks) ───────────────────────────
  results.push(
    await runCheck({ id: 'T1-F7-01', tier: 1, feature: 'F7', name: 'BurndownChart.jsx compiles cleanly & uses zero off-theme tokens' }, () => {
      const r = fileCheck('src/components/charts/BurndownChart.jsx');
      const issues = [];
      if (!r.esb.ok) issues.push(`esbuild:${r.esb.line} ${r.esb.message}`);
      if (r.tw.length) issues.push(formatViolations(r.tw));
      if (r.hex.length) issues.push(formatViolations(r.hex));
      return assertPass(issues.length === 0, issues.length === 0 ? 'BurndownChart.jsx compiles & on-theme' : issues.join('; '));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F7-02', tier: 1, feature: 'F7', name: 'BurndownChart.jsx SVG gradient & line/dot colors match 5-color palette' }, () => {
      const f = getFile('src/components/charts/BurndownChart.jsx');
      const cleaned = stripCommentsAndDataUris(f.content, f.ext, astCache.get(f.relPath)?.ast);
      const hasGradient = /<linearGradient[\s\S]*?<\/linearGradient>/.exec(cleaned);
      const badGrad = hasGradient && /#6366f1|indigo|emerald|slate/i.test(hasGradient[0]);
      const hasBadDot = /fill-indigo-|bg-rose-800/.test(cleaned);
      const issues = [];
      if (!hasGradient) issues.push('Missing <linearGradient> in BurndownChart');
      if (badGrad) issues.push('linearGradient uses off-palette color');
      if (hasBadDot) issues.push('BurndownChart uses fill-indigo-* or bg-rose-800');
      return assertPass(issues.length === 0, issues.length === 0 ? 'BurndownChart SVG gradient/stroke/dots match 5-color palette' : issues.join('; '));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F7-03', tier: 1, feature: 'F7', name: 'VelocityChart.jsx uses zero off-theme Tailwind classes or hexes' }, () => {
      const r = fileCheck('src/components/charts/VelocityChart.jsx');
      const all = [...r.tw, ...r.hex];
      return assertPass(all.length === 0, all.length === 0 ? '0 off-theme tokens in VelocityChart.jsx' : formatViolations(all));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F7-04', tier: 1, feature: 'F7', name: 'VelocityChart.jsx legend matches rendered SVG bar colors' }, () => {
      const f = getFile('src/components/charts/VelocityChart.jsx');
      const cleaned = stripCommentsAndDataUris(f.content, f.ext, astCache.get(f.relPath)?.ast);
      const mismatch = /bg-rose-800|fill-emerald-500|fill-indigo-500/.test(cleaned);
      const hasCompletedLegend = /Completed/.test(cleaned);
      const usesPaletteFill = /var\(--accent|fill-accent|#6a0136|#cc998d|#3a4e48/i.test(cleaned);
      return assertPass(
        !mismatch && hasCompletedLegend && usesPaletteFill,
        mismatch ? 'VelocityChart legend/bar mismatch (rose-800 vs emerald/indigo)' : 'VelocityChart legend & SVG bars aligned on 5-color palette'
      );
    })
  );

  results.push(
    await runCheck({ id: 'T1-F7-05', tier: 1, feature: 'F7', name: 'DistributionBar.jsx uses zero off-theme Tailwind classes or hexes' }, () => {
      const r = fileCheck('src/components/charts/DistributionBar.jsx');
      const all = [...r.tw, ...r.hex];
      return assertPass(all.length === 0, all.length === 0 ? '0 off-theme tokens in DistributionBar.jsx' : formatViolations(all));
    })
  );

  // ── F8: Landing, Auth & Overview Pages (5 checks) ──────────────────────
  results.push(
    await runCheck({ id: 'T1-F8-01', tier: 1, feature: 'F8', name: 'LandingPage.jsx sticky header supports dark mode polarity' }, () => {
      const f = getFile('src/pages/LandingPage.jsx');
      const cleaned = stripCommentsAndDataUris(f.content, f.ext, astCache.get(f.relPath)?.ast);
      const headerMatch = /<header[\s\S]*?>/.exec(cleaned);
      const hardcodedLight = /rgba\(\s*236\s*,\s*235\s*,\s*228/.test(headerMatch?.[0] || cleaned);
      const usesReactiveHeader = /var\(--header-bg\)|var\(--bg-card\)|var\(--bg-base\)|bg-surface|bg-canvas/.test(headerMatch?.[0] || '');
      return assertPass(
        !hardcodedLight && usesReactiveHeader,
        hardcodedLight ? 'LandingPage header hardcodes light rgba(236,235,228,...)' : usesReactiveHeader ? 'LandingPage header uses theme-reactive background' : 'LandingPage header missing theme-reactive background'
      );
    })
  );

  results.push(
    await runCheck({ id: 'T1-F8-02', tier: 1, feature: 'F8', name: 'LandingPage.jsx removes off-palette hexes, rainbow cards & AI clichés' }, () => {
      const r = fileCheck('src/pages/LandingPage.jsx');
      const cleaned = stripCommentsAndDataUris(r.file.content, r.file.ext, r.ast);
      const cliches = [];
      if (/\bblur-(?:2xl|3xl)\b/.test(cleaned)) cliches.push('blur-2xl/3xl blob');
      if (/\banimate-pulse\b/.test(cleaned)) cliches.push('animate-pulse dot');
      if (/bg-red-400/.test(cleaned) && /bg-yellow-400/.test(cleaned)) cliches.push('macOS dots');
      const all = [...r.tw, ...r.hex];
      return assertPass(
        all.length === 0 && cliches.length === 0,
        all.length || cliches.length ? `${formatViolations(all)} ${cliches.join(', ')}`.trim() : 'LandingPage.jsx clean of clichés & off-theme colors'
      );
    })
  );

  results.push(
    await runCheck({ id: 'T1-F8-03', tier: 1, feature: 'F8', name: 'AuthPages.jsx rethemed to 5-color palette & contrast-safe CTAs' }, () => {
      const r = fileCheck('src/pages/AuthPages.jsx');
      const cleaned = stripCommentsAndDataUris(r.file.content, r.file.ext, r.ast);
      const hasBlur = /\bblur-(?:2xl|3xl)\b/.test(cleaned);
      const issues = [];
      if (r.tw.length) issues.push(formatViolations(r.tw));
      if (r.hex.length) issues.push(formatViolations(r.hex));
      if (r.jsx.hardcodedAccentWhiteText.length) issues.push(formatViolations(r.jsx.hardcodedAccentWhiteText));
      if (hasBlur) issues.push('blur-2xl/3xl blob');
      return assertPass(issues.length === 0, issues.length === 0 ? 'AuthPages.jsx clean & contrast-safe' : issues.join('; '));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F8-04', tier: 1, feature: 'F8', name: 'OverviewPage.jsx banner uses 5-color palette (no #4e0128) & non-rainbow pills' }, () => {
      const r = fileCheck('src/pages/OverviewPage.jsx');
      const cleaned = stripCommentsAndDataUris(r.file.content, r.file.ext, r.ast);
      const issues = [];
      if (r.tw.length) issues.push(formatViolations(r.tw));
      if (r.hex.length) issues.push(formatViolations(r.hex));
      if (/\banimate-pulse\b/.test(cleaned)) issues.push('animate-pulse dot');
      return assertPass(issues.length === 0, issues.length === 0 ? 'OverviewPage.jsx banner & pills strictly on-theme' : issues.join('; '));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F8-05', tier: 1, feature: 'F8', name: 'OverviewPage.jsx fixes divide-y, hover:bg-subtle, and ringColor' }, () => {
      const r = fileCheck('src/pages/OverviewPage.jsx');
      const issues = [];
      if (r.jsx.ringColorProps.length) issues.push(formatViolations(r.jsx.ringColorProps));
      if (r.jsx.divideYWithBorderColor.length) issues.push(formatViolations(r.jsx.divideYWithBorderColor));
      if (/\bhover:bg-subtle\b/.test(r.file.content) && !cssThemes.themeVars.has('--color-subtle')) {
        issues.push('hover:bg-subtle used without @theme --color-subtle');
      }
      return assertPass(issues.length === 0, issues.length === 0 ? 'OverviewPage.jsx divide-def, hover:bg-subtle & ring token fixed' : issues.join('; '));
    })
  );

  // ── F9: Board & Backlog Pages (5 checks) ───────────────────────────────
  results.push(
    await runCheck({ id: 'T1-F9-01', tier: 1, feature: 'F9', name: 'BoardPage.jsx toolbar & inputs rethemed to 5-color palette' }, () => {
      const r = fileCheck('src/pages/BoardPage.jsx');
      const lines = r.file.content.split('\n');
      const toolbarIdx = lines.findIndex((l) => l.includes('BOARD_COLUMNS.map'));
      const toolbarMaxLine = toolbarIdx > 0 ? toolbarIdx + 1 : 150;
      const all = [...r.tw, ...r.hex].filter((v) => v.line <= toolbarMaxLine);
      return assertPass(all.length === 0, all.length === 0 ? 'BoardPage.jsx toolbar & inputs clean' : formatViolations(all));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F9-02', tier: 1, feature: 'F9', name: 'BoardPage.jsx Kanban columns, drop target, WIP banner & + button rethemed' }, () => {
      const r = fileCheck('src/pages/BoardPage.jsx');
      const all = [...r.tw, ...r.hex, ...r.jsx.hardcodedAccentWhiteText, ...r.jsx.invisibleWhiteButtons];
      return assertPass(all.length === 0, all.length === 0 ? '0 off-theme tokens in BoardPage.jsx' : formatViolations(all));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F9-03', tier: 1, feature: 'F9', name: 'BacklogPage.jsx compiles cleanly with zero style="..." or mangled classes' }, () => {
      const r = fileCheck('src/pages/BacklogPage.jsx');
      const issues = [];
      if (!r.esb.ok) issues.push(`esbuild:${r.esb.line} ${r.esb.message}`);
      if (r.jsx.stringStyles.length) issues.push(formatViolations(r.jsx.stringStyles));
      if (r.jsx.mangledClassNames.length) issues.push(formatViolations(r.jsx.mangledClassNames));
      return assertPass(issues.length === 0, issues.length === 0 ? 'BacklogPage.jsx syntax & JSX attrs clean' : issues.join('; '));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F9-04', tier: 1, feature: 'F9', name: 'BacklogPage.jsx sprint/backlog rows & status pills rethemed' }, () => {
      const r = fileCheck('src/pages/BacklogPage.jsx');
      const all = [...r.tw, ...r.hex];
      return assertPass(all.length === 0, all.length === 0 ? '0 off-theme tokens in BacklogPage.jsx' : formatViolations(all));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F9-05', tier: 1, feature: 'F9', name: 'BacklogPage.jsx Sprint Create & Complete modals rethemed & contrast-safe' }, () => {
      const r = fileCheck('src/pages/BacklogPage.jsx');
      const lines = r.file.content.split('\n');
      const modalIdx = lines.findIndex((l) => l.includes('Create New Sprint'));
      const modalStartLine = modalIdx >= 0 ? modalIdx + 1 : 1;
      const modalTwHex = [...r.tw, ...r.hex].filter((v) => v.line >= modalStartLine);
      const issues = [...modalTwHex, ...r.jsx.hardcodedAccentWhiteText, ...r.jsx.invisibleWhiteButtons];
      return assertPass(issues.length === 0, issues.length === 0 ? 'BacklogPage modals rethemed & contrast-safe' : formatViolations(issues));
    })
  );

  // ── F10: Analytics, Team & Settings Pages (5 checks) ───────────────────
  results.push(
    await runCheck({ id: 'T1-F10-01', tier: 1, feature: 'F10', name: 'AnalyticsPage.jsx KPIs, distribution color maps & table rethemed' }, () => {
      const r = fileCheck('src/pages/AnalyticsPage.jsx');
      const all = [...r.tw, ...r.hex];
      return assertPass(all.length === 0, all.length === 0 ? '0 off-theme tokens in AnalyticsPage.jsx' : formatViolations(all));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F10-02', tier: 1, feature: 'F10', name: 'TeamPage.jsx compiles cleanly with zero style="..." attrs' }, () => {
      const r = fileCheck('src/pages/TeamPage.jsx');
      const issues = [];
      if (!r.esb.ok) issues.push(`esbuild:${r.esb.line} ${r.esb.message}`);
      if (r.jsx.stringStyles.length) issues.push(formatViolations(r.jsx.stringStyles));
      if (r.jsx.mangledClassNames.length) issues.push(formatViolations(r.jsx.mangledClassNames));
      return assertPass(issues.length === 0, issues.length === 0 ? 'TeamPage.jsx compiles & zero string style="..."' : issues.join('; '));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F10-03', tier: 1, feature: 'F10', name: 'TeamPage.jsx directory, RBAC matrix & invite modal rethemed' }, () => {
      const r = fileCheck('src/pages/TeamPage.jsx');
      const all = [...r.tw, ...r.hex, ...r.jsx.hardcodedAccentWhiteText, ...r.jsx.invisibleWhiteButtons];
      return assertPass(all.length === 0, all.length === 0 ? '0 off-theme tokens in TeamPage.jsx' : formatViolations(all));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F10-04', tier: 1, feature: 'F10', name: 'SettingsPage.jsx restores all 4 invisible buttons & fixes dark:px-4' }, () => {
      const r = fileCheck('src/pages/SettingsPage.jsx');
      const issues = [
        ...r.jsx.invisibleWhiteButtons,
        ...r.jsx.darkLayoutVariants,
        ...r.jsx.stringStyles,
        ...r.jsx.hardcodedAccentWhiteText,
      ];
      return assertPass(issues.length === 0, issues.length === 0 ? 'SettingsPage.jsx buttons visible & no dark:px-*' : formatViolations(issues));
    })
  );

  results.push(
    await runCheck({ id: 'T1-F10-05', tier: 1, feature: 'F10', name: 'SettingsPage.jsx PROJECT_COLORS, active ring & health banner rethemed' }, () => {
      const r = fileCheck('src/pages/SettingsPage.jsx');
      const all = [...r.tw, ...r.hex];
      const hasRingColorFix = /ring-accent|--tw-ring-color|var\(--accent\)/.test(r.file.content);
      return assertPass(
        all.length === 0 && hasRingColorFix,
        all.length ? formatViolations(all) : hasRingColorFix ? 'SettingsPage.jsx PROJECT_COLORS, ring & health banner on-theme' : 'SettingsPage.jsx active project card missing explicit ring color token'
      );
    })
  );

  return results;
}
