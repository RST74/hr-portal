import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { catchError, finalize, map, of, switchMap, timer } from 'rxjs';
import { AuthService } from './auth.service';
import type { Role } from './models';

function matchingPasswords(group: AbstractControl) {
  return group.get('password')?.value === group.get('repeatPassword')?.value
    ? null
    : { mismatch: true };
}

@Component({
  selector: 'app-register-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatButtonToggleModule,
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
  private readonly fb = inject(NonNullableFormBuilder);
  readonly pending = signal(false);
  readonly error = signal('');
  readonly form = this.fb.group(
    {
      username: this.fb.control('', [Validators.required, Validators.pattern(/\S/)], (control) =>
        timer(300).pipe(
          switchMap(() => this.auth.usernameTaken(control.value.trim())),
          map((taken) => (taken ? { taken: true } : null)),
          catchError(() => of({ offline: true })),
        ),
      ),
      password: ['', [Validators.required, Validators.minLength(6)]],
      repeatPassword: ['', Validators.required],
      employeeId: ['', [Validators.required, Validators.pattern(/\S/)]],
      role: this.fb.control<Role>('employee', Validators.required),
    },
    { validators: matchingPasswords },
  );
  readonly username = this.form.controls.username;
  readonly status = toSignal(this.form.statusChanges, { initialValue: this.form.status });

  submit() {
    if (this.pending() || !this.form.valid) return;
    const { username, password, employeeId, role } = this.form.getRawValue();
    this.pending.set(true);
    this.error.set('');
    this.auth
      .register({ username: username.trim(), password, employeeId: employeeId.trim(), role })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.set(false)),
      )
      .subscribe({
        next: (created) => {
          if (created) void this.router.navigateByUrl('/login');
          else this.username.setErrors({ taken: true });
        },
        error: () => this.error.set('Не удалось создать аккаунт. Попробуйте ещё раз.'),
      });
  }
}
