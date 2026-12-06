import { pathToFileURL } from 'node:url';
import {
  assertPass,
  contrastRatio,
  formatViolations,
  inspectJsxIssues,
  parseColor,
  relativeLuminance,
  resolveCssVar,
  resolveThemeColor,
  runCheck,
  scanTailwindColorViolations,
  stripCommentsAndDataUris,
  walkAst,
} from '../lib/test-utils.mjs';

export async function runTier2(ctx) {
  const { paths, astCache, jsxIssuesCache, cssThemes } = ctx;
  const results = [];
  const getFile = (rel) => paths.byRelPath[rel];

  // ── F1: Build & JSX Syntax Boundary Cases (6 checks) ───────────────────
  results.push(
    await runCheck({ id: 'T2-F1-01', tier: 2, feature: 'F1', name: 'Zero style={{}} syntax corruption inside dynamic className templates' }, () => {
      const hits = [];
      for (const f of paths.jsFiles) {
        const parsed = astCache.get(f.relPath);
        if (!parsed?.ast) {
          if (/className=["'`][^"'`\n]*style=\{\{/.test(f.content)) {
            hits.push(`${f.relPath} (unparsed className+style={{)`);
          }
          continue;
        }
        walkAst(parsed.ast, (node) => {
          if (node.type === 'JSXAttribute' && node.name?.name === 'className' && node.value?.type === 'JSXExpressionContainer') {
            walkAst(node.value, (n) => {
              if (n.type === 'TemplateElement' && /style\s*=/.test(n.value.raw)) {
                hits.push(`${f.relPath}:${n.loc?.start?.line ?? '?'}`);
              }
            });
          }
        });
      }
      return assertPass(hits.length === 0, hits.length === 0 ? '0 template className corruptions' : hits.join('; '));
    })
  );

  results.push(
    await runCheck({ id: 'T2-F1-02', tier: 2, feature: 'F1', name: 'Zero HTML class="..." attribute typos in JSX' }, () => {
      const hits = [];
      for (const f of paths.jsFiles) {
        const j = jsxIssuesCache.get(f.relPath);
        if (j?.classAttrs?.length) hits.push(...j.classAttrs);
      }
      return assertPass(hits.length === 0, hits.length === 0 ? '0 class="..." typos in JSX' : formatViolations(hits));
    })
  );

  results.push(
    await runCheck({ id: 'T2-F1-03', tier: 2, feature: 'F1', name: 'Zero non-object primitive values passed to JSX style prop' }, () => {
      const hits = [];
      for (const f of paths.jsFiles) {
        const j = jsxIssuesCache.get(f.relPath);
        if (j?.stringStyles?.length) hits.push(...j.stringStyles);
        if (j?.nonObjectStyles?.length) hits.push(...j.nonObjectStyles);
      }
      return assertPass(hits.length === 0, hits.length === 0 ? 'All style props pass objects/expressions' : formatViolations(hits));
    })
  );

  results.push(
    await runCheck({ id: 'T2-F1-04', tier: 2, feature: 'F1', name: 'Zero dangling dark: prefixes on non-color layout/typography utilities' }, () => {
      const hits = [];
      for (const f of paths.jsFiles) {
        const j = jsxIssuesCache.get(f.relPath);
        if (j?.darkLayoutVariants?.length) hits.push(...j.darkLayoutVariants);
      }
      return assertPass(hits.length === 0, hits.length === 0 ? '0 dark: layout utility variants' : formatViolations(hits));
    })
  );

  results.push(
    await runCheck({ id: 'T2-F1-05', tier: 2, feature: 'F1', name: 'Zero invalid camelCase style props (ringColor or divide-y+borderColor)' }, () => {
      const hits = [];
      for (const f of paths.jsFiles) {
        const j = jsxIssuesCache.get(f.relPath);
        if (j?.ringColorProps?.length) hits.push(...j.ringColorProps);
        if (j?.divideYWithBorderColor?.length) hits.push(...j.divideYWithBorderColor);
      }
      return assertPass(hits.length === 0, hits.length === 0 ? '0 ringColor or divide-y+borderColor issues' : formatViolations(hits));
    })
  );

  results.push(
    await runCheck({ id: 'T2-F1-06', tier: 2, feature: 'F1', name: 'Zero border-l-* overwritten by inline style.border shorthand across src' }, () => {
      const hits = [];
      for (const f of paths.jsFiles) {
        const j = jsxIssuesCache.get(f.relPath);
        if (j?.borderShorthandOverwrites?.length) hits.push(...j.borderShorthandOverwrites);
      }
      return assertPass(hits.length === 0, hits.length === 0 ? '0 border-l-* shorthand overwrites' : formatViolations(hits));
    })
  );

  // ── F2: Typography & Token Contrast Boundaries (6 checks) ──────────────
  results.push(
    await runCheck({ id: 'T2-F2-01', tier: 2, feature: 'F2', name: 'WCAG AA (>=4.5:1) for --text-primary on --bg-base & --bg-card in BOTH modes' }, () => {
      const checks = [];
      for (const [mode, scope] of [['light(:root)', cssThemes.rootVars], ['dark(.dark)', cssThemes.darkVars]]) {
        const fg = resolveThemeColor('--text-primary', scope, cssThemes.rootVars);
        const base = resolveThemeColor('--bg-base', scope, cssThemes.rootVars);
        const card = resolveThemeColor('--bg-card', scope, cssThemes.rootVars);
        const crBase = fg && base ? contrastRatio(fg, base) : null;
        const crCard = fg && card ? contrastRatio(fg, card) : null;
        if (!crBase || crBase < 4.5) checks.push(`${mode} text/base=${crBase?.toFixed(2) ?? 'missing'}`);
        if (!crCard || crCard < 4.5) checks.push(`${mode} text/card=${crCard?.toFixed(2) ?? 'missing'}`);
      }
      return assertPass(checks.length === 0, checks.length === 0 ? 'Primary text >=4.5:1 in both modes' : checks.join('; '));
    })
  );

  results.push(
    await runCheck({ id: 'T2-F2-02', tier: 2, feature: 'F2', name: 'WCAG AA (>=4.5:1) for --accent-fg on --accent & .btn-accent in BOTH modes' }, () => {
      const checks = [];
      const btnDecl = cssThemes.ruleBodies.btnAccent?.[0];
      const btnFgExpr = btnDecl?.get('color') || '';
      const btnBgExpr = btnDecl?.get('background') || btnDecl?.get('background-color') || '';

      for (const [mode, scope] of [['light(:root)', cssThemes.rootVars], ['dark(.dark)', cssThemes.darkVars]]) {
        const fg = resolveThemeColor('--accent-fg', scope, cssThemes.rootVars);
        const bg = resolveThemeColor('--accent', scope, cssThemes.rootVars);
        const cr = fg && bg ? contrastRatio(fg, bg) : null;
        if (!cr || cr < 4.5) checks.push(`${mode} --accent-fg/--accent=${cr?.toFixed(2) ?? 'missing'}`);

        const bFg = btnFgExpr ? parseColor(resolveCssVar(btnFgExpr, scope, cssThemes.rootVars).value) : null;
        const bBg = btnBgExpr ? parseColor(resolveCssVar(btnBgExpr, scope, cssThemes.rootVars).value) : null;
        const bCr = bFg && bBg ? contrastRatio(bFg, bBg) : null;
        if (!bCr || bCr < 4.5) checks.push(`${mode} .btn-accent=${bCr?.toFixed(2) ?? 'missing'} (${btnFgExpr} on ${btnBgExpr})`);
      }
      return assertPass(checks.length === 0, checks.length === 0 ? 'Accent foreground >=4.5:1 in both modes' : checks.join('; '));
    })
  );

  results.push(
    await runCheck({ id: 'T2-F2-03', tier: 2, feature: 'F2', name: 'WCAG AA (>=4.5:1) for --sidebar-text & --sidebar-active-text on --sidebar-bg' }, () => {
      const checks = [];
      for (const [mode, scope] of [['light(:root)', cssThemes.rootVars], ['dark(.dark)', cssThemes.darkVars]]) {
        const bg = resolveThemeColor('--sidebar-bg', scope, cssThemes.rootVars);
        const text = resolveThemeColor('--sidebar-text', scope, cssThemes.rootVars);
        const activeBg = resolveThemeColor('--sidebar-active', scope, cssThemes.rootVars);
        const activeText = resolveThemeColor('--sidebar-active-text', scope, cssThemes.rootVars);

        const crText = bg && text ? contrastRatio(text, bg) : null;
        if (!crText || crText < 4.5) checks.push(`${mode} sidebar-text=${crText?.toFixed(2) ?? 'missing'}`);

        if (bg && activeBg && activeText) {
          const effActiveBg = activeBg.a < 1 ? {
            r: activeBg.r * activeBg.a + bg.r * (1 - activeBg.a),
            g: activeBg.g * activeBg.a + bg.g * (1 - activeBg.a),
            b: activeBg.b * activeBg.a + bg.b * (1 - activeBg.a),
            a: 1,
          } : activeBg;
          const crAct = contrastRatio(activeText, effActiveBg);
          if (!crAct || crAct < 4.5) checks.push(`${mode} sidebar-active-text=${crAct?.toFixed(2) ?? 'missing'}`);
        } else {
          checks.push(`${mode} missing sidebar-active/sidebar-active-text`);
        }
      }
      return assertPass(checks.length === 0, checks.length === 0 ? 'Sidebar text & active text >=4.5:1 in both modes' : checks.join('; '));
    })
  );

  results.push(
    await runCheck({ id: 'T2-F2-04', tier: 2, feature: 'F2', name: 'Light/Dark surface polarity boundary (luminance flip)' }, () => {
      const issues = [];
      const lBase = resolveThemeColor('--bg-base', cssThemes.rootVars, cssThemes.rootVars);
      const lCard = resolveThemeColor('--bg-card', cssThemes.rootVars, cssThemes.rootVars);
      const lHead = resolveThemeColor('--header-bg', cssThemes.rootVars, cssThemes.rootVars);
      const lText = resolveThemeColor('--text-primary', cssThemes.rootVars, cssThemes.rootVars);
      if (!lBase || relativeLuminance(lBase) <= 0.5) issues.push('light --bg-base not light');
      if (!lCard || relativeLuminance(lCard) <= 0.5) issues.push('light --bg-card not light');
      if (!lHead || relativeLuminance(lHead) <= 0.5) issues.push('light --header-bg missing/not light');
      if (!lText || relativeLuminance(lText) >= 0.2) issues.push('light --text-primary not dark');

      const dBase = resolveThemeColor('--bg-base', cssThemes.darkVars, cssThemes.rootVars);
      const dCard = resolveThemeColor('--bg-card', cssThemes.darkVars, cssThemes.rootVars);
      const dHead = resolveThemeColor('--header-bg', cssThemes.darkVars, cssThemes.rootVars);
      const dText = resolveThemeColor('--text-primary', cssThemes.darkVars, cssThemes.rootVars);
      if (!dBase || relativeLuminance(dBase) >= 0.15) issues.push('dark --bg-base not dark');
      if (!dCard || relativeLuminance(dCard) >= 0.15) issues.push('dark --bg-card not dark');
      if (!dHead || relativeLuminance(dHead) >= 0.15) issues.push('dark --header-bg missing/not dark');
      if (!dText || relativeLuminance(dText) <= 0.5) issues.push('dark --text-primary not light');

      return assertPass(issues.length === 0, issues.length === 0 ? 'Light/Dark luminance polarity verified' : issues.join('; '));
    })
  );

  results.push(
    await runCheck({ id: 'T2-F2-05', tier: 2, feature: 'F2', name: 'Secondary text readability (>=3.0:1) & zero circular CSS var refs' }, () => {
      const issues = [];
      for (const [mode, scope] of [['light', cssThemes.rootVars], ['dark', cssThemes.darkVars]]) {
        for (const [k, v] of scope) {
          const r = resolveCssVar(v, scope, cssThemes.rootVars);
          if (r.cycle) issues.push(`${mode} cycle in ${k}`);
        }
        const fg = resolveThemeColor('--text-secondary', scope, cssThemes.rootVars);
        const base = resolveThemeColor('--bg-base', scope, cssThemes.rootVars);
        const card = resolveThemeColor('--bg-card', scope, cssThemes.rootVars);
        const crBase = fg && base ? contrastRatio(fg, base) : null;
        const crCard = fg && card ? contrastRatio(fg, card) : null;
        if (!crBase || crBase < 3.0) issues.push(`${mode} sec/base=${crBase?.toFixed(2) ?? 'missing'}`);
        if (!crCard || crCard < 3.0) issues.push(`${mode} sec/card=${crCard?.toFixed(2) ?? 'missing'}`);
      }
      return assertPass(issues.length === 0, issues.length === 0 ? 'Secondary text >=3.0:1 & 0 CSS var cycles' : issues.join('; '));
    })
  );

  results.push(
    await runCheck({ id: 'T2-F2-06', tier: 2, feature: 'F2', name: 'ThemeContext.jsx toggles .dark matching @custom-variant dark' }, () => {
      const tc = getFile('src/context/ThemeContext.jsx')?.content || '';
      const hasDarkToggle = /classList\.add\(['"]dark['"]\)/.test(tc) && /classList\.remove\(['"]dark['"]\)/.test(tc);
      return assertPass(
        cssThemes.hasCustomVariantDark && hasDarkToggle,
        cssThemes.hasCustomVariantDark && hasDarkToggle ? '@custom-variant dark matches ThemeContext .dark toggle' : 'Missing @custom-variant dark or ThemeContext toggle'
      );
    })
  );

  // ── F3: Semantic Constants & Seed Data Boundaries (5 checks) ───────────
  results.push(
    await runCheck({ id: 'T2-F3-01', tier: 2, feature: 'F3', name: 'seedData.js prose "slate-900" does not false-positive in Tailwind scanner' }, () => {
      const f = getFile('src/data/seedData.js');
      const tw = scanTailwindColorViolations([f]);
      const proseFalsePositives = tw.filter((v) => v.token === 'slate-900');
      return assertPass(proseFalsePositives.length === 0, proseFalsePositives.length === 0 ? 'Prose "slate-900" correctly ignored' : formatViolations(proseFalsePositives));
    })
  );

  results.push(
    await runCheck({ id: 'T2-F3-02', tier: 2, feature: 'F3', name: 'constants.js priority orders, BOARD_COLUMNS & ROLE_PERMISSIONS complete' }, async () => {
      const f = getFile('src/utils/constants.js');
      const mod = await import(`${pathToFileURL(f.filePath).href}?t=${Date.now()}`);
      const orders = mod.ISSUE_PRIORITIES.map((p) => p.order).sort((a, b) => a - b);
      const ordersOk = JSON.stringify(orders) === '[0,1,2,3]';
      const noBacklog = mod.BOARD_COLUMNS.every((c) => c.id !== 'backlog') && mod.BOARD_COLUMNS.length === 4;
      const rolesOk = ['admin', 'lead', 'member', 'viewer'].every((r) => mod.ROLE_PERMISSIONS[r]);
      const permsOk = mod.PERMISSION_LABELS.length === 9 && mod.PERMISSION_LABELS.every((p) => 'admin' in mod.ROLE_PERMISSIONS && p.key in mod.ROLE_PERMISSIONS.admin);
      return assertPass(ordersOk && noBacklog && rolesOk && permsOk, ordersOk && noBacklog && rolesOk && permsOk ? 'Priority orders, 4 board columns & 4x9 RBAC matrix valid' : 'Constants structure mismatch');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F3-03', tier: 2, feature: 'F3', name: 'constants.js preserves visual distinction across statuses & priorities' }, async () => {
      const f = getFile('src/utils/constants.js');
      const mod = await import(`${pathToFileURL(f.filePath).href}?t=${Date.now()}`);
      const statusStyles = new Set(mod.ISSUE_STATUSES.map((s) => `${s.badge}|${s.dot}`));
      const prioStyles = new Set(mod.ISSUE_PRIORITIES.map((p) => `${p.badge}|${p.dot}`));
      return assertPass(
        statusStyles.size >= 3 && prioStyles.size >= 3,
        `Distinct status tokens=${statusStyles.size}/5, priority tokens=${prioStyles.size}/4`
      );
    })
  );

  results.push(
    await runCheck({ id: 'T2-F3-04', tier: 2, feature: 'F3', name: 'WorkspaceContext.jsx handles malformed localStorage & on-theme project default' }, () => {
      const content = getFile('src/context/WorkspaceContext.jsx').content;
      const hasTryCatch = /loadInitialWorkspace[\s\S]*?try\s*\{[\s\S]*?JSON\.parse[\s\S]*?\}\s*catch/.test(content);
      const hasDefaultIndigo = /'bg-indigo-600'|"bg-indigo-600"/.test(content);
      const hasPaletteFallback = /createProject[\s\S]*?color\s*:\s*color\s*\|\|/.test(content) && !hasDefaultIndigo;
      return assertPass(
        hasTryCatch && !hasDefaultIndigo && hasPaletteFallback,
        hasDefaultIndigo ? 'WorkspaceContext createProject still defaults to bg-indigo-600' : !hasTryCatch ? 'Missing try/catch in loadInitialWorkspace' : 'Malformed localStorage fallback & createProject default on-theme'
      );
    })
  );

  results.push(
    await runCheck({ id: 'T2-F3-05', tier: 2, feature: 'F3', name: 'seedData.js member avatarColor & project color non-empty & valid' }, async () => {
      const f = getFile('src/data/seedData.js');
      const mod = await import(`${pathToFileURL(f.filePath).href}?t=${Date.now()}`);
      const data = mod.createInitialSeedData();
      const bad = [];
      for (const m of data.members) {
        if (!m.avatarColor || typeof m.avatarColor !== 'string' || /\bfrom-/.test(m.avatarColor)) bad.push(`member:${m.id}`);
      }
      for (const p of data.projects) {
        if (!p.color || typeof p.color !== 'string' || /(indigo|emerald|fuchsia|sky|amber|rose)-/.test(p.color)) bad.push(`project:${p.id}`);
      }
      return assertPass(bad.length === 0, bad.length === 0 ? 'All seeded members & projects have valid palette tokens' : `Invalid: ${bad.join(', ')}`);
    })
  );

  // ── F4: App Shell Boundaries (5 checks) ────────────────────────────────
  results.push(
    await runCheck({ id: 'T2-F4-01', tier: 2, feature: 'F4', name: 'AppLayout.jsx guards unreadCount===0, empty activeSprint & viewer CTA' }, () => {
      const c = getFile('src/components/layout/AppLayout.jsx').content;
      const okUnread = /unreadCount\s*>\s*0/.test(c);
      const okSprint = /activeSprint\s*&&/.test(c);
      const okDisabled = /disabled=\{!can\(['"]createIssue['"]\)\}/.test(c);
      return assertPass(okUnread && okSprint && okDisabled, okUnread && okSprint && okDisabled ? 'Guards for unreadCount, activeSprint & viewer CTA intact' : 'Missing conditional guard in AppLayout.jsx');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F4-02', tier: 2, feature: 'F4', name: 'AppLayout.jsx sidebar has zero hardcoded #ffffff or white alphas' }, () => {
      const c = stripCommentsAndDataUris(getFile('src/components/layout/AppLayout.jsx').content, '.jsx', astCache.get('src/components/layout/AppLayout.jsx')?.ast);
      const bad = /#ffffff\b|#fff\b|rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*0\.(?:06|07|08|12|14)\s*\)/i.exec(c);
      return assertPass(!bad, bad ? `Found hardcoded white token in AppLayout: ${bad[0]}` : '0 hardcoded white tokens in AppLayout sidebar');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F4-03', tier: 2, feature: 'F4', name: 'AppLayout.jsx project switcher & dropdown fallback color on-palette' }, () => {
      const c = getFile('src/components/layout/AppLayout.jsx').content;
      const badFallback = /bg-rose-700|bg-indigo-600/.exec(c);
      return assertPass(!badFallback, badFallback ? `Off-theme fallback "${badFallback[0]}" in AppLayout` : 'Project switcher fallback on-palette');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F4-04', tier: 2, feature: 'F4', name: 'AppLayout.jsx header uses CSS var surface with dark-mode polarity' }, () => {
      const c = stripCommentsAndDataUris(getFile('src/components/layout/AppLayout.jsx').content, '.jsx');
      const headerMatch = /<header[\s\S]*?>/.exec(c);
      const h = headerMatch?.[0] || '';
      const ok = /var\(--header-bg\)|var\(--bg-card\)|bg-surface/.test(h) && !/rgba\(\s*236\s*,\s*235\s*,\s*228/.test(h);
      return assertPass(ok, ok ? 'AppLayout header uses theme-reactive CSS var surface' : 'AppLayout header missing theme-reactive surface');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F4-05', tier: 2, feature: 'F4', name: 'AppLayout.jsx logout hover state has zero #f87171 / rgba(248,113,113,...)' }, () => {
      const c = getFile('src/components/layout/AppLayout.jsx').content;
      const bad = /#f87171|248\s*,\s*113\s*,\s*113/.exec(c);
      return assertPass(!bad, bad ? `Found off-palette logout hover color "${bad[0]}"` : 'Logout hover state on-palette');
    })
  );

  // ── F5: Shared UI Primitive Boundaries (5 checks) ──────────────────────
  results.push(
    await runCheck({ id: 'T2-F5-01', tier: 2, feature: 'F5', name: 'Avatar.jsx & WorkspaceContext sanitize stale localStorage from-* classes' }, () => {
      const av = getFile('src/components/ui/Avatar.jsx').content;
      const wc = getFile('src/context/WorkspaceContext.jsx').content;
      const hasLegacySanitizer =
        /startsWith\(['"]from-['"]\)|\/[^/]*from-[^/]*\/|indigo|LEGACY_AVATAR|resolveAvatar|sanitizeAvatar/i.test(av) ||
        /loadInitialWorkspace[\s\S]*?(?:from-|avatarColor|migrate)/i.test(wc);
      const stillInterpolatesRaw = /from-indigo-500|bg-gradient-to-br/.test(av);
      return assertPass(
        hasLegacySanitizer && !stillInterpolatesRaw,
        stillInterpolatesRaw ? 'Avatar.jsx still has bg-gradient-to-br / from-indigo-500' : !hasLegacySanitizer ? 'No legacy from-* localStorage sanitization found in Avatar.jsx or WorkspaceContext.jsx' : 'Stale from-* avatar classes safely sanitized'
      );
    })
  );

  results.push(
    await runCheck({ id: 'T2-F5-02', tier: 2, feature: 'F5', name: 'Avatar.jsx handles unassigned member & AvatarGroup +N overflow on-theme' }, () => {
      const f = getFile('src/components/ui/Avatar.jsx');
      const tw = scanTailwindColorViolations([f]);
      const hasUnassigned = /if\s*\(\s*!member\s*\)/.test(f.content);
      const hasOverflow = /overflow\s*>\s*0/.test(f.content);
      return assertPass(tw.length === 0 && hasUnassigned && hasOverflow, tw.length ? formatViolations(tw) : 'Avatar unassigned & +N overflow on-theme');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F5-03', tier: 2, feature: 'F5', name: 'Badge.jsx handles unknown fallbacks & StatusIcon 5 statuses on-theme' }, () => {
      const f = getFile('src/components/ui/Badge.jsx');
      const tw = scanTailwindColorViolations([f]);
      const hasFallbacks = /STATUS_MAP\.backlog/.test(f.content) && /PRIORITY_MAP\.medium/.test(f.content) && /if\s*\(\s*!cfg\s*\)\s*return\s+null/.test(f.content);
      return assertPass(tw.length === 0 && hasFallbacks, tw.length ? formatViolations(tw) : 'Badge fallbacks & StatusIcon on-theme');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F5-04', tier: 2, feature: 'F5', name: 'CommandPalette.jsx backdrop, input & ESC <kbd> use theme tokens' }, () => {
      const f = getFile('src/components/ui/CommandPalette.jsx');
      const tw = scanTailwindColorViolations([f]);
      const hasBgWhite = /\bbg-white\b/.test(stripCommentsAndDataUris(f.content, '.jsx'));
      return assertPass(tw.length === 0 && !hasBgWhite, tw.length ? formatViolations(tw) : hasBgWhite ? 'CommandPalette still uses bg-white' : 'CommandPalette surfaces & <kbd> on-theme');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F5-05', tier: 2, feature: 'F5', name: 'ToastContainer.jsx differentiates error/info/success within 5-color palette' }, () => {
      const f = getFile('src/components/ui/ToastContainer.jsx');
      const tw = scanTailwindColorViolations([f]);
      const has3Variants = /error/.test(f.content) && /info/.test(f.content) && /success/.test(f.content);
      return assertPass(tw.length === 0 && has3Variants, tw.length ? formatViolations(tw) : 'ToastContainer 3 variants on-theme');
    })
  );

  // ── F6: Issue Card & Modal Boundaries (5 checks) ───────────────────────
  results.push(
    await runCheck({ id: 'T2-F6-01', tier: 2, feature: 'F6', name: 'IssueCard.jsx preserves border-l-* across all 5 statuses without border overwrite' }, () => {
      const f = getFile('src/components/issues/IssueCard.jsx');
      const tw = scanTailwindColorViolations([f]);
      const j = jsxIssuesCache.get(f.relPath) ?? inspectJsxIssues(astCache.get(f.relPath)?.ast, f.relPath, f.content);
      const hasAll5 = ['backlog', 'todo', 'in_progress', 'in_review', 'done'].every((s) => f.content.includes(s));
      const issues = [];
      if (tw.length) issues.push(formatViolations(tw));
      if (j.borderShorthandOverwrites.length) issues.push(formatViolations(j.borderShorthandOverwrites));
      if (!hasAll5) issues.push('Missing one of 5 statuses in IssueCard');
      return assertPass(issues.length === 0, issues.length === 0 ? 'All 5 status left-borders preserved without shorthand overwrite' : issues.join('; '));
    })
  );

  results.push(
    await runCheck({ id: 'T2-F6-02', tier: 2, feature: 'F6', name: 'IssueCard.jsx guards missing assignee, 0 subtasks, 0 comments & labels' }, () => {
      const c = getFile('src/components/issues/IssueCard.jsx').content;
      const ok = /subtasks\.length\s*>\s*0/.test(c) && /commentCount\s*>\s*0/.test(c) && /issue\.labels\?\.length\s*>\s*0/.test(c) && /editable\s*&&\s*onQuickStatusChange/.test(c);
      return assertPass(ok, ok ? 'IssueCard boundary guards intact' : 'Missing conditional guards in IssueCard.jsx');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F6-03', tier: 2, feature: 'F6', name: 'CreateIssueModal.jsx validation error banner & active label toggle on-palette' }, () => {
      const f = getFile('src/components/issues/CreateIssueModal.jsx');
      const tw = scanTailwindColorViolations([f]);
      const hasBgWhite = /\bbg-white\b/.test(stripCommentsAndDataUris(f.content, '.jsx'));
      return assertPass(tw.length === 0 && !hasBgWhite, tw.length ? formatViolations(tw) : hasBgWhite ? 'CreateIssueModal uses bg-white' : 'CreateIssueModal validation & label toggles on-palette');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F6-04', tier: 2, feature: 'F6', name: 'IssueDetailModal.jsx subtask progress bar & delete confirmation on-palette' }, () => {
      const f = getFile('src/components/issues/IssueDetailModal.jsx');
      const tw = scanTailwindColorViolations([f]);
      const hasDeleteConfirm = /confirmDelete/.test(f.content);
      return assertPass(tw.length === 0 && hasDeleteConfirm, tw.length ? formatViolations(tw) : 'IssueDetailModal subtask bar & delete confirm on-palette');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F6-05', tier: 2, feature: 'F6', name: 'IssueDetailModal.jsx viewer read-only disabled controls on-palette' }, () => {
      const f = getFile('src/components/issues/IssueDetailModal.jsx');
      const tw = scanTailwindColorViolations([f]);
      const hasReadOnly = /!editable/.test(f.content);
      return assertPass(tw.length === 0 && hasReadOnly, tw.length ? formatViolations(tw) : 'IssueDetailModal read-only controls on-palette');
    })
  );

  // ── F7: Chart Boundaries (5 checks) ────────────────────────────────────
  results.push(
    await runCheck({ id: 'T2-F7-01', tier: 2, feature: 'F7', name: 'BurndownChart.jsx handles totalPoints=0 boundary & valid hover tooltip JSX' }, () => {
      const f = getFile('src/components/charts/BurndownChart.jsx');
      const parsed = astCache.get(f.relPath);
      const hasGuards = /Math\.max\(\s*totalPoints\s*,\s*10\s*\)/.test(f.content) && /Math\.max\(\s*0\s*,\s*safeTotal\s*-\s*completedPoints\s*\)/.test(f.content);
      return assertPass(!parsed?.error && hasGuards, parsed?.error ? `Parse error line ${parsed.error.line}: ${parsed.error.message}` : 'BurndownChart boundary clamping & hover tooltip JSX valid');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F7-02', tier: 2, feature: 'F7', name: 'BurndownChart.jsx SVG gridlines, axis labels & hover circle on-palette' }, () => {
      const f = getFile('src/components/charts/BurndownChart.jsx');
      const tw = scanTailwindColorViolations([f]);
      const hasBadSvg = /stroke-slate|fill-slate|fill-indigo|stroke-white/.test(f.content);
      return assertPass(tw.length === 0 && !hasBadSvg, tw.length ? formatViolations(tw) : hasBadSvg ? 'BurndownChart SVG still uses slate/indigo/stroke-white' : 'BurndownChart SVG elements on-palette');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F7-03', tier: 2, feature: 'F7', name: 'VelocityChart.jsx empty sprints=[] state & bar clamping on-palette' }, () => {
      const f = getFile('src/components/charts/VelocityChart.jsx');
      const tw = scanTailwindColorViolations([f]);
      const hasEmpty = /data\.length\s*===\s*0/.test(f.content) && /Math\.max\(\s*2\s*,/.test(f.content);
      return assertPass(tw.length === 0 && hasEmpty, tw.length ? formatViolations(tw) : 'VelocityChart empty state & bar clamping on-palette');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F7-04', tier: 2, feature: 'F7', name: 'VelocityChart.jsx active vs completed sprint bars within 5-color palette' }, () => {
      const f = getFile('src/components/charts/VelocityChart.jsx');
      const hasOff = /fill-emerald-500|fill-indigo-500/.test(f.content);
      return assertPass(!hasOff, hasOff ? 'VelocityChart bars still use emerald/indigo' : 'VelocityChart active vs completed bars on-palette');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F7-05', tier: 2, feature: 'F7', name: 'DistributionBar.jsx handles total===0 empty bar & zero-count legend items' }, () => {
      const f = getFile('src/components/charts/DistributionBar.jsx');
      const tw = scanTailwindColorViolations([f]);
      const hasTotalZero = /total\s*===\s*0/.test(f.content);
      return assertPass(tw.length === 0 && hasTotalZero, tw.length ? formatViolations(tw) : 'DistributionBar total===0 fallback on-palette');
    })
  );

  // ── F8: Landing, Auth & Overview Boundaries (5 checks) ─────────────────
  results.push(
    await runCheck({ id: 'T2-F8-01', tier: 2, feature: 'F8', name: 'LandingPage.jsx header background reactive in light & dark mode' }, () => {
      const c = stripCommentsAndDataUris(getFile('src/pages/LandingPage.jsx').content, '.jsx');
      const header = /<header[\s\S]*?>/.exec(c)?.[0] || '';
      const ok = !/rgba\(\s*236\s*,\s*235\s*,\s*228/.test(header) && /var\(--header-bg\)|var\(--bg-card\)|var\(--bg-base\)|bg-surface|bg-canvas/.test(header);
      return assertPass(ok, ok ? 'LandingPage header dark/light reactive' : 'LandingPage header hardcodes light background');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F8-02', tier: 2, feature: 'F8', name: 'LandingPage.jsx auth vs unauth primary CTAs use contrast-safe --accent-fg' }, () => {
      const f = getFile('src/pages/LandingPage.jsx');
      const j = jsxIssuesCache.get(f.relPath);
      const hits = j?.hardcodedAccentWhiteText || [];
      return assertPass(hits.length === 0, hits.length === 0 ? 'LandingPage CTAs contrast-safe' : formatViolations(hits));
    })
  );

  results.push(
    await runCheck({ id: 'T2-F8-03', tier: 2, feature: 'F8', name: 'LandingPage.jsx CTA dark banner (--sidebar-bg) text contrast >=4.5:1' }, () => {
      const c = getFile('src/pages/LandingPage.jsx').content;
      const hasBanner = /var\(--sidebar-bg\)/.test(c);
      const issues = [];
      for (const [mode, scope] of [['light', cssThemes.rootVars], ['dark', cssThemes.darkVars]]) {
        const bg = resolveThemeColor('--sidebar-bg', scope, cssThemes.rootVars);
        const fg = resolveThemeColor('--sidebar-active-text', scope, cssThemes.rootVars) || resolveThemeColor('--sidebar-text', scope, cssThemes.rootVars);
        const cr = bg && fg ? contrastRatio(fg, bg) : null;
        if (!cr || cr < 4.5) issues.push(`${mode} banner contrast=${cr?.toFixed(2) ?? 'missing'}`);
      }
      return assertPass(hasBanner && issues.length === 0, hasBanner && issues.length === 0 ? 'LandingPage dark banner contrast >=4.5:1 in both modes' : issues.join('; '));
    })
  );

  results.push(
    await runCheck({ id: 'T2-F8-04', tier: 2, feature: 'F8', name: 'AuthPages.jsx error banners & password toggle on-theme' }, () => {
      const f = getFile('src/pages/AuthPages.jsx');
      const tw = scanTailwindColorViolations([f]);
      const j = jsxIssuesCache.get(f.relPath);
      const issues = [...tw, ...(j?.hardcodedAccentWhiteText || [])];
      return assertPass(issues.length === 0, issues.length === 0 ? 'AuthPages validation & toggle on-theme' : formatViolations(issues));
    })
  );

  results.push(
    await runCheck({ id: 'T2-F8-05', tier: 2, feature: 'F8', name: 'OverviewPage.jsx empty myTasks/blockers & active project ring valid' }, () => {
      const f = getFile('src/pages/OverviewPage.jsx');
      const tw = scanTailwindColorViolations([f]);
      const j = jsxIssuesCache.get(f.relPath);
      const hasEmptyGuards = /myTasks\.length\s*===\s*0/.test(f.content) && /blockers\.length\s*===\s*0/.test(f.content);
      const issues = [...tw, ...(j?.ringColorProps || [])];
      return assertPass(issues.length === 0 && hasEmptyGuards, issues.length ? formatViolations(issues) : 'OverviewPage empty states & ring token valid');
    })
  );

  // ── F9: Board & Backlog Boundaries (5 checks) ──────────────────────────
  results.push(
    await runCheck({ id: 'T2-F9-01', tier: 2, feature: 'F9', name: 'BoardPage.jsx empty columns & WIP exceeded banner on-palette' }, () => {
      const f = getFile('src/pages/BoardPage.jsx');
      const tw = scanTailwindColorViolations([f]);
      const hasGuards = /colIssues\.length\s*===\s*0/.test(f.content) && /isOverWip/.test(f.content);
      return assertPass(tw.length === 0 && hasGuards, tw.length ? formatViolations(tw) : 'BoardPage empty columns & WIP banner on-palette');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F9-02', tier: 2, feature: 'F9', name: 'BoardPage.jsx drag-over highlight (isDropTarget) uses palette ring/border' }, () => {
      const c = getFile('src/pages/BoardPage.jsx').content;
      const hasStone = /\bborder-stone-400\b/.test(c);
      const hasDrop = /isDropTarget/.test(c);
      return assertPass(hasDrop && !hasStone, hasStone ? 'BoardPage isDropTarget still uses border-stone-400' : 'BoardPage drop highlight on-palette');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F9-03', tier: 2, feature: 'F9', name: 'BoardPage.jsx Viewer RBAC disables drag & hides + create button' }, () => {
      const c = getFile('src/pages/BoardPage.jsx').content;
      const ok = /can\(['"]editIssue['"]\)/.test(c) && /can\(['"]createIssue['"]\)/.test(c);
      return assertPass(ok, ok ? 'BoardPage RBAC guards intact' : 'Missing editIssue/createIssue RBAC guard in BoardPage');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F9-04', tier: 2, feature: 'F9', name: 'BacklogPage.jsx empty sprints, empty backlog & carryover summary on-palette' }, () => {
      const f = getFile('src/pages/BacklogPage.jsx');
      const tw = scanTailwindColorViolations([f]);
      const hasGuards = /backlogIssues\.length\s*===\s*0/.test(f.content) && /completeStats\.incomplete\.length\s*===\s*0/.test(f.content);
      return assertPass(tw.length === 0 && hasGuards, tw.length ? formatViolations(tw) : 'BacklogPage empty states & carryover summary on-palette');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F9-05', tier: 2, feature: 'F9', name: 'BacklogPage.jsx Start Sprint & Complete Sprint buttons contrast-safe' }, () => {
      const f = getFile('src/pages/BacklogPage.jsx');
      const j = jsxIssuesCache.get(f.relPath);
      const hasEmerald = /\bbg-emerald-600\b/.test(f.content);
      const issues = [...(j?.hardcodedAccentWhiteText || []), ...(j?.stringStyles || []), ...(j?.mangledClassNames || [])];
      return assertPass(!hasEmerald && issues.length === 0, hasEmerald ? 'BacklogPage Start Sprint uses bg-emerald-600' : issues.length ? formatViolations(issues) : 'Sprint action buttons contrast-safe');
    })
  );

  // ── F10: Analytics, Team & Settings Boundaries (5 checks) ──────────────
  results.push(
    await runCheck({ id: 'T2-F10-01', tier: 2, feature: 'F10', name: 'AnalyticsPage.jsx handles capacity===0 & utilization>95 overload on-palette' }, () => {
      const f = getFile('src/pages/AnalyticsPage.jsx');
      const tw = scanTailwindColorViolations([f]);
      const hasBounds = /capacity\s*>\s*0/.test(f.content) && /utilization\s*>\s*95/.test(f.content);
      return assertPass(tw.length === 0 && hasBounds, tw.length ? formatViolations(tw) : 'AnalyticsPage capacity & overload bars on-palette');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F10-02', tier: 2, feature: 'F10', name: 'TeamPage.jsx RBAC lock banner & self-row You badge valid JSX & on-palette' }, () => {
      const f = getFile('src/pages/TeamPage.jsx');
      const tw = scanTailwindColorViolations([f]);
      const j = jsxIssuesCache.get(f.relPath);
      const issues = [...tw, ...(j?.stringStyles || [])];
      return assertPass(issues.length === 0, issues.length === 0 ? 'TeamPage RBAC banner & You badge valid & on-palette' : formatViolations(issues));
    })
  );

  results.push(
    await runCheck({ id: 'T2-F10-03', tier: 2, feature: 'F10', name: 'TeamPage.jsx active/invited badges & RBAC matrix icons on-palette' }, () => {
      const f = getFile('src/pages/TeamPage.jsx');
      const tw = scanTailwindColorViolations([f]);
      const hasMatrix = /PERMISSION_LABELS\.map/.test(f.content);
      return assertPass(tw.length === 0 && hasMatrix, tw.length ? formatViolations(tw) : 'TeamPage status badges & RBAC matrix icons on-palette');
    })
  );

  results.push(
    await runCheck({ id: 'T2-F10-04', tier: 2, feature: 'F10', name: 'SettingsPage.jsx all 5 action buttons visible & unconditionally padded' }, () => {
      const f = getFile('src/pages/SettingsPage.jsx');
      const j = jsxIssuesCache.get(f.relPath);
      const issues = [...(j?.invisibleWhiteButtons || []), ...(j?.darkLayoutVariants || []), ...(j?.hardcodedAccentWhiteText || [])];
      return assertPass(issues.length === 0, issues.length === 0 ? 'All 5 SettingsPage buttons visible & padded' : formatViolations(issues));
    })
  );

  results.push(
    await runCheck({ id: 'T2-F10-05', tier: 2, feature: 'F10', name: 'SettingsPage.jsx handles legacy proj.color & healthResult states on-palette' }, () => {
      const f = getFile('src/pages/SettingsPage.jsx');
      const wc = getFile('src/context/WorkspaceContext.jsx').content;
      const tw = scanTailwindColorViolations([f]);
      const hasLegacyProjHandler =
        /bg-indigo-|bg-emerald-|bg-fuchsia-|resolveProjectColor|sanitizeProjectColor|proj\.color/i.test(f.content) &&
        (/loadInitialWorkspace[\s\S]*?(?:proj|projects|color|migrate)/i.test(wc) ||
          /startsWith\(['"]bg-['"]\)|LEGACY_PROJECT|resolveProjectColor|sanitizeProjectColor|\/.*indigo/i.test(f.content));
      const issues = [];
      if (tw.length) issues.push(formatViolations(tw));
      if (!hasLegacyProjHandler) issues.push('Missing legacy proj.color migration/fallback handler');
      return assertPass(issues.length === 0, issues.length === 0 ? 'Legacy proj.color & healthResult banners on-palette' : issues.join('; '));
    })
  );

  return results;
}
