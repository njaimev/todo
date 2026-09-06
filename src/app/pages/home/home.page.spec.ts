import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular/standalone';
import { z, ZodError } from 'zod';
import { anything, capture, instance, mock, reset, verify, when } from 'ts-mockito';
import { HomePage } from './home.page';
import { AuthService } from '../../services/auth.service';
import { TodoService } from '../../services/todo.service';
import { CameraService } from '../../services/camera.service';
import { LocationService } from '../../services/geolocation.service';
import { User } from '../../schemas/user.schema';
import { Todo } from '../../schemas/todo.schema';

function makeZodError(message: string): ZodError {
  return z.string().refine(() => false, { message }).safeParse('x').error!;
}

type ToastEl = Awaited<ReturnType<ToastController['create']>>;
type AlertEl = Awaited<ReturnType<AlertController['create']>>;

const currentUser: User = {
  id: 'u1',
  username: 'natalia',
  password: 'secret',
  createdAt: '2026-09-06T12:00:00.000Z',
};

function todo(over: Partial<Todo> = {}): Todo {
  return {
    id: 't1',
    userId: 'u1',
    title: 'Comprar pan',
    completed: false,
    createdAt: '2026-09-06T09:00:00.000Z',
    updatedAt: '2026-09-06T09:00:00.000Z',
    ...over,
  };
}

describe('HomePage', () => {
  let authMock: AuthService;
  let todoMock: TodoService;
  let cameraMock: CameraService;
  let locationMock: LocationService;
  let routerMock: Router;
  let alertCtrlMock: AlertController;
  let toastCtrlMock: ToastController;
  let toastPresent: jasmine.Spy;

  beforeEach(() => {
    authMock = mock(AuthService);
    todoMock = mock(TodoService);
    cameraMock = mock(CameraService);
    locationMock = mock(LocationService);
    routerMock = mock(Router);
    alertCtrlMock = mock(AlertController);
    toastCtrlMock = mock(ToastController);
    toastPresent = jasmine.createSpy('toast.present').and.resolveTo(undefined);

    when(routerMock.navigateByUrl(anything())).thenResolve(true);
    when(authMock.getSession()).thenResolve(currentUser);
    when(todoMock.getTodos('u1')).thenResolve([]);
    when(toastCtrlMock.create(anything())).thenResolve({ present: toastPresent } as unknown as ToastEl);

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: instance(authMock) },
        { provide: TodoService, useValue: instance(todoMock) },
        { provide: CameraService, useValue: instance(cameraMock) },
        { provide: LocationService, useValue: instance(locationMock) },
        { provide: Router, useValue: instance(routerMock) },
        { provide: AlertController, useValue: instance(alertCtrlMock) },
        { provide: ToastController, useValue: instance(toastCtrlMock) },
      ],
    });
  });

  afterEach(() => {
    reset(authMock);
    reset(todoMock);
    reset(cameraMock);
    reset(locationMock);
    reset(routerMock);
  });

  const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

  async function createPage(): Promise<HomePage> {
    const page = TestBed.runInInjectionContext(() => new HomePage());
    await flush();
    return page;
  }

  describe('init', () => {
    it('sin sesión redirige a /login y no carga tareas', async () => {
      when(authMock.getSession()).thenResolve(null);

      const page = await createPage();

      verify(routerMock.navigateByUrl('/login')).once();
      verify(todoMock.getTodos(anything())).never();
      expect(page.currentUser()).toBeNull();
    });

    it('con sesión fija el usuario y carga sus tareas ordenadas por el servicio', async () => {
      when(todoMock.getTodos('u1')).thenResolve([todo({ id: 'a' }), todo({ id: 'b' })]);

      const page = await createPage();

      expect(page.currentUser()).toEqual(currentUser);
      expect(page.todos().map((t) => t.id)).toEqual(['a', 'b']);
    });
  });

  describe('submit', () => {
    it('sin editingId crea la tarea, muestra toast y limpia el formulario', async () => {
      const page = await createPage();
      page.title.set('Nueva');
      page.description.set('detalle');
      when(todoMock.createTodo('u1', anything())).thenResolve(todo());

      await page.submit();

      const [, values] = capture(todoMock.createTodo).last();
      expect(values).toEqual({ title: 'Nueva', description: 'detalle', photoDataUrl: undefined, location: undefined });
      verify(toastCtrlMock.create(anything())).once();
      expect(capture(toastCtrlMock.create).last()[0]!.message).toBe('Tarea creada');
      expect(page.title()).toBe('');
      expect(page.description()).toBe('');
      expect(page.isSubmitting()).toBeFalse();
    });

    it('con editingId actualiza la tarea y muestra el toast de actualización', async () => {
      const page = await createPage();
      page.startEdit(todo({ id: 't9', title: 'Vieja' }));
      when(todoMock.updateTodo('u1', 't9', anything())).thenResolve(todo({ id: 't9' }));

      await page.submit();

      verify(todoMock.updateTodo('u1', 't9', anything())).once();
      verify(todoMock.createTodo(anything(), anything())).never();
      expect(capture(toastCtrlMock.create).last()[0]!.message).toBe('Tarea actualizada');
      expect(page.editingId()).toBeNull();
    });

    it('mapea un ZodError al primer issue y no limpia el formulario', async () => {
      const page = await createPage();
      page.title.set('   ');
      when(todoMock.createTodo('u1', anything())).thenReject(makeZodError('El título es obligatorio'));

      await page.submit();

      expect(page.errorMessage()).toBe('El título es obligatorio');
      expect(page.title()).toBe('   ');
      expect(page.isSubmitting()).toBeFalse();
    });

    it('no hace nada si no hay usuario en sesión', async () => {
      when(authMock.getSession()).thenResolve(null);
      const page = await createPage();

      await page.submit();

      verify(todoMock.createTodo(anything(), anything())).never();
      expect().nothing();
    });
  });

  describe('startEdit', () => {
    it('copia todos los campos de la tarea a los signals del formulario', async () => {
      const page = await createPage();

      page.startEdit(
        todo({
          id: 't7',
          title: 'Editar',
          description: 'desc',
          photoDataUrl: 'data:image/png;base64,x',
          location: { latitude: 1, longitude: 2 },
        }),
      );

      expect(page.editingId()).toBe('t7');
      expect(page.title()).toBe('Editar');
      expect(page.description()).toBe('desc');
      expect(page.photoDataUrl()).toBe('data:image/png;base64,x');
      expect(page.location()).toEqual({ latitude: 1, longitude: 2 });
      expect(page.errorMessage()).toBeNull();
    });
  });

  describe('foto y ubicación', () => {
    it('takePhoto guarda el data URL devuelto por CameraService', async () => {
      const page = await createPage();
      when(cameraMock.takePhoto()).thenResolve('data:image/jpeg;base64,abc');

      await page.takePhoto();

      expect(page.photoDataUrl()).toBe('data:image/jpeg;base64,abc');
      expect(page.isCapturingPhoto()).toBeFalse();
    });

    it('takePhoto no cambia la foto si el usuario cancela (null)', async () => {
      const page = await createPage();
      page.photoDataUrl.set('previa');
      when(cameraMock.takePhoto()).thenResolve(null);

      await page.takePhoto();

      expect(page.photoDataUrl()).toBe('previa');
    });

    it('takePhoto expone el error de permiso', async () => {
      const page = await createPage();
      when(cameraMock.takePhoto()).thenReject(new Error('Necesitas dar permiso de cámara'));

      await page.takePhoto();

      expect(page.errorMessage()).toBe('Necesitas dar permiso de cámara');
      expect(page.isCapturingPhoto()).toBeFalse();
    });

    it('removePhoto y removeLocation limpian sus signals', async () => {
      const page = await createPage();
      page.photoDataUrl.set('x');
      page.location.set({ latitude: 1, longitude: 2 });

      page.removePhoto();
      page.removeLocation();

      expect(page.photoDataUrl()).toBeNull();
      expect(page.location()).toBeNull();
    });

    it('useLocation guarda la posición devuelta por LocationService', async () => {
      const page = await createPage();
      when(locationMock.getCurrentLocation()).thenResolve({ latitude: -33.4, longitude: -70.6 });

      await page.useLocation();

      expect(page.location()).toEqual({ latitude: -33.4, longitude: -70.6 });
      expect(page.isCapturingLocation()).toBeFalse();
    });
  });

  describe('toggleTodo', () => {
    it('delega en el servicio y refresca la lista', async () => {
      const page = await createPage();
      when(todoMock.toggleTodo('u1', 't1')).thenResolve(todo({ completed: true }));
      when(todoMock.getTodos('u1')).thenResolve([todo({ completed: true })]);

      await page.toggleTodo(todo());

      verify(todoMock.toggleTodo('u1', 't1')).once();
      expect(page.todos()[0].completed).toBeTrue();
    });
  });

  describe('confirmDelete', () => {
    it('crea una alerta con botones Cancelar y Eliminar', async () => {
      const alertPresent = jasmine.createSpy('alert.present').and.resolveTo(undefined);
      when(alertCtrlMock.create(anything())).thenResolve({ present: alertPresent } as unknown as AlertEl);
      const page = await createPage();

      await page.confirmDelete(todo({ title: 'Café' }));

      const config = capture(alertCtrlMock.create).last()[0]!;
      expect(config.header).toBe('Eliminar tarea');
      expect(config.message).toContain('Café');
      const labels = (config.buttons as { text: string }[]).map((b) => b.text);
      expect(labels).toEqual(['Cancelar', 'Eliminar']);
      expect(alertPresent).toHaveBeenCalledTimes(1);
    });
  });

  describe('deleteTodo (privado, vía handler)', () => {
    it('marca la tarea, espera la animación, borra y muestra toast', fakeAsync(() => {
      when(todoMock.deleteTodo('u1', 't1')).thenResolve();
      when(todoMock.getTodos('u1')).thenResolve([]);

      const page = TestBed.runInInjectionContext(() => new HomePage());
      tick(); // deja terminar init()

      (page as unknown as { deleteTodo(t: Todo): Promise<void> }).deleteTodo(todo());
      expect(page.deletingId()).toBe('t1');

      tick(160);

      verify(todoMock.deleteTodo('u1', 't1')).once();
      expect(page.deletingId()).toBeNull();
      expect(capture(toastCtrlMock.create).last()[0]!.message).toBe('Tarea eliminada');
    }));
  });

  describe('contadores y helpers de ticket', () => {
    it('pendingCount y doneCount cuentan por estado', async () => {
      when(todoMock.getTodos('u1')).thenResolve([
        todo({ id: 'a', completed: false }),
        todo({ id: 'b', completed: true }),
        todo({ id: 'c', completed: false }),
      ]);
      const page = await createPage();

      expect(page.pendingCount()).toBe(2);
      expect(page.doneCount()).toBe(1);
    });

    it('stationBadge usa las 2 primeras letras del usuario en mayúscula', async () => {
      const page = await createPage();
      expect(page.stationBadge()).toBe('NA');
    });

    it('stationBadge cae a "??" sin usuario', async () => {
      when(authMock.getSession()).thenResolve(null);
      const page = await createPage();
      expect(page.stationBadge()).toBe('??');
    });

    it('ticketNumber numera en orden inverso con relleno a 4 dígitos', async () => {
      when(todoMock.getTodos('u1')).thenResolve([todo({ id: 'a' }), todo({ id: 'b' }), todo({ id: 'c' })]);
      const page = await createPage();

      expect(page.ticketNumber(0)).toBe('0003');
      expect(page.ticketNumber(2)).toBe('0001');
    });

    it('ticketMeta antepone el número de ticket', async () => {
      when(todoMock.getTodos('u1')).thenResolve([todo({ id: 'a' })]);
      const page = await createPage();

      expect(page.ticketMeta(todo({ id: 'a' }), 0)).toContain('N.º 0001 · ');
    });
  });

  describe('logout', () => {
    it('cierra sesión y navega a /login', async () => {
      when(authMock.logout()).thenResolve();
      const page = await createPage();

      await page.logout();

      verify(authMock.logout()).once();
      verify(routerMock.navigateByUrl('/login')).once();
      expect().nothing();
    });
  });
});
