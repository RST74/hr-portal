import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { passwordInterceptor } from './password.interceptor';
import { mockLoginInterceptor } from './mock-login.interceptor';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withInterceptors([passwordInterceptor, mockLoginInterceptor])),
    provideRouter(routes, withComponentInputBinding()),
  ],
};
