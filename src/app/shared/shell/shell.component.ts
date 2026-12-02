import { Component, DestroyRef, HostListener, OnInit, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { TokenService } from '../../auth/token.service';
import { CurrentUserService } from '../../core/current-user.service';
import { ApiService } from '../../core/api.service';
import { ThemeToggleComponent } from '../theme-toggle/theme-toggle.component';
import { environment } from '../../../environments/environment';

/**
 * Frame around every signed-in page.
 *
 * A fixed side menu on the left: the home link (always /notes), Notes, Administration for admins,
 * and at the bottom the light/dark switch and the account menu (Profile, About, Sign out).
 * Below 900px the menu is a drawer opened from a small top bar.
 */
@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [NgTemplateOutlet, RouterOutlet, RouterLink, RouterLinkActive, ThemeToggleComponent],
  templateUrl: './shell.component.html',
  styleUrls: ['./shell.component.css']
})
export class ShellComponent implements OnInit {
  private readonly tokenService = inject(TokenService);
  private readonly api = inject(ApiService);
  private readonly currentUser = inject(CurrentUserService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  drawerOpen = false;
  accountOpen = false;
  aboutOpen = false;

  readonly frontendVersion: string = environment.appVersion;
  backendVersion: string | null = null;
  versionError = false;
  private versionFetched = false;

  username: string | null = null;
  isAdmin = false;

  ngOnInit(): void {
    this.currentUser.load().subscribe({
      next: user => {
        this.username = user.username;
        this.isAdmin = user.role === 'admin';
      }
    });

    // Any navigation closes the drawer and the account menu.
    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => this.closeAll());
  }

  get initial(): string {
    return (this.username ?? '?').charAt(0).toUpperCase();
  }

  toggleDrawer(): void {
    this.drawerOpen = !this.drawerOpen;
  }

  toggleAccount(event: MouseEvent): void {
    event.stopPropagation();
    this.accountOpen = !this.accountOpen;
    this.aboutOpen = false;
  }

  toggleAbout(): void {
    this.aboutOpen = !this.aboutOpen;
    if (this.aboutOpen && !this.versionFetched) {
      this.versionFetched = true;
      this.api.getVersion().subscribe({
        next: res => (this.backendVersion = res.version),
        error: () => (this.versionError = true)
      });
    }
  }

  closeAll(): void {
    this.drawerOpen = false;
    this.accountOpen = false;
    this.aboutOpen = false;
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.accountOpen = false;
    this.aboutOpen = false;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeAll();
  }

  logout(): void {
    this.closeAll();
    const leave = (): void => {
      this.tokenService.clearToken();
      this.router.navigate(['/login']);
    };
    this.api.logout().subscribe({ complete: leave, error: leave });
  }
}
