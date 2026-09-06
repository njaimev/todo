import { TestBed } from '@angular/core/testing';
import { Capacitor } from '@capacitor/core';
import type { GeolocationPlugin, PermissionStatus, Position } from '@capacitor/geolocation';
import { anything, instance, mock, reset, when } from 'ts-mockito';
import { LocationService } from './geolocation.service';
import { GEOLOCATION_PLUGIN } from './capacitor-plugins';

describe('LocationService', () => {
  let geoMock: GeolocationPlugin;
  let service: LocationService;
  let isNative: jasmine.Spy<() => boolean>;

  const position = (latitude: number, longitude: number): Position =>
    ({ timestamp: 0, coords: { latitude, longitude, accuracy: 1 } } as Position);
  const perm = (state: string): PermissionStatus =>
    ({ location: state, coarseLocation: state } as unknown as PermissionStatus);

  beforeEach(() => {
    geoMock = mock<GeolocationPlugin>();
    isNative = spyOn(Capacitor, 'isNativePlatform').and.returnValue(false);

    TestBed.configureTestingModule({
      providers: [{ provide: GEOLOCATION_PLUGIN, useValue: instance(geoMock) }],
    });
    service = TestBed.inject(LocationService);
  });

  afterEach(() => reset(geoMock));

  describe('en web', () => {
    it('devuelve latitud y longitud sin pedir permisos', async () => {
      when(geoMock.getCurrentPosition(anything())).thenResolve(position(-33.45, -70.66));

      expect(await service.getCurrentLocation()).toEqual({ latitude: -33.45, longitude: -70.66 });
    });

    it('traduce cualquier fallo del GPS a un mensaje genérico', async () => {
      when(geoMock.getCurrentPosition(anything())).thenReject(new Error('kCLErrorDomain'));

      await expectAsync(service.getCurrentLocation()).toBeRejectedWithError('No se pudo obtener tu ubicación');
    });
  });

  describe('en nativo', () => {
    beforeEach(() => isNative.and.returnValue(true));

    it('procede cuando el permiso ya está concedido', async () => {
      when(geoMock.checkPermissions()).thenResolve(perm('granted'));
      when(geoMock.getCurrentPosition(anything())).thenResolve(position(1, 2));

      expect(await service.getCurrentLocation()).toEqual({ latitude: 1, longitude: 2 });
    });

    it('lanza y no consulta el GPS cuando el permiso está denegado', async () => {
      when(geoMock.checkPermissions()).thenResolve(perm('denied'));

      await expectAsync(service.getCurrentLocation()).toBeRejectedWithError(
        'Necesitas dar permiso de ubicación para agregarla a la tarea',
      );
    });

    it('solicita permiso en "prompt" y continúa si se concede', async () => {
      when(geoMock.checkPermissions()).thenResolve(perm('prompt'));
      when(geoMock.requestPermissions()).thenResolve(perm('granted'));
      when(geoMock.getCurrentPosition(anything())).thenResolve(position(3, 4));

      expect(await service.getCurrentLocation()).toEqual({ latitude: 3, longitude: 4 });
    });

    it('lanza si tras solicitar el permiso sigue sin concederse', async () => {
      when(geoMock.checkPermissions()).thenResolve(perm('prompt'));
      when(geoMock.requestPermissions()).thenResolve(perm('denied'));

      await expectAsync(service.getCurrentLocation()).toBeRejectedWithError(/permiso de ubicación/);
    });
  });
});
