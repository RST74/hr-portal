import { Component, inject, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { MatButton } from '@angular/material/button';
import { MatInput } from '@angular/material/input';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { Auth } from './session';
@Component({
  selector: 'app-login',
  imports: [FormField, MatButton, MatInput, MatFormField, MatLabel, RouterLink],
  template: ` <form class="auth" novalidate (submit)="$event.preventDefault(); login()">
    <h1>Вход в портал</h1>
    <mat-form-field
      ><mat-label>Имя пользователя</mat-label
      ><input matInput [formField]="fields.username" autocomplete="username"
    /></mat-form-field>
    <mat-form-field
      ><mat-label>Пароль</mat-label
      ><input
        matInput
        type="password"
        [formField]="fields.password"
        autocomplete="current-password"
    /></mat-form-field>
    @if (error$$()) {
      <p role="alert">{{ error$$() }}</p>
    }
    <button mat-flat-button [disabled]="busy$$() || fields().invalid()">
      {{ busy$$() ? 'Входим…' : 'Войти' }}
    </button>
    <a routerLink="/register">Создать аккаунт</a>
  </form>`,
})
export class Login {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  readonly busy$$ = signal(false);
  readonly error$$ = signal('');
  readonly credentials$$ = signal({ username: '', password: '' });
  readonly fields = form(this.credentials$$, (f) => {
    required(f.username);
    required(f.password);
  });
  login() {
    if (this.busy$$() || this.fields().invalid()) return;
    this.busy$$.set(true);
    this.error$$.set('');
    const { username, password } = this.credentials$$();
    this.auth.login({ username: username.trim().toLowerCase(), password }).subscribe({
      next: () => this.router.navigateByUrl('/employees'),
      error: (err) => {
        this.busy$$.set(false);
        this.error$$.set(
          err.status === 401
            ? 'Неверное имя пользователя или пароль'
            : 'Не удалось войти. Проверьте подключение к API.',
        );
      },
    });
  }
}
