import { InjectionToken } from '@angular/core';
import { Camera, type CameraPlugin } from '@capacitor/camera';
import { Geolocation, type GeolocationPlugin } from '@capacitor/geolocation';

/**
 * Los plugins de Capacitor se exponen como Proxy: cada acceso a una propiedad
 * devuelve un wrapper nuevo, así que no se pueden espiar directamente en tests.
 * Envolviéndolos en tokens de inyección podemos sustituirlos por dobles.
 */
export const CAMERA_PLUGIN = new InjectionToken<CameraPlugin>('CAMERA_PLUGIN', {
  providedIn: 'root',
  factory: () => Camera,
});

export const GEOLOCATION_PLUGIN = new InjectionToken<GeolocationPlugin>('GEOLOCATION_PLUGIN', {
  providedIn: 'root',
  factory: () => Geolocation,
});
