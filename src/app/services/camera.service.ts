import { Injectable, inject } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { CameraDirection, CameraErrorCode } from '@capacitor/camera';
import { CAMERA_PLUGIN } from './capacitor-plugins';

@Injectable({ providedIn: 'root' })
export class CameraService {
  private readonly camera = inject(CAMERA_PLUGIN);

  /**
   * Abre la cámara y devuelve la foto como data URL (comprimida, para no
   * inflar Capacitor Preferences). En native pide permiso explícitamente;
   * en web el propio selector de archivos del navegador es el permiso.
   * Devuelve null si el usuario canceló.
   */
  async takePhoto(): Promise<string | null> {
    if (Capacitor.isNativePlatform()) {
      const granted = await this.ensurePermission();
      if (!granted) {
        throw new Error('Necesitas dar permiso de cámara para agregar una foto a la tarea');
      }
    }

    try {
      const photo = await this.camera.takePhoto({
        quality: 60,
        targetWidth: 640,
        correctOrientation: true,
        cameraDirection: CameraDirection.Rear,
        saveToGallery: false,
        includeMetadata: true,
      });

      // thumbnail trae la imagen completa en base64 (nativo y web); para guardarla
      // en Preferences entre sesiones necesitamos reconstruir el data URL nosotros.
      if (photo.thumbnail) {
        const mime = photo.metadata?.format === 'png' ? 'image/png' : 'image/jpeg';
        return `data:${mime};base64,${photo.thumbnail}`;
      }
      return photo.webPath ?? null;
    } catch (error) {
      if (this.isCancelled(error)) {
        return null;
      }
      throw new Error('No se pudo tomar la foto');
    }
  }

  private async ensurePermission(): Promise<boolean> {
    const status = await this.camera.checkPermissions();
    if (status.camera === 'granted' || status.camera === 'limited') {
      return true;
    }
    if (status.camera === 'denied') {
      return false;
    }
    const requested = await this.camera.requestPermissions({ permissions: ['camera'] });
    return requested.camera === 'granted' || requested.camera === 'limited';
  }

  private isCancelled(error: unknown): boolean {
    const code = (error as { code?: string })?.code;
    return code === CameraErrorCode.TakePhotoCancelled;
  }
}
