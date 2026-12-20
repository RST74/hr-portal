import { MatDialog } from '@angular/material/dialog';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, expect, it, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { EmployeesApi, type EmployeeQuery } from './employees-api';
import { employees } from '../../db.json';
import { ViewerSession } from './viewer-session';
import { EmployeesPage } from './employees-page';

afterEach(() => localStorage.removeItem('hr-portal.viewer'));

it('показывает оклады с учётом выбранной роли', async () => {
  TestBed.configureTestingModule({
    imports: [EmployeesPage],
    providers: [
      provideRouter([]),
      {
        provide: EmployeesApi,
        useValue: { getEmployees: () => of({ data: employees.slice(0, 3), items: 3, pages: 1 }) },
      },
    ],
  });
  const fixture = TestBed.createComponent(EmployeesPage);
  await fixture.whenStable();
  const page: HTMLElement = fixture.nativeElement;
  const salaries = () =>
    Array.from(page.querySelectorAll<HTMLTableRowElement>('tbody tr'), (row) => [
      row.cells[0].textContent.trim(),
      row.cells[3].textContent.trim(),
    ]);
  const employeeView = [
    ['1001', '***'],
    ['1002', '93800'],
    ['1003', '***'],
  ];
  const viewer = TestBed.inject(ViewerSession);
  viewer.setUser({ role: 'employee', employeeId: '1002' });
  await fixture.whenStable();

  expect(salaries()).toEqual(employeeView);
  viewer.setUser({ role: 'hr', employeeId: '1001' });
  await fixture.whenStable();
  expect(salaries()).toEqual([
    ['1001', '90000'],
    ['1002', '93800'],
    ['1003', '97600'],
  ]);
  viewer.setUser({ role: 'employee', employeeId: '1002' });
  await fixture.whenStable();
  expect(salaries()).toEqual(employeeView);
});

it('повторяет запрос после ошибки и показывает пустой список', async () => {
  let attempts = 0;
  const api = {
    getEmployees: () =>
      ++attempts === 1
        ? throwError(() => new Error('offline'))
        : of({ data: [], items: 0, pages: 1 }),
  };
  TestBed.configureTestingModule({
    imports: [EmployeesPage],
    providers: [provideRouter([]), { provide: EmployeesApi, useValue: api }],
  });
  const fixture = TestBed.createComponent(EmployeesPage);
  await fixture.whenStable();
  const page: HTMLElement = fixture.nativeElement;
  expect(page.querySelector('[role="alert"]')?.textContent).toContain('Не удалось');
  Array.from(page.querySelectorAll('button'))
    .find((button) => button.textContent.trim() === 'Повторить')!
    .click();
  await fixture.whenStable();
  expect(attempts).toBe(2);
  expect(page.textContent).toContain('Сотрудников пока нет');
});

it('объединяет быстрый ввод в один запрос и сбрасывает страницу при фильтрации', async () => {
  const getEmployees = vi.fn((query: EmployeeQuery) =>
    of({ data: query.search ? [] : employees.slice(0, 5), items: 26, pages: 6 }),
  );
  TestBed.configureTestingModule({
    imports: [EmployeesPage],
    providers: [provideRouter([]), { provide: EmployeesApi, useValue: { getEmployees } }],
  });
  const fixture = TestBed.createComponent(EmployeesPage);
  const component = fixture.componentInstance;
  await fixture.whenStable();
  component.paginate({ pageIndex: 2, pageSize: 5, length: 26 });
  await fixture.whenStable();
  expect(component.query().page).toBe(3);
  const page: HTMLElement = fixture.nativeElement;
  const input = page.querySelector<HTMLInputElement>('input[type="search"]')!;
  for (const value of ['И', 'Ин', ' Инженер ']) {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }
  expect(getEmployees).toHaveBeenCalledTimes(2);
  await vi.waitFor(() => expect(page.textContent).toContain('Никого не нашли'));
  expect(getEmployees).toHaveBeenCalledTimes(3);
  expect(component.query()).toMatchObject({ page: 1, search: 'Инженер', size: 5 });
  component.sort({ active: 'salary', direction: 'desc' });
  expect(component.query().sort).toBe('employeeId');
  component.sort({ active: 'fullName', direction: 'desc' });
  await fixture.whenStable();
  expect(component.query().sort).toBe('-fullName');
});

it('удаляет последнюю запись страницы только после подтверждения HR', async () => {
  const getEmployees = vi.fn((query: EmployeeQuery) =>
    of({ data: employees.slice((query.page - 1) * 5, query.page * 5), items: 26, pages: 6 }),
  );
  const deleteEmployee = vi.fn(() => of(null));
  TestBed.configureTestingModule({
    imports: [EmployeesPage],
    providers: [
      provideRouter([]),
      { provide: EmployeesApi, useValue: { getEmployees, deleteEmployee } },
    ],
  });
  const fixture = TestBed.createComponent(EmployeesPage);
  const component = fixture.componentInstance;
  const viewer = TestBed.inject(ViewerSession);
  viewer.setUser({ role: 'employee', employeeId: '1002' });
  component.paginate({ pageIndex: 5, pageSize: 5, length: 26 });
  await fixture.whenStable();
  const person = component.employees.value()!.data[0];
  const dialog = TestBed.inject(MatDialog);
  component.remove(person);
  expect(dialog.openDialogs).toHaveLength(0);
  viewer.setUser({ role: 'hr', employeeId: '1001' });
  component.remove(person);
  dialog.openDialogs[0].close(false);
  await fixture.whenStable();
  expect(deleteEmployee).not.toHaveBeenCalled();
  component.remove(person);
  await fixture.whenStable();
  dialog.openDialogs[0].close(true);
  await vi.waitFor(() => expect(deleteEmployee).toHaveBeenCalledWith(person.id));
  await fixture.whenStable();
  expect(getEmployees).toHaveBeenLastCalledWith(expect.objectContaining({ page: 5, size: 5 }));
});
