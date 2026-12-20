import type { Routes } from '@angular/router';

import { EmployeeDetailsPage } from './employee-details-page';

import { authGuard, guestGuard, hrGuard } from './guards';
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'employees' },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./login-page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./register-page').then((m) => m.RegisterPage),
  },
  {
    path: 'employees',
    loadComponent: () => import('./employees-page').then((module) => module.EmployeesPage),
    canActivate: [authGuard],
  },
  { path: 'employees/:employeeId', component: EmployeeDetailsPage, canActivate: [authGuard] },
  {
    path: 'admin',
    loadComponent: () => import('./admin-page').then((m) => m.AdminPage),
    canActivate: [authGuard, hrGuard],
  },
];
