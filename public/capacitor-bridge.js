/**
 * AureusIDX — Capacitor 6 Native Bridge (Optional, Safe No-Op in Browser)
 * Package ID : com.aureusidx.app
 * App Name   : AureusIDX
 *
 * Bridges optional Capacitor 6 plugins when running inside an Android APK:
 *   - @capgo/capacitor-native-biometric (v6) -> NativeBiometric
 *   - @capacitor/status-bar (v6)             -> StatusBar
 *   - @capacitor/app (v6)                    -> App (backButton + appStateChange)
 *   - @capacitor/splash-screen (v6)          -> SplashScreen
 *
 * Falls back cleanly to standard Web APIs (WebAuthn / PIN / visibilitychange)
 * whenever running in a regular browser or when a plugin is not installed.
 */
(function (global) {
  'use strict';

  function getCap() {
    return global.Capacitor || null;
  }

  function getPlugin(name) {
    var cap = getCap();
    if (!cap || !cap.Plugins) return null;
    return cap.Plugins[name] || null;
  }

  function isNative() {
    var cap = getCap();
    if (!cap) return false;
    try {
      if (typeof cap.isNativePlatform === 'function') {
        return Boolean(cap.isNativePlatform());
      }
      if (typeof cap.getPlatform === 'function') {
        return cap.getPlatform() !== 'web';
      }
    } catch (_) {
      // ignore detection error
    }
    return false;
  }

  function hasNativeBiometricPlugin() {
    var plugin = getPlugin('NativeBiometric');
    return Boolean(
      isNative() &&
      plugin &&
      typeof plugin.isAvailable === 'function' &&
      typeof plugin.verifyIdentity === 'function'
    );
  }

  async function checkBiometric() {
    if (!hasNativeBiometricPlugin()) {
      return { supported: false, isAvailable: false, reason: 'not-native' };
    }
    try {
      var plugin = getPlugin('NativeBiometric');
      var res = await plugin.isAvailable();
      return {
        supported: true,
        isAvailable: Boolean(res && res.isAvailable),
        biometryType: (res && res.biometryType) || null,
        errorCode: (res && res.errorCode) || null,
      };
    } catch (err) {
      return {
        supported: true,
        isAvailable: false,
        reason: (err && err.message) || 'native-check-failed',
      };
    }
  }

  async function verifyBiometric(methodText) {
    var plugin = getPlugin('NativeBiometric');
    if (!hasNativeBiometricPlugin()) {
      throw Object.assign(new Error('Plugin NativeBiometric tidak tersedia.'), {
        code: 'PLUGIN_UNAVAILABLE',
      });
    }
    await plugin.verifyIdentity({
      reason: 'Verifikasi identitas untuk membuka AureusIDX',
      title: 'AureusIDX Security',
      subtitle: 'Gunakan ' + (methodText || 'Biometrik Perangkat'),
      description: 'Konfirmasi sidik jari atau wajah untuk melihat portofolio & harga live',
      negativeButtonText: 'Gunakan PIN',
    });
    return true;
  }

  function syncStatusBar(isDark) {
    var sb = getPlugin('StatusBar');
    if (!isNative() || !sb) return;
    try {
      // In Capacitor 6 StatusBar:
      // 'DARK'  = light text/icons for dark backgrounds
      // 'LIGHT' = dark text/icons for light backgrounds
      if (typeof sb.setStyle === 'function') {
        sb.setStyle({ style: isDark ? 'DARK' : 'LIGHT' });
      }
      if (typeof sb.setBackgroundColor === 'function') {
        sb.setBackgroundColor({ color: isDark ? '#070b14' : '#f4f6f8' });
      }
      if (typeof sb.setOverlaysWebView === 'function') {
        sb.setOverlaysWebView({ overlay: false });
      }
    } catch (_) {
      // ignore status bar errors on unsupported devices
    }
  }

  function resolveBackAction(uiState) {
    if (uiState.resetModalOpen) return 'close-reset-modal';
    if (uiState.drawerOpen) return 'close-drawer';
    if (uiState.themeDropdownOpen) return 'close-theme-dropdown';
    if (uiState.pinViewVisible && uiState.lockOpen) return 'switch-to-bio';
    if (!uiState.lockOpen && uiState.activeTab !== 'overview') return 'goto-overview';
    return 'exit';
  }

  function initBackButton(getUiState, onAction) {
    var app = getPlugin('App');
    if (!isNative() || !app || typeof app.addListener !== 'function') return null;
    try {
      return app.addListener('backButton', function () {
        var action = resolveBackAction(getUiState());
        if (action === 'exit') {
          if (typeof app.minimizeApp === 'function') {
            app.minimizeApp();
          } else if (typeof app.exitApp === 'function') {
            app.exitApp();
          }
          return;
        }
        onAction(action);
      });
    } catch (_) {
      return null;
    }
  }

  function initAppState(onActiveChange) {
    var app = getPlugin('App');
    if (!isNative() || !app || typeof app.addListener !== 'function') return null;
    try {
      return app.addListener('appStateChange', function (state) {
        if (typeof onActiveChange === 'function') {
          onActiveChange(Boolean(state && state.isActive));
        }
      });
    } catch (_) {
      return null;
    }
  }

  function hideSplash() {
    var splash = getPlugin('SplashScreen');
    if (!isNative() || !splash || typeof splash.hide !== 'function') return;
    try {
      splash.hide();
    } catch (_) {
      // ignore
    }
  }

  global.AureusCapBridge = {
    isNative: isNative,
    hasNativeBiometricPlugin: hasNativeBiometricPlugin,
    checkBiometric: checkBiometric,
    verifyBiometric: verifyBiometric,
    syncStatusBar: syncStatusBar,
    resolveBackAction: resolveBackAction,
    initBackButton: initBackButton,
    initAppState: initAppState,
    hideSplash: hideSplash,
  };
})(typeof window !== 'undefined' ? window : globalThis);
