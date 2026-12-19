export type Role = 'employee' | 'hr';

export interface Employee {
  employeeId: string;
  fullName: string;
  position: string;
  salary: number;
}
