import { $, expect } from '@wdio/globals';
import { readCounters, tapButton, typeInField, waitForAppReady } from '../helpers/ionic';

/**
 * 3 pruebas E2E sobre el flujo principal de la app, encadenadas en una misma
 * sesión (APK recién instalado => almacenamiento vacío):
 *   1. Registro de un usuario nuevo => aterriza en el Home.
 *   2. Crear una tarea => aparece en la lista y sube el contador de pendientes.
 *   3. Completar esa tarea => queda sellada y el contador pasa a "hechas".
 */
describe('Todo App - flujo principal (Android)', () => {
  // Usuario único por ejecución para que el registro no choque si el APK no se reinstala.
  const username = `e2e_${Date.now()}`;
  const password = 'clave1234';
  const taskTitle = `Comprar pan ${Date.now()}`;

  before(async () => {
    await waitForAppReady();
  });

  it('1) registra un usuario nuevo y entra al Home', async () => {
    await $('ion-segment-button[value="register"]').click();

    await typeInField('username', username);
    await typeInField('password', password);
    await tapButton('Crear cuenta');

    const welcome = await $('.welcome-banner h1');
    await welcome.waitForDisplayed({ timeout: 20000 });
    await expect(welcome).toHaveText(`Hola, ${username} 👋`);
    await expect(await readCounters()).toContain('0 pendientes');
  });

  it('2) crea una tarea y la muestra en la lista', async () => {
    await typeInField('title', taskTitle);
    await tapButton('Agregar tarea');

    const ticketTitle = await $(`//div[contains(@class, "ticket")]//h2[contains(., "${taskTitle}")]`);
    await ticketTitle.waitForDisplayed({ timeout: 20000 });

    await expect(await readCounters()).toContain('1 pendientes');
  });

  it('3) completa la tarea y la marca como hecha', async () => {
    const checkbox = await $(
      `//ion-label[.//h2[contains(., "${taskTitle}")]]/preceding-sibling::div//ion-checkbox`,
    );
    await checkbox.waitForClickable({ timeout: 15000 });
    await checkbox.click();

    const stamp = await $(
      `//h2[contains(., "${taskTitle}")]//span[contains(@class, "ticket__stamp")]`,
    );
    await stamp.waitForDisplayed({ timeout: 15000 });
    await expect(stamp).toHaveText('HECHO');

    await expect(await readCounters()).toBe('0 pendientes · 1 hechas');
  });
});
