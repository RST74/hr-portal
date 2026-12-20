import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { form, FormField, minLength, pattern, required, validate } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService, type Account } from './auth.service';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

@Component({
  selector: 'app-register-page',
  imports: [
    FormField,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  templateUrl: './register-page.html',
})
export class RegisterPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly pending = signal(false);
  readonly error = signal('');
  readonly model = signal<Account & { confirmation: string }>({
    username: '',
    password: '',
    confirmation: '',
    employeeId: '',
    role: 'employee',
  });
  readonly fields = form(this.model, (f) => {
    required(f.username, { message: 'Введите логин' });
    pattern(f.username, /\S/, { message: 'Введите логин' });
    required(f.password, { message: 'Введите пароль' });
    minLength(f.password, 6, { message: 'Пароль должен содержать минимум 6 символов' });
    required(f.confirmation, { message: 'Повторите пароль' });
    validate(f.confirmation, ({ value, valueOf }) =>
      value() && value() !== valueOf(f.password)
        ? { kind: 'mismatch', message: 'Пароли не совпадают' }
        : null,
    );
    required(f.employeeId, { message: 'Введите табельный номер' });
    pattern(f.employeeId, /\S/, { message: 'Введите табельный номер' });
    required(f.role, { message: 'Выберите роль' });
  });

  submit() {
    if (this.pending()) return;
    this.error.set('');
    this.fields().markAsTouched();
    if (this.fields().invalid()) return;
    const { username, password, employeeId, role } = this.model();
    this.pending.set(true);
    this.auth
      .register({ username: username.trim(), password, employeeId: employeeId.trim(), role })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.set(false)),
      )
      .subscribe({
        next: (created) => {
          if (created) void this.router.navigateByUrl('/login');
          else this.error.set('Этот логин уже занят');
        },
        error: () => this.error.set('Не удалось создать аккаунт. Попробуйте ещё раз.'),
      });
  }
}
