import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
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
  expect(page.querySelector('a[href="/employees/1002"]')?.textContent).toBe(employees[1].fullName);
});

it('открывает карточку по прямой ссылке, повторяет запрос и обрабатывает смену номера', async () => {
  let offline = true;
  TestBed.configureTestingModule({
    imports: [App],
    providers: [
      ...appConfig.providers,
      {
        provide: EmployeesApi,
        useValue: {
          getEmployee: (id: string) =>
            offline
              ? throwError(() => new Error('offline'))
              : of(employees.find((person) => person.employeeId === id) ?? null),
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const router = TestBed.inject(Router);
  await router.navigateByUrl('/employees/1002');
  await fixture.whenStable();
  const page: HTMLElement = fixture.nativeElement;
  expect(page.querySelector('[role="alert"]')?.textContent).toContain('Не удалось');
  offline = false;
  page.querySelector('button')!.click();
  await fixture.whenStable();
  expect(page.querySelector('h2')?.textContent).toBe(employees[1].fullName);
  expect(page.querySelector('dl')?.textContent).toContain(String(employees[1].salary));
  expect(page.querySelector('a')?.getAttribute('href')).toBe('/employees');
  await router.navigateByUrl('/employees/9999');
  await fixture.whenStable();
  expect(page.textContent).toContain('Сотрудник не найден');
  expect(page.querySelector('h2')).toBeNull();
});

it('сохраняет роль при переходах между списком и карточкой', async () => {
  const api = {
    getEmployees: () => of(employees),
    getEmployee: (id: string) => of(employees.find((person) => person.employeeId === id) ?? null),
  };
  TestBed.configureTestingModule({
    imports: [App],
    providers: [...appConfig.providers, { provide: EmployeesApi, useValue: api }],
  });
  const fixture = TestBed.createComponent(App);
  const page: HTMLElement = fixture.nativeElement;
  fixture.detectChanges();
  await TestBed.inject(Router).navigateByUrl('/employees');
  await fixture.whenStable();

  async function follow(path: string) {
    page.querySelector<HTMLAnchorElement>(`a[href="${path}"]`)!.click();
    await fixture.whenStable();
  }

  await follow('/employees/1001');
  expect(page.querySelector('dl')?.textContent).toContain('***');
  expect(page.textContent).not.toContain('90000');
  await follow('/employees');
  Array.from(page.querySelectorAll('button'))
    .find((button) => button.textContent.trim() === 'HR')!
    .click();
  await fixture.whenStable();
  await follow('/employees/1001');
  expect(page.querySelector('dl')?.textContent).toContain('90000');
  await follow('/employees');
  expect(page.querySelector('button[aria-pressed="true"]')?.textContent.trim()).toBe('HR');
});
