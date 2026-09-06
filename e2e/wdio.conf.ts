import { join } from 'node:path';
import { existsSync } from 'node:fs';

/**
 * Config de WebdriverIO + Appium para las pruebas E2E en Android.
 *
 * Requisitos antes de correr `npm run e2e:appium`:
 *  1. Un emulador Android arrancado o un dispositivo con depuración USB.
 *  2. El APK de debug compilado. Por defecto se busca en:
 *       android/app/build/outputs/apk/debug/app-debug.apk
 *     Se puede apuntar a otro con la variable de entorno APP_APK.
 *
 * Flujo completo:
 *   npm run build && npx cap sync android
 *   (en android/)  ./gradlew assembleDebug        # gradlew.bat en Windows
 *   npm run e2e:appium
 */

const APK_PATH =
  process.env['APP_APK'] ??
  join(process.cwd(), 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');

// chromedriver local (opcional): el de e2e/drivers/ si existe, o CHROMEDRIVER_PATH.
const BUNDLED_CHROMEDRIVER = join(__dirname, 'drivers', 'chromedriver.exe');
const CHROMEDRIVER_PATH =
  process.env['CHROMEDRIVER_PATH'] ?? (existsSync(BUNDLED_CHROMEDRIVER) ? BUNDLED_CHROMEDRIVER : undefined);

if (!process.env['APP_APK'] && !existsSync(APK_PATH)) {
  // Aviso temprano y claro en lugar de un error críptico de Appium.
  // eslint-disable-next-line no-console
  console.warn(`\n[wdio] No se encontró el APK en ${APK_PATH}.\n` +
    `Compílalo con "./gradlew assembleDebug" dentro de android/ o define APP_APK.\n`);
}

export const config: WebdriverIO.Config = {
  runner: 'local',
  tsConfigPath: join(__dirname, 'tsconfig.json'),

  specs: [join(__dirname, 'specs', '**', '*.e2e.ts')],
  maxInstances: 1,

  capabilities: [
    {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:deviceName': process.env['ANDROID_DEVICE'] ?? 'Android Emulator',
      'appium:app': APK_PATH,
      'appium:appPackage': 'io.ionic.todo',
      'appium:appActivity': '.MainActivity',
      'appium:autoGrantPermissions': true,
      // Arranca directamente en el contexto WEBVIEW (app Capacitor = webview).
      'appium:autoWebview': true,
      // chromedriver que automatiza la WebView del emulador (Chrome 151.0.7922).
      // Se puede sobreescribir con CHROMEDRIVER_PATH; si no, cae al autodownload.
      ...(CHROMEDRIVER_PATH
        ? { 'appium:chromedriverExecutable': CHROMEDRIVER_PATH }
        : { 'appium:chromedriverAutodownload': true }),
      'appium:newCommandTimeout': 240,
      'appium:fullReset': false,
    } as unknown as WebdriverIO.Capabilities,
  ],

  logLevel: 'info',
  waitforTimeout: 15000,
  connectionRetryTimeout: 120000,
  connectionRetryCount: 2,

  framework: 'mocha',
  reporters: ['spec'],
  mochaOpts: {
    ui: 'bdd',
    timeout: 120000,
  },

  services: [
    [
      'appium',
      {
        // Permite que el driver descargue el chromedriver que corresponde
        // a la versión de WebView instalada en el dispositivo.
        args: {
          allowInsecure: ['chromedriver_autodownload'],
        },
      },
    ],
  ],
};
