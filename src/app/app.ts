import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import type { Employee, Role } from './models';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
})
export class App {
  readonly title = 'HR-портал';
  readonly currentEmployeeId = '1002';
  readonly role = signal<Role>('employee');
  readonly employees: Employee[] = [
    {
      employeeId: '1001',
      fullName: 'Иван Петрович Крылов',
      position: 'HR-менеджер',
      salary: 90000,
    },
    { employeeId: '1002', fullName: 'Анна Олеговна Белова', position: 'Инженер', salary: 93800 },
    { employeeId: '1003', fullName: 'Тимур Игоревич Волков', position: 'Дизайнер', salary: 97600 },
  ];

  canViewSalary(person: Employee): boolean {
    return this.role() === 'hr' || person.employeeId === this.currentEmployeeId;
  }
}
