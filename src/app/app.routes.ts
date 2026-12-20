import type { Routes } from '@angular/router';
import { AdminPage } from './admin-page';
import { EmployeeDetailsPage } from './employee-details-page';

import { authGuard, hrGuard } from './guards';
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'employees' },
  { path: 'login', loadComponent: () => import('./login-page').then((m) => m.LoginPage) },
  { path: 'register', loadComponent: () => import('./register-page').then((m) => m.RegisterPage) },
  {
    path: 'employees',
    loadComponent: () => import('./employees-page').then((module) => module.EmployeesPage),
    canActivate: [authGuard],
  },
  { path: 'employees/:employeeId', component: EmployeeDetailsPage, canActivate: [authGuard] },
  { path: 'admin', component: AdminPage, canActivate: [authGuard, hrGuard] },
];
