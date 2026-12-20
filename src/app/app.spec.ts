import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ViewerSession } from './viewer-session';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { afterEach, expect, it, vi } from 'vitest';
import { employees, users } from '../../db.json';
import { App } from './app';
import { appConfig } from './app.config';
import { EmployeesApi } from './employees-api';

afterEach(() => localStorage.removeItem('hr-portal.viewer'));

it.each(['/employees'])('открывает список сотрудников по адресу %s', async (url) => {
  TestBed.configureTestingModule({
    imports: [App],
    providers: [
      ...appConfig.providers,
      {
        provide: EmployeesApi,
        useValue: {
          getEmployees: () =>
            of({ data: employees.slice(0, 10), items: employees.length, pages: 3 }),
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const router = TestBed.inject(Router);
  TestBed.inject(ViewerSession).setUser({ role: 'employee', employeeId: '1002' });
  await router.navigateByUrl(url);
  await fixture.whenStable();
  const page: HTMLElement = fixture.nativeElement;
  expect(router.url).toBe('/employees');
  expect(page.querySelector('h1')?.textContent).toBe('HR-портал');
  expect(page.querySelectorAll('tbody tr')).toHaveLength(10);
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
  TestBed.inject(ViewerSession).setUser({ role: 'employee', employeeId: '1002' });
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
      getEmployees: () => of({ data: employees.slice(0, 10), items: employees.length, pages: 3 }),
      getEmployee: (id: string) => of(employees.find((person) => person.employeeId === id) ?? null),
    };

    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        ...appConfig.providers,
        { provide: EmployeesApi, useValue: api },
        provideHttpClientTesting(),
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
    const http = TestBed.inject(HttpTestingController);
    http.verify();
    async function respondToLogin() {
      const lookup = await vi.waitFor(() =>
        http.expectOne((req) => req.method === 'GET' && req.url === '/api/users'),
      );
      expect(lookup.request.params.get('_where')).toBe(
        JSON.stringify({ username: { eq: username } }),
      );
      lookup.flush(users);
    }

    function fill(selector: string, value: string) {
      const input = page.querySelector<HTMLInputElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
    fill('#username', username);
    fill('#password', 'wrong');
    submit.click();
    await respondToLogin();
    await vi.waitFor(() => expect(page.textContent).toContain('Неверный логин или пароль'));
    fill('#password', password);
    submit.click();
    await respondToLogin();
    await vi.waitFor(() => expect(router.url).toBe('/employees'));
    await fixture.whenStable();
    expect(page.querySelector('tbody tr td:nth-child(4)')?.textContent.trim()).toBe(salary);
    expect(page.querySelector('tbody')?.textContent).toContain('93800');
    page.querySelector<HTMLAnchorElement>('a[href="/employees/1001"]')!.click();
    await fixture.whenStable();
    expect(page.querySelector('dl')?.textContent).toContain(salary);
    page.querySelector<HTMLAnchorElement>('a[href="/employees"]')!.click();
    await fixture.whenStable();
    expect(page.querySelector('tbody tr td:nth-child(4)')?.textContent.trim()).toBe(salary);
    const stored = JSON.parse(localStorage.getItem('hr-portal.viewer')!);
    expect(stored).toEqual({
      token: expect.any(String),
      user: { username, role: username, employeeId: username === 'hr' ? '1001' : '1002' },
    });
    expect(new ViewerSession().user()).toEqual(stored.user);
    expect(!!page.querySelector('a[href="/admin"]')).toBe(username === 'hr');
    for (const path of ['/login', '/register']) {
      await router.navigateByUrl(path);
      expect(router.url).toBe('/employees');
    }
    await router.navigateByUrl('/admin');
    fixture.detectChanges();
    if (username === 'hr') {
      const request = await vi.waitFor(() => http.expectOne('/api/users'));
      request.flush(users);
    }
    await fixture.whenStable();
    expect(router.url).toBe(username === 'hr' ? '/admin' : '/employees');
    if (username === 'hr')
      expect(page.querySelector('h2')?.textContent).toBe('Управление пользователями');
    if (username === 'hr') {
      expect(page.querySelectorAll('tbody tr')).toHaveLength(users.length);
      expect(page.querySelector('tbody')?.textContent).not.toContain(users[0].password);
    }
    page.querySelector('button')!.click();
    await fixture.whenStable();
    expect(router.url).toBe('/login');
    expect(TestBed.inject(ViewerSession).user()).toBeNull();
    expect(localStorage.getItem('hr-portal.viewer')).toBeNull();
    await router.navigateByUrl('/employees');
    expect(router.url).toBe('/login');
  },
);

it.each(['/employees', '/employees/1001', '/admin'])(
  'перенаправляет гостя с %s на вход',
  async (url) => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    const router = TestBed.inject(Router);
    await router.navigateByUrl(url);
    expect(router.url).toBe('/login');
  },
);

it('игнорирует повреждённую сессию', () => {
  localStorage.setItem('hr-portal.viewer', '{');
  expect(new ViewerSession().user()).toBeNull();
  localStorage.setItem('hr-portal.viewer', '{"role":"hr"}');
  expect(new ViewerSession().user()).toBeNull();
});

it('пропускает запросы сотрудников без изменения адреса и тела', () => {
  TestBed.configureTestingModule({
    providers: [...appConfig.providers, provideHttpClientTesting()],
  });
  const http = TestBed.inject(HttpTestingController);
  TestBed.inject(EmployeesApi)
    .getEmployees({ search: 'Иван', status: 'active', sort: '-fullName', page: 2, size: 5 })
    .subscribe();
  const request = http.expectOne((req) => req.method === 'GET' && req.url === '/api/employees');
  const params = request.request.params;
  expect(params.get('_page')).toBe('2');
  expect(params.get('_per_page')).toBe('5');
  expect(params.get('_sort')).toBe('-fullName');
  expect(JSON.parse(params.get('_where')!)).toEqual({
    status: { eq: 'active' },
    or: ['fullName', 'position', 'phone', 'employeeId'].map((key) => ({
      [key]: { contains: 'Иван' },
    })),
  });
  request.flush({ data: [], items: 0, pages: 1 });
  const employee = employees[0];
  TestBed.inject(HttpClient).post('/api/employees', employee).subscribe();
  const post = http.expectOne({ method: 'POST', url: '/api/employees' });
  expect(post.request.body).toBe(employee);
  post.flush(employee);
  http.verify();
});
