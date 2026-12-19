import { Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EmployeesApi } from './employees-api';

@Component({
  selector: 'app-employee-details-page',
  imports: [RouterLink],
  templateUrl: './employee-details-page.html',
})
export class EmployeeDetailsPage {
  readonly employeeId = input.required<string>();
  private readonly api = inject(EmployeesApi);
  readonly employee = rxResource({
    params: () => this.employeeId(),
    stream: ({ params }) => this.api.getEmployee(params),
  });
}
