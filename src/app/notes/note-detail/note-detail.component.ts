import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService, NoteItem } from '../../core/api.service';
import { ConfirmDialogComponent } from '../../shared/dialog/confirm-dialog.component';
import { NotesEvents } from '../notes-events.service';

/**
 * The reader: one note, shown in the right pane of the notes page (/notes/:id).
 * The component is reused when another note is picked, so it follows the :id parameter.
 */
@Component({
  selector: 'app-note-detail',
  standalone: true,
  imports: [DatePipe, RouterLink, ConfirmDialogComponent],
  templateUrl: './note-detail.component.html',
  styleUrls: ['./note-detail.component.css']
})
export class NoteDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  private readonly events = inject(NotesEvents, { optional: true });
  private readonly destroyRef = inject(DestroyRef);

  note: NoteItem | null = null;
  loading = true;
  loadError = '';
  deleteError = '';
  deleting = false;
  confirmOpen = false;

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const id = Number(params.get('id'));
      if (!id) {
        this.router.navigate(['/notes']);
        return;
      }
      this.load(id);
    });
  }

  private load(id: number): void {
    this.loading = true;
    this.loadError = '';
    this.confirmOpen = false;
    this.api.getNote(id).subscribe({
      next: note => {
        this.note = note;
        this.loading = false;
      },
      error: () => {
        this.note = null;
        this.loadError = 'Note not found or failed to load.';
        this.loading = false;
      }
    });
  }

  askDelete(): void {
    this.deleteError = '';
    this.confirmOpen = true;
  }

  cancelDelete(): void {
    if (this.deleting) return;
    this.confirmOpen = false;
    this.deleteError = '';
  }

  deleteNote(): void {
    if (!this.note || this.deleting) return;
    this.deleting = true;
    this.deleteError = '';
    this.api.deleteNote(this.note.id).subscribe({
      next: () => {
        this.deleting = false;
        this.confirmOpen = false;
        this.events?.changed.next();
        this.router.navigate(['/notes']);
      },
      error: () => {
        this.deleteError = 'Failed to delete note.';
        this.deleting = false;
      }
    });
  }
}
