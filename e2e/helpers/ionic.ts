import { $, browser } from '@wdio/globals';

/**
 * Helpers para manejar componentes Ionic dentro del contexto WEBVIEW.
 * Los `ion-input` / `ion-textarea` renderizan el campo real en su shadow DOM;
 * WebdriverIO entra al shadow root al encadenar `.$()` desde el host.
 */

/** Escribe en un `ion-input`/`ion-textarea` identificado por su atributo `name`. */
export async function typeInField(name: string, value: string): Promise<void> {
  const host = await $(`ion-input[name="${name}"], ion-textarea[name="${name}"]`);
  await host.waitForDisplayed({ timeout: 15000 });
  const field = await host.$('input, textarea');
  await field.waitForExist({ timeout: 15000 });
  await field.click();
  await field.clearValue();
  await field.setValue(value);
}

/** Pulsa el primer `ion-button` cuyo texto contiene `label`. */
export async function tapButton(label: string): Promise<void> {
  const button = await $(`//ion-button[contains(normalize-space(.), "${label}")]`);
  await button.waitForClickable({ timeout: 15000 });
  await button.click();
}

/** Espera a que la app termine de renderizar (Angular + Ionic montados). */
export async function waitForAppReady(): Promise<void> {
  await browser.waitUntil(
    async () => $('ion-app ion-router-outlet .ion-page').isExisting(),
    { timeout: 30000, timeoutMsg: 'La app no montó ninguna página a tiempo' },
  );
}

/** Texto del contador de la cabecera del Home: "N pendientes · M hechas". */
export async function readCounters(): Promise<string> {
  const line = await $('.welcome-banner p.font-mono');
  await line.waitForDisplayed({ timeout: 15000 });
  return (await line.getText()).trim();
}
