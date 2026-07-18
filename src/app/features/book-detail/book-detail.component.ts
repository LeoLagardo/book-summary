import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { DatabaseService } from '../../core/services/database.service';
import { Book } from '../../core/models/book.model';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-book-detail',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, FormsModule],
  template: `
    <div class="container book-detail-screen" *ngIf="book">
      <!-- Back Header -->
      <header class="detail-header">
        <button class="back-btn glass-panel" (click)="goBack()">
          <lucide-icon name="chevron-left" class="back-icon"></lucide-icon>
        </button>
        <div class="header-actions">
          <button class="fav-btn glass-panel" [class.active]="book.favorite" (click)="toggleFavorite()">
            <lucide-icon name="sparkles" class="fav-icon"></lucide-icon>
          </button>
          <button class="edit-btn glass-panel" (click)="editBookMode()">
            <lucide-icon name="edit-3" class="edit-icon-svg"></lucide-icon>
          </button>
        </div>
      </header>

      <!-- Book Main Info Card -->
      <section class="book-main-info">
        <div class="detail-cover-container">
          <div class="book-cover-placeholder" *ngIf="!book.cover">
            <lucide-icon name="book-open" class="cover-icon-big"></lucide-icon>
          </div>
          <img *ngIf="book.cover" [src]="book.cover" class="detail-cover" alt="Cover of {{ book.title }}">
        </div>

        <div class="book-meta-info">
          <span class="category-tag">{{ book.category }}</span>
          <h1 class="book-title">{{ book.title }}</h1>
          <p class="book-author">by {{ book.author }}</p>

          <div class="quick-stats">
            <div class="q-stat">
              <span class="value">{{ book.summary.length }}</span>
              <span class="label">Points</span>
            </div>
            <div class="q-stat">
              <span class="value">{{ getProgressPercent() }}%</span>
              <span class="label">Completed</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Search Inside This Book -->
      <section class="search-inside-section glass-panel">
        <div class="search-input-wrapper">
          <lucide-icon name="search" class="search-icon"></lucide-icon>
          <input
            type="text"
            placeholder="Search inside this book..."
            [(ngModel)]="searchQuery"
            (ngModelChange)="onSearch()"
            class="search-input"
          >
        </div>

        <!-- Matching results inside this book -->
        <div class="search-results-list" *ngIf="searchQuery && matchingPoints.length > 0">
          <div
            class="matching-point-item glass-panel"
            *ngFor="let match of matchingPoints"
            (click)="openReaderAtPoint(match.index)"
          >
            <span class="point-index">Point {{ match.index + 1 }}</span>
            <p [innerHTML]="highlightMatch(match.text)"></p>
          </div>
        </div>
        <div class="no-results" *ngIf="searchQuery && matchingPoints.length === 0">
          No matches found for "{{ searchQuery }}"
        </div>
      </section>

      <!-- Reading Progress Tracker -->
      <section class="progress-section glass-panel">
        <div class="progress-header">
          <div class="title-with-icon">
            <lucide-icon name="clock" class="progress-icon"></lucide-icon>
            <h3>Reading Progress</h3>
          </div>
          <span class="progress-count">{{ book.currentIndex + 1 }} / {{ book.summary.length }}</span>
        </div>

        <div class="progress-bar-container">
          <div class="progress-bar" [style.width.%]="getProgressPercent()"></div>
        </div>

        <p class="last-read-time" *ngIf="book.lastRead">
          Last read: {{ formatLastRead(book.lastRead) }}
        </p>
      </section>

      <!-- Action Toggles -->
      <section class="action-buttons">
        <button class="primary-action-btn gradient-card-purple" (click)="continueReading()">
          <lucide-icon name="play" class="action-icon"></lucide-icon>
          <span>Continue Reading</span>
        </button>
        <button class="secondary-action-btn glass-panel" (click)="shuffleReading()">
          <lucide-icon name="sparkles" class="action-icon"></lucide-icon>
          <span>Shuffle Summaries</span>
        </button>
      </section>

      <!-- Summary Points List -->
      <section class="points-section">
        <h3>Summary Preview</h3>
        <div class="points-list">
          <div class="point-item glass-panel" *ngFor="let point of book.summary; let i = index" (click)="openReaderAtPoint(i)">
            <span class="point-number">{{ i + 1 }}</span>
            <p class="point-text">{{ point.text }}</p>
          </div>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .book-detail-screen {
      padding-top: 30px;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    .detail-header {
      display: flex;
      justify-content: space-between;
      align-items: center;

      .back-btn, .fav-btn, .edit-btn {
        background: var(--surface-solid);
        border: 1px solid var(--border-color);
        outline: none;
        cursor: pointer;
        width: 40px;
        height: 40px;
        border-radius: var(--border-radius-full);
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--text-primary);
        transition: var(--transition-smooth);

        &:hover {
          transform: translateY(-2px);
          background: var(--border-color);
        }
      }

      .fav-btn.active {
        color: #f59e0b;
        background: rgba(245, 158, 11, 0.1);
        border-color: rgba(245, 158, 11, 0.3);

        .fav-icon {
          fill: #f59e0b;
        }
      }

      .header-actions {
        display: flex;
        gap: 8px;
      }
    }

    .book-main-info {
      display: flex;
      gap: 24px;
      align-items: center;

      @media (max-width: 500px) {
        flex-direction: column;
        text-align: center;
      }

      .detail-cover-container {
        width: 130px;
        height: 180px;
        border-radius: var(--border-radius-md);
        overflow: hidden;
        box-shadow: var(--shadow-premium);
        flex-shrink: 0;

        .detail-cover {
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

          .cover-icon-big {
            width: 44px;
            height: 44px;
          }
        }
      }

      .book-meta-info {
        flex: 1;

        .category-tag {
          font-size: 11px;
          font-weight: 700;
          color: var(--primary-color);
          text-transform: uppercase;
          letter-spacing: 0.8px;
        }

        .book-title {
          font-size: 24px;
          font-weight: 800;
          margin: 6px 0 2px 0;
          letter-spacing: -0.5px;
          line-height: 1.2;
        }

        .book-author {
          font-size: 15px;
          color: var(--text-secondary);
          margin: 0;
        }

        .quick-stats {
          display: flex;
          gap: 24px;
          margin-top: 16px;

          @media (max-width: 500px) {
            justify-content: center;
          }

          .q-stat {
            display: flex;
            flex-direction: column;

            .value {
              font-size: 20px;
              font-weight: 800;
            }

            .label {
              font-size: 11px;
              color: var(--text-secondary);
            }
          }
        }
      }
    }

    .search-inside-section {
      padding: 16px;
      border-radius: var(--border-radius-lg);

      .search-input-wrapper {
        display: flex;
        align-items: center;
        gap: 12px;
        background: var(--bg-color);
        border: 1px solid var(--border-color);
        padding: 8px 16px;
        border-radius: var(--border-radius-full);

        .search-icon {
          width: 16px;
          height: 16px;
          color: var(--text-secondary);
        }

        .search-input {
          flex: 1;
          background: none;
          border: none;
          outline: none;
          color: var(--text-primary);
          font-size: 14px;
          font-weight: 500;
        }
      }

      .search-results-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-top: 14px;
        max-height: 200px;
        overflow-y: auto;
      }

      .matching-point-item {
        padding: 10px 14px;
        border-radius: var(--border-radius-md);
        cursor: pointer;
        background: var(--surface-solid);

        &:hover {
          background: var(--primary-glow);
        }

        .point-index {
          font-size: 11px;
          font-weight: 700;
          color: var(--primary-color);
        }

        p {
          font-size: 13px;
          margin: 4px 0 0 0;
          color: var(--text-primary);
          line-height: 1.4;
        }

        ::ng-deep mark {
          background: rgba(99, 102, 241, 0.3);
          color: var(--text-primary);
          border-radius: 2px;
          padding: 0 2px;
          font-weight: 600;
        }
      }

      .no-results {
        font-size: 12px;
        color: var(--text-secondary);
        margin-top: 12px;
        text-align: center;
      }
    }

    .progress-section {
      padding: 16px;
      border-radius: var(--border-radius-lg);

      .progress-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 12px;

        .title-with-icon {
          display: flex;
          align-items: center;
          gap: 8px;

          .progress-icon {
            width: 18px;
            height: 18px;
            color: var(--primary-color);
          }

          h3 {
            font-size: 15px;
            font-weight: 700;
            margin: 0;
          }
        }

        .progress-count {
          font-size: 13px;
          font-weight: 600;
          color: var(--text-secondary);
        }
      }

      .progress-bar-container {
        height: 8px;
        background: var(--border-color);
        border-radius: var(--border-radius-full);
        overflow: hidden;

        .progress-bar {
          height: 100%;
          background: var(--primary-color);
          border-radius: var(--border-radius-full);
          transition: width 0.4s ease;
        }
      }

      .last-read-time {
        font-size: 11px;
        color: var(--text-secondary);
        margin: 8px 0 0 0;
      }
    }

    .action-buttons {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 16px;

      @media (max-width: 450px) {
        grid-template-columns: 1fr;
      }

      .primary-action-btn, .secondary-action-btn {
        border: none;
        outline: none;
        cursor: pointer;
        padding: 14px;
        border-radius: var(--border-radius-full);
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        font-weight: 700;
        font-size: 14px;
        transition: var(--transition-smooth);

        &:hover {
          transform: translateY(-2px);
        }
      }

      .primary-action-btn {
        box-shadow: 0 8px 24px var(--primary-glow);
      }

      .secondary-action-btn {
        background: var(--surface-solid);
        border: 1px solid var(--border-color);
        color: var(--text-primary);

        &:hover {
          background: var(--border-color);
        }
      }

      .action-icon {
        width: 16px;
        height: 16px;
      }
    }

    .points-section {
      h3 {
        font-size: 16px;
        font-weight: 700;
        margin: 0 0 16px 0;
      }

      .points-list {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .point-item {
        display: flex;
        gap: 16px;
        padding: 16px;
        border-radius: var(--border-radius-md);
        cursor: pointer;
        transition: var(--transition-smooth);

        &:hover {
          transform: translateX(4px);
          background: var(--primary-glow);
        }

        .point-number {
          font-size: 14px;
          font-weight: 800;
          color: var(--primary-color);
          width: 24px;
          height: 24px;
          background: var(--border-color);
          border-radius: var(--border-radius-full);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .point-text {
          margin: 0;
          font-size: 14px;
          line-height: 1.5;
        }
      }
    }
  `]
})
export class BookDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private dbService = inject(DatabaseService);

  bookId = '';
  book: Book | null = null;
  searchQuery = '';
  matchingPoints: Array<{ index: number; text: string }> = [];

  async ngOnInit() {
    this.route.params.subscribe(async params => {
      this.bookId = params['id'];
      if (this.bookId) {
        this.dbService.getBook(this.bookId).subscribe(book => {
          if (book) {
            this.book = book;
          }
        });
      }
    });
  }

  getProgressPercent(): number {
    if (!this.book || !this.book.summary || this.book.summary.length === 0) return 0;
    return Math.round(((this.book.currentIndex + 1) / this.book.summary.length) * 100);
  }

  async toggleFavorite() {
    if (!this.book) return;
    const currentFav = this.book.favorite || false;
    await this.dbService.updateBook(this.bookId, { favorite: !currentFav });
  }

  editBookMode() {
    this.router.navigate(['/settings'], { queryParams: { editBook: this.bookId } });
  }

  continueReading() {
    if (!this.book) return;
    this.router.navigate(['/reader', this.bookId], { queryParams: { index: this.book.currentIndex } });
  }

  shuffleReading() {
    if (!this.book || !this.book.summary || this.book.summary.length === 0) return;
    const randIndex = Math.floor(Math.random() * this.book.summary.length);
    this.router.navigate(['/reader', this.bookId], { queryParams: { index: randIndex } });
  }

  openReaderAtPoint(index: number) {
    this.router.navigate(['/reader', this.bookId], { queryParams: { index } });
  }

  onSearch() {
    if (!this.book || !this.searchQuery.trim()) {
      this.matchingPoints = [];
      return;
    }
    const q = this.searchQuery.toLowerCase();
    this.matchingPoints = this.book.summary
      .map((p, index) => ({ index, text: p.text }))
      .filter(p => p.text.toLowerCase().includes(q));
  }

  highlightMatch(text: string): string {
    if (!this.searchQuery) return text;
    const regex = new RegExp(`(${this.escapeRegExp(this.searchQuery)})`, 'gi');
    return text.replace(regex, '<mark>$1</mark>');
  }

  escapeRegExp(string: string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  formatLastRead(timestamp: any): string {
    if (!timestamp) return 'Never';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  goBack() {
    this.router.navigate(['/library']);
  }
}
