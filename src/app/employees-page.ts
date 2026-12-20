import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { EmployeeEditor } from './employee-editor';
import { type Employee, statusLabels } from './models';
import { RouterLink } from '@angular/router';
import { EmployeesApi } from './employees-api';
import { ViewerSession } from './viewer-session';

@Component({
  selector: 'app-employees-page',
  imports: [RouterLink],
  templateUrl: './employees-page.html',
})
export class EmployeesPage {
  private readonly dialog = inject(MatDialog);
  readonly statusLabels = statusLabels;
  readonly viewer = inject(ViewerSession);
  private readonly api = inject(EmployeesApi);
  readonly employees = rxResource({ stream: () => this.api.getEmployees(), defaultValue: [] });
  readonly query = signal('');
  readonly filteredEmployees = computed(() => {
    const term = this.query().trim().toLowerCase();
    return this.employees
      .value()
      .filter(
        (person) =>
          person.fullName.toLowerCase().includes(term) ||
          person.position.toLowerCase().includes(term),
      );
  });

  edit(person: Employee | null) {
    if (!this.viewer.canEdit(person)) return;
    this.dialog
      .open(EmployeeEditor, { data: person, width: '460px' })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) this.employees.reload();
      });
  }
}
