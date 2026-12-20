import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { ViewerSession } from './viewer-session';

export const authGuard: CanActivateFn = () =>
  inject(ViewerSession).user() ? true : inject(Router).parseUrl('/login');

export const hrGuard: CanActivateFn = () =>
  inject(ViewerSession).user()?.role === 'hr' || inject(Router).parseUrl('/employees');

export const guestGuard: CanActivateFn = () =>
  !inject(ViewerSession).user() || inject(Router).parseUrl('/employees');
