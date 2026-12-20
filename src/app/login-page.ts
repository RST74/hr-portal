import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { form, FormField, required, pattern } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from './auth.service';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

@Component({
  selector: 'app-login-page',
  imports: [
    FormField,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  templateUrl: './login-page.html',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly pending = signal(false);
  readonly error = signal('');
  readonly credentials = signal({ username: '', password: '' });
  readonly fields = form(this.credentials, (f) => {
    required(f.username);
    pattern(f.username, /\S/);
    required(f.password);
  });

  submit() {
    if (this.pending()) return;
    this.error.set('');
    this.fields().markAsTouched();
    if (this.fields().invalid()) return;
    const { username, password } = this.credentials();
    this.pending.set(true);
    this.auth
      .login(username.trim(), password)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.set(false)),
      )
      .subscribe({
        next: (success) => {
          if (success) void this.router.navigateByUrl('/employees');
          else this.error.set('Неверный логин или пароль');
        },
        error: () => this.error.set('Сервер недоступен. Попробуйте ещё раз.'),
      });
  }
}
