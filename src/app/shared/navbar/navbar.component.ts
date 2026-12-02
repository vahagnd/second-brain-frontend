import { Component, HostListener, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TokenService } from '../../auth/token.service';
import { CurrentUserService } from '../../core/current-user.service';
import { ApiService } from '../../core/api.service';
import { ThemeToggleComponent } from '../theme-toggle/theme-toggle.component';
import { environment } from '../../../environments/environment';

type Section = 'notes' | 'admin' | 'profile';
type OpenMenu = 'section' | 'account' | null;

const SECTION_LABELS: Record<Section, string> = {
  notes: 'Notes',
  admin: 'Administration',
  profile: 'Profile'
};

/**
 * Top bar shown on every signed-in page.
 *
 * Left: the home link (always /notes) and a separate section menu (Notes, plus Administration for
 * admins). Right: the light/dark switch and the account menu (Profile, About with versions, Sign out).
 */
@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, ThemeToggleComponent],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit {
  openMenu: OpenMenu = null;
  aboutOpen = false;

  readonly section: Section;
  readonly frontendVersion: string = environment.appVersion;
  backendVersion: string | null = null;
  versionError = false;
  private versionFetched = false;

  username: string | null = null;
  isAdmin = false;

  constructor(
    private tokenService: TokenService,
    private apiService: ApiService,
    private currentUser: CurrentUserService,
    private router: Router
  ) {
    this.section = sectionFromUrl(this.router.url);
  }

  ngOnInit(): void {
    this.currentUser.load().subscribe({
      next: user => {
        this.username = user.username;
        this.isAdmin = user.role === 'admin';
      }
    });
  }

  get sectionLabel(): string {
    return SECTION_LABELS[this.section];
  }

  toggleMenu(menu: Exclude<OpenMenu, null>, event: MouseEvent): void {
    event.stopPropagation();
    this.openMenu = this.openMenu === menu ? null : menu;
    this.aboutOpen = false;
  }

  closeMenus(): void {
    this.openMenu = null;
    this.aboutOpen = false;
  }

  toggleAbout(): void {
    this.aboutOpen = !this.aboutOpen;
    if (this.aboutOpen && !this.versionFetched) {
      this.versionFetched = true;
      this.apiService.getVersion().subscribe({
        next: res => (this.backendVersion = res.version),
        error: () => (this.versionError = true)
      });
    }
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.closeMenus();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeMenus();
  }

  logout(): void {
    this.closeMenus();
    const leave = (): void => {
      this.tokenService.clearToken();
      this.router.navigate(['/login']);
    };
    this.apiService.logout().subscribe({ complete: leave, error: leave });
  }
}

function sectionFromUrl(url: string): Section {
  if (url.startsWith('/admin')) return 'admin';
  if (url.startsWith('/user')) return 'profile';
  return 'notes';
}
