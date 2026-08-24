import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ZodError } from 'zod';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonContent,
  IonItem,
  IonItemSliding,
  IonItemOptions,
  IonItemOption,
  IonLabel,
  IonCheckbox,
  IonInput,
  IonTextarea,
  IonText,
  AlertController,
  ToastController,
} from '@ionic/angular/standalone';
import { AuthService } from '../../services/auth.service';
import { TodoService } from '../../services/todo.service';
import { CameraService } from '../../services/camera.service';
import { LocationService } from '../../services/geolocation.service';
import { User } from '../../schemas/user.schema';
import { Todo, TodoLocation } from '../../schemas/todo.schema';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonItem,
    IonItemSliding,
    IonItemOptions,
    IonItemOption,
    IonLabel,
    IonCheckbox,
    IonInput,
    IonTextarea,
    IonText,
  ],
})
export class HomePage {
  private readonly authService = inject(AuthService);
  private readonly todoService = inject(TodoService);
  private readonly cameraService = inject(CameraService);
  private readonly locationService = inject(LocationService);
  private readonly router = inject(Router);
  private readonly alertController = inject(AlertController);
  private readonly toastController = inject(ToastController);

  readonly currentUser = signal<User | null>(null);
  readonly todos = signal<Todo[]>([]);

  readonly title = signal('');
  readonly description = signal('');
  readonly photoDataUrl = signal<string | null>(null);
  readonly location = signal<TodoLocation | null>(null);
  readonly editingId = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly isSubmitting = signal(false);
  readonly deletingId = signal<string | null>(null);
  readonly isCapturingPhoto = signal(false);
  readonly isCapturingLocation = signal(false);

  readonly pendingCount = computed(() => this.todos().filter((todo) => !todo.completed).length);
  readonly doneCount = computed(() => this.todos().filter((todo) => todo.completed).length);
  readonly stationBadge = computed(() => (this.currentUser()?.username ?? '??').slice(0, 2).toUpperCase());

  private readonly dateFormatter = new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  constructor() {
    void this.init();
  }

  private async init(): Promise<void> {
    const user = await this.authService.getSession();
    if (!user) {
      await this.router.navigateByUrl('/login');
      return;
    }
    this.currentUser.set(user);
    await this.refreshTodos();
  }

  private async refreshTodos(): Promise<void> {
    const user = this.currentUser();
    if (!user) {
      return;
    }
    this.todos.set(await this.todoService.getTodos(user.id));
  }

  async submit(): Promise<void> {
    const user = this.currentUser();
    if (!user) {
      return;
    }

    this.errorMessage.set(null);
    this.isSubmitting.set(true);

    try {
      const values = {
        title: this.title(),
        description: this.description() || undefined,
        photoDataUrl: this.photoDataUrl() ?? undefined,
        location: this.location() ?? undefined,
      };
      const editingId = this.editingId();

      if (editingId) {
        await this.todoService.updateTodo(user.id, editingId, values);
        await this.presentToast('Tarea actualizada');
      } else {
        await this.todoService.createTodo(user.id, values);
        await this.presentToast('Tarea creada');
      }

      this.resetForm();
      await this.refreshTodos();
    } catch (error) {
      this.errorMessage.set(this.toErrorMessage(error));
    } finally {
      this.isSubmitting.set(false);
    }
  }

  startEdit(todo: Todo): void {
    this.editingId.set(todo.id);
    this.title.set(todo.title);
    this.description.set(todo.description ?? '');
    this.photoDataUrl.set(todo.photoDataUrl ?? null);
    this.location.set(todo.location ?? null);
    this.errorMessage.set(null);
  }

  async takePhoto(): Promise<void> {
    this.isCapturingPhoto.set(true);
    try {
      const dataUrl = await this.cameraService.takePhoto();
      if (dataUrl) {
        this.photoDataUrl.set(dataUrl);
      }
    } catch (error) {
      this.errorMessage.set(this.toErrorMessage(error));
    } finally {
      this.isCapturingPhoto.set(false);
    }
  }

  removePhoto(): void {
    this.photoDataUrl.set(null);
  }

  async useLocation(): Promise<void> {
    this.isCapturingLocation.set(true);
    try {
      this.location.set(await this.locationService.getCurrentLocation());
    } catch (error) {
      this.errorMessage.set(this.toErrorMessage(error));
    } finally {
      this.isCapturingLocation.set(false);
    }
  }

  removeLocation(): void {
    this.location.set(null);
  }

  cancelEdit(): void {
    this.resetForm();
  }

  async toggleTodo(todo: Todo): Promise<void> {
    const user = this.currentUser();
    if (!user) {
      return;
    }
    await this.todoService.toggleTodo(user.id, todo.id);
    await this.refreshTodos();
  }

  async confirmDelete(todo: Todo): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Eliminar tarea',
      message: `¿Seguro que quieres eliminar "${todo.title}"?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => void this.deleteTodo(todo),
        },
      ],
    });
    await alert.present();
  }

  /** Se anula el ticket con una transición breve antes de borrarlo de verdad (ver design.md §4). */
  private async deleteTodo(todo: Todo): Promise<void> {
    const user = this.currentUser();
    if (!user) {
      return;
    }
    this.deletingId.set(todo.id);
    await new Promise((resolve) => setTimeout(resolve, 160));

    await this.todoService.deleteTodo(user.id, todo.id);
    this.deletingId.set(null);
    await this.presentToast('Tarea eliminada');
    await this.refreshTodos();
  }

  /** Correlativo del ticket: el más nuevo tiene el número más alto (los todos vienen orden desc). */
  ticketNumber(index: number): string {
    return String(this.todos().length - index).padStart(4, '0');
  }

  ticketMeta(todo: Todo, index: number): string {
    return `N.º ${this.ticketNumber(index)} · ${this.dateFormatter.format(new Date(todo.createdAt))}`;
  }

  async logout(): Promise<void> {
    await this.authService.logout();
    await this.router.navigateByUrl('/login');
  }

  private resetForm(): void {
    this.title.set('');
    this.description.set('');
    this.photoDataUrl.set(null);
    this.location.set(null);
    this.editingId.set(null);
  }

  private async presentToast(message: string): Promise<void> {
    const toast = await this.toastController.create({ message, duration: 1500, position: 'bottom' });
    await toast.present();
  }

  private toErrorMessage(error: unknown): string {
    if (error instanceof ZodError) {
      return error.issues[0]?.message ?? 'Datos inválidos';
    }
    if (error instanceof Error) {
      return error.message;
    }
    return 'Ocurrió un error inesperado';
  }
}
