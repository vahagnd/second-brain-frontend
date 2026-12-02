import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService, NoteItem } from '../../core/api.service';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { ConfirmDialogComponent } from '../../shared/dialog/confirm-dialog.component';

@Component({
  selector: 'app-note-detail',
  standalone: true,
  imports: [DatePipe, RouterLink, NavbarComponent, ConfirmDialogComponent],
  templateUrl: './note-detail.component.html',
  styleUrls: ['./note-detail.component.css']
})
export class NoteDetailComponent implements OnInit {
  note: NoteItem | null = null;
  loading = true;
  loadError = '';
  deleteError = '';
  deleting = false;
  confirmOpen = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private api: ApiService
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.router.navigate(['/notes']);
      return;
    }
    this.api.getNote(id).subscribe({
      next: note => {
        this.note = note;
        this.loading = false;
      },
      error: () => {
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
      next: () => this.router.navigate(['/notes']),
      error: () => {
        this.deleteError = 'Failed to delete note.';
        this.deleting = false;
      }
    });
  }
}
