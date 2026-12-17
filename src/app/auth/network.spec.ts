import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { expect, it, beforeEach, afterEach, vi } from 'vitest';
import { hashPassword, mockLogin, usersUrl, loginUrl } from './network';
import { Session } from '../models';

const credentials = { username: 'test', password: 'abc' };
const hash = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
let http: HttpClient;
let mock: HttpTestingController;
beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([hashPassword, mockLogin])),
      provideHttpClientTesting(),
    ],
  });
  http = TestBed.inject(HttpClient);
  mock = TestBed.inject(HttpTestingController);
});
afterEach(() => mock.verify());
it('hashes registration credentials as lowercase SHA-256 hex', async () => {
  const response = firstValueFrom(http.post(usersUrl, credentials));
  const request = await vi.waitFor(() => mock.expectOne(usersUrl));
  expect(request.request.body).toEqual({ username: 'test', password: hash });
  request.flush({});
  await response;
});
it('compares the hash locally and returns a session without the password', async () => {
  const response = firstValueFrom(http.post<Session>(loginUrl, credentials));
  const request = await vi.waitFor(() =>
    mock.expectOne((req) => req.url === usersUrl && req.method === 'GET'),
  );
  request.flush([{ id: 'u', username: 'test', role: 'hr', employeeId: '5', password: hash }]);
  const session = await response;
  expect(session.token).toBeTruthy();
  expect(session.user).not.toHaveProperty('password');
  expect(session.user.role).toBe('hr');
});
