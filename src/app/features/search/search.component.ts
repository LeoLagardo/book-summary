import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { LucideAngularModule, Search, BookOpen, ChevronRight, Hash } from 'lucide-angular';
import { DatabaseService } from '../../core/services/database.service';
import { Book } from '../../core/models/book.model';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, FormsModule],
  template: `
    <div class="container search-screen">
      <!-- Header -->
      <header class="search-header">
        <h1>Global Search</h1>
        <p class="subtitle">Search titles, authors, categories, and summary points instantly</p>
      </header>

      <!-- Search Box Input -->
      <div class="search-box-wrapper glass-panel">
        <lucide-icon [name]="SearchIcon" class="search-box-icon"></lucide-icon>
        <input
          type="text"
          placeholder="Type something to search..."
          [(ngModel)]="searchQuery"
          (ngModelChange)="onSearch()"
          class="search-box-input"
        >
      </div>

      <!-- Results Display Section -->
      <div class="search-results-section">
        <!-- If Query empty -->
        <div class="empty-query-state" *ngIf="!searchQuery.trim()">
          <lucide-icon [name]="SearchIcon" class="large-icon"></lucide-icon>
          <h3>Discover Wisdom</h3>
          <p>Results will highlight matching phrases instantly as you type.</p>
        </div>

        <!-- If Results Empty -->
        <div class="no-results-state glass-panel" *ngIf="searchQuery.trim() && matchingBooks.length === 0 && matchingPoints.length === 0">
          <h3>No matches found</h3>
          <p>We couldn't find any titles, authors, categories, or summary points matching "{{ searchQuery }}".</p>
        </div>

        <!-- Book Metadata Matches -->
        <div class="results-group" *ngIf="matchingBooks.length > 0">
          <h3>Books & Authors ({{ matchingBooks.length }})</h3>
          <div class="books-matches-list">
            <div class="book-match-card glass-panel" *ngFor="let book of matchingBooks" (click)="viewBook(book.id)">
              <div class="book-cover-placeholder" *ngIf="!book.cover">
                <lucide-icon [name]="BookOpenIcon" class="cover-icon-mini"></lucide-icon>
              </div>
              <img *ngIf="book.cover" [src]="book.cover" class="book-cover" alt="Cover">

              <div class="match-details">
                <span class="category-tag" [innerHTML]="highlightMatch(book.category)"></span>
                <h4 [innerHTML]="highlightMatch(book.title)"></h4>
                <p [innerHTML]="highlightMatch(book.author)"></p>
              </div>
              <lucide-icon [name]="ChevronRightIcon" class="chevron-right"></lucide-icon>
            </div>
          </div>
        </div>

        <!-- Summary Point Content Matches -->
        <div class="results-group" *ngIf="matchingPoints.length > 0">
          <h3>Summary Points ({{ matchingPoints.length }})</h3>
          <div class="points-matches-list">
            <div class="point-match-card glass-panel" *ngFor="let match of matchingPoints" (click)="openReaderAtPoint(match.bookId, match.pointIndex)">
              <div class="point-header">
                <lucide-icon [name]="HashIcon" class="hash-icon"></lucide-icon>
                <span class="book-name">{{ match.bookTitle }}</span>
                <span class="point-num">• Point {{ match.pointIndex + 1 }}</span>
              </div>
              <p class="point-text" [innerHTML]="highlightMatch(match.text)"></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .search-screen {
      padding-top: 40px;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    .search-header {
      h1 {
        font-size: 28px;
        font-weight: 800;
        margin: 0;
        letter-spacing: -0.5px;
      }

      .subtitle {
        color: var(--text-secondary);
        font-size: 14px;
        margin: 4px 0 0 0;
      }
    }

    .search-box-wrapper {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 12px 20px;
      border-radius: var(--border-radius-full);

      .search-box-icon {
        width: 20px;
        height: 20px;
        color: var(--primary-color);
      }

      .search-box-input {
        flex: 1;
        background: none;
        border: none;
        outline: none;
        color: var(--text-primary);
        font-size: 15px;
        font-weight: 600;

        &::placeholder {
          color: var(--text-secondary);
          opacity: 0.6;
        }
      }
    }

    .search-results-section {
      display: flex;
      flex-direction: column;
      gap: 28px;
    }

    .empty-query-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      padding: 48px 0;
      color: var(--text-secondary);

      .large-icon {
        width: 48px;
        height: 48px;
        opacity: 0.4;
        margin-bottom: 16px;
      }

      h3 {
        font-size: 18px;
        font-weight: 700;
        margin: 0;
        color: var(--text-primary);
      }

      p {
        font-size: 13px;
        margin: 6px 0 0 0;
        max-width: 250px;
      }
    }

    .no-results-state {
      padding: 32px;
      text-align: center;
      border-radius: var(--border-radius-lg);

      h3 {
        font-size: 16px;
        font-weight: 700;
        margin: 0;
      }

      p {
        font-size: 13px;
        color: var(--text-secondary);
        margin: 8px 0 0 0;
      }
    }

    .results-group {
      display: flex;
      flex-direction: column;
      gap: 12px;

      h3 {
        font-size: 14px;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--primary-color);
        letter-spacing: 0.8px;
        margin: 0;
      }
    }

    .books-matches-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .book-match-card {
      display: flex;
      align-items: center;
      padding: 12px;
      border-radius: var(--border-radius-md);
      cursor: pointer;
      gap: 16px;
      transition: var(--transition-smooth);

      &:hover {
        transform: translateY(-2px);
        background: rgba(99, 102, 241, 0.04);
      }

      .book-cover {
        width: 50px;
        height: 70px;
        object-fit: cover;
        border-radius: var(--border-radius-sm);
      }

      .book-cover-placeholder {
        width: 50px;
        height: 70px;
        background: linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%);
        border-radius: var(--border-radius-sm);
        display: flex;
        align-items: center;
        justify-content: center;
        color: #64748b;

        .cover-icon-mini {
          width: 18px;
          height: 18px;
        }
      }

      .match-details {
        flex: 1;

        .category-tag {
          font-size: 9px;
          font-weight: 700;
          color: var(--primary-color);
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        h4 {
          font-size: 14px;
          font-weight: 700;
          margin: 2px 0 0 0;
        }

        p {
          font-size: 11px;
          color: var(--text-secondary);
          margin: 1px 0 0 0;
        }
      }

      .chevron-right {
        width: 16px;
        height: 16px;
        color: var(--text-secondary);
        opacity: 0.7;
      }
    }

    .points-matches-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .point-match-card {
      padding: 16px;
      border-radius: var(--border-radius-md);
      cursor: pointer;
      transition: var(--transition-smooth);

      &:hover {
        transform: translateX(4px);
        background: var(--primary-glow);
      }

      .point-header {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 11px;
        font-weight: 700;
        color: var(--text-secondary);
        margin-bottom: 6px;

        .hash-icon {
          width: 12px;
          height: 12px;
          color: var(--primary-color);
        }

        .book-name {
          color: var(--text-primary);
        }
      }

      .point-text {
        font-size: 13px;
        line-height: 1.5;
        margin: 0;
      }
    }

    ::ng-deep mark {
      background: rgba(99, 102, 241, 0.3);
      color: var(--text-primary);
      border-radius: 2px;
      padding: 0 2px;
      font-weight: 600;
    }
  `]
})
export class SearchComponent implements OnInit {
  private dbService = inject(DatabaseService);
  private router = inject(Router);

  books: Book[] = [];
  searchQuery = '';

  matchingBooks: Book[] = [];
  matchingPoints: Array<{ bookId: string; bookTitle: string; pointIndex: number; text: string }> = [];

  readonly SearchIcon = Search;
  readonly BookOpenIcon = BookOpen;
  readonly ChevronRightIcon = ChevronRight;
  readonly HashIcon = Hash;

  async ngOnInit() {
    this.dbService.getBooks().subscribe(books => {
      this.books = books || [];
      this.onSearch();
    });
  }

  onSearch() {
    const query = this.searchQuery.trim().toLowerCase();
    if (!query) {
      this.matchingBooks = [];
      this.matchingPoints = [];
      return;
    }

    // Match Books (Title, Author, Category)
    this.matchingBooks = this.books.filter(b =>
      (b.title || '').toLowerCase().includes(query) ||
      (b.author || '').toLowerCase().includes(query) ||
      (b.category || '').toLowerCase().includes(query)
    );

    // Match Individual Summary Points
    const points: typeof this.matchingPoints = [];
    this.books.forEach(b => {
      if (b.summary) {
        b.summary.forEach((p, index) => {
          if (p.text.toLowerCase().includes(query)) {
            points.push({
              bookId: b.id,
              bookTitle: b.title,
              pointIndex: index,
              text: p.text
            });
          }
        });
      }
    });
    this.matchingPoints = points;
  }

  highlightMatch(text: string): string {
    if (!this.searchQuery.trim()) return text;
    const regex = new RegExp(`(${this.escapeRegExp(this.searchQuery.trim())})`, 'gi');
    return text.replace(regex, '<mark>$1</mark>');
  }

  escapeRegExp(string: string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  viewBook(id: string) {
    this.router.navigate(['/book', id]);
  }

  openReaderAtPoint(bookId: string, index: number) {
    this.router.navigate(['/reader', bookId], { queryParams: { index } });
  }
}
