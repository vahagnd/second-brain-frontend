import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { TokenService } from '../token.service';
import { ThemeToggleComponent } from '../../shared/theme-toggle/theme-toggle.component';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, ThemeToggleComponent],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  readonly appVersion = environment.appVersion;
  mode: 'login' | 'signup' = 'login';
  username = '';
  password = '';
  error = '';
  success = '';
  loading = false;

  constructor(
    private api: ApiService,
    private tokenService: TokenService,
    private router: Router
  ) {
    if (this.tokenService.isAuthenticated()) {
      this.router.navigate(['/notes']);
    }
  }

  onSubmit(): void {
    if (!this.username || !this.password) return;
    this.loading = true;
    this.error = '';
    this.success = '';

    if (this.mode === 'signup') {
      this.signup();
      return;
    }

    this.login();
  }

  setMode(mode: 'login' | 'signup'): void {
    this.mode = mode;
    this.error = '';
    this.success = '';
  }

  private signup(): void {
    this.api.signup({ username: this.username, password: this.password }).subscribe({
      next: () => {
        this.success = 'Account created. Signing in…';
        this.login();
      },
      error: (err: HttpErrorResponse) => {
        this.error = err.status === 409 ? 'Username already exists.' : 'Failed to create account.';
        this.loading = false;
      }
    });
  }

  private login(): void {
    this.api.login({ username: this.username, password: this.password }).subscribe({
      next: tokens => {
        this.tokenService.setToken(tokens.access_token);
        this.router.navigate(['/notes']);
      },
      error: () => {
        this.error = 'Invalid username or password.';
        this.loading = false;
      }
    });
  }
}
