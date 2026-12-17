import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatSort, MatSortHeader, Sort } from '@angular/material/sort';
import { MatPaginatorIntl, MatPaginator, PageEvent } from '@angular/material/paginator';
import { Auth } from '../auth/session';
import { canEdit, displayedSalary, Employee, statuses } from '../models';
import { Directory, Query } from './api';
import { Editor } from './editor';

const pagination = new MatPaginatorIntl();
pagination.itemsPerPageLabel = 'Строк на странице';
pagination.nextPageLabel = 'Следующая страница';
pagination.previousPageLabel = 'Предыдущая страница';
pagination.getRangeLabel = (page, size, total) =>
  total ? page * size + 1 + '–' + Math.min((page + 1) * size, total) + ' из ' + total : '0 из 0';

@Component({
  providers: [{ provide: MatPaginatorIntl, useValue: pagination }],
  selector: 'app-employees',
  imports: [MatButton, MatSort, MatSortHeader, MatPaginator],
  templateUrl: './list.html',
})
export class Employees {
  readonly user = inject(Auth).user$$()!;
  readonly hr = this.user.role === 'hr';
  readonly canEdit = canEdit;
  readonly salary = displayedSalary;
  readonly labels = statuses;
  private readonly api = inject(Directory);
  private readonly dialog = inject(MatDialog);
  readonly deleting$$ = signal(false);
  readonly error$$ = signal('');
  readonly query$$ = signal<Query>({
    search: '',
    status: '',
    sort: 'employeeId',
    page: 1,
    size: 10,
  });
  readonly employees = rxResource({
    params: this.query$$,
    stream: ({ params }) => this.api.list(params),
  });
  readonly page$$ = computed(() => (this.employees.hasValue() ? this.employees.value() : null));
  change(patch: Partial<Query>) {
    this.query$$.update((q) => ({ ...q, page: 1, ...patch }));
  }
  sort(event: Sort) {
    this.change({ sort: (event.direction === 'desc' ? '-' : '') + event.active });
  }
  paginate(e: PageEvent) {
    this.change({ page: e.pageIndex + 1, size: e.pageSize });
  }
  edit(row: Employee | null) {
    if (row ? !canEdit(this.user, row) : !this.hr) return;
    this.dialog
      .open(Editor, { data: row, width: '460px' })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) this.employees.reload();
      });
  }
  remove(row: Employee) {
    if (!this.hr || this.deleting$$() || !confirm('Удалить запись «' + row.fullName + '»?')) return;
    this.deleting$$.set(true);
    this.error$$.set('');
    this.api.remove(row.id).subscribe({
      next: () => {
        this.deleting$$.set(false);
        if (this.page$$()?.data.length === 1 && this.query$$().page > 1)
          this.change({ page: this.query$$().page - 1 });
        else this.employees.reload();
      },
      error: () => {
        this.deleting$$.set(false);
        this.error$$.set('Не удалось удалить запись. Попробуйте ещё раз.');
      },
    });
  }
}
