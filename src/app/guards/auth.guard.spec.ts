import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { instance, mock, when } from 'ts-mockito';
import { authGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';
import { User } from '../schemas/user.schema';

describe('authGuard', () => {
  let authMock: AuthService;

  const run = () =>
    TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

  beforeEach(() => {
    authMock = mock(AuthService);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: instance(authMock) }],
    });
  });

  it('permite el acceso cuando hay sesión', async () => {
    when(authMock.getSession()).thenResolve({ id: 'u1' } as User);

    await expectAsync(run()).toBeResolvedTo(true);
  });

  it('redirige a /login cuando no hay sesión', async () => {
    when(authMock.getSession()).thenResolve(null);

    const result = await run();

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/login');
  });

  it('no consulta el router cuando la sesión es válida', async () => {
    when(authMock.getSession()).thenResolve({ id: 'u1' } as User);
    const parseUrl = spyOn(TestBed.inject(Router), 'parseUrl').and.callThrough();

    await run();

    expect(parseUrl).not.toHaveBeenCalled();
  });
});
