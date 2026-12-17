import { Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { Directory } from './employees/api';
@Component({
  selector: 'app-admin',
  imports: [MatButton],
  template: ` <h1>Пользователи</h1>
    <section class="panel scroll">
      @if (users.error()) {
        <p role="alert">
          Не удалось загрузить пользователей.
          <button mat-button (click)="users.reload()">Повторить</button>
        </p>
      } @else if (users.isLoading()) {
        <p role="status">Загружаем пользователей…</p>
      } @else {
        <table>
          <thead>
            <tr>
              <th>ID сотрудника</th>
              <th>Имя пользователя</th>
              <th>Роль</th>
            </tr>
          </thead>
          <tbody>
            @for (row of users.value(); track row.id) {
              <tr>
                <td>{{ row.employeeId }}</td>
                <td>{{ row.username }}</td>
                <td>{{ row.role }}</td>
              </tr>
            } @empty {
              <tr>
                <td colspan="3">Пользователей пока нет</td>
              </tr>
            }
          </tbody>
        </table>
      }
    </section>`,
})
export class Admin {
  private readonly api = inject(Directory);
  readonly users = rxResource({ stream: () => this.api.users() });
}
