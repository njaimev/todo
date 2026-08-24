import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { z } from 'zod';

@Injectable({ providedIn: 'root' })
export class PreferencesService {
  async getItem<T>(key: string, schema: z.ZodType<T>): Promise<T | null> {
    const { value } = await Preferences.get({ key });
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
    await Preferences.set({ key, value: JSON.stringify(parsed) });
  }

  async removeItem(key: string): Promise<void> {
    await Preferences.remove({ key });
  }
}
