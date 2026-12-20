import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { usersUrl, type Account } from './auth-api';

@Component({
  selector: 'app-admin-page',
  imports: [RouterLink],
  template: `
    <h2>Управление пользователями</h2>
    <a routerLink="/employees">К списку сотрудников</a>
    @if (users.isLoading()) {
      <p role="status">Загрузка…</p>
    } @else if (users.error()) {
      <p role="alert">Не удалось загрузить пользователей.</p>
      <button (click)="users.reload()">Повторить</button>
    } @else if (users.value()?.length) {
      <table aria-label="Пользователи">
        <thead>
          <tr>
            <th>Таб. №</th>
            <th>Логин</th>
            <th>Роль</th>
          </tr>
        </thead>
        <tbody>
          @for (user of users.value(); track user.username) {
            <tr>
              <td>{{ user.employeeId }}</td>
              <td>{{ user.username }}</td>
              <td>{{ user.role }}</td>
            </tr>
          }
        </tbody>
      </table>
    } @else {
      <p>Пользователей пока нет</p>
    }
  `,
  styles: [
    `
      table {
        margin-top: 20px;
        width: 100%;
        table-layout: fixed;
        border-collapse: collapse;
        background: white;
      }
      th,
      td {
        padding: 12px;
        text-align: left;
        overflow-wrap: anywhere;
        border-bottom: 1px solid #dce3ec;
      }
      th {
        background: #eaf0f7;
      }
    `,
  ],
})
export class AdminPage {
  private readonly http = inject(HttpClient);
  readonly users = rxResource({
    stream: () =>
      this.http
        .get<Account[]>(usersUrl)
        .pipe(
          map((rows) =>
            rows.map(({ username, employeeId, role }) => ({ username, employeeId, role })),
          ),
        ),
  });
}
