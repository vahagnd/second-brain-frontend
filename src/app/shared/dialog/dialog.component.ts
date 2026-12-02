import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  ViewChild
} from '@angular/core';

let nextId = 0;

/**
 * A modal dialog on top of the native <dialog> element.
 *
 * The parent owns the state: it binds `open` and sets it back to false when `closed` fires
 * (Escape, a click on the backdrop or the close button). While `dismissible` is false those do
 * nothing, so a dialog cannot be closed in the middle of a request.
 * Put the content in `.dialog-body` and the buttons in `.dialog-actions`.
 */
@Component({
  selector: 'app-dialog',
  standalone: true,
  template: `
    <dialog
      #dialog
      class="dialog"
      [attr.aria-labelledby]="titleId"
      (cancel)="onCancel($event)"
      (click)="onClick($event)"
    >
      <div class="dialog-head">
        <h2 class="dialog-title" [id]="titleId">{{ title }}</h2>
        <button
          type="button"
          class="ui-iconbtn"
          aria-label="Close"
          [disabled]="!dismissible"
          (click)="requestClose()"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      <ng-content />
    </dialog>
  `
})
export class DialogComponent implements OnChanges, AfterViewInit {
  @Input() open = false;
  @Input() title = '';
  @Input() dismissible = true;
  @Output() closed = new EventEmitter<void>();

  @ViewChild('dialog') private dialogRef?: ElementRef<HTMLDialogElement>;

  readonly titleId = `dialog-title-${++nextId}`;

  ngOnChanges(): void {
    this.sync();
  }

  ngAfterViewInit(): void {
    this.sync();
  }

  requestClose(): void {
    if (this.dismissible) {
      this.closed.emit();
    }
  }

  onCancel(event: Event): void {
    // Escape: the parent decides, so the native dialog must not close on its own.
    event.preventDefault();
    this.requestClose();
  }

  onClick(event: MouseEvent): void {
    // A click on the dialog element itself (not its content) is a click on the backdrop.
    if (event.target === this.dialogRef?.nativeElement) {
      this.requestClose();
    }
  }

  private sync(): void {
    const dialog = this.dialogRef?.nativeElement;
    if (!dialog) return;
    if (this.open && !dialog.open) {
      dialog.showModal();
    } else if (!this.open && dialog.open) {
      dialog.close();
    }
  }
}
