import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButton } from '@angular/material/button';
import { MatInput } from '@angular/material/input';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { catchError, map, of, switchMap, timer } from 'rxjs';
import { Auth } from './session';
import { Role } from '../models';

export function matchingPasswords(group: AbstractControl) {
  return group.get('password')?.value === group.get('repeatPassword')?.value
    ? null
    : { mismatch: true };
}
@Component({
  selector: 'app-register',
  imports: [
    ReactiveFormsModule,
    MatButton,
    MatInput,
    MatFormField,
    MatLabel,
    RouterLink,
    MatButtonToggle,
    MatButtonToggleGroup,
  ],
  template: ` <form class="auth" [formGroup]="form" (ngSubmit)="register()">
    <h1>Регистрация</h1>
    <mat-button-toggle-group aria-label="Роль" formControlName="role"
      ><mat-button-toggle value="employee">Сотрудник</mat-button-toggle
      ><mat-button-toggle value="hr">HR</mat-button-toggle></mat-button-toggle-group
    >
    <mat-form-field
      ><mat-label>ID сотрудника</mat-label><input matInput formControlName="employeeId"
    /></mat-form-field>
    <mat-form-field
      ><mat-label>Имя пользователя</mat-label
      ><input matInput formControlName="username" autocomplete="username"
    /></mat-form-field>
    @if (form.controls.username.pending) {
      <small>Проверяем имя…</small>
    }
    @if (form.controls.username.hasError('taken')) {
      <small role="alert">Имя уже занято</small>
    }
    @if (form.controls.username.hasError('offline')) {
      <button type="button" mat-button (click)="form.controls.username.updateValueAndValidity()">
        Нет связи. Повторить проверку
      </button>
    }
    <mat-form-field
      ><mat-label>Пароль</mat-label
      ><input matInput type="password" formControlName="password" autocomplete="new-password"
    /></mat-form-field>
    <mat-form-field
      ><mat-label>Повторите пароль</mat-label
      ><input matInput type="password" formControlName="repeatPassword" autocomplete="new-password"
    /></mat-form-field>
    @if (form.hasError('mismatch') && form.controls.repeatPassword.dirty) {
      <small role="alert">Пароли не совпадают</small>
    }
    @if (error$$()) {
      <p role="alert">{{ error$$() }}</p>
    }
    <button mat-flat-button [disabled]="busy$$() || !form.valid">
      {{ busy$$() ? 'Создаём аккаунт…' : 'Зарегистрироваться' }}
    </button>
    <a routerLink="/login">Вернуться ко входу</a>
  </form>`,
})
export class Register {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly busy$$ = signal(false);
  readonly error$$ = signal('');
  readonly form = this.fb.group(
    {
      username: this.fb.control('', [Validators.required, Validators.pattern(/\S/)], (control) =>
        timer(300).pipe(
          switchMap(() => this.auth.taken(control.value.trim().toLowerCase())),
          map((taken) => (taken ? { taken: true } : null)),
          catchError(() => of({ offline: true })),
        ),
      ),
      password: ['', Validators.required],
      repeatPassword: ['', Validators.required],
      role: this.fb.control<Role>('employee', Validators.required),
      employeeId: ['', [Validators.required, Validators.pattern(/\S/)]],
    },
    { validators: matchingPasswords },
  );
  register() {
    if (this.busy$$() || !this.form.valid) return;
    const { username, password, role, employeeId } = this.form.getRawValue();
    this.busy$$.set(true);
    this.error$$.set('');
    this.auth
      .register({
        username: username.trim().toLowerCase(),
        password,
        role,
        employeeId: employeeId.trim(),
      })
      .subscribe({
        next: () => this.router.navigateByUrl('/login'),
        error: () => {
          this.busy$$.set(false);
          this.error$$.set('Не удалось создать аккаунт. Попробуйте ещё раз.');
        },
      });
  }
}
