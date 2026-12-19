import type { Routes } from '@angular/router';
import { EmployeesPage } from './employees-page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'employees' },
  { path: 'employees', component: EmployeesPage },
];
