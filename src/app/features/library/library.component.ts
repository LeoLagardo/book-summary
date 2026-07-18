import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { DatabaseService } from '../../core/services/database.service';
import { Book } from '../../core/models/book.model';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-library',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="container library-screen">
      <!-- Library Header -->
      <header class="library-header">
        <div class="header-main">
          <h1>My Library</h1>
          <button class="add-book-btn glass-panel" (click)="navigateToAddBook()">
            <lucide-icon name="plus" class="add-icon"></lucide-icon>
            <span>Add Book</span>
          </button>
        </div>
        <p class="subtitle">Explore all your stored knowledge summaries</p>
      </header>

      <!-- Toolbar for Sort/Filter & Grid/List View Toggles -->
      <div class="library-toolbar glass-panel">
        <div class="toolbar-left">
          <!-- Sort Dropdown Toggle -->
          <div class="dropdown-container">
            <button class="toolbar-btn" (click)="toggleSortMenu()">
              <lucide-icon name="sliders-horizontal" class="toolbar-icon"></lucide-icon>
              <span>{{ getSortLabel() }}</span>
              <lucide-icon name="chevron-down" class="chevron-icon"></lucide-icon>
            </button>
            <div class="dropdown-menu glass-panel" *ngIf="showSortMenu">
              <button (click)="changeSort('recent-added')">Recently Added</button>
              <button (click)="changeSort('recent-read')">Recently Read</button>
              <button (click)="changeSort('alphabetical')">Alphabetical</button>
              <button (click)="changeSort('author')">Author Name</button>
            </div>
          </div>

          <!-- Category Filter Dropdown Toggle -->
          <div class="dropdown-container">
            <button class="toolbar-btn" (click)="toggleCategoryMenu()">
              <lucide-icon name="filter" class="toolbar-icon"></lucide-icon>
              <span>{{ activeCategory || 'All Categories' }}</span>
              <lucide-icon name="chevron-down" class="chevron-icon"></lucide-icon>
            </button>
            <div class="dropdown-menu glass-panel" *ngIf="showCategoryMenu">
              <button (click)="changeCategory('')">All Categories</button>
              <button *ngFor="let cat of categories" (click)="changeCategory(cat)">{{ cat }}</button>
            </div>
          </div>
        </div>

        <!-- View Toggle -->
        <div class="toolbar-right">
          <button class="view-toggle-btn" [class.active]="viewMode === 'grid'" (click)="setViewMode('grid')">
            <lucide-icon name="grid" class="toggle-icon"></lucide-icon>
          </button>
          <button class="view-toggle-btn" [class.active]="viewMode === 'list'" (click)="setViewMode('list')">
            <lucide-icon name="list" class="toggle-icon"></lucide-icon>
          </button>
        </div>
      </div>

      <!-- No Books fallback -->
      <div class="empty-state glass-panel" *ngIf="filteredBooks.length === 0">
        <lucide-icon name="book-open" class="empty-icon"></lucide-icon>
        <h3>No books found</h3>
        <p>Start adding or importing books to build your premium summary library.</p>
        <button class="empty-btn" (click)="navigateToAddBook()">Add Your First Book</button>
      </div>

      <!-- Library Grid / List Content -->
      <div class="library-content" [class.grid-view]="viewMode === 'grid'" [class.list-view]="viewMode === 'list'">
        <!-- Book Card -->
        <div class="book-card glass-panel" *ngFor="let book of filteredBooks" (click)="viewBook(book.id)">
          <div class="card-cover-container">
            <div class="book-cover-placeholder" *ngIf="!book.cover">
              <lucide-icon name="book-open" class="cover-icon"></lucide-icon>
            </div>
            <img *ngIf="book.cover" [src]="book.cover" class="card-cover" alt="Cover of {{ book.title }}">
            <span class="favorite-badge" *ngIf="book.favorite">
              <lucide-icon name="sparkles" class="fav-star"></lucide-icon>
            </span>
          </div>

          <div class="card-info">
            <span class="category-tag">{{ book.category }}</span>
            <h3 class="book-title">{{ book.title }}</h3>
            <span class="book-author">by {{ book.author }}</span>
            <div class="book-meta">
              <span>{{ book.summary.length }} summaries</span>
              <span class="bullet" *ngIf="book.summary && book.summary.length > 0">•</span>
              <span *ngIf="book.summary && book.summary.length > 0">{{ getProgressPercent(book) }}% read</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .library-screen {
      padding-top: 40px;
    }

    .library-header {
      margin-bottom: 24px;

      .header-main {
        display: flex;
        justify-content: space-between;
        align-items: center;

        h1 {
          font-size: 28px;
          font-weight: 800;
          margin: 0;
          letter-spacing: -0.5px;
        }

        .add-book-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 16px;
          border-radius: var(--border-radius-full);
          border: 1px solid var(--border-color);
          background: var(--surface-solid);
          color: var(--primary-color);
          font-weight: 700;
          font-size: 13px;
          cursor: pointer;
          transition: var(--transition-smooth);

          &:hover {
            background: var(--primary-color);
            color: #ffffff;
            border-color: var(--primary-color);
            transform: translateY(-2px);
          }

          .add-icon {
            width: 16px;
            height: 16px;
          }
        }
      }

      .subtitle {
        color: var(--text-secondary);
        font-size: 14px;
        margin: 4px 0 0 0;
      }
    }

    .library-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 16px;
      border-radius: var(--border-radius-md);
      margin-bottom: 24px;
    }

    .toolbar-left {
      display: flex;
      gap: 12px;
    }

    .dropdown-container {
      position: relative;

      .toolbar-btn {
        background: none;
        border: none;
        outline: none;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 6px;
        color: var(--text-primary);
        font-weight: 600;
        font-size: 13px;
        padding: 6px 12px;
        border-radius: var(--border-radius-full);
        transition: var(--transition-smooth);

        &:hover {
          background: var(--border-color);
        }

        .toolbar-icon {
          width: 14px;
          height: 14px;
          color: var(--primary-color);
        }

        .chevron-icon {
          width: 12px;
          height: 12px;
          opacity: 0.7;
        }
      }

      .dropdown-menu {
        position: absolute;
        top: 100%;
        left: 0;
        margin-top: 6px;
        width: 180px;
        border-radius: var(--border-radius-md);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        z-index: 100;
        background: var(--surface-solid);

        button {
          background: none;
          border: none;
          outline: none;
          cursor: pointer;
          padding: 10px 16px;
          text-align: left;
          font-size: 13px;
          font-weight: 500;
          color: var(--text-primary);
          transition: var(--transition-smooth);

          &:hover {
            background: var(--primary-glow);
            color: var(--primary-color);
          }
        }
      }
    }

    .toolbar-right {
      display: flex;
      gap: 4px;

      .view-toggle-btn {
        background: none;
        border: none;
        outline: none;
        cursor: pointer;
        width: 32px;
        height: 32px;
        border-radius: var(--border-radius-full);
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--text-secondary);
        transition: var(--transition-smooth);

        &.active {
          color: var(--primary-color);
          background: var(--primary-glow);
        }

        &:hover:not(.active) {
          background: var(--border-color);
        }

        .toggle-icon {
          width: 16px;
          height: 16px;
        }
      }
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      padding: 48px 24px;
      border-radius: var(--border-radius-lg);

      .empty-icon {
        width: 48px;
        height: 48px;
        color: var(--text-secondary);
        margin-bottom: 16px;
        opacity: 0.6;
      }

      h3 {
        font-size: 18px;
        font-weight: 700;
        margin: 0;
      }

      p {
        font-size: 14px;
        color: var(--text-secondary);
        margin: 8px 0 24px 0;
        max-width: 300px;
      }

      .empty-btn {
        background: var(--primary-color);
        color: #ffffff;
        border: none;
        outline: none;
        border-radius: var(--border-radius-full);
        padding: 10px 24px;
        font-weight: 700;
        font-size: 14px;
        cursor: pointer;
        transition: var(--transition-smooth);

        &:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px var(--primary-glow);
        }
      }
    }

    /* Grid View Styling */
    .library-content.grid-view {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 16px;

      @media (min-width: 600px) {
        grid-template-columns: repeat(3, 1fr);
      }

      .book-card {
        display: flex;
        flex-direction: column;
        border-radius: var(--border-radius-lg);
        overflow: hidden;
        cursor: pointer;
        transition: var(--transition-smooth);

        &:hover {
          transform: translateY(-4px);
          box-shadow: var(--shadow-premium);
        }

        .card-cover-container {
          position: relative;
          aspect-ratio: 3 / 4;
          width: 100%;

          .card-cover {
            width: 100%;
            height: 100%;
            object-fit: cover;
          }

          .book-cover-placeholder {
            width: 100%;
            height: 100%;
            background: linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            color: #64748b;

            .cover-icon {
              width: 36px;
              height: 36px;
            }
          }

          .favorite-badge {
            position: absolute;
            top: 10px;
            right: 10px;
            background: rgba(255, 255, 255, 0.9);
            border-radius: var(--border-radius-full);
            width: 24px;
            height: 24px;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 2px 8px rgba(0,0,0,0.15);

            .fav-star {
              width: 14px;
              height: 14px;
              color: #f59e0b;
              fill: #f59e0b;
            }
          }
        }

        .card-info {
          padding: 12px;
          display: flex;
          flex-direction: column;

          .category-tag {
            font-size: 9px;
            font-weight: 700;
            color: var(--primary-color);
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 2px;
          }

          .book-title {
            font-size: 14px;
            font-weight: 700;
            margin: 0;
            line-height: 1.3;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
          }

          .book-author {
            font-size: 11px;
            color: var(--text-secondary);
            margin-top: 2px;
          }

          .book-meta {
            margin-top: auto;
            padding-top: 8px;
            display: flex;
            align-items: center;
            gap: 4px;
            font-size: 10px;
            color: var(--text-secondary);

            .bullet {
              opacity: 0.5;
            }
          }
        }
      }
    }

    /* List View Styling */
    .library-content.list-view {
      display: flex;
      flex-direction: column;
      gap: 12px;

      .book-card {
        display: flex;
        padding: 12px;
        border-radius: var(--border-radius-md);
        cursor: pointer;
        gap: 16px;
        transition: var(--transition-smooth);

        &:hover {
          transform: translateY(-2px);
          background: rgba(99, 102, 241, 0.04);
        }

        .card-cover-container {
          position: relative;
          width: 70px;
          height: 95px;
          flex-shrink: 0;

          .card-cover {
            width: 100%;
            height: 100%;
            object-fit: cover;
            border-radius: var(--border-radius-sm);
          }

          .book-cover-placeholder {
            width: 100%;
            height: 100%;
            background: linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%);
            border-radius: var(--border-radius-sm);
            display: flex;
            align-items: center;
            justify-content: center;
            color: #64748b;

            .cover-icon {
              width: 20px;
              height: 20px;
            }
          }

          .favorite-badge {
            position: absolute;
            top: -4px;
            right: -4px;
            background: rgba(255, 255, 255, 0.9);
            border-radius: var(--border-radius-full);
            width: 16px;
            height: 16px;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 2px 6px rgba(0,0,0,0.15);

            .fav-star {
              width: 10px;
              height: 10px;
              color: #f59e0b;
              fill: #f59e0b;
            }
          }
        }

        .card-info {
          flex: 1;
          display: flex;
          flex-direction: column;
          justify-content: center;

          .category-tag {
            font-size: 9px;
            font-weight: 700;
            color: var(--primary-color);
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }

          .book-title {
            font-size: 15px;
            font-weight: 700;
            margin: 2px 0 0 0;
          }

          .book-author {
            font-size: 12px;
            color: var(--text-secondary);
            margin: 1px 0 6px 0;
          }

          .book-meta {
            display: flex;
            align-items: center;
            gap: 4px;
            font-size: 11px;
            color: var(--text-secondary);

            .bullet {
              opacity: 0.5;
            }
          }
        }
      }
    }
  `]
})
export class LibraryComponent implements OnInit {
  private dbService = inject(DatabaseService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  books: Book[] = [];
  filteredBooks: Book[] = [];
  categories: string[] = [];

  viewMode: 'grid' | 'list' = 'grid';
  showSortMenu = false;
  showCategoryMenu = false;

  sortBy: 'recent-added' | 'recent-read' | 'alphabetical' | 'author' = 'recent-added';
  activeCategory = '';

  async ngOnInit() {
    const settings = await firstValueFrom(this.dbService.getSettings());
    if (settings) {
      this.viewMode = settings.defaultView || 'grid';
    }

    // Subscribe to library books
    this.dbService.getBooks().subscribe(books => {
      this.books = books || [];
      this.extractCategories();
      this.applyFiltersAndSorting();
    });

    // Check for category filter from routing queryParams (e.g. from Home category chip)
    this.route.queryParams.subscribe(params => {
      if (params['category']) {
        this.activeCategory = params['category'];
        this.applyFiltersAndSorting();
      }
    });
  }

  extractCategories() {
    const defaultCats = ['Business', 'Programming', 'Finance', 'Health', 'Productivity', 'Psychology', 'Self Improvement', 'Leadership', 'History', 'Science'];
    const customCats = this.books.map(b => b.category).filter(Boolean);
    this.categories = Array.from(new Set([...defaultCats, ...customCats]));
  }

  applyFiltersAndSorting() {
    let result = [...this.books];

    // Filter by Category
    if (this.activeCategory) {
      result = result.filter(b => b.category === this.activeCategory);
    }

    // Sort
    if (this.sortBy === 'recent-added') {
      result.sort((a, b) => {
        const timeA = a.createdAt ? (a.createdAt.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt).getTime()) : 0;
        const timeB = b.createdAt ? (b.createdAt.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt).getTime()) : 0;
        return timeB - timeA;
      });
    } else if (this.sortBy === 'recent-read') {
      result.sort((a, b) => {
        const timeA = a.lastRead ? (a.lastRead.toDate ? a.lastRead.toDate().getTime() : new Date(a.lastRead).getTime()) : 0;
        const timeB = b.lastRead ? (b.lastRead.toDate ? b.lastRead.toDate().getTime() : new Date(b.lastRead).getTime()) : 0;
        return timeB - timeA;
      });
    } else if (this.sortBy === 'alphabetical') {
      result.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } else if (this.sortBy === 'author') {
      result.sort((a, b) => (a.author || '').localeCompare(b.author || ''));
    }

    this.filteredBooks = result;
  }

  getProgressPercent(book: Book): number {
    if (!book.summary || book.summary.length === 0) return 0;
    return Math.round(((book.currentIndex + 1) / book.summary.length) * 100);
  }

  setViewMode(mode: 'grid' | 'list') {
    this.viewMode = mode;
  }

  toggleSortMenu() {
    this.showSortMenu = !this.showSortMenu;
    this.showCategoryMenu = false;
  }

  toggleCategoryMenu() {
    this.showCategoryMenu = !this.showCategoryMenu;
    this.showSortMenu = false;
  }

  changeSort(by: typeof this.sortBy) {
    this.sortBy = by;
    this.showSortMenu = false;
    this.applyFiltersAndSorting();
  }

  changeCategory(cat: string) {
    this.activeCategory = cat;
    this.showCategoryMenu = false;
    this.applyFiltersAndSorting();
  }

  getSortLabel(): string {
    switch (this.sortBy) {
      case 'recent-added': return 'Recently Added';
      case 'recent-read': return 'Recently Read';
      case 'alphabetical': return 'Alphabetical';
      case 'author': return 'Author';
    }
  }

  viewBook(id: string) {
    this.router.navigate(['/book', id]);
  }

  navigateToAddBook() {
    this.router.navigate(['/settings']);
  }
}
