import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { expect, it } from 'vitest';
import { employees } from '../../db.json';
import { App } from './app';
import { appConfig } from './app.config';
import { EmployeesApi } from './employees-api';

it.each(['/', '/employees'])('открывает список сотрудников по адресу %s', async (url) => {
  TestBed.configureTestingModule({
    imports: [App],
    providers: [
      ...appConfig.providers,
      { provide: EmployeesApi, useValue: { getEmployees: () => of(employees) } },
    ],
  });
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const router = TestBed.inject(Router);
  await router.navigateByUrl(url);
  await fixture.whenStable();
  const page: HTMLElement = fixture.nativeElement;
  expect(router.url).toBe('/employees');
  expect(page.querySelector('h1')?.textContent).toBe('HR-портал');
  expect(page.querySelectorAll('tbody tr')).toHaveLength(employees.length);
});
