import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { expect, it } from 'vitest';
import { of, throwError } from 'rxjs';
import { EmployeesApi } from './employees-api';
import { employees } from '../../db.json';
import { App } from './app';

it('показывает оклады с учётом выбранной роли', async () => {
  TestBed.configureTestingModule({
    imports: [App],
    providers: [
      provideRouter([]),
      { provide: EmployeesApi, useValue: { getEmployees: () => of(employees) } },
    ],
  });
  const fixture = TestBed.createComponent(App);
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
  const [employee, hr] = page.querySelectorAll('button');

  expect(salaries()).toEqual(employeeView);
  hr.click();
  await fixture.whenStable();
  expect(salaries()).toEqual([
    ['1001', '90000'],
    ['1002', '93800'],
    ['1003', '97600'],
  ]);
  employee.click();
  await fixture.whenStable();
  expect(salaries()).toEqual(employeeView);
});

it('повторяет запрос после ошибки и показывает пустой список', async () => {
  let attempts = 0;
  const api = {
    getEmployees: () => (++attempts === 1 ? throwError(() => new Error('offline')) : of([])),
  };
  TestBed.configureTestingModule({
    imports: [App],
    providers: [provideRouter([]), { provide: EmployeesApi, useValue: api }],
  });
  const fixture = TestBed.createComponent(App);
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
