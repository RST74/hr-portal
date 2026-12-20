import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, expect, it, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { EmployeesApi } from './employees-api';
import { employees } from '../../db.json';
import { ViewerSession } from './viewer-session';
import { EmployeesPage } from './employees-page';

afterEach(() => localStorage.removeItem('hr-portal.viewer'));

it('показывает оклады с учётом выбранной роли', async () => {
  TestBed.configureTestingModule({
    imports: [EmployeesPage],
    providers: [
      provideRouter([]),
      { provide: EmployeesApi, useValue: { getEmployees: () => of(employees) } },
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
    getEmployees: () => (++attempts === 1 ? throwError(() => new Error('offline')) : of([])),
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

it('фильтрует загруженный список по должности и ФИО и сохраняет поиск при смене роли', async () => {
  const getEmployees = vi.fn(() => of(employees));
  TestBed.configureTestingModule({
    imports: [EmployeesPage],
    providers: [provideRouter([]), { provide: EmployeesApi, useValue: { getEmployees } }],
  });
  const fixture = TestBed.createComponent(EmployeesPage);
  await fixture.whenStable();
  const page: HTMLElement = fixture.nativeElement;
  const input = page.querySelector<HTMLInputElement>('input[type="search"]')!;
  const ids = () =>
    Array.from(page.querySelectorAll('tbody tr td:first-child'), (cell) => cell.textContent.trim());
  async function search(value: string) {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  await search('  ИНЖЕНЕР  ');
  expect(ids()).toEqual(['1002']);
  await search('крыл');
  expect(ids()).toEqual(['1001']);
  expect(page.querySelector('tbody')?.textContent).toContain('***');
  TestBed.inject(ViewerSession).setUser({ role: 'hr', employeeId: '1001' });
  await fixture.whenStable();
  expect(input.value).toBe('крыл');
  expect(ids()).toEqual(['1001']);
  expect(page.querySelector('tbody')?.textContent).toContain('90000');
  await search('Несуществующая фамилия');
  expect(page.querySelector('tbody')?.textContent).toContain('Никого не нашли');
  await search('');
  expect(ids()).toEqual(['1001', '1002', '1003']);
  expect(getEmployees).toHaveBeenCalledTimes(1);
});
