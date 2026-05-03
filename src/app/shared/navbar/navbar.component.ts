import { Component, Input, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { TokenService } from '../../auth/token.service';
import { ApiService } from '../../core/api.service';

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
export class NavbarComponent {
  @Input() breadcrumbs: BreadcrumbItem[] = [];

  dropdownOpen = false;

  constructor(
    private tokenService: TokenService,
    private apiService: ApiService,
    private router: Router
  ) {}

  get username(): string | null {
    return this.tokenService.getUsername();
  }

  get role(): string | null {
    return this.tokenService.getRole();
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

  @HostListener('document:click')
  onDocumentClick(): void {
    this.dropdownOpen = false;
  }

  navigate(path: string): void {
    this.dropdownOpen = false;
    this.router.navigate([path]);
  }

  logout(): void {
    this.apiService.logout().subscribe({
      complete: () => {
        this.tokenService.clearTokens();
        this.router.navigate(['/login']);
      },
      error: () => {
        this.tokenService.clearTokens();
        this.router.navigate(['/login']);
      }
    });
  }
}
