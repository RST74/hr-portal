import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { EmployeeEditor } from './employee-editor';
import type { Employee } from './models';
import { ViewerSession } from './viewer-session';

const person: Employee = {
  id: 'e1',
  employeeId: '1002',
  fullName: 'Анна Белова',
  position: 'Инженер',
  salary: 93800,
  phone: '+7 900 000 00 01',
  status: 'active',
};

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  TestBed.inject(ViewerSession).setUser({ role: 'hr', employeeId: '1001' });
});

afterEach(() => {
  localStorage.removeItem('hr-portal.viewer');
  TestBed.inject(MatDialog).closeAll();
  TestBed.inject(HttpTestingController).verify();
});

function openEditor(data: Employee | null) {
  return TestBed.inject(MatDialog).open(EmployeeEditor, { data }).componentInstance;
}

it('проверяет данные, отклоняет занятый номер и создаёт сотрудника без внутреннего id', () => {
  const editor = openEditor(null);
  const http = TestBed.inject(HttpTestingController);
  editor.form.patchValue({ ...person, salary: 0, phone: '123' });
  editor.save();
  expect(editor.form.controls.salary.invalid).toBe(true);
  expect(editor.form.controls.phone.invalid).toBe(true);
  http.verify();
  editor.form.patchValue(person);
  editor.save();
  http.expectOne((req) => req.method === 'GET').flush([person]);
  expect(editor.form.controls.employeeId.hasError('duplicate')).toBe(true);
  editor.form.controls.employeeId.setValue('1004');
  editor.save();
  http.expectOne((req) => req.method === 'GET').flush([]);
  const post = http.expectOne({ method: 'POST', url: '/api/employees' });
  expect(post.request.body).toEqual(editor.form.getRawValue());
  post.flush({ ...post.request.body, id: 'e3' });
});

it('разрешает HR оставить свой номер записи и повторить PATCH после ошибки', () => {
  const editor = openEditor(person);
  const http = TestBed.inject(HttpTestingController);
  editor.form.controls.position.setValue('Архитектор');
  editor.save();
  http.expectOne((req) => req.method === 'GET').flush([person]);
  http
    .expectOne({ method: 'PATCH', url: '/api/employees/e1' })
    .flush(null, { status: 500, statusText: 'Error' });
  expect(editor.error()).toBeTruthy();
  expect(editor.form.controls.position.value).toBe('Архитектор');
  editor.save();
  http.expectOne((req) => req.method === 'GET').flush([person]);
  const patch = http.expectOne({ method: 'PATCH', url: '/api/employees/e1' });
  expect(patch.request.body.position).toBe('Архитектор');
  patch.flush({ ...person, ...patch.request.body });
});

it('сотрудник может отправить только свой телефон', () => {
  TestBed.inject(ViewerSession).setUser({ role: 'employee', employeeId: '1002' });
  const http = TestBed.inject(HttpTestingController);
  openEditor({ ...person, id: 'e0', employeeId: '1001' }).save();
  http.verify();
  const editor = openEditor(person);
  editor.form.patchValue({ salary: 1, phone: '+79000000042' });
  editor.save();
  const patch = http.expectOne({ method: 'PATCH', url: '/api/employees/e1' });
  expect(patch.request.body).toEqual({ phone: '+79000000042' });
  patch.flush({ ...person, ...patch.request.body });
});
