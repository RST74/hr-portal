import { Injectable, signal } from '@angular/core';
import type { Employee, Role } from './models';

export interface Viewer {
  employeeId: string;
  role: Role;
}

@Injectable({ providedIn: 'root' })
export class ViewerSession {
  readonly user = signal<Viewer | null>(null);

  canViewSalary(person: Employee): boolean {
    const user = this.user();
    return user?.role === 'hr' || person.employeeId === user?.employeeId;
  }
}
