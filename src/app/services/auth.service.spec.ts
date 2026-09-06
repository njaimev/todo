import { TestBed } from '@angular/core/testing';
import { z } from 'zod';
import { AuthService } from './auth.service';
import { PreferencesService } from './preferences.service';
import { userSchema } from '../schemas/user.schema';
import { FakePreferencesService } from '../../testing/fake-preferences.service';

const USERS_KEY = 'todoapp_users';
const SESSION_KEY = 'todoapp_session';

describe('AuthService', () => {
  let prefs: FakePreferencesService;
  let auth: AuthService;

  beforeEach(() => {
    prefs = new FakePreferencesService();
    TestBed.configureTestingModule({
      providers: [{ provide: PreferencesService, useValue: prefs }],
    });
    auth = TestBed.inject(AuthService);

    let seq = 0;
    spyOn(crypto, 'randomUUID').and.callFake(
      () => `uuid-${++seq}` as ReturnType<typeof crypto.randomUUID>,
    );
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date('2026-09-06T12:00:00.000Z'));
  });

  afterEach(() => jasmine.clock().uninstall());

  const readUsers = () => prefs.getItemList(USERS_KEY, userSchema);
  const readSession = () => prefs.getItem(SESSION_KEY, z.string());

  describe('register', () => {
    it('crea el usuario, lo agrega a la lista y abre sesión', async () => {
      const user = await auth.register({ username: 'natalia', password: '1234' });

      expect(user).toEqual({
        id: 'uuid-1',
        username: 'natalia',
        password: '1234',
        createdAt: '2026-09-06T12:00:00.000Z',
      });
      expect(await readUsers()).toEqual([user]);
      expect(await readSession()).toBe('uuid-1');
    });

    it('no elimina usuarios previos (append)', async () => {
      prefs.seed(USERS_KEY, [
        { id: 'old', username: 'previo', password: 'abcd', createdAt: '2026-01-01T00:00:00.000Z' },
      ]);

      await auth.register({ username: 'natalia', password: '1234' });

      const usernames = (await readUsers()).map((u) => u.username);
      expect(usernames).toEqual(['previo', 'natalia']);
    });

    it('rechaza un username duplicado sin distinguir mayúsculas', async () => {
      await auth.register({ username: 'Natalia', password: '1234' });

      await expectAsync(auth.register({ username: 'natalia', password: '9999' })).toBeRejectedWithError(
        'Ese nombre de usuario ya existe',
      );
      expect((await readUsers()).length).toBe(1);
    });

    it('propaga ZodError y no persiste nada si el formulario es inválido', async () => {
      await expectAsync(auth.register({ username: 'ab', password: '1234' })).toBeRejected();
      expect(await readUsers()).toEqual([]);
      expect(await readSession()).toBeNull();
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await auth.register({ username: 'Natalia', password: 'secreto' });
      await auth.logout();
    });

    it('devuelve el usuario y abre sesión con credenciales correctas', async () => {
      const user = await auth.login({ username: 'natalia', password: 'secreto' });

      expect(user.username).toBe('Natalia');
      expect(await readSession()).toBe(user.id);
    });

    it('empareja el username sin distinguir mayúsculas', async () => {
      const user = await auth.login({ username: 'NATALIA', password: 'secreto' });
      expect(user.id).toBe('uuid-1');
    });

    it('exige coincidencia exacta de contraseña', async () => {
      await expectAsync(auth.login({ username: 'natalia', password: 'Secreto' })).toBeRejectedWithError(
        'Usuario o contraseña incorrectos',
      );
    });

    it('rechaza un usuario inexistente con el mismo mensaje genérico', async () => {
      await expectAsync(auth.login({ username: 'otro', password: 'secreto' })).toBeRejectedWithError(
        'Usuario o contraseña incorrectos',
      );
    });

    it('propaga ZodError si el formulario es inválido', async () => {
      await expectAsync(auth.login({ username: 'natalia', password: '1' })).toBeRejected();
    });
  });

  describe('logout', () => {
    it('borra la sesión pero conserva los usuarios', async () => {
      await auth.register({ username: 'natalia', password: '1234' });

      await auth.logout();

      expect(await readSession()).toBeNull();
      expect((await readUsers()).length).toBe(1);
    });
  });

  describe('getSession', () => {
    it('devuelve null cuando no hay sesión', async () => {
      expect(await auth.getSession()).toBeNull();
    });

    it('devuelve null si la sesión apunta a un usuario que ya no existe', async () => {
      prefs.seed(SESSION_KEY, 'fantasma');
      expect(await auth.getSession()).toBeNull();
    });

    it('devuelve el usuario correspondiente a la sesión activa', async () => {
      const registered = await auth.register({ username: 'natalia', password: '1234' });
      expect(await auth.getSession()).toEqual(registered);
    });
  });
});
