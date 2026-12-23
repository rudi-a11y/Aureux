import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const originalHtml = fs.readFileSync(
  'public/assets/aistudio/aureusidx_pantau_emas_antam_saham_ihsg_broker_indonesia__1__adc9e104.html',
  'utf8',
);
const patchedHtml = fs.readFileSync('www/index.html', 'utf8');
const bridgeCode = fs.readFileSync('www/capacitor-bridge.js', 'utf8');
const capConfig = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
const capPkg = JSON.parse(fs.readFileSync('package.capacitor.json', 'utf8'));

test('capacitor.config.json preserves package ID, app name, and https scheme', () => {
  assert.equal(capConfig.appId, 'com.aureusidx.app');
  assert.equal(capConfig.appName, 'AureusIDX');
  assert.equal(capConfig.webDir, 'www');
  assert.equal(capConfig.server?.androidScheme, 'https');
  assert.equal(capConfig.android?.backgroundColor, '#070b14');
  assert.equal(capConfig.android?.allowMixedContent, false);
});

test('package.capacitor.json keeps Capacitor 6 and adds native biometric bridge', () => {
  assert.match(capPkg.dependencies['@capacitor/core'], /^\^6\./);
  assert.match(capPkg.dependencies['@capacitor/android'], /^\^6\./);
  assert.match(capPkg.devDependencies['@capacitor/cli'], /^\^6\./);
  assert.match(capPkg.dependencies['@capacitor/app'], /^\^6\./);
  assert.match(capPkg.dependencies['@capacitor/status-bar'], /^\^6\./);
  assert.match(capPkg.dependencies['@capacitor/splash-screen'], /^\^6\./);
  assert.match(capPkg.dependencies['@capgo/capacitor-native-biometric'], /^\^6\./);
});

test('www/index.html fixes HTML structure, WebView compatibility, and offline bundling', () => {
  assert.equal(/https?:\/\//.test(patchedHtml), false, 'no external CDN URLs should remain');
  assert.equal(patchedHtml.includes('viewport-fit=cover'), true);
  assert.equal(patchedHtml.includes('env(safe-area-inset-top'), true);
  assert.equal(patchedHtml.includes('env(safe-area-inset-bottom'), true);
  assert.equal(patchedHtml.includes('bg-slate-950/92'), false);
  assert.equal(patchedHtml.includes('bg-slate-950/[0.92]'), true);

  const headEnd = patchedHtml.indexOf('</head>');
  const bodyStart = patchedHtml.indexOf('<body');
  const resetModalPos = patchedHtml.indexOf('id="resetModal"');
  assert.ok(resetModalPos > headEnd && resetModalPos > bodyStart, 'resetModal must be inside <body>');

  for (const asset of [
    'www/vendor/tailwind-3.4.17.js',
    'www/vendor/chart.umd.min.js',
    'www/vendor/lucide.min.js',
    'www/capacitor-bridge.js',
  ]) {
    assert.ok(fs.existsSync(asset) && fs.statSync(asset).size > 1000, `missing offline asset ${asset}`);
  }
});

test('all original JavaScript functions remain preserved in www/index.html', () => {
  const fnNames = [...originalHtml.matchAll(/^\s*(?:async\s+)?function\s+([a-zA-Z0-9_]+)\s*\(/gm)].map((m) => m[1]);
  assert.ok(fnNames.length >= 40);
  for (const name of fnNames) {
    assert.ok(
      new RegExp(`function\\s+${name}\\s*\\(`).test(patchedHtml),
      `original function "${name}" must be preserved`,
    );
  }
});

test('AureusCapBridge handles browser fallback and Android back button priority', async () => {
  const sandbox: Record<string, any> = {};
  vm.createContext(sandbox);
  sandbox.window = sandbox;
  vm.runInContext(bridgeCode, sandbox);
  const bridge = sandbox.AureusCapBridge;
  assert.ok(bridge);
  assert.equal(bridge.isNative(), false);
  assert.equal(bridge.hasNativeBiometricPlugin(), false);

  const bio = await bridge.checkBiometric();
  assert.equal(bio.supported, false);
  assert.equal(bio.isAvailable, false);

  assert.equal(
    bridge.resolveBackAction({ resetModalOpen: true, drawerOpen: true, themeDropdownOpen: true, lockOpen: true, pinViewVisible: true, activeTab: 'gold' }),
    'close-reset-modal',
  );
  assert.equal(
    bridge.resolveBackAction({ resetModalOpen: false, drawerOpen: true, themeDropdownOpen: true, lockOpen: false, pinViewVisible: false, activeTab: 'stocks' }),
    'close-drawer',
  );
  assert.equal(
    bridge.resolveBackAction({ resetModalOpen: false, drawerOpen: false, themeDropdownOpen: true, lockOpen: false, pinViewVisible: false, activeTab: 'stocks' }),
    'close-theme-dropdown',
  );
  assert.equal(
    bridge.resolveBackAction({ resetModalOpen: false, drawerOpen: false, themeDropdownOpen: false, lockOpen: true, pinViewVisible: true, activeTab: 'overview' }),
    'switch-to-bio',
  );
  assert.equal(
    bridge.resolveBackAction({ resetModalOpen: false, drawerOpen: false, themeDropdownOpen: false, lockOpen: false, pinViewVisible: false, activeTab: 'brokers' }),
    'goto-overview',
  );
  assert.equal(
    bridge.resolveBackAction({ resetModalOpen: false, drawerOpen: false, themeDropdownOpen: false, lockOpen: false, pinViewVisible: false, activeTab: 'overview' }),
    'exit',
  );
});

test('GitHub Actions APK workflow is configured for Capacitor 6 cloud build', () => {
  const wf = fs.readFileSync('.github/workflows/build-android-apk.yml', 'utf8');
  assert.equal(wf.includes('workflow_dispatch'), true);
  assert.equal(wf.includes("node-version: '20'"), true);
  assert.equal(wf.includes("java-version: '17'"), true);
  assert.equal(wf.includes('platforms;android-34'), true);
  assert.equal(wf.includes('package.capacitor.json'), true);
  assert.equal(wf.includes('capacitor.config.json'), true);
  assert.equal(wf.includes('cp -r www'), true);
  assert.equal(wf.includes('android.permission.USE_BIOMETRIC'), true);
  assert.equal(wf.includes('assembleDebug'), true);
  assert.equal(wf.includes('AureusIDX-debug.apk'), true);
});

