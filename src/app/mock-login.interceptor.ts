import {
  HttpClient,
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { map } from 'rxjs';

import { findAccounts, loginUrl, type Account } from './auth-api';
import type { Session } from './viewer-session';

export const mockLoginInterceptor: HttpInterceptorFn = (request, next) => {
  if (request.method !== 'POST' || request.url !== loginUrl) return next(request);

  const credentials = request.body as Pick<Account, 'username' | 'password'> | null;
  if (!credentials?.username || !credentials.password) throw new HttpErrorResponse({ status: 401 });
  const { username, password } = credentials;
  return findAccounts(inject(HttpClient), username).pipe(
    map((accounts) => {
      const account = accounts.find(
        (row) => row.username === username && row.password === password,
      );
      if (!account) throw new HttpErrorResponse({ status: 401 });
      const { employeeId, role } = account;
      return new HttpResponse<Session>({
        body: { token: crypto.randomUUID(), user: { username, employeeId, role } },
      });
    }),
  );
};
