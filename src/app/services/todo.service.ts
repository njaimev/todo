import { Injectable, inject } from '@angular/core';
import { z } from 'zod';
import { PreferencesService } from './preferences.service';
import { Todo, TodoFormValues, todoFormSchema, todoSchema } from '../schemas/todo.schema';

const todosKey = (userId: string): string => `todoapp_todos_${userId}`;

@Injectable({ providedIn: 'root' })
export class TodoService {
  private readonly preferences = inject(PreferencesService);

  async getTodos(userId: string): Promise<Todo[]> {
    const todos = await this.preferences.getItemList(todosKey(userId), todoSchema);
    return [...todos].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createTodo(userId: string, values: TodoFormValues): Promise<Todo> {
    const { title, description, photoDataUrl, location } = todoFormSchema.parse(values);
    const todos = await this.preferences.getItemList(todosKey(userId), todoSchema);

    const now = new Date().toISOString();
    const newTodo: Todo = {
      id: crypto.randomUUID(),
      userId,
      title,
      description,
      photoDataUrl,
      location,
      completed: false,
      createdAt: now,
      updatedAt: now,
    };

    await this.saveAll(userId, [...todos, newTodo]);
    return newTodo;
  }

  async updateTodo(userId: string, todoId: string, changes: Partial<TodoFormValues>): Promise<Todo> {
    const validChanges = todoFormSchema.partial().parse(changes);
    const todos = await this.preferences.getItemList(todosKey(userId), todoSchema);
    const index = todos.findIndex((todo) => todo.id === todoId);

    if (index === -1) {
      throw new Error('La tarea no existe');
    }

    const updated: Todo = {
      ...todos[index],
      ...validChanges,
      updatedAt: new Date().toISOString(),
    };
    todos[index] = updated;

    await this.saveAll(userId, todos);
    return updated;
  }

  async toggleTodo(userId: string, todoId: string): Promise<Todo> {
    const todos = await this.preferences.getItemList(todosKey(userId), todoSchema);
    const index = todos.findIndex((todo) => todo.id === todoId);

    if (index === -1) {
      throw new Error('La tarea no existe');
    }

    const updated: Todo = {
      ...todos[index],
      completed: !todos[index].completed,
      updatedAt: new Date().toISOString(),
    };
    todos[index] = updated;

    await this.saveAll(userId, todos);
    return updated;
  }

  async deleteTodo(userId: string, todoId: string): Promise<void> {
    const todos = await this.preferences.getItemList(todosKey(userId), todoSchema);
    await this.saveAll(
      userId,
      todos.filter((todo) => todo.id !== todoId),
    );
  }

  private async saveAll(userId: string, todos: Todo[]): Promise<void> {
    await this.preferences.setItem(todosKey(userId), todos, z.array(todoSchema));
  }
}
