export type Role = 'employee' | 'hr';

export const statusLabels = { active: 'Работает', vacation: 'В отпуске', dismissed: 'Уволен' };

export interface Employee {
  id: string;
  phone: string;
  status: keyof typeof statusLabels;
  employeeId: string;
  fullName: string;
  position: string;
  salary: number;
}
