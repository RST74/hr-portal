import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { afterEach, expect, it, vi } from 'vitest';
import { appConfig } from './app.config';
import { AuthService, type Account } from './auth.service';
import { RegisterPage } from './register-page';
import { ViewerSession } from './viewer-session';

afterEach(() => localStorage.removeItem('hr-portal.viewer'));

it('проверяет поля и занятый логин, затем создаёт аккаунт для входа', async () => {
  const accounts: Account[] = [
    { username: 'hr', password: 'stored', employeeId: '1001', role: 'hr' },
  ];
  TestBed.configureTestingModule({
    imports: [RegisterPage],
    providers: [...appConfig.providers, provideHttpClientTesting()],
  });
  const fixture = TestBed.createComponent(RegisterPage);
  await fixture.whenStable();
  const page: HTMLElement = fixture.nativeElement;
  const submit = page.querySelector<HTMLButtonElement>('button[type=submit]')!;
  submit.click();
  await fixture.whenStable();
  expect(submit.disabled).toBe(true);
  const [username, password, confirmation, employeeId] = page.querySelectorAll('input');
  function fill(input: HTMLInputElement, value: string) {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }
  fill(username, 'hr');
  fill(password, 'short');
  password.dispatchEvent(new Event('blur'));
  fill(confirmation, 'another');
  fill(employeeId, '1003');
  await fixture.whenStable();
  submit.click();
  await fixture.whenStable();
  expect(page.textContent).toContain('минимум 6');
  expect(page.textContent).toContain('Пароли не совпадают');
  const http = TestBed.inject(HttpTestingController);
  expect(submit.disabled).toBe(true);
  fill(password, 'another');
  const lookupName = () =>
    vi.waitFor(() => http.expectOne((req) => req.method === 'GET' && req.url === '/api/users'));
  (await lookupName()).flush(accounts);
  await vi.waitFor(() => expect(page.textContent).toContain('логин уже занят'));
  expect(submit.disabled).toBe(true);
  fill(username, '  newuser  ');
  page.querySelector<HTMLButtonElement>('mat-button-toggle[value="hr"] button')!.click();
  await fixture.whenStable();
  expect(submit.disabled).toBe(true);
  (await lookupName()).flush([]);
  await vi.waitFor(() => expect(submit.disabled).toBe(false));
  submit.click();
  (await lookupName()).flush([]);
  const post = await vi.waitFor(() => http.expectOne({ method: 'POST', url: '/api/users' }));
  expect(post.request.body).toEqual({
    username: 'newuser',
    password: expect.stringMatching(/^[a-f0-9]{64}$/),
    employeeId: '1003',
    role: 'hr',
  });
  post.flush(post.request.body);
  await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/login'));
  const login = firstValueFrom(TestBed.inject(AuthService).login('newuser', 'another'));
  const lookup = await vi.waitFor(() =>
    http.expectOne((req) => req.method === 'GET' && req.url === '/api/users'),
  );
  lookup.flush([post.request.body]);
  expect(await login).toBe(true);
  expect(TestBed.inject(ViewerSession).user()).toEqual({
    username: 'newuser',
    employeeId: '1003',
    role: 'hr',
  });
  http.verify();
});
