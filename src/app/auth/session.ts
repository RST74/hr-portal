import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CanActivateFn, Router } from '@angular/router';
import { map, tap } from 'rxjs';
import { Account, Credentials, Registration, Session } from '../models';
import { usersUrl, loginUrl, lookup } from './network';

const key = 'hr-portal.session';
function restore(): Session | null {
  try {
    const saved: Session | null = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (
      saved?.token &&
      saved.user?.username &&
      typeof saved.user.employeeId === 'string' &&
      ['hr', 'employee'].includes(saved.user.role)
    )
      return saved;
  } catch {
    return null;
  }
  return null;
}
@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);
  private readonly session$$ = signal(restore());
  readonly user$$ = computed(() => this.session$$()?.user ?? null);
  readonly hr$$ = computed(() => this.user$$()?.role === 'hr');
  taken(username: string) {
    return this.http
      .get<Account[]>(usersUrl, { params: lookup(username) })
      .pipe(map((rows) => rows.some((row) => row.username === username)));
  }
  register(data: Registration) {
    return this.http.post<Account>(usersUrl, data);
  }
  login(data: Credentials) {
    return this.http.post<Session>(loginUrl, data).pipe(
      tap((session) => {
        localStorage.setItem(key, JSON.stringify(session));
        this.session$$.set(session);
      }),
    );
  }
  logout() {
    localStorage.removeItem(key);
    this.session$$.set(null);
  }
}
export const signedIn: CanActivateFn = () =>
  !!inject(Auth).user$$() || inject(Router).parseUrl('/login');
export const guest: CanActivateFn = () =>
  !inject(Auth).user$$() || inject(Router).parseUrl('/employees');
export const hrOnly: CanActivateFn = () =>
  inject(Auth).hr$$() || inject(Router).parseUrl('/employees');
