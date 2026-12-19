import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EmployeesApi } from './employees-api';
import type { Employee, Role } from './models';

@Component({
  selector: 'app-employees-page',
  imports: [RouterLink],
  templateUrl: './employees-page.html',
})
export class EmployeesPage {
  readonly currentEmployeeId = '1002';
  readonly role = signal<Role>('employee');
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

  canViewSalary(person: Employee): boolean {
    return this.role() === 'hr' || person.employeeId === this.currentEmployeeId;
  }
}
