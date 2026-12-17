import { ApplicationConfig } from '@angular/core';
import { provideRouter, Routes } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { hashPassword, mockLogin } from './auth/network';
import { guest, signedIn, hrOnly } from './auth/session';
const routes: Routes = [
  {
    path: 'login',
    canActivate: [guest],
    loadComponent: () => import('./auth/login').then((m) => m.Login),
  },
  {
    path: 'register',
    canActivate: [guest],
    loadComponent: () => import('./auth/register').then((m) => m.Register),
  },
  {
    path: 'employees',
    canActivate: [signedIn],
    loadComponent: () => import('./employees/list').then((m) => m.Employees),
  },
  {
    path: 'admin',
    canActivate: [signedIn, hrOnly],
    loadComponent: () => import('./admin').then((m) => m.Admin),
  },
  { path: '**', redirectTo: 'employees' },
];
export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(withInterceptors([hashPassword, mockLogin])),
  ],
};
