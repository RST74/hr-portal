export type Role = 'employee' | 'hr';
export interface Credentials {
  username: string;
  password: string;
}
export interface Registration extends Credentials {
  role: Role;
  employeeId: string;
}
export interface Account extends Registration {
  id: string;
}
export type Viewer = Omit<Account, 'password'>;
export interface Session {
  token: string;
  user: Viewer;
}
export const statuses = { active: 'Работает', vacation: 'В отпуске', fired: 'Уволен' };
export type Status = keyof typeof statuses;
export interface EmployeeInput {
  employeeId: string;
  fullName: string;
  phone: string;
  position: string;
  status: Status;
  salary: number;
}
export interface Employee extends EmployeeInput {
  id: string;
}
export interface EmployeePage {
  items: number;
  pages: number;
  data: Employee[];
}
export type EmployeePatch = EmployeeInput | Pick<EmployeeInput, 'phone'>;
export function canEdit(user: Viewer, row: Employee) {
  return user.role === 'hr' || user.employeeId === row.employeeId;
}
export function displayedSalary(user: Viewer, row: Employee) {
  return canEdit(user, row) ? row.salary.toLocaleString('ru-RU') + ' ₽' : '***';
}
