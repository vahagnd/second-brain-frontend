import { Component, Input, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { TokenService } from '../../auth/token.service';
import { CurrentUserService } from '../../core/current-user.service';
import { ApiService } from '../../core/api.service';
import { environment } from '../../../environments/environment';

export interface BreadcrumbItem {
  label: string;
  link?: string;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit {
  @Input() breadcrumbs: BreadcrumbItem[] = [];

  dropdownOpen = false;
  infoOpen = false;
  frontendVersion: string = environment.appVersion;
  backendVersion: string | null = null;
  versionError = false;
  private versionFetched = false;

  username: string | null = null;
  role: string | null = null;

  constructor(
    private tokenService: TokenService,
    private apiService: ApiService,
    private currentUser: CurrentUserService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.currentUser.load().subscribe({
      next: (user) => {
        this.username = user.username;
        this.role = user.role;
      }
    });
  }

  get isAdmin(): boolean {
    return this.role === 'admin';
  }

  get currentPageLabel(): string {
    if (this.breadcrumbs.length === 0) return 'Second Brain';
    return this.breadcrumbs[this.breadcrumbs.length - 1].label;
  }

  toggleDropdown(event: MouseEvent): void {
    event.stopPropagation();
    this.dropdownOpen = !this.dropdownOpen;
  }

  closeDropdown(): void {
    this.dropdownOpen = false;
  }

  toggleInfo(): void {
    this.infoOpen = !this.infoOpen;
    if (this.infoOpen && !this.versionFetched) {
      this.versionFetched = true;
      this.apiService.getVersion().subscribe({
        next: (res) => { this.backendVersion = res.version; },
        error: () => { this.versionError = true; }
      });
    }
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.dropdownOpen = false;
    this.infoOpen = false;
  }

  navigate(path: string): void {
    this.dropdownOpen = false;
    this.router.navigate([path]);
  }

  goToUser(): void {
    this.dropdownOpen = false;
    this.infoOpen = false;
    this.router.navigate(['/user']);
  }

  logout(): void {
    this.apiService.logout().subscribe({
      complete: () => {
        this.tokenService.clearToken();
        this.router.navigate(['/login']);
      },
      error: () => {
        this.tokenService.clearToken();
        this.router.navigate(['/login']);
      }
    });
  }
}
