import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { map } from 'rxjs';
import { Account, Employee, EmployeeInput, EmployeePage, EmployeePatch, Viewer } from '../models';

export interface Query {
  search: string;
  status: string;
  sort: string;
  page: number;
  size: number;
}
@Injectable({ providedIn: 'root' })
export class Directory {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl + '/employees';
  list(query: Query) {
    const term = query.search.trim();
    const where = {
      ...(query.status ? { status: { eq: query.status } } : {}),
      ...(term
        ? {
            or: ['fullName', 'position', 'employeeId', 'phone'].map((key) => ({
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
  find(employeeId: string) {
    return this.http.get<Employee[]>(this.url, {
      params: { _where: JSON.stringify({ employeeId: { eq: employeeId } }) },
    });
  }
  create(data: EmployeeInput) {
    return this.http.post<Employee>(this.url, data);
  }
  update(id: string, data: EmployeePatch) {
    return this.http.patch<Employee>(this.url + '/' + id, data);
  }
  remove(id: string) {
    return this.http.delete<Employee>(this.url + '/' + id);
  }
  users() {
    return this.http.get<Account[]>(environment.apiUrl + '/users').pipe(
      map((accounts) =>
        accounts.map(({ id, employeeId, username, role }): Viewer => ({
          id,
          employeeId,
          username,
          role,
        })),
      ),
    );
  }
}
