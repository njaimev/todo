import { TestBed } from '@angular/core/testing';
import { z } from 'zod';
import { PreferencesService } from './preferences.service';

/**
 * Karma corre en Chrome real y el plugin web de Capacitor Preferences se apoya
 * en window.localStorage (prefijo "CapacitorStorage."), así que estos tests
 * ejercitan el servicio de verdad contra el almacenamiento del navegador.
 */
describe('PreferencesService', () => {
  const widgetSchema = z.object({ n: z.number(), label: z.string() });
  let service: PreferencesService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(PreferencesService);
  });

  afterEach(() => localStorage.clear());

  describe('getItem', () => {
    it('devuelve null cuando la clave no existe', async () => {
      expect(await service.getItem('ausente', widgetSchema)).toBeNull();
    });

    it('devuelve el valor parseado cuando el JSON cumple el schema', async () => {
      await service.setItem('w', { n: 1, label: 'uno' }, widgetSchema);
      expect(await service.getItem('w', widgetSchema)).toEqual({ n: 1, label: 'uno' });
    });

    it('devuelve null (no lanza) cuando el valor guardado no cumple el schema', async () => {
      localStorage.setItem('CapacitorStorage.w', JSON.stringify({ n: 'no-es-numero' }));
      expect(await service.getItem('w', widgetSchema)).toBeNull();
    });

    it('lanza si el valor almacenado no es JSON válido (borde conocido)', async () => {
      localStorage.setItem('CapacitorStorage.w', '{ roto');
      await expectAsync(service.getItem('w', widgetSchema)).toBeRejected();
    });
  });

  describe('getItemList', () => {
    it('devuelve [] cuando no hay nada', async () => {
      expect(await service.getItemList('lista', widgetSchema)).toEqual([]);
    });

    it('devuelve el array parseado', async () => {
      await service.setItem('lista', [{ n: 1, label: 'a' }], z.array(widgetSchema));
      expect(await service.getItemList('lista', widgetSchema)).toEqual([{ n: 1, label: 'a' }]);
    });

    it('devuelve [] si algún elemento no valida', async () => {
      localStorage.setItem(
        'CapacitorStorage.lista',
        JSON.stringify([{ n: 1, label: 'a' }, { n: 2 }]),
      );
      expect(await service.getItemList('lista', widgetSchema)).toEqual([]);
    });
  });

  describe('setItem', () => {
    it('valida antes de guardar y lanza ZodError si no cumple', async () => {
      await expectAsync(
        service.setItem('w', { n: 'x' } as unknown as z.infer<typeof widgetSchema>, widgetSchema),
      ).toBeRejected();
      expect(localStorage.getItem('CapacitorStorage.w')).toBeNull();
    });

    it('persiste el valor ya parseado como JSON', async () => {
      await service.setItem('w', { n: 3, label: 'tres' }, widgetSchema);
      expect(localStorage.getItem('CapacitorStorage.w')).toBe('{"n":3,"label":"tres"}');
    });
  });

  describe('removeItem', () => {
    it('borra solo la clave indicada', async () => {
      await service.setItem('a', { n: 1, label: 'a' }, widgetSchema);
      await service.setItem('b', { n: 2, label: 'b' }, widgetSchema);

      await service.removeItem('a');

      expect(await service.getItem('a', widgetSchema)).toBeNull();
      expect(await service.getItem('b', widgetSchema)).toEqual({ n: 2, label: 'b' });
    });
  });
});
