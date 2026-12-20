import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

import { AuthService } from './auth.service';
import { ViewerSession } from './viewer-session';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  templateUrl: './app.html',
})
export class App {
  readonly viewer = inject(ViewerSession);
  readonly auth = inject(AuthService);
  readonly title = 'HR-портал';
}
