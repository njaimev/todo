import { Injectable, inject } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { TodoLocation } from '../schemas/todo.schema';
import { GEOLOCATION_PLUGIN } from './capacitor-plugins';

@Injectable({ providedIn: 'root' })
export class LocationService {
  private readonly geolocation = inject(GEOLOCATION_PLUGIN);

  /**
   * Pide la posición GPS actual. En native pide permiso explícitamente antes;
   * en web `requestPermissions` no existe (lo maneja el propio navegador al
   * llamar getCurrentPosition), así que ahí saltamos directo a pedir la posición.
   */
  async getCurrentLocation(): Promise<TodoLocation> {
    if (Capacitor.isNativePlatform()) {
      const granted = await this.ensurePermission();
      if (!granted) {
        throw new Error('Necesitas dar permiso de ubicación para agregarla a la tarea');
      }
    }

    try {
      const position = await this.geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
      });
      return { latitude: position.coords.latitude, longitude: position.coords.longitude };
    } catch {
      throw new Error('No se pudo obtener tu ubicación');
    }
  }

  private async ensurePermission(): Promise<boolean> {
    const status = await this.geolocation.checkPermissions();
    if (status.location === 'granted') {
      return true;
    }
    if (status.location === 'denied') {
      return false;
    }
    const requested = await this.geolocation.requestPermissions();
    return requested.location === 'granted';
  }
}
