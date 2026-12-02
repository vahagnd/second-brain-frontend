import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  ApiService,
  UserResponse,
  AdminCreateUserRequest,
  FeedbackItem
} from '../core/api.service';
import { HttpErrorResponse } from '@angular/common/http';
import { NavbarComponent } from '../shared/navbar/navbar.component';
import { DialogComponent } from '../shared/dialog/dialog.component';
import { ConfirmDialogComponent } from '../shared/dialog/confirm-dialog.component';

interface EditUsernameState {
  userId: number;
  value: string;
  error: string;
  loading: boolean;
}

interface EditPasswordState {
  userId: number;
  username: string;
  value: string;
  error: string;
  loading: boolean;
}

/** What the delete confirmation dialog is about to delete. */
type PendingDelete =
  | { kind: 'user'; user: UserResponse }
  | { kind: 'feedback'; item: FeedbackItem };

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [DatePipe, FormsModule, NavbarComponent, DialogComponent, ConfirmDialogComponent],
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

  // Delete confirmation (users and feedback)
  pendingDelete: PendingDelete | null = null;
  deleteBusy = false;
  deleteError = '';

  constructor(private api: ApiService) {}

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

  // ── Delete (user or feedback) ──────────────────────────────────────────

  askDeleteUser(user: UserResponse): void {
    this.pendingDelete = { kind: 'user', user };
    this.deleteError = '';
  }

  askDeleteFeedback(item: FeedbackItem): void {
    this.pendingDelete = { kind: 'feedback', item };
    this.deleteError = '';
  }

  /** The username or feedback id shown in the delete dialog. */
  get pendingDeleteLabel(): string {
    const pending = this.pendingDelete;
    if (!pending) return '';
    return pending.kind === 'user' ? pending.user.username : String(pending.item.id);
  }

  cancelDelete(): void {
    if (this.deleteBusy) return;
    this.pendingDelete = null;
    this.deleteError = '';
  }

  confirmDelete(): void {
    const pending = this.pendingDelete;
    if (!pending || this.deleteBusy) return;
    this.deleteBusy = true;
    this.deleteError = '';

    const request =
      pending.kind === 'user'
        ? this.api.adminDeleteUser(pending.user.id)
        : this.api.adminDeleteFeedback(pending.item.id);

    request.subscribe({
      next: () => {
        this.deleteBusy = false;
        this.pendingDelete = null;
        if (pending.kind === 'user') {
          this.loadUsers();
        } else {
          this.loadFeedback();
        }
      },
      error: () => {
        this.deleteBusy = false;
        this.deleteError =
          pending.kind === 'user' ? 'Failed to delete user.' : 'Failed to delete feedback.';
      }
    });
  }

  // ── Edit Username ──────────────────────────────────────────────────────────

  startEditUsername(user: UserResponse): void {
    this.editUsername = { userId: user.id, value: user.username, error: '', loading: false };
    this.editPassword = null;
  }

  cancelEditUsername(): void {
    if (this.editUsername?.loading) return;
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
    this.editPassword = { userId: user.id, username: user.username, value: '', error: '', loading: false };
    this.editUsername = null;
  }

  cancelEditPassword(): void {
    if (this.editPassword?.loading) return;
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
}
