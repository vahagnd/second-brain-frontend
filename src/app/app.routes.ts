import { Routes } from '@angular/router';
import { authGuard } from './auth/auth.guard';
import { adminGuard } from './admin/admin.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    // Every signed-in page sits inside the shell (side menu + content area).
    path: '',
    loadComponent: () =>
      import('./shared/shell/shell.component').then(m => m.ShellComponent),
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      {
        // List on the left; /notes/:id opens the note in the reader on the right.
        path: 'notes',
        loadComponent: () =>
          import('./notes/notes.component').then(m => m.NotesComponent),
        children: [
          {
            path: ':id',
            loadComponent: () =>
              import('./notes/note-detail/note-detail.component').then(m => m.NoteDetailComponent)
          }
        ]
      },
      {
        path: 'user',
        loadComponent: () =>
          import('./user/user.component').then(m => m.UserComponent)
      },
      {
        path: 'admin',
        loadComponent: () =>
          import('./admin/admin.component').then(m => m.AdminComponent),
        canActivate: [adminGuard]
      },
      { path: '', pathMatch: 'full', redirectTo: 'notes' }
    ]
  },
  {
    path: '**',
    redirectTo: 'notes'
  }
];
