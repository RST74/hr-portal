import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, map, of, switchMap, throwError } from 'rxjs';
import { findAccounts, loginUrl, usersUrl, type Account } from './auth-api';
import { ViewerSession, type Session } from './viewer-session';

export type { Account } from './auth-api';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly viewer = inject(ViewerSession);
  private readonly router = inject(Router);

  usernameTaken(username: string) {
    return findAccounts(this.http, username).pipe(
      map((accounts) => accounts.some((account) => account.username === username)),
    );
  }

  register({ username, password, employeeId, role }: Account) {
    return this.usernameTaken(username).pipe(
      switchMap((taken) => {
        if (taken) return of(false);
        return this.http
          .post(usersUrl, { username, password, employeeId, role })
          .pipe(map(() => true));
      }),
    );
  }

  login(username: string, password: string) {
    return this.http.post<Session>(loginUrl, { username, password }).pipe(
      map((session) => {
        this.viewer.save(session);
        return true;
      }),
      catchError((error: HttpErrorResponse) =>
        error.status === 401 ? of(false) : throwError(() => error),
      ),
    );
  }

  logout() {
    this.viewer.save(null);
    return this.router.navigateByUrl('/login');
  }
}
