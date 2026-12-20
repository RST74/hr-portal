import { Injectable, signal } from '@angular/core';
import type { Employee, Role } from './models';

@Injectable({ providedIn: 'root' })
export class ViewerSession {
  readonly currentEmployeeId = '1002';
  readonly role = signal<Role>('employee');

  canViewSalary(person: Employee): boolean {
    return this.role() === 'hr' || person.employeeId === this.currentEmployeeId;
  }
}
