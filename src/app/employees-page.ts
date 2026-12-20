import { Component, computed, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator, MatPaginatorIntl, type PageEvent } from '@angular/material/paginator';
import { MatSort, MatSortHeader, type Sort } from '@angular/material/sort';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { EmployeeEditor } from './employee-editor';
import { EmployeesApi, type EmployeeQuery } from './employees-api';
import { type Employee, statusLabels } from './models';
import { ViewerSession } from './viewer-session';

const labels = new MatPaginatorIntl();
labels.itemsPerPageLabel = 'Строк на странице';
labels.nextPageLabel = 'Следующая страница';
labels.previousPageLabel = 'Предыдущая страница';
labels.getRangeLabel = (index, size, total) =>
  total ? index * size + 1 + '–' + Math.min((index + 1) * size, total) + ' из ' + total : '0 из 0';

@Component({
  selector: 'app-employees-page',
  imports: [RouterLink, MatSort, MatSortHeader, MatPaginator],
  providers: [{ provide: MatPaginatorIntl, useValue: labels }],
  templateUrl: './employees-page.html',
})
export class EmployeesPage {
  private readonly dialog = inject(MatDialog);
  private readonly api = inject(EmployeesApi);
  readonly viewer = inject(ViewerSession);
  readonly isHr = computed(() => this.viewer.user()?.role === 'hr');
  readonly statusLabels = statusLabels;
  readonly statuses = Object.entries(statusLabels);
  readonly search = new Subject<string>();
  readonly deleting = signal(false);
  readonly deleteError = signal('');
  readonly query = signal<EmployeeQuery>({
    search: '',
    status: '',
    sort: 'employeeId',
    page: 1,
    size: 10,
  });
  readonly employees = rxResource({
    params: this.query,
    stream: ({ params }) => this.api.getEmployees(params),
  });

  constructor() {
    this.search
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((search) => this.change({ search }));
  }

  change(patch: Partial<EmployeeQuery>) {
    this.query.update((query) => ({ ...query, page: 1, ...patch }));
  }

  sort(event: Sort) {
    if (event.active === 'salary' && !this.isHr()) return;
    this.change({ sort: (event.direction === 'desc' ? '-' : '') + event.active });
  }

  paginate(event: PageEvent) {
    this.change({ page: event.pageIndex + 1, size: event.pageSize });
  }

  remove(person: Employee) {
    if (
      !this.isHr() ||
      this.deleting() ||
      !confirm('Удалить сотрудника «' + person.fullName + '»?')
    )
      return;
    const query = this.query();
    const lastRow = this.employees.value()?.data.length === 1;
    this.deleteError.set('');
    this.deleting.set(true);
    this.api
      .deleteEmployee(person.id)
      .pipe(finalize(() => this.deleting.set(false)))
      .subscribe({
        next: () => {
          if (this.query() === query && lastRow && query.page > 1)
            this.change({ page: query.page - 1 });
          else this.employees.reload();
        },
        error: () => this.deleteError.set('Не удалось удалить сотрудника. Попробуйте ещё раз.'),
      });
  }

  edit(person: Employee | null) {
    if (!this.viewer.canEdit(person)) return;
    this.dialog
      .open(EmployeeEditor, { data: person, width: '460px' })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) this.employees.reload();
      });
  }
}
