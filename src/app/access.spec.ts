import { FormControl, FormGroup } from '@angular/forms';
import { matchingPasswords } from './auth/register';
import { canEdit, displayedSalary, Employee, Viewer } from './models';

const row: Employee = {
  id: 'a',
  employeeId: '1002',
  fullName: 'Test',
  phone: '123',
  salary: 100,
  position: 'QA',
  status: 'active',
};
const employee: Viewer = { id: 'u', username: 'employee', employeeId: '1002', role: 'employee' };
describe('employee access', () => {
  it('exposes personal salary and phone editing by employeeId', () => {
    expect(canEdit(employee, row)).toBe(true);
    expect(displayedSalary(employee, row)).toContain('100');
  });
  it('masks unrelated records even when the account id matches the record id', () => {
    const other = { ...employee, id: row.id, employeeId: 'unknown' };
    expect(canEdit(other, row)).toBe(false);
    expect(displayedSalary(other, row)).toBe('***');
  });
  it('allows HR to manage another employee', () => {
    const hr: Viewer = { ...employee, role: 'hr', employeeId: '1001' };
    expect(canEdit(hr, row)).toBe(true);
    expect(displayedSalary(hr, row)).toContain('100');
  });
});
it('checks password confirmation after changing either field', () => {
  const group = new FormGroup(
    { password: new FormControl('abc'), repeatPassword: new FormControl('xyz') },
    { validators: matchingPasswords },
  );
  expect(group.hasError('mismatch')).toBe(true);
  group.controls.password.setValue('xyz');
  expect(group.valid).toBe(true);
});
