import {
  HttpClient,
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { from, map, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Account, Credentials, Session } from '../models';

export const usersUrl = environment.apiUrl + '/users';
export const loginUrl = '/auth/login';
export const lookup = (username: string) => ({
  _where: JSON.stringify({ username: { eq: username } }),
});
export async function digest(password: string) {
  const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
export const hashPassword: HttpInterceptorFn = (req, next) => {
  if (req.method !== 'POST' || ![usersUrl, loginUrl].includes(req.url)) return next(req);
  const body = req.body as Credentials;
  return from(digest(body.password)).pipe(
    switchMap((password) => next(req.clone({ body: { ...body, password } }))),
  );
};
export const mockLogin: HttpInterceptorFn = (req, next) => {
  if (req.method !== 'POST' || req.url !== loginUrl) return next(req);
  const { username, password } = req.body as Credentials;
  return inject(HttpClient)
    .get<Account[]>(usersUrl, { params: lookup(username) })
    .pipe(
      map((rows) => {
        const account = rows.find((row) => row.username === username && row.password === password);
        if (!account) throw new HttpErrorResponse({ status: 401 });
        const { id, employeeId, role } = account;
        return new HttpResponse<Session>({
          body: { token: crypto.randomUUID(), user: { id, username, role, employeeId } },
        });
      }),
    );
};
