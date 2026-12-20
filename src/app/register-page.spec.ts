import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { firstValueFrom, of } from 'rxjs';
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
  const get = vi.fn(() => of(accounts));
  const post = vi.fn((_url: string, account: Account) => {
    accounts.push(account);
    return of(account);
  });
  TestBed.configureTestingModule({
    imports: [RegisterPage],
    providers: [...appConfig.providers, { provide: HttpClient, useValue: { get, post } }],
  });
  const fixture = TestBed.createComponent(RegisterPage);
  await fixture.whenStable();
  const page: HTMLElement = fixture.nativeElement;
  const submit = page.querySelector('button')!;
  submit.click();
  await fixture.whenStable();
  expect(page.textContent).toContain('Введите логин');
  const [username, password, confirmation, employeeId] = page.querySelectorAll('input');
  function fill(input: HTMLInputElement, value: string) {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }
  fill(username, 'hr');
  fill(password, 'short');
  fill(confirmation, 'another');
  fill(employeeId, '1003');
  await fixture.whenStable();
  submit.click();
  await fixture.whenStable();
  expect(page.textContent).toContain('минимум 6');
  expect(page.textContent).toContain('Пароли не совпадают');
  expect(get).not.toHaveBeenCalled();
  fill(password, 'another');
  await fixture.whenStable();
  submit.click();
  await vi.waitFor(() => expect(page.textContent).toContain('логин уже занят'));
  expect(post).not.toHaveBeenCalled();
  fill(username, '  newuser  ');
  const role = page.querySelector('select')!;
  role.selectedIndex = 1;
  role.dispatchEvent(new Event('input'));
  role.dispatchEvent(new Event('change'));
  await fixture.whenStable();
  submit.click();
  await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/login'));
  expect(post).toHaveBeenCalledTimes(1);
  expect(post).toHaveBeenCalledWith('/api/users', {
    username: 'newuser',
    password: expect.stringMatching(/^[a-f0-9]{64}$/),
    employeeId: '1003',
    role: 'hr',
  });
  expect(await firstValueFrom(TestBed.inject(AuthService).login('newuser', 'another'))).toBe(true);
  expect(TestBed.inject(ViewerSession).user()).toEqual({ employeeId: '1003', role: 'hr' });
});
