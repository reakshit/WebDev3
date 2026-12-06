import { pathToFileURL } from 'node:url';
import {
  assertPass,
  esbuildCheck,
  extractUsedCssVars,
  formatViolations,
  runCheck,
  scanPaletteHexViolations,
  scanTailwindColorViolations,
  stripCommentsAndDataUris,
} from '../lib/test-utils.mjs';

export async function runTier3(ctx) {
  const { paths, astCache, jsxIssuesCache, cssThemes } = ctx;
  const results = [];
  const getFile = (rel) => paths.byRelPath[rel];

  const checkFilesClean = (relPaths) => {
    const files = relPaths.map(getFile).filter(Boolean);
    const missing = relPaths.filter((r) => !getFile(r));
    const tw = scanTailwindColorViolations(files);
    const hex = scanPaletteHexViolations(files, cssThemes);
    const jsxErrs = [];
    for (const f of files) {
      const esb = esbuildCheck(f.content, f.filePath);
      if (!esb.ok) jsxErrs.push(`${f.relPath}:${esb.line} ${esb.message}`);
      const j = jsxIssuesCache.get(f.relPath);
      if (j) {
        for (const list of [
          j.stringStyles,
          j.mangledClassNames,
          j.ringColorProps,
          j.darkLayoutVariants,
          j.borderShorthandOverwrites,
          j.divideYWithBorderColor,
          j.invisibleWhiteButtons,
          j.hardcodedAccentWhiteText,
        ]) {
          if (list.length) jsxErrs.push(formatViolations(list));
        }
      }
    }
    return { missing, tw, hex, jsxErrs, ok: missing.length === 0 && tw.length === 0 && hex.length === 0 && jsxErrs.length === 0 };
  };

  // T3-01: F2 x F4
  results.push(
    await runCheck({ id: 'T3-01', tier: 3, feature: 'F2xF4', name: 'index.css sidebar & header CSS vars <-> AppLayout.jsx' }, () => {
      const f = getFile('src/components/layout/AppLayout.jsx');
      const cleaned = stripCommentsAndDataUris(f.content, f.ext, astCache.get(f.relPath)?.ast);
      const used = extractUsedCssVars(cleaned).filter((v) => !v.name.startsWith('--tw-'));
      const missing = [];
      for (const u of used) {
        const inRoot = cssThemes.rootVars.has(u.name) || cssThemes.themeVars.has(u.name);
        const inDark = cssThemes.darkVars.has(u.name) || cssThemes.themeVars.has(u.name);
        if (!inRoot || !inDark) {
          missing.push(`${u.name} (line ${u.line}: root=${inRoot}, dark=${inDark})`);
        }
      }
      const hasSidebarContract = ['--sidebar-bg', '--sidebar-text', '--sidebar-muted', '--sidebar-border', '--sidebar-hover', '--sidebar-active', '--sidebar-active-text']
        .every((v) => cssThemes.rootVars.has(v) && cssThemes.darkVars.has(v) && cleaned.includes(v));
      const issues = [...missing];
      if (!hasSidebarContract) issues.push('Sidebar CSS var contract incomplete between index.css and AppLayout.jsx');
      return assertPass(issues.length === 0, issues.length === 0 ? `All ${used.length} CSS vars in AppLayout defined in :root & .dark` : issues.join('; '));
    })
  );

  // T3-02: F2 x F8
  results.push(
    await runCheck({ id: 'T3-02', tier: 3, feature: 'F2xF8', name: 'index.css @theme & --header-bg <-> LandingPage.jsx & OverviewPage.jsx' }, () => {
      const lp = getFile('src/pages/LandingPage.jsx');
      const op = getFile('src/pages/OverviewPage.jsx');
      const issues = [];
      for (const f of [lp, op]) {
        const cleaned = stripCommentsAndDataUris(f.content, f.ext, astCache.get(f.relPath)?.ast);
        for (const u of extractUsedCssVars(cleaned)) {
          if (u.name.startsWith('--tw-')) continue;
          if ((!cssThemes.rootVars.has(u.name) || !cssThemes.darkVars.has(u.name)) && !cssThemes.themeVars.has(u.name)) {
            issues.push(`${f.relPath}:${u.line} undefined ${u.name}`);
          }
        }
      }
      if (/\bhover:bg-subtle\b|\bbg-subtle\b/.test(op.content) && !cssThemes.themeVars.has('--color-subtle') && !cssThemes.stripped.includes('.bg-subtle')) {
        issues.push('OverviewPage bg-subtle/hover:bg-subtle missing @theme --color-subtle');
      }
      if (/\bdivide-def\b/.test(op.content) && (!cssThemes.ruleBodies.divideDef || cssThemes.ruleBodies.divideDef.length === 0)) {
        issues.push('OverviewPage uses .divide-def missing from index.css');
      }
      return assertPass(issues.length === 0, issues.length === 0 ? '@theme & CSS vars aligned across LandingPage & OverviewPage' : issues.join('; '));
    })
  );

  // T3-03: F3 x F5
  results.push(
    await runCheck({ id: 'T3-03', tier: 3, feature: 'F3xF5', name: 'constants.js maps <-> Badge.jsx' }, async () => {
      const cMod = await import(`${pathToFileURL(getFile('src/utils/constants.js').filePath).href}?t=${Date.now()}`);
      const issues = [];
      for (const s of cMod.ISSUE_STATUSES) {
        if (!s.badge || !s.dot || !s.label) issues.push(`status ${s.id} missing badge/dot/label`);
      }
      for (const p of cMod.ISSUE_PRIORITIES) {
        if (!p.badge || !p.label) issues.push(`priority ${p.id} missing badge/label`);
      }
      for (const t of cMod.ISSUE_TYPES) {
        if (!t.badge || !t.label) issues.push(`type ${t.id} missing badge/label`);
      }
      for (const r of cMod.WORKSPACE_ROLES) {
        if (!r.badge || !r.label) issues.push(`role ${r.id} missing badge/label`);
      }
      for (const l of cMod.AVAILABLE_LABELS) {
        if (!l.color || !l.name) issues.push(`label ${l.id} missing color/name`);
      }
      const res = checkFilesClean(['src/utils/constants.js', 'src/components/ui/Badge.jsx']);
      if (!res.ok) issues.push(...res.jsxErrs, formatViolations([...res.tw, ...res.hex]));
      return assertPass(issues.length === 0, issues.length === 0 ? 'constants.js maps & Badge.jsx aligned on 5-color palette' : issues.filter(Boolean).join('; '));
    })
  );

  // T3-04: F3 x F6
  results.push(
    await runCheck({ id: 'T3-04', tier: 3, feature: 'F3xF6', name: 'constants.js & seedData.js <-> IssueCard, CreateIssueModal, IssueDetailModal' }, () => {
      const res = checkFilesClean([
        'src/utils/constants.js',
        'src/data/seedData.js',
        'src/components/issues/IssueCard.jsx',
        'src/components/issues/CreateIssueModal.jsx',
        'src/components/issues/IssueDetailModal.jsx',
      ]);
      const card = getFile('src/components/issues/IssueCard.jsx').content;
      const missingStatuses = ['backlog', 'todo', 'in_progress', 'in_review', 'done'].filter((s) => !card.includes(s));
      const ok = res.ok && missingStatuses.length === 0;
      return assertPass(ok, ok ? 'Constants/Seed & all 3 issue components clean & aligned' : [...res.jsxErrs, formatViolations([...res.tw, ...res.hex]), ...missingStatuses].filter(Boolean).join('; '));
    })
  );

  // T3-05: F3 x F7
  results.push(
    await runCheck({ id: 'T3-05', tier: 3, feature: 'F3xF7', name: 'constants.js & seedData.js <-> AnalyticsPage.jsx & DistributionBar.jsx' }, () => {
      const res = checkFilesClean([
        'src/utils/constants.js',
        'src/data/seedData.js',
        'src/pages/AnalyticsPage.jsx',
        'src/components/charts/DistributionBar.jsx',
      ]);
      return assertPass(res.ok, res.ok ? 'AnalyticsPage & DistributionBar aligned with constants/seed on 5-color palette' : [...res.jsxErrs, formatViolations([...res.tw, ...res.hex])].filter(Boolean).join('; '));
    })
  );

  // T3-06: F3 x F10
  results.push(
    await runCheck({ id: 'T3-06', tier: 3, feature: 'F3xF10', name: 'WorkspaceContext.jsx & seedData.js <-> SettingsPage.jsx PROJECT_COLORS' }, () => {
      const res = checkFilesClean([
        'src/context/WorkspaceContext.jsx',
        'src/data/seedData.js',
        'src/pages/SettingsPage.jsx',
      ]);
      return assertPass(res.ok, res.ok ? 'Project colors consistent across seedData, WorkspaceContext & SettingsPage' : [...res.jsxErrs, formatViolations([...res.tw, ...res.hex])].filter(Boolean).join('; '));
    })
  );

  // T3-07: F4 x F5
  results.push(
    await runCheck({ id: 'T3-07', tier: 3, feature: 'F4xF5', name: 'AppLayout.jsx <-> CommandPalette, ToastContainer & Avatar' }, () => {
      const res = checkFilesClean([
        'src/components/layout/AppLayout.jsx',
        'src/components/ui/CommandPalette.jsx',
        'src/components/ui/ToastContainer.jsx',
        'src/components/ui/Avatar.jsx',
      ]);
      return assertPass(res.ok, res.ok ? 'AppLayout & global UI primitives clean & aligned' : [...res.jsxErrs, formatViolations([...res.tw, ...res.hex])].filter(Boolean).join('; '));
    })
  );

  // T3-08: F5 x F6
  results.push(
    await runCheck({ id: 'T3-08', tier: 3, feature: 'F5xF6', name: 'Modal.jsx <-> CreateIssueModal.jsx & IssueDetailModal.jsx' }, () => {
      const res = checkFilesClean([
        'src/components/ui/Modal.jsx',
        'src/components/issues/CreateIssueModal.jsx',
        'src/components/issues/IssueDetailModal.jsx',
      ]);
      return assertPass(res.ok, res.ok ? 'Modal shell & issue modals share 5-color palette tokens' : [...res.jsxErrs, formatViolations([...res.tw, ...res.hex])].filter(Boolean).join('; '));
    })
  );

  // T3-09: F6 x F9
  results.push(
    await runCheck({ id: 'T3-09', tier: 3, feature: 'F6xF9', name: 'IssueCard.jsx <-> BoardPage.jsx' }, () => {
      const res = checkFilesClean([
        'src/components/issues/IssueCard.jsx',
        'src/pages/BoardPage.jsx',
      ]);
      return assertPass(res.ok, res.ok ? 'IssueCard & BoardPage clean with intact left status border' : [...res.jsxErrs, formatViolations([...res.tw, ...res.hex])].filter(Boolean).join('; '));
    })
  );

  // T3-10: F5 x F9
  results.push(
    await runCheck({ id: 'T3-10', tier: 3, feature: 'F5xF9', name: 'Badge.jsx & Modal.jsx <-> BacklogPage.jsx' }, () => {
      const res = checkFilesClean([
        'src/components/ui/Badge.jsx',
        'src/components/ui/Modal.jsx',
        'src/pages/BacklogPage.jsx',
      ]);
      return assertPass(res.ok, res.ok ? 'Badge, Modal & BacklogPage aligned on 5-color palette' : [...res.jsxErrs, formatViolations([...res.tw, ...res.hex])].filter(Boolean).join('; '));
    })
  );

  // T3-11: F7 x F8
  results.push(
    await runCheck({ id: 'T3-11', tier: 3, feature: 'F7xF8', name: 'BurndownChart.jsx <-> OverviewPage.jsx' }, () => {
      const res = checkFilesClean([
        'src/components/charts/BurndownChart.jsx',
        'src/pages/OverviewPage.jsx',
      ]);
      return assertPass(res.ok, res.ok ? 'BurndownChart & OverviewPage clean & theme-reactive' : [...res.jsxErrs, formatViolations([...res.tw, ...res.hex])].filter(Boolean).join('; '));
    })
  );

  // T3-12: F7 x F10
  results.push(
    await runCheck({ id: 'T3-12', tier: 3, feature: 'F7xF10', name: 'BurndownChart, VelocityChart, DistributionBar <-> AnalyticsPage.jsx' }, () => {
      const res = checkFilesClean([
        'src/components/charts/BurndownChart.jsx',
        'src/components/charts/VelocityChart.jsx',
        'src/components/charts/DistributionBar.jsx',
        'src/pages/AnalyticsPage.jsx',
      ]);
      return assertPass(res.ok, res.ok ? 'All 3 chart components & AnalyticsPage consistent on 5-color palette' : [...res.jsxErrs, formatViolations([...res.tw, ...res.hex])].filter(Boolean).join('; '));
    })
  );

  // T3-13: F1 x F9 x F10
  results.push(
    await runCheck({ id: 'T3-13', tier: 3, feature: 'F1xF9xF10', name: 'Combined JSX/AST & esbuild cleanliness across all 5 workspace pages' }, () => {
      const res = checkFilesClean([
        'src/pages/BoardPage.jsx',
        'src/pages/BacklogPage.jsx',
        'src/pages/AnalyticsPage.jsx',
        'src/pages/TeamPage.jsx',
        'src/pages/SettingsPage.jsx',
      ]);
      return assertPass(res.ok, res.ok ? 'All 5 workspace pages pass AST, esbuild & palette checks' : [...res.jsxErrs, formatViolations([...res.tw, ...res.hex])].filter(Boolean).join('; '));
    })
  );

  // T3-14: F2 x F4 x F8 x F10
  results.push(
    await runCheck({ id: 'T3-14', tier: 3, feature: 'F2xF4xF8xF10', name: 'Global var(--...) referential integrity across all 29 client/src/ files' }, () => {
      const undefinedVars = [];
      for (const f of paths.srcFiles) {
        const cleaned = stripCommentsAndDataUris(f.content, f.ext, astCache.get(f.relPath)?.ast);
        for (const u of extractUsedCssVars(cleaned)) {
          if (u.name.startsWith('--tw-')) continue;
          const inTheme = cssThemes.themeVars.has(u.name);
          const inRoot = cssThemes.rootVars.has(u.name);
          const inDark = cssThemes.darkVars.has(u.name);
          if (!inTheme && (!inRoot || !inDark)) {
            undefinedVars.push({ file: f.relPath, line: u.line, token: u.name, reason: `root=${inRoot}, dark=${inDark}` });
          }
        }
      }
      return assertPass(undefinedVars.length === 0, undefinedVars.length === 0 ? 'All var(--...) references across 29 files defined in :root & .dark' : formatViolations(undefinedVars));
    })
  );

  return results;
}
