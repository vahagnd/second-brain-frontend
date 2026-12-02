import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ApiService,
  NoteItem,
  NotesQueryParams,
  NoteConflictResponse
} from '../core/api.service';
import { CurrentUserService } from '../core/current-user.service';
import { NotesEvents } from './notes-events.service';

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

/**
 * Notes page: the list (with the "write a note" box, search, sort and pages) on the left and the
 * reader on the right. /notes/:id is a child route shown in the reader's outlet.
 */
@Component({
  selector: 'app-notes',
  standalone: true,
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink, RouterLinkActive, RouterOutlet],
  providers: [NotesEvents],
  templateUrl: './notes.component.html',
  styleUrls: ['./notes.component.css']
})
export class NotesComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly currentUser = inject(CurrentUserService);
  private readonly router = inject(Router);
  private readonly events = inject(NotesEvents);
  private readonly destroyRef = inject(DestroyRef);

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

  loadError = '';
  loading = false;

  /** True while a note is open in the reader (a child route is active). */
  hasOpenNote = false;

  // "Write a note" box
  draft = '';
  saving = false;
  saveError = '';
  // 409: similar notes already exist
  similarNotes: NoteItem[] = [];
  conflictMessage = '';

  ngOnInit(): void {
    this.currentUser.load().subscribe({
      next: user => (this.isAdmin = user.role === 'admin'),
      error: () => (this.isAdmin = false)
    });
    this.events.changed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.loadNotes());
    this.loadNotes();
  }

  get hasConflict(): boolean {
    return this.similarNotes.length > 0 || this.conflictMessage !== '';
  }

  setSearchType(type: 'like' | 'semantic'): void {
    this.searchType = type;
  }

  loadNotes(): void {
    this.loading = true;
    this.loadError = '';

    const sort = SORT_OPTIONS.find(option => option.key === this.sort) ?? SORT_OPTIONS[0];
    const params: NotesQueryParams = {
      search_type: this.searchType,
      page: this.page,
      limit: this.limit,
      sort_by: sort.sortBy,
      order_by: sort.orderBy
    };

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
        this.pages = Math.max(res.pages, 1);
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

  clearSearch(): void {
    this.search = '';
    this.onSearch();
  }

  onSortChange(): void {
    this.page = 1;
    this.loadNotes();
  }

  onLimitChange(): void {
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

  // ── Write a note ───────────────────────────────────────────────────────────

  /** Ctrl/Cmd + Enter saves from the textarea. */
  onDraftKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      this.save();
    }
  }

  save(force = false): void {
    const content = this.draft.trim();
    if (!content || this.saving) return;
    if (this.hasConflict && !force) return;

    this.saving = true;
    this.saveError = '';

    this.api.createNote({ content }).subscribe({
      next: note => {
        this.saving = false;
        this.discard();
        this.page = 1;
        this.loadNotes();
        this.router.navigate(['/notes', note.id]);
      },
      error: (err: HttpErrorResponse) => {
        this.saving = false;
        if (err.status === 409) {
          const body = err.error as NoteConflictResponse;
          this.conflictMessage = body.message;
          this.similarNotes = body.similar_notes;
        } else {
          this.saveError = 'Failed to save the note.';
        }
      }
    });
  }

  /** Clears the box and any warning. */
  discard(): void {
    this.draft = '';
    this.saveError = '';
    this.similarNotes = [];
    this.conflictMessage = '';
  }

  /** Back to editing after the "similar notes" warning. */
  keepEditing(): void {
    this.similarNotes = [];
    this.conflictMessage = '';
  }
}
