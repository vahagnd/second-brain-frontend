import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DialogComponent } from './dialog.component';

/**
 * "Are you sure?" dialog, used in place of the browser's confirm().
 * The message (and any error notice) is projected as content.
 */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [DialogComponent],
  template: `
    <app-dialog [open]="open" [title]="title" [dismissible]="!busy" (closed)="cancelled.emit()">
      <div class="dialog-body">
        <ng-content />
      </div>
      <div class="dialog-actions">
        <button type="button" class="ui-btn ui-btn--ghost" [disabled]="busy" (click)="cancelled.emit()">
          Cancel
        </button>
        <button
          type="button"
          class="ui-btn"
          [class.ui-btn--danger]="danger"
          [class.ui-btn--primary]="!danger"
          [disabled]="busy"
          (click)="confirmed.emit()"
        >
          {{ busy ? busyLabel : confirmLabel }}
        </button>
      </div>
    </app-dialog>
  `
})
export class ConfirmDialogComponent {
  @Input() open = false;
  @Input() title = 'Are you sure?';
  @Input() confirmLabel = 'Confirm';
  @Input() busyLabel = 'Working…';
  @Input() danger = false;
  @Input() busy = false;
  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();
}
