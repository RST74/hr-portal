import { HttpClient } from '@angular/common/http';
import { environment } from '../environments/environment';
import type { Viewer } from './viewer-session';

export interface Account extends Viewer {
  username: string;
  password: string;
}

export const loginUrl = '/auth/login';
export const usersUrl = environment.apiUrl + '/users';

export function findAccounts(http: HttpClient, username: string) {
  const params = { _where: JSON.stringify({ username: { eq: username } }) };
  return http.get<Account[]>(usersUrl, { params });
}
