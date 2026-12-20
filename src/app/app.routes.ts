import type { Routes } from '@angular/router';
import { AdminPage } from './admin-page';
import { EmployeeDetailsPage } from './employee-details-page';

import { authGuard, hrGuard } from './guards';
import { LoginPage } from './login-page';

import { RegisterPage } from './register-page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'employees' },
  { path: 'login', component: LoginPage },
  { path: 'register', component: RegisterPage },
  {
    path: 'employees',
    loadComponent: () => import('./employees-page').then((module) => module.EmployeesPage),
    canActivate: [authGuard],
  },
  { path: 'employees/:employeeId', component: EmployeeDetailsPage, canActivate: [authGuard] },
  { path: 'admin', component: AdminPage, canActivate: [authGuard, hrGuard] },
];
