import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';

@Component({
  selector: 'app-delete-employee-dialog',
  imports: [MatDialogModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>Удалить сотрудника?</h2>
    <mat-dialog-content>{{ fullName }}</mat-dialog-content>
    <mat-dialog-actions>
      <button mat-button mat-dialog-close>Отмена</button>
      <button mat-flat-button class="danger" [mat-dialog-close]="true">Удалить</button>
    </mat-dialog-actions>
  `,
})
export class DeleteEmployeeDialog {
  readonly fullName = inject<string>(MAT_DIALOG_DATA);
}
