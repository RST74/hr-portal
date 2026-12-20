import { TestBed } from '@angular/core/testing';
import { HttpClient } from '@angular/common/http';
import { ViewerSession } from './viewer-session';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { expect, it, vi } from 'vitest';
import { employees, users } from '../../db.json';
import { App } from './app';
import { appConfig } from './app.config';
import { EmployeesApi } from './employees-api';

it.each(['/employees'])('открывает список сотрудников по адресу %s', async (url) => {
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
  TestBed.inject(ViewerSession).user.set({ role: 'employee', employeeId: '1002' });
  await router.navigateByUrl('/employees/1002');
  await fixture.whenStable();
  const page: HTMLElement = fixture.nativeElement;
  expect(page.querySelector('[role="alert"]')?.textContent).toContain('Не удалось');
  offline = false;
  page.querySelector<HTMLButtonElement>('app-employee-details-page button')!.click();
  await fixture.whenStable();
  expect(page.querySelector('h2')?.textContent).toBe(employees[1].fullName);
  expect(page.querySelector('dl')?.textContent).toContain(String(employees[1].salary));
  expect(page.querySelector('a')?.getAttribute('href')).toBe('/employees');
  await router.navigateByUrl('/employees/9999');
  await fixture.whenStable();
  expect(page.textContent).toContain('Сотрудник не найден');
  expect(page.querySelector('h2')).toBeNull();
});

it.each([
  ['employee', 'emp12345', '***'],
  ['hr', 'hr12345', '90000'],
])(
  'проверяет форму, вход, просмотр карточки и выход для %s',
  async (username, password, salary) => {
    const api = {
      getEmployees: () => of(employees),
      getEmployee: (id: string) => of(employees.find((person) => person.employeeId === id) ?? null),
    };
    const get = vi.fn(() => of(users));
    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        ...appConfig.providers,
        { provide: EmployeesApi, useValue: api },
        { provide: HttpClient, useValue: { get } },
      ],
    });
    const fixture = TestBed.createComponent(App);
    const page: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/');
    await fixture.whenStable();
    expect(router.url).toBe('/login');
    const submit = page.querySelector('button')!;
    submit.click();
    await fixture.whenStable();
    expect(page.querySelectorAll('[role="alert"]')).toHaveLength(2);
    expect(get).not.toHaveBeenCalled();

    function fill(selector: string, value: string) {
      const input = page.querySelector<HTMLInputElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
    fill('#username', username);
    fill('#password', 'wrong');
    submit.click();
    await vi.waitFor(() => expect(page.textContent).toContain('Неверный логин или пароль'));
    fill('#password', password);
    submit.click();
    await vi.waitFor(() => expect(router.url).toBe('/employees'));
    await fixture.whenStable();
    expect(page.querySelector('tbody tr td:last-child')?.textContent.trim()).toBe(salary);
    expect(page.querySelector('tbody')?.textContent).toContain('93800');
    page.querySelector<HTMLAnchorElement>('a[href="/employees/1001"]')!.click();
    await fixture.whenStable();
    expect(page.querySelector('dl')?.textContent).toContain(salary);
    page.querySelector<HTMLAnchorElement>('a[href="/employees"]')!.click();
    await fixture.whenStable();
    expect(page.querySelector('tbody tr td:last-child')?.textContent.trim()).toBe(salary);
    page.querySelector('button')!.click();
    await fixture.whenStable();
    expect(router.url).toBe('/login');
    expect(TestBed.inject(ViewerSession).user()).toBeNull();
  },
);
