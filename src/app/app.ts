import { Component, inject } from '@angular/core';
import { MatToolbar } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from './auth.service';
import { ViewerSession } from './viewer-session';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, MatToolbar, MatButtonModule],
  templateUrl: './app.html',
})
export class App {
  readonly viewer = inject(ViewerSession);
  readonly auth = inject(AuthService);
  readonly title = 'HR-портал';
}
