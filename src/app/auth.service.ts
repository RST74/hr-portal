import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin, map, of, switchMap } from 'rxjs';
import { environment } from '../environments/environment';
import { ViewerSession, type Viewer } from './viewer-session';

export interface Account extends Viewer {
  username: string;
  password: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly viewer = inject(ViewerSession);
  private readonly router = inject(Router);

  private readonly usersUrl = environment.apiUrl + '/users';

  private findAccounts(username: string) {
    const params = { _where: JSON.stringify({ username: { eq: username } }) };
    return this.http.get<Account[]>(this.usersUrl, { params });
  }

  private async hashPassword(password: string) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join(
      '',
    );
  }

  register({ username, password, employeeId, role }: Account) {
    return forkJoin({
      accounts: this.findAccounts(username),
      hash: this.hashPassword(password),
    }).pipe(
      switchMap(({ accounts, hash }) => {
        if (accounts.some((account) => account.username === username)) return of(false);
        return this.http
          .post(this.usersUrl, { username, password: hash, employeeId, role })
          .pipe(map(() => true));
      }),
    );
  }

  login(username: string, password: string) {
    return forkJoin({
      accounts: this.findAccounts(username),
      hash: this.hashPassword(password),
    }).pipe(
      map(({ accounts, hash }) => {
        const account = accounts.find((row) => row.username === username && row.password === hash);
        if (!account) return false;
        this.viewer.setUser({ employeeId: account.employeeId, role: account.role });
        return true;
      }),
    );
  }

  logout() {
    this.viewer.setUser(null);
    return this.router.navigateByUrl('/login');
  }
}
