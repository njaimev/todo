import { TestBed } from '@angular/core/testing';
import { Capacitor } from '@capacitor/core';
import {
  CameraErrorCode,
  type CameraPlugin,
  type MediaResult,
  type PermissionStatus,
} from '@capacitor/camera';
import { anything, instance, mock, reset, when } from 'ts-mockito';
import { CameraService } from './camera.service';
import { CAMERA_PLUGIN } from './capacitor-plugins';

describe('CameraService', () => {
  let cameraMock: CameraPlugin;
  let service: CameraService;
  let isNative: jasmine.Spy<() => boolean>;

  const photo = (over: Partial<MediaResult>): MediaResult => ({ ...over } as MediaResult);
  const perm = (state: string): PermissionStatus => ({ camera: state, photos: state } as unknown as PermissionStatus);

  beforeEach(() => {
    cameraMock = mock<CameraPlugin>();
    isNative = spyOn(Capacitor, 'isNativePlatform').and.returnValue(false);

    TestBed.configureTestingModule({
      providers: [{ provide: CAMERA_PLUGIN, useValue: instance(cameraMock) }],
    });
    service = TestBed.inject(CameraService);
  });

  afterEach(() => reset(cameraMock));

  describe('en web (no pide permisos)', () => {
    it('reconstruye un data URL JPEG desde el thumbnail', async () => {
      when(cameraMock.takePhoto(anything())).thenResolve(photo({ thumbnail: 'AAAA' }));

      expect(await service.takePhoto()).toBe('data:image/jpeg;base64,AAAA');
    });

    it('usa image/png cuando metadata.format es png', async () => {
      when(cameraMock.takePhoto(anything())).thenResolve(
        photo({ thumbnail: 'BBBB', metadata: { format: 'png' } as MediaResult['metadata'] }),
      );

      expect(await service.takePhoto()).toBe('data:image/png;base64,BBBB');
    });

    it('cae a webPath cuando no hay thumbnail', async () => {
      when(cameraMock.takePhoto(anything())).thenResolve(photo({ webPath: 'blob:http://x/1' }));

      expect(await service.takePhoto()).toBe('blob:http://x/1');
    });

    it('devuelve null cuando no hay thumbnail ni webPath', async () => {
      when(cameraMock.takePhoto(anything())).thenResolve(photo({}));

      expect(await service.takePhoto()).toBeNull();
    });

    it('devuelve null si el usuario cancela', async () => {
      when(cameraMock.takePhoto(anything())).thenReject({
        code: CameraErrorCode.TakePhotoCancelled,
      } as unknown as Error);

      expect(await service.takePhoto()).toBeNull();
    });

    it('convierte cualquier otro error en un mensaje genérico', async () => {
      when(cameraMock.takePhoto(anything())).thenReject(new Error('boom'));

      await expectAsync(service.takePhoto()).toBeRejectedWithError('No se pudo tomar la foto');
    });
  });

  describe('en nativo (gestiona permisos)', () => {
    beforeEach(() => isNative.and.returnValue(true));

    it('procede cuando el permiso ya está concedido', async () => {
      when(cameraMock.checkPermissions()).thenResolve(perm('granted'));
      when(cameraMock.takePhoto(anything())).thenResolve(photo({ thumbnail: 'CCCC' }));

      expect(await service.takePhoto()).toBe('data:image/jpeg;base64,CCCC');
    });

    it('acepta el estado "limited" como concedido', async () => {
      when(cameraMock.checkPermissions()).thenResolve(perm('limited'));
      when(cameraMock.takePhoto(anything())).thenResolve(photo({ thumbnail: 'DDDD' }));

      expect(await service.takePhoto()).toBe('data:image/jpeg;base64,DDDD');
    });

    it('lanza y no abre la cámara cuando el permiso está denegado', async () => {
      when(cameraMock.checkPermissions()).thenResolve(perm('denied'));

      await expectAsync(service.takePhoto()).toBeRejectedWithError(
        'Necesitas dar permiso de cámara para agregar una foto a la tarea',
      );
    });

    it('solicita permiso cuando está en "prompt" y continúa si se concede', async () => {
      when(cameraMock.checkPermissions()).thenResolve(perm('prompt'));
      when(cameraMock.requestPermissions(anything())).thenResolve(perm('granted'));
      when(cameraMock.takePhoto(anything())).thenResolve(photo({ thumbnail: 'EEEE' }));

      expect(await service.takePhoto()).toBe('data:image/jpeg;base64,EEEE');
    });

    it('lanza si tras solicitar el permiso sigue sin concederse', async () => {
      when(cameraMock.checkPermissions()).thenResolve(perm('prompt'));
      when(cameraMock.requestPermissions(anything())).thenResolve(perm('denied'));

      await expectAsync(service.takePhoto()).toBeRejectedWithError(/permiso de cámara/);
    });
  });
});
