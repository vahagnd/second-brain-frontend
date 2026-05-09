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
    path: 'notes',
    loadComponent: () =>
      import('./notes/notes.component').then(m => m.NotesComponent),
    canActivate: [authGuard]
  },
  {
    path: 'notes/:id',
    loadComponent: () =>
      import('./notes/note-detail/note-detail.component').then(m => m.NoteDetailComponent),
    canActivate: [authGuard]
  },
  {
    path: 'user',
    loadComponent: () =>
      import('./user/user.component').then(m => m.UserComponent),
    canActivate: [authGuard]
  },
  {
    path: 'admin',
    loadComponent: () =>
      import('./admin/admin.component').then(m => m.AdminComponent),
    canActivate: [authGuard, adminGuard]
  },
  {
    path: '**',
    redirectTo: 'notes'
  }
];
