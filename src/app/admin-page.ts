import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-admin-page',
  imports: [RouterLink],
  template: '<h2>Управление пользователями</h2><a routerLink="/employees">К списку сотрудников</a>',
})
export class AdminPage {}
