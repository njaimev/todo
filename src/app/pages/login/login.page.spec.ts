import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { z, ZodError } from 'zod';
import { anything, capture, instance, mock, verify, when } from 'ts-mockito';
import { LoginPage } from './login.page';
import { AuthService } from '../../services/auth.service';
import { User } from '../../schemas/user.schema';
import type { SegmentCustomEvent } from '@ionic/angular/standalone';

function makeZodError(message: string): ZodError {
  const result = z.string().refine(() => false, { message }).safeParse('x');
  return result.error!;
}

const user: User = {
  id: 'u1',
  username: 'natalia',
  password: 'secret',
  createdAt: '2026-09-06T12:00:00.000Z',
};

describe('LoginPage', () => {
  let authMock: AuthService;
  let routerMock: Router;
  let page: LoginPage;

  beforeEach(() => {
    authMock = mock(AuthService);
    routerMock = mock(Router);
    when(routerMock.navigateByUrl(anything())).thenResolve(true);

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: instance(authMock) },
        { provide: Router, useValue: instance(routerMock) },
      ],
    });
    page = TestBed.runInInjectionContext(() => new LoginPage());
  });

  it('setMode cambia el modo y limpia el error previo', () => {
    page.errorMessage.set('algo falló');

    page.setMode({ detail: { value: 'register' } } as unknown as SegmentCustomEvent);

    expect(page.mode()).toBe('register');
    expect(page.errorMessage()).toBeNull();
  });

  describe('submit', () => {
    it('en modo login llama a authService.login y navega a /home', async () => {
      page.username.set('natalia');
      page.password.set('secret');
      when(authMock.login(anything())).thenResolve(user);

      await page.submit();

      const [values] = capture(authMock.login).last();
      expect(values).toEqual({ username: 'natalia', password: 'secret' });
      verify(routerMock.navigateByUrl('/home')).once();
      verify(authMock.register(anything())).never();
      expect(page.errorMessage()).toBeNull();
      expect(page.isSubmitting()).toBeFalse();
    });

    it('en modo register llama a authService.register', async () => {
      page.setMode({ detail: { value: 'register' } } as unknown as SegmentCustomEvent);
      when(authMock.register(anything())).thenResolve(user);

      await page.submit();

      verify(authMock.register(anything())).once();
      verify(authMock.login(anything())).never();
      verify(routerMock.navigateByUrl('/home')).once();
      expect().nothing();
    });

    it('muestra el primer issue de un ZodError', async () => {
      when(authMock.login(anything())).thenReject(makeZodError('El usuario debe tener al menos 3 caracteres'));

      await page.submit();

      expect(page.errorMessage()).toBe('El usuario debe tener al menos 3 caracteres');
      verify(routerMock.navigateByUrl(anything())).never();
      expect(page.isSubmitting()).toBeFalse();
    });

    it('muestra el mensaje de un Error normal', async () => {
      when(authMock.login(anything())).thenReject(new Error('Usuario o contraseña incorrectos'));

      await page.submit();

      expect(page.errorMessage()).toBe('Usuario o contraseña incorrectos');
    });

    it('usa un mensaje por defecto para errores desconocidos', async () => {
      when(authMock.login(anything())).thenReject('string suelto' as unknown as Error);

      await page.submit();

      expect(page.errorMessage()).toBe('Ocurrió un error inesperado');
    });

    it('restablece isSubmitting aunque falle', async () => {
      when(authMock.login(anything())).thenReject(new Error('x'));

      await page.submit();

      expect(page.isSubmitting()).toBeFalse();
    });
  });
});
