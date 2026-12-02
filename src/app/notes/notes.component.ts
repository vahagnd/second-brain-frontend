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
import { CurrentUserService } from '../core/current-user.service';
import { HttpErrorResponse } from '@angular/common/http';
import { NavbarComponent } from '../shared/navbar/navbar.component';

type SortColumn = 'id' | 'content' | 'created_at' | 'updated_at';
type SortOrder = 'asc' | 'desc' | 'none';

@Component({
  selector: 'app-notes',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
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
  searchType: 'like' | 'semantic' = 'like';
  sortBy: SortColumn = 'id';
  orderBy: SortOrder = 'desc';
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

  readonly columns: SortColumn[] = ['content', 'id', 'created_at', 'updated_at'];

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
    private currentUser: CurrentUserService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.currentUser.load().subscribe({
      next: user => (this.isAdmin = user.role === 'admin'),
      error: () => (this.isAdmin = false)
    });
    this.loadNotes();
  }

  get isSemanticSearch(): boolean {
    return this.searchType === 'semantic';
  }

  get semanticToggle(): boolean {
    return this.searchType === 'semantic';
  }

  set semanticToggle(val: boolean) {
    this.searchType = val ? 'semantic' : 'like';
  }

  loadNotes(): void {
    this.loading = true;
    this.loadError = '';

    const params: NotesQueryParams = {
      search_type: this.searchType,
      page: this.page,
      limit: this.limit
    };

    if (this.orderBy !== 'none') {
      params.sort_by = this.sortBy;
      params.order_by = this.orderBy;
    }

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

  onColumnSort(col: SortColumn): void {
    if (this.sortBy === col) {
      if (this.orderBy === 'asc') {
        this.orderBy = 'desc';
      } else if (this.orderBy === 'desc') {
        this.orderBy = 'none';
      } else {
        this.orderBy = 'asc';
      }
    } else {
      this.sortBy = col;
      this.orderBy = 'asc';
    }
    this.page = 1;
    this.loadNotes();
  }

  getSortIcon(col: SortColumn): string {
    if (this.sortBy !== col || this.orderBy === 'none') return '⇅';
    return this.orderBy === 'asc' ? '↑' : '↓';
  }

  isSortActive(col: SortColumn): boolean {
    return this.sortBy === col && this.orderBy !== 'none';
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

  openNote(id: number): void {
    this.router.navigate(['/notes', id]);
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

  deleteNote(event: MouseEvent, id: number): void {
    event.stopPropagation();
    if (!confirm('Delete this note?')) return;
    this.api.deleteNote(id).subscribe({
      next: () => this.loadNotes(),
      error: () => alert('Failed to delete note.')
    });
  }

}
