import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  ApiService,
  NoteItem,
  NotesQueryParams,
  NoteConflictResponse
} from '../core/api.service';
import { TokenService } from '../auth/token.service';
import { HttpErrorResponse } from '@angular/common/http';
import { NavbarComponent } from '../shared/navbar/navbar.component';

@Component({
  selector: 'app-notes',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  templateUrl: './notes.component.html',
  styleUrls: ['./notes.component.css']
})
export class NotesComponent implements OnInit {
  notes: NoteItem[] = [];
  total = 0;
  page = 1;
  pages = 1;
  limit = 10;

  search = '';
  searchType: 'like' | 'semantic' = 'semantic';
  sortBy: 'id' | 'content' | 'created_at' | 'updated_at' = 'id';
  orderBy: 'asc' | 'desc' = 'desc';
  topK = 5;

  newNoteContent = '';
  createError = '';
  createLoading = false;

  // 409 duplicate handling
  similarNotes: NoteItem[] = [];
  conflictMessage = '';
  pendingContent = '';
  showConflict = false;

  loadError = '';
  loading = false;

  constructor(
    private api: ApiService,
    private tokenService: TokenService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadNotes();
  }

  get isSemanticSearch(): boolean {
    return this.searchType === 'semantic';
  }

  loadNotes(): void {
    this.loading = true;
    this.loadError = '';

    const params: NotesQueryParams = {
      search_type: this.searchType,
      sort_by: this.sortBy,
      order_by: this.orderBy,
      page: this.page,
      limit: this.limit
    };

    if (this.searchType === 'semantic') {
      params.top_k = this.topK;
    }

    if (this.search.trim()) {
      params.search = this.search.trim();
    }

    this.api.getNotes(params).subscribe({
      next: res => {
        this.notes = res.items;
        this.total = res.total;
        this.pages = res.pages;
        this.loading = false;
      },
      error: () => {
        this.loadError = 'Failed to load notes.';
        this.loading = false;
      }
    });
  }

  onSearch(): void {
    this.page = 1;
    this.loadNotes();
  }

  onSortChange(): void {
    // Sort changes are applied on next Search button press — no auto-reload
  }

  prevPage(): void {
    if (this.page > 1) {
      this.page--;
      this.loadNotes();
    }
  }

  nextPage(): void {
    if (this.page < this.pages) {
      this.page++;
      this.loadNotes();
    }
  }

  createNote(forceCreate = false): void {
    const content = forceCreate ? this.pendingContent : this.newNoteContent.trim();
    if (!content) return;

    this.createLoading = true;
    this.createError = '';

    this.api.createNote({ content }).subscribe({
      next: () => {
        this.newNoteContent = '';
        this.pendingContent = '';
        this.showConflict = false;
        this.similarNotes = [];
        this.conflictMessage = '';
        this.createLoading = false;
        this.page = 1;
        this.loadNotes();
      },
      error: (err: HttpErrorResponse) => {
        this.createLoading = false;
        if (err.status === 409) {
          const body = err.error as NoteConflictResponse;
          this.conflictMessage = body.message;
          this.similarNotes = body.similar_notes;
          this.pendingContent = content;
          this.showConflict = true;
        } else {
          this.createError = 'Failed to create note.';
        }
      }
    });
  }

  cancelConflict(): void {
    this.showConflict = false;
    this.similarNotes = [];
    this.conflictMessage = '';
    this.pendingContent = '';
  }

  confirmCreate(): void {
    this.showConflict = false;
    this.createNote(true);
  }

  deleteNote(id: number): void {
    if (!confirm('Delete this note?')) return;
    this.api.deleteNote(id).subscribe({
      next: () => this.loadNotes(),
      error: () => alert('Failed to delete note.')
    });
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

  get isAdmin(): boolean {
    return this.tokenService.getRole() === 'admin';
  }
}
