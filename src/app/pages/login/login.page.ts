import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ZodError } from 'zod';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonItem,
  IonLabel,
  IonInput,
  IonButton,
  IonText,
  IonSegment,
  IonSegmentButton,
  SegmentCustomEvent,
} from '@ionic/angular/standalone';
import { AuthService } from '../../services/auth.service';

type AuthMode = 'login' | 'register';

@Component({
  selector: 'app-login',
  templateUrl: 'login.page.html',
  styleUrls: ['login.page.scss'],
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonItem,
    IonLabel,
    IonInput,
    IonButton,
    IonText,
    IonSegment,
    IonSegmentButton,
  ],
})
export class LoginPage {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly mode = signal<AuthMode>('login');
  readonly username = signal('');
  readonly password = signal('');
  readonly errorMessage = signal<string | null>(null);
  readonly isSubmitting = signal(false);

  setMode(event: SegmentCustomEvent): void {
    this.mode.set(event.detail.value as AuthMode);
    this.errorMessage.set(null);
  }

  async submit(): Promise<void> {
    this.errorMessage.set(null);
    this.isSubmitting.set(true);

    const values = { username: this.username(), password: this.password() };

    try {
      const user =
        this.mode() === 'login' ? await this.authService.login(values) : await this.authService.register(values);

      void user;
      await this.router.navigateByUrl('/home');
    } catch (error) {
      this.errorMessage.set(this.toErrorMessage(error));
    } finally {
      this.isSubmitting.set(false);
    }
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
