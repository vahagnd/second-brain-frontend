import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

/**
 * Lets the reader (NoteDetailComponent, shown in the notes page's outlet) tell the list that the
 * notes changed, e.g. after a delete. Provided by NotesComponent, so each notes page has its own.
 */
@Injectable()
export class NotesEvents {
  readonly changed = new Subject<void>();
}
