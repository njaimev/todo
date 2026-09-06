import { TestBed } from '@angular/core/testing';
import { TodoService } from './todo.service';
import { PreferencesService } from './preferences.service';
import { Todo, todoSchema } from '../schemas/todo.schema';
import { FakePreferencesService } from '../../testing/fake-preferences.service';

const USER_A = 'user-a';
const USER_B = 'user-b';
const keyFor = (userId: string) => `todoapp_todos_${userId}`;

describe('TodoService', () => {
  let prefs: FakePreferencesService;
  let todos: TodoService;
  let seq: number;

  beforeEach(() => {
    prefs = new FakePreferencesService();
    TestBed.configureTestingModule({
      providers: [{ provide: PreferencesService, useValue: prefs }],
    });
    todos = TestBed.inject(TodoService);

    seq = 0;
    spyOn(crypto, 'randomUUID').and.callFake(
      () => `todo-${++seq}` as ReturnType<typeof crypto.randomUUID>,
    );
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date('2026-09-06T10:00:00.000Z'));
  });

  afterEach(() => jasmine.clock().uninstall());

  const rawList = (userId: string) => prefs.getItemList(keyFor(userId), todoSchema);

  describe('createTodo', () => {
    it('genera id, timestamps y valores por defecto', async () => {
      const todo = await todos.createTodo(USER_A, { title: 'Comprar pan' });

      expect(todo).toEqual({
        id: 'todo-1',
        userId: USER_A,
        title: 'Comprar pan',
        description: undefined,
        photoDataUrl: undefined,
        location: undefined,
        completed: false,
        createdAt: '2026-09-06T10:00:00.000Z',
        updatedAt: '2026-09-06T10:00:00.000Z',
      });
    });

    it('valida el formulario y rechaza un título vacío', async () => {
      await expectAsync(todos.createTodo(USER_A, { title: '   ' })).toBeRejected();
      expect(await rawList(USER_A)).toEqual([]);
    });

    it('añade a la lista existente del usuario', async () => {
      await todos.createTodo(USER_A, { title: 'Uno' });
      await todos.createTodo(USER_A, { title: 'Dos' });

      expect((await rawList(USER_A)).map((t) => t.title)).toEqual(['Uno', 'Dos']);
    });

    it('aísla las tareas por usuario', async () => {
      await todos.createTodo(USER_A, { title: 'De A' });

      expect(await rawList(USER_B)).toEqual([]);
      expect(await todos.getTodos(USER_B)).toEqual([]);
    });
  });

  describe('getTodos', () => {
    it('devuelve [] cuando el usuario no tiene tareas', async () => {
      expect(await todos.getTodos(USER_A)).toEqual([]);
    });

    it('ordena por createdAt descendente', async () => {
      prefs.seed(keyFor(USER_A), [
        buildTodo({ id: 'a', title: 'vieja', createdAt: '2026-01-01T00:00:00.000Z' }),
        buildTodo({ id: 'b', title: 'nueva', createdAt: '2026-06-01T00:00:00.000Z' }),
        buildTodo({ id: 'c', title: 'media', createdAt: '2026-03-01T00:00:00.000Z' }),
      ]);

      expect((await todos.getTodos(USER_A)).map((t) => t.title)).toEqual(['nueva', 'media', 'vieja']);
    });
  });

  describe('updateTodo', () => {
    it('aplica cambios parciales y refresca updatedAt conservando createdAt', async () => {
      prefs.seed(keyFor(USER_A), [
        buildTodo({ id: 'x', title: 'original', description: 'vieja', createdAt: '2026-01-01T00:00:00.000Z' }),
      ]);

      const updated = await todos.updateTodo(USER_A, 'x', { description: 'nueva' });

      expect(updated.title).toBe('original');
      expect(updated.description).toBe('nueva');
      expect(updated.createdAt).toBe('2026-01-01T00:00:00.000Z');
      expect(updated.updatedAt).toBe('2026-09-06T10:00:00.000Z');
    });

    it('lanza si la tarea no existe', async () => {
      await expectAsync(todos.updateTodo(USER_A, 'nope', { title: 'x' })).toBeRejectedWithError(
        'La tarea no existe',
      );
    });

    it('rechaza cambios inválidos sin persistir', async () => {
      prefs.seed(keyFor(USER_A), [buildTodo({ id: 'x', title: 'original' })]);

      await expectAsync(todos.updateTodo(USER_A, 'x', { title: '' })).toBeRejected();
      expect((await rawList(USER_A))[0].title).toBe('original');
    });
  });

  describe('toggleTodo', () => {
    it('alterna completed en ambos sentidos y refresca updatedAt', async () => {
      prefs.seed(keyFor(USER_A), [
        buildTodo({ id: 'x', title: 't', completed: false, updatedAt: '2026-01-01T00:00:00.000Z' }),
      ]);

      const first = await todos.toggleTodo(USER_A, 'x');
      expect(first.completed).toBeTrue();
      expect(first.updatedAt).toBe('2026-09-06T10:00:00.000Z');

      const second = await todos.toggleTodo(USER_A, 'x');
      expect(second.completed).toBeFalse();
    });

    it('lanza si la tarea no existe', async () => {
      await expectAsync(todos.toggleTodo(USER_A, 'nope')).toBeRejectedWithError('La tarea no existe');
    });
  });

  describe('deleteTodo', () => {
    it('elimina solo la tarea indicada', async () => {
      prefs.seed(keyFor(USER_A), [
        buildTodo({ id: 'x', title: 'quedarse' }),
        buildTodo({ id: 'y', title: 'borrar' }),
      ]);

      await todos.deleteTodo(USER_A, 'y');

      expect((await rawList(USER_A)).map((t) => t.id)).toEqual(['x']);
    });

    it('no lanza si el id no existe y deja la lista intacta', async () => {
      prefs.seed(keyFor(USER_A), [buildTodo({ id: 'x', title: 'quedarse' })]);

      await expectAsync(todos.deleteTodo(USER_A, 'nope')).toBeResolved();
      expect((await rawList(USER_A)).length).toBe(1);
    });
  });
});

function buildTodo(overrides: Partial<Todo> = {}): Todo {
  return {
    id: 'id',
    userId: USER_A,
    title: 'title',
    completed: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}
