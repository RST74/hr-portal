import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { environment } from '../environments/environment';
import type { Employee } from './models';

export interface EmployeeQuery {
  search: string;
  status: string;
  sort: string;
  page: number;
  size: number;
}

export interface EmployeePage {
  data: Employee[];
  items: number;
  pages: number;
}

@Injectable({ providedIn: 'root' })
export class EmployeesApi {
  private readonly http = inject(HttpClient);

  private readonly url = environment.apiUrl + '/employees';

  getEmployee(employeeId: string): Observable<Employee | null> {
    const params = { _where: JSON.stringify({ employeeId: { eq: employeeId } }) };
    return this.http.get<Employee[]>(this.url, { params }).pipe(map((rows) => rows[0] ?? null));
  }

  createEmployee(data: Omit<Employee, 'id'>) {
    return this.http.post<Employee>(this.url, data);
  }

  updateEmployee(id: string, changes: Partial<Omit<Employee, 'id'>>) {
    return this.http.patch<Employee>(this.url + '/' + encodeURIComponent(id), changes);
  }

  deleteEmployee(id: string) {
    return this.http.delete<Employee>(this.url + '/' + encodeURIComponent(id));
  }

  getEmployees(query: EmployeeQuery) {
    const term = query.search.trim();
    const where = {
      ...(query.status ? { status: { eq: query.status } } : {}),
      ...(term
        ? {
            or: ['fullName', 'position', 'phone', 'employeeId'].map((key) => ({
              [key]: { contains: term },
            })),
          }
        : {}),
    };
    return this.http.get<EmployeePage>(this.url, {
      params: {
        _where: JSON.stringify(where),
        _sort: query.sort,
        _page: query.page,
        _per_page: query.size,
      },
    });
  }
}
