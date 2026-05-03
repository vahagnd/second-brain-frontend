import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService, NoteItem } from '../../core/api.service';
import { NavbarComponent } from '../../shared/navbar/navbar.component';

@Component({
  selector: 'app-note-detail',
  standalone: true,
  imports: [CommonModule, NavbarComponent],
  templateUrl: './note-detail.component.html',
  styleUrls: ['./note-detail.component.css']
})
export class NoteDetailComponent implements OnInit {
  note: NoteItem | null = null;
  loading = true;
  loadError = '';
  deleteError = '';
  deleting = false;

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

  goBack(): void {
    this.router.navigate(['/notes']);
  }

  deleteNote(): void {
    if (!this.note) return;
    if (!confirm('Delete this note?')) return;
    this.deleting = true;
    this.api.deleteNote(this.note.id).subscribe({
      next: () => this.router.navigate(['/notes']),
      error: () => {
        this.deleteError = 'Failed to delete note.';
        this.deleting = false;
      }
    });
  }

  get breadcrumbs() {
    return [
      { label: 'Notes', link: '/notes' },
      { label: this.note ? `Note #${this.note.id}` : 'Note' }
    ];
  }
}
