import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { DatabaseService } from '../../core/services/database.service';
import { Book, AppStatistics } from '../../core/models/book.model';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="container home-screen">
      <!-- Greeting Header -->
      <header class="home-header">
        <h1 class="greeting">{{ greeting }}</h1>
        <p class="subtitle">Ready to explore wisdom today?</p>
      </header>

      <!-- Today's Random Summary Card -->
      <section class="today-section" *ngIf="todaySummaryBook && todaySummaryPoint">
        <div class="section-title">
          <lucide-icon name="sparkles" class="title-icon"></lucide-icon>
          <h2>Today's Insight</h2>
        </div>
        <div class="insight-card glass-panel gradient-card-purple" (click)="openReader(todaySummaryBook, todaySummaryIndex)">
          <div class="insight-meta">
            <span class="insight-book">{{ todaySummaryBook.title }}</span>
            <span class="insight-author">by {{ todaySummaryBook.author }}</span>
          </div>
          <p class="insight-text">"{{ todaySummaryPoint }}"</p>
          <div class="insight-footer">
            <span>Tap to read more from this book</span>
            <lucide-icon name="chevron-right" class="footer-icon"></lucide-icon>
          </div>
        </div>
      </section>

      <!-- Continue Reading -->
      <section class="continue-section" *ngIf="lastReadBook">
        <div class="section-title">
          <lucide-icon name="clock" class="title-icon"></lucide-icon>
          <h2>Continue Reading</h2>
        </div>
        <div class="continue-card glass-panel" (click)="openReader(lastReadBook)">
          <div class="book-cover-placeholder" *ngIf="!lastReadBook.cover">
            <lucide-icon name="book-open" class="cover-icon"></lucide-icon>
          </div>
          <img *ngIf="lastReadBook.cover" [src]="lastReadBook.cover" class="book-cover" alt="Book cover">

          <div class="continue-details">
            <span class="category-tag">{{ lastReadBook.category }}</span>
            <h3>{{ lastReadBook.title }}</h3>
            <p>{{ lastReadBook.author }}</p>
            <div class="progress-bar-container">
              <div class="progress-bar" [style.width.%]="getProgressPercent(lastReadBook)"></div>
            </div>
            <div class="progress-meta">
              <span>Point {{ lastReadBook.currentIndex + 1 }} of {{ lastReadBook.summary.length }}</span>
              <span>{{ getProgressPercent(lastReadBook) }}%</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Statistics Summary -->
      <section class="stats-section" *ngIf="stats">
        <div class="section-title">
          <lucide-icon name="trending-up" class="title-icon"></lucide-icon>
          <h2>Your Progress</h2>
        </div>
        <div class="stats-grid">
          <div class="stat-box glass-panel">
            <lucide-icon name="book-open" class="stat-icon purple"></lucide-icon>
            <span class="stat-value">{{ stats.booksCount }}</span>
            <span class="stat-label">Books</span>
          </div>
          <div class="stat-box glass-panel">
            <lucide-icon name="sparkles" class="stat-icon sunset"></lucide-icon>
            <span class="stat-value">{{ stats.summaryPointsCount }}</span>
            <span class="stat-label">Summary Points</span>
          </div>
          <div class="stat-box glass-panel">
            <lucide-icon name="award" class="stat-icon blue"></lucide-icon>
            <span class="stat-value">{{ stats.currentStreak }}d</span>
            <span class="stat-label">Current Streak</span>
          </div>
        </div>
      </section>

      <!-- Recently Added -->
      <section class="recent-section" *ngIf="recentlyAddedBooks.length > 0">
        <div class="section-title">
          <h2>Recently Added</h2>
          <button class="view-all" (click)="viewLibrary()">See all</button>
        </div>
        <div class="books-scroll">
          <div class="book-scroll-item glass-panel" *ngFor="let book of recentlyAddedBooks" (click)="openBookDetails(book.id)">
            <div class="scroll-cover-container">
              <div class="book-cover-placeholder mini" *ngIf="!book.cover">
                <lucide-icon name="book-open" class="cover-icon-mini"></lucide-icon>
              </div>
              <img *ngIf="book.cover" [src]="book.cover" class="scroll-cover" alt="Book Cover">
            </div>
            <div class="scroll-details">
              <h4>{{ book.title }}</h4>
              <p>{{ book.author }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Categories -->
      <section class="categories-section" *ngIf="categories.length > 0">
        <div class="section-title">
          <lucide-icon name="tag" class="title-icon"></lucide-icon>
          <h2>Categories</h2>
        </div>
        <div class="categories-scroll">
          <button class="category-chip glass-panel" *ngFor="let category of categories" (click)="viewCategory(category)">
            {{ category }}
          </button>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .home-screen {
      display: flex;
      flex-direction: column;
      gap: 32px;
      padding-top: 40px;
    }

    .home-header {
      .greeting {
        font-size: 32px;
        font-weight: 800;
        margin: 0;
        letter-spacing: -0.5px;
        background: linear-gradient(135deg, var(--text-primary) 0%, var(--primary-color) 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      }
      .subtitle {
        color: var(--text-secondary);
        font-size: 16px;
        margin: 4px 0 0 0;
      }
    }

    .section-title {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;

      h2 {
        font-size: 18px;
        font-weight: 700;
        margin: 0;
        letter-spacing: -0.2px;
      }

      .title-icon {
        width: 18px;
        height: 18px;
        margin-right: 8px;
        color: var(--primary-color);
      }

      .view-all {
        background: none;
        border: none;
        color: var(--primary-color);
        font-weight: 600;
        font-size: 13px;
        cursor: pointer;
      }
    }

    .insight-card {
      padding: 24px;
      border-radius: var(--border-radius-lg);
      cursor: pointer;
      transition: var(--transition-smooth);

      &:hover {
        transform: translateY(-4px) scale(1.02);
      }

      .insight-meta {
        display: flex;
        flex-direction: column;
        margin-bottom: 16px;

        .insight-book {
          font-weight: 700;
          font-size: 15px;
          letter-spacing: 0.2px;
        }

        .insight-author {
          font-size: 12px;
          opacity: 0.8;
          margin-top: 2px;
        }
      }

      .insight-text {
        font-size: 18px;
        line-height: 1.5;
        font-weight: 500;
        margin: 0 0 20px 0;
        font-style: italic;
      }

      .insight-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 12px;
        opacity: 0.9;
        font-weight: 600;

        .footer-icon {
          width: 14px;
          height: 14px;
        }
      }
    }

    .continue-card {
      display: flex;
      gap: 16px;
      padding: 16px;
      border-radius: var(--border-radius-lg);
      cursor: pointer;
      transition: var(--transition-smooth);

      &:hover {
        transform: translateY(-2px);
        background: rgba(99, 102, 241, 0.05);
      }

      .book-cover {
        width: 80px;
        height: 110px;
        object-fit: cover;
        border-radius: var(--border-radius-sm);
        box-shadow: var(--shadow-premium);
      }

      .book-cover-placeholder {
        width: 80px;
        height: 110px;
        background: linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%);
        border-radius: var(--border-radius-sm);
        display: flex;
        align-items: center;
        justify-content: center;
        color: #64748b;

        .cover-icon {
          width: 24px;
          height: 24px;
        }
      }

      .continue-details {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: center;

        .category-tag {
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          color: var(--primary-color);
          letter-spacing: 0.5px;
          margin-bottom: 4px;
        }

        h3 {
          font-size: 16px;
          font-weight: 700;
          margin: 0 0 2px 0;
          line-height: 1.3;
        }

        p {
          font-size: 13px;
          color: var(--text-secondary);
          margin: 0 0 12px 0;
        }

        .progress-bar-container {
          height: 6px;
          background: var(--border-color);
          border-radius: var(--border-radius-full);
          overflow: hidden;
          margin-bottom: 6px;

          .progress-bar {
            height: 100%;
            background: var(--primary-color);
            border-radius: var(--border-radius-full);
          }
        }

        .progress-meta {
          display: flex;
          justify-content: space-between;
          font-size: 11px;
          color: var(--text-secondary);
        }
      }
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;

      .stat-box {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 16px;
        border-radius: var(--border-radius-md);
        text-align: center;

        .stat-icon {
          width: 20px;
          height: 20px;
          margin-bottom: 8px;

          &.purple { color: #8b5cf6; }
          &.sunset { color: #f97316; }
          &.blue { color: #3b82f6; }
        }

        .stat-value {
          font-size: 20px;
          font-weight: 800;
          letter-spacing: -0.5px;
        }

        .stat-label {
          font-size: 11px;
          color: var(--text-secondary);
          margin-top: 2px;
        }
      }
    }

    .books-scroll {
      display: flex;
      gap: 16px;
      overflow-x: auto;
      padding-bottom: 8px;
      scrollbar-width: none;

      &::-webkit-scrollbar {
        display: none;
      }

      .book-scroll-item {
        flex: 0 0 120px;
        padding: 8px;
        border-radius: var(--border-radius-md);
        cursor: pointer;
        transition: var(--transition-smooth);

        &:hover {
          transform: translateY(-2px);
        }

        .scroll-cover {
          width: 100%;
          height: 140px;
          object-fit: cover;
          border-radius: var(--border-radius-sm);
        }

        .book-cover-placeholder.mini {
          width: 100%;
          height: 140px;
          background: linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%);
          border-radius: var(--border-radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #64748b;

          .cover-icon-mini {
            width: 20px;
            height: 20px;
          }
        }

        .scroll-details {
          margin-top: 8px;

          h4 {
            font-size: 12px;
            font-weight: 700;
            margin: 0;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          p {
            font-size: 10px;
            color: var(--text-secondary);
            margin: 2px 0 0 0;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
        }
      }
    }

    .categories-scroll {
      display: flex;
      gap: 10px;
      overflow-x: auto;
      padding-bottom: 8px;
      scrollbar-width: none;

      &::-webkit-scrollbar {
        display: none;
      }

      .category-chip {
        padding: 8px 16px;
        border-radius: var(--border-radius-full);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
        background: var(--surface-solid);
        border: 1px solid var(--border-color);
        color: var(--text-primary);
        transition: var(--transition-smooth);

        &:hover {
          background: var(--primary-color);
          color: #ffffff;
          border-color: var(--primary-color);
        }
      }
    }
  `]
})
export class HomeComponent implements OnInit {
  private dbService = inject(DatabaseService);
  private router = inject(Router);

  greeting = 'Welcome back!';
  recentlyAddedBooks: Book[] = [];
  lastReadBook: Book | null = null;
  categories: string[] = [];
  stats: AppStatistics | null = null;

  todaySummaryBook: Book | null = null;
  todaySummaryPoint = '';
  todaySummaryIndex = 0;

  async ngOnInit() {
    this.setGreeting();

    // Fetch Books
    const books = await firstValueFrom(this.dbService.getBooks());
    if (books && books.length > 0) {
      // Sort recently added (createdAt desc)
      this.recentlyAddedBooks = [...books].sort((a, b) => {
        const timeA = a.createdAt ? (a.createdAt.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt).getTime()) : 0;
        const timeB = b.createdAt ? (b.createdAt.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt).getTime()) : 0;
        return timeB - timeA;
      }).slice(0, 5);

      // Find last read book
      const sortedByRead = [...books].filter(b => b.lastRead).sort((a, b) => {
        const timeA = a.lastRead ? (a.lastRead.toDate ? a.lastRead.toDate().getTime() : new Date(a.lastRead).getTime()) : 0;
        const timeB = b.lastRead ? (b.lastRead.toDate ? b.lastRead.toDate().getTime() : new Date(b.lastRead).getTime()) : 0;
        return timeB - timeA;
      });
      if (sortedByRead.length > 0) {
        this.lastReadBook = sortedByRead[0];
      }

      // Categories list
      const baseCategories = ['Business', 'Programming', 'Finance', 'Health', 'Productivity', 'Psychology', 'Self Improvement', 'Leadership', 'History', 'Science'];
      const settings = await firstValueFrom(this.dbService.getSettings());
      const customCats = settings?.customCategories || [];
      this.categories = Array.from(new Set([...baseCategories, ...customCats]));

      // Set Today's Insight (persisted based on the current date string)
      this.setTodayInsight(books);
    }

    // Fetch Stats
    this.dbService.getStatistics().subscribe(stats => {
      this.stats = stats;
    });
  }

  setGreeting() {
    const hours = new Date().getHours();
    if (hours < 12) this.greeting = 'Good morning ✨';
    else if (hours < 18) this.greeting = 'Good afternoon ☀️';
    else this.greeting = 'Good evening 🌙';
  }

  setTodayInsight(books: Book[]) {
    const now = new Date();
    const dayOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
    const validBooks = books.filter(b => b.summary && b.summary.length > 0);

    if (validBooks.length > 0) {
      const bookIndex = dayOfYear % validBooks.length;
      this.todaySummaryBook = validBooks[bookIndex];
      const pointIndex = dayOfYear % this.todaySummaryBook.summary.length;
      this.todaySummaryPoint = this.todaySummaryBook.summary[pointIndex].text;
      this.todaySummaryIndex = pointIndex;
    }
  }

  getProgressPercent(book: Book): number {
    if (!book.summary || book.summary.length === 0) return 0;
    return Math.round(((book.currentIndex + 1) / book.summary.length) * 100);
  }

  openReader(book: Book, index?: number) {
    const queryParams: any = {};
    if (index !== undefined) {
      queryParams.index = index;
    }
    this.router.navigate(['/reader', book.id], { queryParams });
  }

  openBookDetails(id: string) {
    this.router.navigate(['/book', id]);
  }

  viewLibrary() {
    this.router.navigate(['/library']);
  }

  viewCategory(category: string) {
    this.router.navigate(['/library'], { queryParams: { category } });
  }
}
