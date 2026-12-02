import { Component, OnInit } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  ApiService,
  NoteItem,
  NotesQueryParams,
  NoteConflictResponse
} from '../core/api.service';
import { CurrentUserService } from '../core/current-user.service';
import { HttpErrorResponse } from '@angular/common/http';
import { NavbarComponent } from '../shared/navbar/navbar.component';
import { DialogComponent } from '../shared/dialog/dialog.component';
import { ConfirmDialogComponent } from '../shared/dialog/confirm-dialog.component';

type SortKey = 'newest' | 'oldest' | 'updated' | 'content-asc' | 'content-desc';

interface SortOption {
  key: SortKey;
  label: string;
  sortBy: NonNullable<NotesQueryParams['sort_by']>;
  orderBy: NonNullable<NotesQueryParams['order_by']>;
}

/** The "Sort by" choices. The first one matches the backend default (id desc). */
export const SORT_OPTIONS: SortOption[] = [
  { key: 'newest', label: 'Newest first', sortBy: 'id', orderBy: 'desc' },
  { key: 'oldest', label: 'Oldest first', sortBy: 'id', orderBy: 'asc' },
  { key: 'updated', label: 'Recently updated', sortBy: 'updated_at', orderBy: 'desc' },
  { key: 'content-asc', label: 'Content A–Z', sortBy: 'content', orderBy: 'asc' },
  { key: 'content-desc', label: 'Content Z–A', sortBy: 'content', orderBy: 'desc' }
];

@Component({
  selector: 'app-notes',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    FormsModule,
    RouterLink,
    NavbarComponent,
    DialogComponent,
    ConfirmDialogComponent
  ],
  templateUrl: './notes.component.html',
  styleUrls: ['./notes.component.css']
})
export class NotesComponent implements OnInit {
  notes: NoteItem[] = [];
  isAdmin = false;
  total = 0;
  page = 1;
  pages = 1;
  limit = 10;

  search = '';
  /** The search text of the last request, so the count line does not change while typing. */
  appliedSearch = '';
  searchType: 'like' | 'semantic' = 'like';
  sort: SortKey = 'newest';
  readonly sortOptions = SORT_OPTIONS;
  topK = 5;

  newNoteContent = '';
  createError = '';
  createLoading = false;

  showModal = false;

  // 409 duplicate handling
  similarNotes: NoteItem[] = [];
  conflictMessage = '';
  pendingContent = '';
  showConflict = false;

  loadError = '';
  loading = false;

  // Delete confirmation (admins)
  pendingDelete: NoteItem | null = null;
  deleteBusy = false;
  deleteError = '';

  get pageNumbers(): (number | '...')[] {
    const total = this.pages;
    const current = this.page;
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages: (number | '...')[] = [];
    const delta = 2;
    const left = current - delta;
    const right = current + delta;

    pages.push(1);
    if (left > 2) pages.push('...');
    for (let i = Math.max(2, left); i <= Math.min(total - 1, right); i++) {
      pages.push(i);
    }
    if (right < total - 1) pages.push('...');
    pages.push(total);
    return pages;
  }

  constructor(
    private api: ApiService,
    private currentUser: CurrentUserService
  ) {}

  ngOnInit(): void {
    this.currentUser.load().subscribe({
      next: user => (this.isAdmin = user.role === 'admin'),
      error: () => (this.isAdmin = false)
    });
    this.loadNotes();
  }

  setSearchType(type: 'like' | 'semantic'): void {
    this.searchType = type;
  }

  loadNotes(): void {
    this.loading = true;
    this.loadError = '';

    const params: NotesQueryParams = {
      search_type: this.searchType,
      page: this.page,
      limit: this.limit
    };

    const sort = SORT_OPTIONS.find(option => option.key === this.sort) ?? SORT_OPTIONS[0];
    params.sort_by = sort.sortBy;
    params.order_by = sort.orderBy;

    if (this.searchType === 'semantic') {
      params.top_k = this.topK;
    }

    this.appliedSearch = this.search.trim();
    if (this.appliedSearch) {
      params.search = this.appliedSearch;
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
    this.page = 1;
    this.loadNotes();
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

  goToPageNum(p: number): void {
    if (p !== this.page) {
      this.page = p;
      this.loadNotes();
    }
  }

  onLimitChange(): void {
    this.page = 1;
    this.loadNotes();
  }

  openModal(): void {
    this.showModal = true;
    this.newNoteContent = '';
    this.createError = '';
    this.showConflict = false;
    this.similarNotes = [];
    this.conflictMessage = '';
    this.pendingContent = '';
  }

  closeModal(): void {
    this.showModal = false;
    this.newNoteContent = '';
    this.createError = '';
    this.showConflict = false;
    this.similarNotes = [];
    this.conflictMessage = '';
    this.pendingContent = '';
  }

  createNote(forceCreate = false): void {
    const content = forceCreate ? this.pendingContent : this.newNoteContent.trim();
    if (!content) return;

    this.createLoading = true;
    this.createError = '';

    this.api.createNote({ content }).subscribe({
      next: () => {
        this.closeModal();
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
    this.newNoteContent = '';
  }

  confirmCreate(): void {
    this.showConflict = false;
    this.createNote(true);
  }

  askDelete(note: NoteItem): void {
    this.pendingDelete = note;
    this.deleteError = '';
  }

  cancelDelete(): void {
    if (this.deleteBusy) return;
    this.pendingDelete = null;
    this.deleteError = '';
  }

  confirmDelete(): void {
    if (!this.pendingDelete || this.deleteBusy) return;
    this.deleteBusy = true;
    this.deleteError = '';
    this.api.deleteNote(this.pendingDelete.id).subscribe({
      next: () => {
        this.deleteBusy = false;
        this.pendingDelete = null;
        this.loadNotes();
      },
      error: () => {
        this.deleteBusy = false;
        this.deleteError = 'Failed to delete note.';
      }
    });
  }
}
