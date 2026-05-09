import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  ApiService,
  UserResponse,
  AdminCreateUserRequest,
  FeedbackItem
} from '../core/api.service';
import { TokenService } from '../auth/token.service';
import { HttpErrorResponse } from '@angular/common/http';
import { NavbarComponent } from '../shared/navbar/navbar.component';

interface EditUsernameState {
  userId: number;
  value: string;
  error: string;
  loading: boolean;
}

interface EditPasswordState {
  userId: number;
  value: string;
  error: string;
  loading: boolean;
}

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.css']
})
export class AdminComponent implements OnInit {
  activeView: 'users' | 'feedback' = 'users';

  users: UserResponse[] = [];
  total = 0;
  loadError = '';
  loading = false;

  feedbackItems: FeedbackItem[] = [];
  feedbackTotal = 0;
  feedbackLoading = false;
  feedbackError = '';
  deletingFeedbackId: number | null = null;

  // Create user form
  createUsername = '';
  createPassword = '';
  createRole = 'user';
  createError = '';
  createSuccess = '';
  createLoading = false;

  // Inline edit states
  editUsername: EditUsernameState | null = null;
  editPassword: EditPasswordState | null = null;

  constructor(
    private api: ApiService,
    private tokenService: TokenService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  setView(view: 'users' | 'feedback'): void {
    this.activeView = view;
    if (view === 'feedback' && this.feedbackItems.length === 0 && !this.feedbackLoading) {
      this.loadFeedback();
    }
  }

  loadUsers(): void {
    this.loading = true;
    this.loadError = '';
    this.api.adminGetUsers().subscribe({
      next: res => {
        this.users = res.items;
        this.total = res.total;
        this.loading = false;
      },
      error: () => {
        this.loadError = 'Failed to load users.';
        this.loading = false;
      }
    });
  }

  loadFeedback(): void {
    this.feedbackLoading = true;
    this.feedbackError = '';

    this.api.adminGetFeedback().subscribe({
      next: res => {
        this.feedbackItems = res.items;
        this.feedbackTotal = res.total;
        this.feedbackLoading = false;
      },
      error: () => {
        this.feedbackError = 'Failed to load feedback.';
        this.feedbackLoading = false;
      }
    });
  }

  deleteFeedback(item: FeedbackItem): void {
    if (!confirm(`Delete feedback #${item.id}?`)) return;
    this.deletingFeedbackId = item.id;
    this.api.adminDeleteFeedback(item.id).subscribe({
      next: () => {
        this.deletingFeedbackId = null;
        this.loadFeedback();
      },
      error: () => {
        this.deletingFeedbackId = null;
        alert('Failed to delete feedback.');
      }
    });
  }

  // ── Create User ────────────────────────────────────────────────────────────

  createUser(): void {
    if (!this.createUsername || !this.createPassword) return;
    this.createLoading = true;
    this.createError = '';
    this.createSuccess = '';

    const body: AdminCreateUserRequest = {
      username: this.createUsername,
      password: this.createPassword,
      role: this.createRole
    };

    this.api.adminCreateUser(body).subscribe({
      next: () => {
        this.createSuccess = `User "${this.createUsername}" created.`;
        this.createUsername = '';
        this.createPassword = '';
        this.createRole = 'user';
        this.createLoading = false;
        this.loadUsers();
      },
      error: (err: HttpErrorResponse) => {
        this.createLoading = false;
        if (err.status === 409) {
          this.createError = 'Username already exists.';
        } else {
          this.createError = 'Failed to create user.';
        }
      }
    });
  }

  // ── Delete User ────────────────────────────────────────────────────────────

  deleteUser(user: UserResponse): void {
    if (!confirm(`Delete user "${user.username}"?`)) return;
    this.api.adminDeleteUser(user.id).subscribe({
      next: () => this.loadUsers(),
      error: () => alert('Failed to delete user.')
    });
  }

  // ── Edit Username ──────────────────────────────────────────────────────────

  startEditUsername(user: UserResponse): void {
    this.editUsername = { userId: user.id, value: user.username, error: '', loading: false };
    this.editPassword = null;
  }

  cancelEditUsername(): void {
    this.editUsername = null;
  }

  saveUsername(): void {
    if (!this.editUsername) return;
    const state = this.editUsername;
    if (!state.value.trim()) return;
    state.loading = true;
    state.error = '';

    this.api.adminUpdateUsername(state.userId, { new_username: state.value.trim() }).subscribe({
      next: () => {
        this.editUsername = null;
        this.loadUsers();
      },
      error: (err: HttpErrorResponse) => {
        state.loading = false;
        if (err.status === 409) {
          state.error = 'Username already taken.';
        } else {
          state.error = 'Failed to update username.';
        }
      }
    });
  }

  // ── Edit Password ──────────────────────────────────────────────────────────

  startEditPassword(user: UserResponse): void {
    this.editPassword = { userId: user.id, value: '', error: '', loading: false };
    this.editUsername = null;
  }

  cancelEditPassword(): void {
    this.editPassword = null;
  }

  savePassword(): void {
    if (!this.editPassword) return;
    const state = this.editPassword;
    if (!state.value.trim()) return;
    state.loading = true;
    state.error = '';

    this.api.adminUpdatePassword(state.userId, { new_password: state.value.trim() }).subscribe({
      next: () => {
        this.editPassword = null;
      },
      error: () => {
        state.loading = false;
        state.error = 'Failed to update password.';
      }
    });
  }

  // ── Navigation ─────────────────────────────────────────────────────────────

  goToNotes(): void {
    this.router.navigate(['/notes']);
  }

  logout(): void {
    this.api.logout().subscribe({
      complete: () => {
        this.tokenService.clearTokens();
        this.router.navigate(['/login']);
      },
      error: () => {
        this.tokenService.clearTokens();
        this.router.navigate(['/login']);
      }
    });
  }
}
