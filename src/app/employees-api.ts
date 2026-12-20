import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { environment } from '../environments/environment';
import type { Employee } from './models';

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

  getEmployees(): Observable<Employee[]> {
    return this.http.get<Employee[]>(this.url);
  }
}
