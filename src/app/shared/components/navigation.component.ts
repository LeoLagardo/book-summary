import { Component, inject } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { LucideAngularModule, Home, BookOpen, Search, Settings, Sparkles } from 'lucide-angular';
import { filter } from 'rxjs/operators';
import { DatabaseService } from '../../core/services/database.service';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-navigation',
  standalone: true,
  imports: [
    LucideAngularModule
  ],
  template: `
    <nav class="navigation-bar glass-panel">
      <div class="nav-items">
        <button class="nav-item" [class.active]="currentRoute === '/'" (click)="navigate('/')">
          <lucide-icon name="home" class="nav-icon"></lucide-icon>
          <span class="nav-label">Home</span>
        </button>

        <button class="nav-item" [class.active]="currentRoute === '/library'" (click)="navigate('/library')">
          <lucide-icon name="book-open" class="nav-icon"></lucide-icon>
          <span class="nav-label">Library</span>
        </button>

        <button class="nav-item" [class.active]="currentRoute === '/search'" (click)="navigate('/search')">
          <lucide-icon name="search" class="nav-icon"></lucide-icon>
          <span class="nav-label">Search</span>
        </button>

        <button class="nav-item" [class.active]="currentRoute === '/settings'" (click)="navigate('/settings')">
          <lucide-icon name="settings" class="nav-icon"></lucide-icon>
          <span class="nav-label">Settings</span>
        </button>
      </div>

      <!-- Sparkles floating action button for instant random summary -->
      <button class="fab-random" (click)="openRandomSummary()" title="Instant Random Summary">
        <lucide-icon name="sparkles" class="fab-icon"></lucide-icon>
      </button>
    </nav>
  `,
  styles: [`
    .navigation-bar {
      position: fixed;
      bottom: 24px;
      left: 50%;
      transform: translateX(-50%);
      width: calc(100% - 48px);
      max-width: 500px;
      height: 64px;
      border-radius: var(--border-radius-full);
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 16px;
      box-sizing: border-box;
    }

    .nav-items {
      display: flex;
      flex: 1;
      justify-content: space-around;
      align-items: center;
      margin-right: 12px;
    }

    .nav-item {
      background: none;
      border: none;
      outline: none;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: var(--text-secondary);
      transition: var(--transition-smooth);
      padding: 6px 12px;
      border-radius: var(--border-radius-md);

      &:hover {
        color: var(--primary-color);
        background: var(--primary-glow);
      }

      &.active {
        color: var(--primary-color);
        font-weight: 600;
        transform: translateY(-2px);
      }
    }

    .nav-icon {
      width: 20px;
      height: 20px;
      margin-bottom: 2px;
    }

    .nav-label {
      font-size: 11px;
      letter-spacing: 0.3px;
    }

    .fab-random {
      background: linear-gradient(135deg, #a855f7 0%, #6366f1 100%);
      border: none;
      outline: none;
      cursor: pointer;
      width: 48px;
      height: 48px;
      border-radius: var(--border-radius-full);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #ffffff;
      box-shadow: 0 8px 24px var(--primary-glow);
      transition: var(--transition-smooth);

      &:hover {
        transform: scale(1.1) rotate(5deg);
        box-shadow: 0 12px 28px var(--primary-glow);
      }

      &:active {
        transform: scale(0.95);
      }
    }

    .fab-icon {
      width: 22px;
      height: 22px;
    }
  `]
})
export class NavigationComponent {
  private router = inject(Router);
  private dbService = inject(DatabaseService);

  currentRoute = '/';

  constructor() {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.currentRoute = event.urlAfterRedirects;
    });
  }

  navigate(route: string) {
    this.router.navigateByUrl(route);
  }

  async openRandomSummary() {
    // Pick a random book and point, then navigate to reader
    const books = await firstValueFrom(this.dbService.getBooks());
    if (books && books.length > 0) {
      const validBooks = books.filter(b => b.summary && b.summary.length > 0);
      if (validBooks.length > 0) {
        const randBook = validBooks[Math.floor(Math.random() * validBooks.length)];
        const randIndex = Math.floor(Math.random() * randBook.summary.length);
        this.router.navigate(['/reader', randBook.id], { queryParams: { index: randIndex } });
      }
    } else {
      // If no books, send them to settings/import
      this.router.navigate(['/settings']);
    }
  }
}
