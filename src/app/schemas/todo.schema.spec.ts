import { todoFormSchema, todoLocationSchema, todoSchema } from './todo.schema';

describe('todoLocationSchema', () => {
  it('acepta lat/lng numéricos', () => {
    expect(todoLocationSchema.parse({ latitude: -33.45, longitude: -70.66 })).toEqual({
      latitude: -33.45,
      longitude: -70.66,
    });
  });

  it('rechaza coordenadas no numéricas', () => {
    expect(todoLocationSchema.safeParse({ latitude: '-33', longitude: -70 }).success).toBeFalse();
  });

  it('exige ambas coordenadas', () => {
    expect(todoLocationSchema.safeParse({ latitude: -33 }).success).toBeFalse();
  });
});

describe('todoSchema', () => {
  const validTodo = {
    id: 't1',
    userId: 'u1',
    title: 'Comprar pan',
    description: 'integral',
    photoDataUrl: 'data:image/jpeg;base64,abc',
    location: { latitude: 1, longitude: 2 },
    completed: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  it('acepta una tarea completa', () => {
    expect(todoSchema.parse(validTodo)).toEqual(validTodo);
  });

  it('acepta una tarea mínima sin campos opcionales', () => {
    const minimal = {
      id: 't1',
      userId: 'u1',
      title: 'Comprar pan',
      completed: false,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    expect(todoSchema.safeParse(minimal).success).toBeTrue();
  });

  describe('title', () => {
    it('recorta y rechaza el vacío', () => {
      const result = todoSchema.safeParse({ ...validTodo, title: '   ' });
      expect(result.success).toBeFalse();
      expect(result.error!.issues[0].message).toBe('El título es obligatorio');
    });

    it('rechaza más de 80 caracteres', () => {
      const result = todoSchema.safeParse({ ...validTodo, title: 'a'.repeat(81) });
      expect(result.success).toBeFalse();
      expect(result.error!.issues[0].message).toBe('Máximo 80 caracteres');
    });
  });

  describe('description', () => {
    it('rechaza más de 300 caracteres', () => {
      const result = todoSchema.safeParse({ ...validTodo, description: 'a'.repeat(301) });
      expect(result.success).toBeFalse();
      expect(result.error!.issues[0].message).toBe('Máximo 300 caracteres');
    });
  });

  it('exige completed booleano', () => {
    const { completed, ...withoutCompleted } = validTodo;
    void completed;
    expect(todoSchema.safeParse(withoutCompleted).success).toBeFalse();
  });
});

describe('todoFormSchema', () => {
  it('descarta las claves que no forman parte del formulario', () => {
    const parsed = todoFormSchema.parse({
      title: 'Comprar pan',
      description: 'integral',
      id: 'ignored',
      userId: 'ignored',
      completed: true,
      createdAt: 'ignored',
      updatedAt: 'ignored',
    } as unknown as Record<string, unknown>);

    expect(parsed).toEqual({ title: 'Comprar pan', description: 'integral' });
    for (const key of ['id', 'userId', 'completed', 'createdAt', 'updatedAt']) {
      expect(key in parsed).toBeFalse();
    }
  });

  it('exige title', () => {
    expect(todoFormSchema.safeParse({}).success).toBeFalse();
  });
});
