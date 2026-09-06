import { authFormSchema, userSchema } from './user.schema';

describe('userSchema', () => {
  const validUser = {
    id: 'u1',
    username: 'natalia',
    password: 'secret',
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  it('acepta un usuario válido', () => {
    expect(userSchema.parse(validUser)).toEqual(validUser);
  });

  describe('username', () => {
    it('recorta los espacios antes de validar', () => {
      const parsed = userSchema.parse({ ...validUser, username: '  natalia  ' });
      expect(parsed.username).toBe('natalia');
    });

    it('rechaza menos de 3 caracteres (tras recortar)', () => {
      const result = userSchema.safeParse({ ...validUser, username: '  ab  ' });
      expect(result.success).toBeFalse();
      expect(result.error!.issues[0].message).toBe('El usuario debe tener al menos 3 caracteres');
    });

    it('acepta exactamente 3 caracteres', () => {
      expect(userSchema.safeParse({ ...validUser, username: 'abc' }).success).toBeTrue();
    });

    it('rechaza más de 20 caracteres', () => {
      const result = userSchema.safeParse({ ...validUser, username: 'a'.repeat(21) });
      expect(result.success).toBeFalse();
      expect(result.error!.issues[0].message).toBe('El usuario no puede superar 20 caracteres');
    });
  });

  describe('password', () => {
    it('rechaza menos de 4 caracteres', () => {
      const result = userSchema.safeParse({ ...validUser, password: '123' });
      expect(result.success).toBeFalse();
      expect(result.error!.issues[0].message).toBe('La contraseña debe tener al menos 4 caracteres');
    });

    it('acepta exactamente 4 caracteres', () => {
      expect(userSchema.safeParse({ ...validUser, password: '1234' }).success).toBeTrue();
    });
  });
});

describe('authFormSchema', () => {
  it('solo expone username y password', () => {
    const parsed = authFormSchema.parse({
      username: 'natalia',
      password: 'secret',
      id: 'ignored',
      createdAt: 'ignored',
    } as unknown as Record<string, unknown>);

    expect(parsed).toEqual({ username: 'natalia', password: 'secret' });
    expect('id' in parsed).toBeFalse();
    expect('createdAt' in parsed).toBeFalse();
  });

  it('propaga las mismas reglas de validación', () => {
    expect(authFormSchema.safeParse({ username: 'ab', password: 'secret' }).success).toBeFalse();
    expect(authFormSchema.safeParse({ username: 'natalia', password: '1' }).success).toBeFalse();
  });
});
