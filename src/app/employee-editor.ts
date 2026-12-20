import { MatSnackBar } from '@angular/material/snack-bar';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { finalize, of, switchMap } from 'rxjs';
import { EmployeesApi } from './employees-api';
import { type Employee, statusLabels } from './models';
import { ViewerSession } from './viewer-session';

@Component({
  selector: 'app-employee-editor',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  templateUrl: './employee-editor.html',
  styles: ['mat-form-field { display: block; }'],
})
export class EmployeeEditor {
  readonly person = inject<Employee | null>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<EmployeeEditor, boolean>);
  private readonly snack = inject(MatSnackBar);
  private readonly api = inject(EmployeesApi);
  private readonly viewer = inject(ViewerSession);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly isHr = this.viewer.user()?.role === 'hr';
  readonly statuses = Object.entries(statusLabels);
  readonly pending = signal(false);
  readonly error = signal('');
  private readonly text = [Validators.required, Validators.pattern(/\S/)];
  readonly form = this.fb.group({
    employeeId: [this.person?.employeeId ?? '', this.text],
    fullName: [this.person?.fullName ?? '', this.text],
    position: [this.person?.position ?? '', this.text],
    salary: [this.person?.salary ?? 0, [Validators.required, Validators.min(0.01)]],
    status: this.fb.control<Employee['status']>(
      this.person?.status ?? 'active',
      Validators.required,
    ),
    phone: [
      this.person?.phone ?? '',
      [Validators.required, Validators.pattern(/^\+?(?:\d[ ()-]*){9,14}\d$/)],
    ],
  });

  save() {
    const person = this.person;
    if (this.pending() || !this.viewer.canEdit(person)) return;
    this.form.markAllAsTouched();
    if (this.form.controls.phone.invalid) return;
    const value = this.form.getRawValue();
    const phone = value.phone.trim();
    const hr = this.viewer.user()?.role === 'hr';
    if (hr && this.form.invalid) return;
    const data = {
      ...value,
      phone,
      fullName: value.fullName.trim(),
      position: value.position.trim(),
      employeeId: value.employeeId.trim(),
    };
    const request =
      !hr && person
        ? this.api.updateEmployee(person.id, { phone })
        : this.api.getEmployee(data.employeeId).pipe(
            switchMap((match) => {
              if (match && match.id !== person?.id) return of(null);
              return person
                ? this.api.updateEmployee(person.id, data)
                : this.api.createEmployee(data);
            }),
          );
    this.error.set('');
    this.pending.set(true);
    this.ref.disableClose = true;
    request
      .pipe(
        finalize(() => {
          this.pending.set(false);
          this.ref.disableClose = false;
        }),
      )
      .subscribe({
        next: (saved) => {
          if (saved) this.ref.close(true);
          else this.form.controls.employeeId.setErrors({ duplicate: true });
        },
        error: () => {
          this.error.set('Не удалось сохранить данные. Попробуйте ещё раз.');
          this.snack.open(this.error(), 'Закрыть', { duration: 4000 });
        },
      });
  }
}
