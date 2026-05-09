import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

// ── Auth ──────────────────────────────────────────────────────────────────────

export interface LoginRequest {
  username: string;
  password: string;
}

export interface SignupRequest {
  username: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface RefreshRequest {
  refresh_token: string;
}

export interface LogoutResponse {
  message: string;
}

// ── Users ─────────────────────────────────────────────────────────────────────

export interface UserResponse {
  id: number;
  username: string;
  role: string;
}

export interface UpdateUsernameRequest {
  new_username: string | null;
}

export interface UpdatePasswordRequest {
  current_password: string;
  new_password: string;
}

export interface CreateFeedbackRequest {
  text: string;
}

export interface FeedbackItem {
  id: number;
  text: string;
  created_at: string;
  updated_at: string;
  user_id: number;
}

// ── Notes ─────────────────────────────────────────────────────────────────────

export interface NoteItem {
  id: number;
  content: string;
  created_at: string;
  updated_at: string;
  user_id: number;
  score?: number;
}

export interface NotesQueryParams {
  search?: string | null;
  search_type?: 'like' | 'semantic';
  top_k?: number;
  sort_by?: 'id' | 'content' | 'created_at' | 'updated_at';
  order_by?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface NotesListResponse {
  total: number;
  search_type: 'semantic' | 'like' | null;
  page: number;
  limit: number;
  pages: number;
  items: NoteItem[];
}

export interface CreateNoteRequest {
  content: string;
}

export interface NoteConflictResponse {
  message: string;
  similar_notes: NoteItem[];
}

// ── Admin ─────────────────────────────────────────────────────────────────────

export interface AdminCreateUserRequest {
  username: string;
  password: string;
  role: string;
}

export interface AdminUsersListResponse {
  total: number;
  items: UserResponse[];
}

export interface AdminUpdateUsernameRequest {
  new_username: string | null;
}

export interface AdminUpdatePasswordRequest {
  new_password: string;
}

export interface AdminFeedbackListResponse {
  total: number;
  items: FeedbackItem[];
}

// ── Health / System ───────────────────────────────────────────────────────────

export interface HealthResponse {
  status: string;
}

export interface VersionResponse {
  version: string;
}

// ── Service ───────────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly base = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  // Health
  getHealth(): Observable<HealthResponse> {
    return this.http.get<HealthResponse>(`${this.base}/health`);
  }

  // Version
  getVersion(): Observable<VersionResponse> {
    return this.http.get<VersionResponse>(`${this.base}/version`);
  }

  // Auth
  signup(body: SignupRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>(`${this.base}/auth/signup`, body);
  }

  login(body: LoginRequest): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(`${this.base}/auth/login`, body);
  }

  refresh(body: RefreshRequest): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(`${this.base}/auth/refresh`, body);
  }

  logout(): Observable<LogoutResponse> {
    return this.http.post<LogoutResponse>(`${this.base}/auth/logout`, {});
  }

  // Users
  getMe(): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.base}/users/me`);
  }

  updateMe(body: UpdateUsernameRequest): Observable<UserResponse> {
    return this.http.patch<UserResponse>(`${this.base}/users/me`, body);
  }

  updateMyPassword(body: UpdatePasswordRequest): Observable<UserResponse> {
    return this.http.patch<UserResponse>(`${this.base}/users/me/password`, body);
  }

  createFeedback(body: CreateFeedbackRequest): Observable<FeedbackItem> {
    return this.http.post<FeedbackItem>(`${this.base}/users/feedback`, body);
  }

  // Notes
  getNotes(params: NotesQueryParams = {}): Observable<NotesListResponse> {
    let httpParams = new HttpParams();
    if (params.search != null) httpParams = httpParams.set('search', params.search);
    if (params.search_type != null) httpParams = httpParams.set('search_type', params.search_type);
    if (params.top_k != null) httpParams = httpParams.set('top_k', params.top_k.toString());
    if (params.sort_by != null) httpParams = httpParams.set('sort_by', params.sort_by);
    if (params.order_by != null) httpParams = httpParams.set('order_by', params.order_by);
    if (params.page != null) httpParams = httpParams.set('page', params.page.toString());
    if (params.limit != null) httpParams = httpParams.set('limit', params.limit.toString());
    return this.http.get<NotesListResponse>(`${this.base}/notes`, { params: httpParams });
  }

  createNote(body: CreateNoteRequest): Observable<NoteItem> {
    return this.http.post<NoteItem>(`${this.base}/notes`, body);
  }

  getNote(noteId: number): Observable<NoteItem> {
    return this.http.get<NoteItem>(`${this.base}/notes/${noteId}`);
  }

  deleteNote(noteId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/notes/${noteId}`);
  }

  // Admin – Users
  adminCreateUser(body: AdminCreateUserRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>(`${this.base}/admin/users`, body);
  }

  adminGetUsers(): Observable<AdminUsersListResponse> {
    return this.http.get<AdminUsersListResponse>(`${this.base}/admin/users`);
  }

  adminGetUser(userId: number): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.base}/admin/users/${userId}`);
  }

  adminDeleteUser(userId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/admin/users/${userId}`);
  }

  adminUpdateUsername(userId: number, body: AdminUpdateUsernameRequest): Observable<UserResponse> {
    return this.http.patch<UserResponse>(`${this.base}/admin/users/${userId}`, body);
  }

  adminUpdatePassword(userId: number, body: AdminUpdatePasswordRequest): Observable<UserResponse> {
    return this.http.patch<UserResponse>(`${this.base}/admin/users/${userId}/password`, body);
  }

  // Admin – Feedback
  adminGetFeedback(): Observable<AdminFeedbackListResponse> {
    return this.http.get<AdminFeedbackListResponse>(`${this.base}/admin/feedback`);
  }

  adminDeleteFeedback(feedbackId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/admin/feedback/${feedbackId}`);
  }
}
