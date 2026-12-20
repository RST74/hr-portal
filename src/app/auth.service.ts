import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin, map } from 'rxjs';
import { environment } from '../environments/environment';
import { ViewerSession, type Viewer } from './viewer-session';

interface Account extends Viewer {
  username: string;
  password: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly viewer = inject(ViewerSession);
  private readonly router = inject(Router);

  login(username: string, password: string) {
    const params = { _where: JSON.stringify({ username: { eq: username } }) };
    const digest = crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
    const accounts = this.http.get<Account[]>(environment.apiUrl + '/users', { params });
    return forkJoin({ accounts, digest }).pipe(
      map(({ accounts, digest }) => {
        const hash = Array.from(new Uint8Array(digest), (byte) =>
          byte.toString(16).padStart(2, '0'),
        ).join('');
        const account = accounts.find((row) => row.username === username && row.password === hash);
        if (!account) return false;
        this.viewer.user.set({ employeeId: account.employeeId, role: account.role });
        return true;
      }),
    );
  }

  logout() {
    this.viewer.user.set(null);
    return this.router.navigateByUrl('/login');
  }
}
