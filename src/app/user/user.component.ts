import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiService, UserResponse } from '../core/api.service';
import { CurrentUserService } from '../core/current-user.service';
import { NavbarComponent } from '../shared/navbar/navbar.component';
import { DialogComponent } from '../shared/dialog/dialog.component';

@Component({
  selector: 'app-user',
  standalone: true,
  imports: [FormsModule, NavbarComponent, DialogComponent],
  templateUrl: './user.component.html',
  styleUrls: ['./user.component.css']
})
export class UserComponent implements OnInit {
  user: UserResponse | null = null;
  loadError = '';
  loading = false;

  usernameValue = '';
  usernameLoading = false;
  usernameError = '';
  usernameSuccess = '';
  usernameModalOpen = false;

  currentPassword = '';
  newPassword = '';
  passwordLoading = false;
  passwordError = '';
  passwordSuccess = '';
  passwordModalOpen = false;

  feedbackText = '';
  feedbackLoading = false;
  feedbackError = '';
  feedbackSuccess = '';

  constructor(
    private api: ApiService,
    private currentUser: CurrentUserService
  ) {}

  ngOnInit(): void {
    this.loadUser();
  }

  loadUser(): void {
    this.loading = true;
    this.loadError = '';

    this.currentUser.load().subscribe({
      next: user => {
        this.user = user;
        this.usernameValue = user.username;
        this.loading = false;
      },
      error: () => {
        this.loadError = 'Failed to load user.';
        this.loading = false;
      }
    });
  }

  openUsernameModal(): void {
    this.usernameValue = this.user?.username ?? '';
    this.usernameError = '';
    this.usernameSuccess = '';
    this.usernameModalOpen = true;
  }

  cancelUsernameChange(): void {
    if (this.usernameLoading) return;
    this.usernameValue = this.user?.username ?? '';
    this.usernameError = '';
    this.usernameModalOpen = false;
  }

  saveUsername(): void {
    const newUsername = this.usernameValue.trim();
    if (!newUsername || this.usernameLoading) return;

    this.usernameLoading = true;
    this.usernameError = '';
    this.usernameSuccess = '';

    this.api.updateMe({ new_username: newUsername }).subscribe({
      next: user => {
        this.currentUser.set(user);
        this.user = user;
        this.usernameValue = user.username;
        this.usernameSuccess = 'Username updated.';
        this.usernameLoading = false;
        this.usernameModalOpen = false;
      },
      error: (err: HttpErrorResponse) => {
        this.usernameLoading = false;
        this.usernameError = err.status === 409
          ? 'Username already taken.'
          : 'Failed to update username.';
      }
    });
  }

  openPasswordModal(): void {
    this.currentPassword = '';
    this.newPassword = '';
    this.passwordError = '';
    this.passwordSuccess = '';
    this.passwordModalOpen = true;
  }

  cancelPasswordChange(): void {
    if (this.passwordLoading) return;
    this.currentPassword = '';
    this.newPassword = '';
    this.passwordError = '';
    this.passwordModalOpen = false;
  }

  changePassword(): void {
    if (!this.currentPassword || !this.newPassword || this.passwordLoading) return;

    this.passwordLoading = true;
    this.passwordError = '';

    this.api.updateMyPassword({
      current_password: this.currentPassword,
      new_password: this.newPassword
    }).subscribe({
      next: () => {
        // The backend keeps this session and signs out every other one.
        this.currentPassword = '';
        this.newPassword = '';
        this.passwordLoading = false;
        this.passwordModalOpen = false;
        this.passwordSuccess = 'Password changed. You were signed out on your other devices.';
      },
      error: (err: HttpErrorResponse) => {
        this.passwordLoading = false;
        this.passwordError = err.status === 401
          ? 'Current password is incorrect.'
          : 'Failed to change password.';
      }
    });
  }

  submitFeedback(): void {
    const text = this.feedbackText.trim();
    if (!text || this.feedbackLoading) return;

    this.feedbackLoading = true;
    this.feedbackError = '';
    this.feedbackSuccess = '';

    this.api.createFeedback({ text }).subscribe({
      next: () => {
        this.feedbackText = '';
        this.feedbackSuccess = 'Feedback submitted.';
        this.feedbackLoading = false;
      },
      error: (err: HttpErrorResponse) => {
        this.feedbackLoading = false;
        if (err.status === 401) {
          this.feedbackError = 'Please sign in again to submit feedback.';
        } else if (err.status === 422) {
          this.feedbackError = 'Feedback text is invalid.';
        } else {
          this.feedbackError = 'Failed to submit feedback.';
        }
      }
    });
  }
}
