import { z } from 'zod';
import type { PreferencesService } from '../app/services/preferences.service';

/**
 * Doble en memoria de PreferencesService para tests de AuthService / TodoService.
 * Reproduce fielmente la lógica del servicio real (validación Zod incluida) pero
 * respaldado por un Map en vez de Capacitor Preferences, de modo que los tests
 * ejercitan el flujo real de serializar / validar / leer sin tocar el plugin.
 */
export class FakePreferencesService implements Pick<
  PreferencesService,
  'getItem' | 'getItemList' | 'setItem' | 'removeItem'
> {
  readonly store = new Map<string, string>();

  async getItem<T>(key: string, schema: z.ZodType<T>): Promise<T | null> {
    const value = this.store.has(key) ? this.store.get(key)! : null;
    if (value === null) {
      return null;
    }

    const result = schema.safeParse(JSON.parse(value));
    return result.success ? result.data : null;
  }

  async getItemList<T>(key: string, schema: z.ZodType<T>): Promise<T[]> {
    const list = await this.getItem(key, z.array(schema));
    return list ?? [];
  }

  async setItem<T>(key: string, value: T, schema: z.ZodType<T>): Promise<void> {
    const parsed = schema.parse(value);
    this.store.set(key, JSON.stringify(parsed));
  }

  async removeItem(key: string): Promise<void> {
    this.store.delete(key);
  }

  /** Helper de test: precarga una clave con un valor ya serializado. */
  seed(key: string, value: unknown): void {
    this.store.set(key, JSON.stringify(value));
  }
}
