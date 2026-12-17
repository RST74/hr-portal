import { Component, inject } from '@angular/core';
import { Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { MatButton } from '@angular/material/button';
import { Auth } from './auth/session';
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatButton],
  template: ` <header>
      <nav>
        <strong class="brand"><i aria-hidden="true">К</i> Команда</strong>
        @if (auth.user$$(); as user) {
          <a routerLink="/employees" routerLinkActive="current">Сотрудники</a>
          @if (auth.hr$$()) {
            <a routerLink="/admin" routerLinkActive="current">Пользователи</a>
          }
          <span class="identity">{{ user.username }}</span><button mat-button (click)="logout()">
            Выйти
          </button>
        }
      </nav>
    </header>
    <main><router-outlet /></main>`,
})
export class App {
  readonly auth = inject(Auth);
  private readonly router = inject(Router);
  logout() {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }
}
