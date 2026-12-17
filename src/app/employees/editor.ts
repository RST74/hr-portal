import { Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatInput } from '@angular/material/input';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { switchMap, throwError } from 'rxjs';
import { Auth } from '../auth/session';
import { Employee, Status, canEdit } from '../models';
import { Directory } from './api';

@Component({
  selector: 'app-editor',
  imports: [MatDialogModule, ReactiveFormsModule, MatButton, MatFormField, MatLabel, MatInput],
  template: ` <h2 mat-dialog-title>{{ row ? 'Изменить данные' : 'Новый сотрудник' }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()">
      <mat-dialog-content>
        @if (user.role === 'hr') {
          <mat-form-field
            ><mat-label>ID сотрудника</mat-label><input matInput formControlName="employeeId"
          /></mat-form-field>
          <mat-form-field
            ><mat-label>ФИО</mat-label><input matInput formControlName="fullName"
          /></mat-form-field>
          <mat-form-field
            ><mat-label>Должность</mat-label><input matInput formControlName="position"
          /></mat-form-field>
          <mat-form-field
            ><mat-label>Статус</mat-label
            ><select matNativeControl formControlName="status">
              <option value="active">Работает</option>
              <option value="vacation">В отпуске</option>
              <option value="fired">Уволен</option>
            </select></mat-form-field
          >
          <mat-form-field
            ><mat-label>Зарплата, ₽</mat-label
            ><input matInput type="number" min="0" formControlName="salary"
          /></mat-form-field>
        }
        <mat-form-field
          ><mat-label>Телефон</mat-label><input matInput type="tel" formControlName="phone"
        /></mat-form-field>
        @if (error$$()) {
          <p role="alert">{{ error$$() }}</p>
        }
      </mat-dialog-content>
      <mat-dialog-actions
        ><button mat-button type="button" mat-dialog-close [disabled]="busy$$()">Отмена</button
        ><button mat-flat-button [disabled]="busy$$() || form.invalid">
          {{ busy$$() ? 'Сохраняем…' : 'Сохранить' }}
        </button></mat-dialog-actions
      >
    </form>`,
})
export class Editor {
  readonly row = inject<Employee | null>(MAT_DIALOG_DATA);
  readonly user = inject(Auth).user$$()!;
  private readonly ref = inject(MatDialogRef<Editor, boolean>);
  private readonly api = inject(Directory);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly busy$$ = signal(false);
  readonly error$$ = signal('');
  private readonly text = [Validators.required, Validators.pattern(/\S/)];
  readonly form = this.fb.group({
    employeeId: [this.row?.employeeId ?? '', this.text],
    fullName: [this.row?.fullName ?? '', this.text],
    position: [this.row?.position ?? '', this.text],
    phone: [this.row?.phone ?? '', this.text],
    salary: [this.row?.salary ?? 0, [Validators.required, Validators.min(0)]],
    status: this.fb.control<Status>(this.row?.status ?? 'active', Validators.required),
  });
  save() {
    const row = this.row;
    if (
      this.busy$$() ||
      this.form.invalid ||
      (row ? !canEdit(this.user, row) : this.user.role !== 'hr')
    )
      return;
    const value = this.form.getRawValue();
    const data = {
      ...value,
      employeeId: value.employeeId.trim(),
      fullName: value.fullName.trim(),
      position: value.position.trim(),
      phone: value.phone.trim(),
    };
    const request =
      this.user.role === 'employee' && row
        ? this.api.update(row.id, { phone: data.phone })
        : this.api.find(data.employeeId).pipe(
            switchMap((matches) => {
              if (matches.some((item) => item.id !== row?.id))
                return throwError(() => new Error('duplicate'));
              return row ? this.api.update(row.id, data) : this.api.create(data);
            }),
          );
    this.ref.disableClose = true;
    this.busy$$.set(true);
    request.subscribe({
      next: () => this.ref.close(true),
      error: (err) => {
        this.ref.disableClose = false;
        this.busy$$.set(false);
        this.error$$.set(
          err.message === 'duplicate' ? 'Этот ID уже занят' : 'Не удалось сохранить данные',
        );
      },
    });
  }
}
