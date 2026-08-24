import { Injectable, inject } from '@angular/core';
import { z } from 'zod';
import { PreferencesService } from './preferences.service';
import { AuthFormValues, User, authFormSchema, userSchema } from '../schemas/user.schema';

const USERS_KEY = 'todoapp_users';
const SESSION_KEY = 'todoapp_session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly preferences = inject(PreferencesService);

  async register(values: AuthFormValues): Promise<User> {
    const { username, password } = authFormSchema.parse(values);
    const users = await this.preferences.getItemList(USERS_KEY, userSchema);

    if (users.some((user) => user.username.toLowerCase() === username.toLowerCase())) {
      throw new Error('Ese nombre de usuario ya existe');
    }

    const newUser: User = {
      id: crypto.randomUUID(),
      username,
      password,
      createdAt: new Date().toISOString(),
    };

    await this.preferences.setItem(USERS_KEY, [...users, newUser], z.array(userSchema));
    await this.preferences.setItem(SESSION_KEY, newUser.id, z.string());
    return newUser;
  }

  async login(values: AuthFormValues): Promise<User> {
    const { username, password } = authFormSchema.parse(values);
    const users = await this.preferences.getItemList(USERS_KEY, userSchema);

    const user = users.find(
      (candidate) => candidate.username.toLowerCase() === username.toLowerCase() && candidate.password === password,
    );

    if (!user) {
      throw new Error('Usuario o contraseña incorrectos');
    }

    await this.preferences.setItem(SESSION_KEY, user.id, z.string());
    return user;
  }

  async logout(): Promise<void> {
    await this.preferences.removeItem(SESSION_KEY);
  }

  async getSession(): Promise<User | null> {
    const userId = await this.preferences.getItem(SESSION_KEY, z.string());
    if (!userId) {
      return null;
    }

    const users = await this.preferences.getItemList(USERS_KEY, userSchema);
    return users.find((user) => user.id === userId) ?? null;
  }
}
