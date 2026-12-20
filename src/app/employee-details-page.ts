import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { statusLabels } from './models';
import { EmployeesApi } from './employees-api';
import { ViewerSession } from './viewer-session';

@Component({
  selector: 'app-employee-details-page',
  imports: [RouterLink, MatProgressSpinner],
  templateUrl: './employee-details-page.html',
})
export class EmployeeDetailsPage {
  readonly statusLabels = statusLabels;
  readonly viewer = inject(ViewerSession);
  readonly employeeId = input.required<string>();
  private readonly api = inject(EmployeesApi);
  readonly employee = rxResource({
    params: () => this.employeeId(),
    stream: ({ params }) => this.api.getEmployee(params),
  });
}
