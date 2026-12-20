import { HttpInterceptorFn } from '@angular/common/http';
import { from, switchMap } from 'rxjs';
import { loginUrl, usersUrl } from './auth-api';

async function hashPassword(password: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export const passwordInterceptor: HttpInterceptorFn = (request, next) => {
  if (request.method !== 'POST' || ![usersUrl, loginUrl].includes(request.url)) {
    return next(request);
  }

  const body = request.body as { password?: string } | null;
  if (typeof body?.password !== 'string') return next(request);

  return from(hashPassword(body.password)).pipe(
    switchMap((password) => next(request.clone({ body: { ...body, password } }))),
  );
};
