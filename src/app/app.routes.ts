import type { Routes } from '@angular/router';
import { EmployeesPage } from './employees-page';

import { EmployeeDetailsPage } from './employee-details-page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'employees' },
  { path: 'employees', component: EmployeesPage },
  { path: 'employees/:employeeId', component: EmployeeDetailsPage },
];
