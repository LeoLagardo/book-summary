import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { DatabaseService } from '../../core/services/database.service';
import { Book } from '../../core/models/book.model';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-reader',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="container reader-screen" *ngIf="book">
      <!-- Reader Header -->
      <header class="reader-header">
        <button class="header-btn glass-panel" (click)="exitReader()">
          <lucide-icon name="chevron-left" class="header-icon-svg"></lucide-icon>
        </button>
        <div class="reader-header-title">
          <h2>{{ book.title }}</h2>
          <span>by {{ book.author }}</span>
        </div>
        <button class="header-btn glass-panel" (click)="speakSummary()" title="Speak aloud text">
          <lucide-icon name="volume-2" class="header-icon-svg"></lucide-icon>
        </button>
      </header>

      <!-- Reader Main Area (swipe/gesture region) -->
      <main class="reader-container"
            (touchstart)="onTouchStart($event)"
            (touchend)="onTouchEnd($event)">

        <!-- Summary Navigation Progress Indicator -->
        <div class="reader-progress">
          <span>Point {{ currentIndex + 1 }} of {{ book.summary.length }}</span>
          <div class="progress-bar-container">
            <div class="progress-bar" [style.width.%]="getProgressPercent()"></div>
          </div>
        </div>

        <!-- The Summary Point Card with glassmorphism accent -->
        <div class="summary-card-wrapper">
          <div class="summary-card glass-panel" [class.animate-next]="slideDirection === 'next'" [class.animate-prev]="slideDirection === 'prev'">
            <p class="summary-text">{{ book.summary[currentIndex].text }}</p>
          </div>
        </div>

        <!-- Minimal Nav Actions -->
        <div class="navigation-actions">
          <button class="nav-btn glass-panel" [disabled]="currentIndex === 0" (click)="prevPoint()">
            <lucide-icon name="chevron-left" class="nav-icon-svg"></lucide-icon>
            <span>Previous</span>
          </button>

          <button class="nav-btn glass-panel accent-btn" (click)="shufflePoints()">
            <lucide-icon name="shuffle" class="nav-icon-svg"></lucide-icon>
            <span>Shuffle</span>
          </button>

          <button class="nav-btn glass-panel" [disabled]="currentIndex === book.summary.length - 1" (click)="nextPoint()">
            <span>Next</span>
            <lucide-icon name="chevron-right" class="nav-icon-svg"></lucide-icon>
          </button>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .reader-screen {
      display: flex;
      flex-direction: column;
      height: 100vh;
      box-sizing: border-box;
      padding-top: 24px;
      padding-bottom: 120px;
      justify-content: space-between;
    }

    .reader-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;

      .header-btn {
        background: var(--surface-solid);
        border: 1px solid var(--border-color);
        outline: none;
        cursor: pointer;
        width: 44px;
        height: 44px;
        border-radius: var(--border-radius-full);
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--text-primary);
        transition: var(--transition-smooth);

        &:hover {
          background: var(--border-color);
          transform: translateY(-2px);
        }
      }

      .reader-header-title {
        text-align: center;
        flex: 1;
        overflow: hidden;

        h2 {
          font-size: 16px;
          font-weight: 800;
          margin: 0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        span {
          font-size: 11px;
          color: var(--text-secondary);
        }
      }
    }

    .reader-container {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 32px;
      margin-top: 16px;
    }

    .reader-progress {
      text-align: center;

      span {
        font-size: 13px;
        font-weight: 700;
        color: var(--text-secondary);
        letter-spacing: 0.5px;
      }

      .progress-bar-container {
        height: 4px;
        background: var(--border-color);
        border-radius: var(--border-radius-full);
        overflow: hidden;
        margin-top: 8px;

        .progress-bar {
          height: 100%;
          background: var(--primary-color);
          border-radius: var(--border-radius-full);
          transition: width 0.3s ease;
        }
      }
    }

    .summary-card-wrapper {
      position: relative;
      perspective: 1000px;
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .summary-card {
      padding: 40px 32px;
      border-radius: var(--border-radius-lg);
      width: 100%;
      min-height: 220px;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      box-sizing: border-box;
      transition: var(--transition-smooth);
      backface-visibility: hidden;

      .summary-text {
        font-size: 24px;
        line-height: 1.6;
        font-weight: 600;
        margin: 0;
        letter-spacing: -0.3px;
        text-shadow: 0 1px 2px rgba(0,0,0,0.02);

        @media (max-width: 500px) {
          font-size: 18px;
          line-height: 1.5;
        }
      }
    }

    /* Swipe animations */
    .animate-next {
      animation: slideNext 0.4s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .animate-prev {
      animation: slidePrev 0.4s cubic-bezier(0.16, 1, 0.3, 1);
    }

    @keyframes slideNext {
      0% { opacity: 0; transform: translateX(30px) rotateY(5deg); }
      100% { opacity: 1; transform: translateX(0) rotateY(0); }
    }

    @keyframes slidePrev {
      0% { opacity: 0; transform: translateX(-30px) rotateY(-5deg); }
      100% { opacity: 1; transform: translateX(0) rotateY(0); }
    }

    .navigation-actions {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;

      .nav-btn {
        background: var(--surface-solid);
        border: 1px solid var(--border-color);
        color: var(--text-primary);
        outline: none;
        cursor: pointer;
        padding: 12px;
        border-radius: var(--border-radius-full);
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        font-weight: 700;
        font-size: 12px;
        transition: var(--transition-smooth);

        &:hover:not(:disabled) {
          transform: translateY(-2px);
          background: var(--border-color);
        }

        &:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        &.accent-btn {
          background: var(--primary-glow);
          color: var(--primary-color);
          border-color: var(--primary-color);
        }
      }

      .nav-icon-svg {
        width: 14px;
        height: 14px;
      }
    }
  `]
})
export class ReaderComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private dbService = inject(DatabaseService);

  bookId = '';
  book: Book | null = null;
  currentIndex = 0;
  slideDirection: 'next' | 'prev' | null = null;

  // Swipe gesture variables
  private touchStartX = 0;
  private touchEndX = 0;

  async ngOnInit() {
    this.route.params.subscribe(async params => {
      this.bookId = params['id'];
      if (this.bookId) {
        const bookObj = await firstValueFrom(this.dbService.getBook(this.bookId));
        if (bookObj) {
          this.book = bookObj;

          // Check for query parameters first, then auto-saved index
          this.route.queryParams.subscribe(qParams => {
            if (qParams['index'] !== undefined) {
              this.currentIndex = Number(qParams['index']);
            } else {
              this.currentIndex = bookObj.currentIndex || 0;
            }
            this.saveProgress();
          });
        }
      }
    });
  }

  getProgressPercent(): number {
    if (!this.book || !this.book.summary || this.book.summary.length === 0) return 0;
    return Math.round(((this.currentIndex + 1) / this.book.summary.length) * 100);
  }

  async nextPoint() {
    if (!this.book || this.currentIndex >= this.book.summary.length - 1) return;
    this.slideDirection = 'next';
    this.currentIndex++;
    await this.saveProgress();
    setTimeout(() => this.slideDirection = null, 400);
  }

  async prevPoint() {
    if (!this.book || this.currentIndex === 0) return;
    this.slideDirection = 'prev';
    this.currentIndex--;
    await this.saveProgress();
    setTimeout(() => this.slideDirection = null, 400);
  }

  async shufflePoints() {
    if (!this.book || !this.book.summary || this.book.summary.length === 0) return;
    this.slideDirection = Math.random() > 0.5 ? 'next' : 'prev';
    this.currentIndex = Math.floor(Math.random() * this.book.summary.length);
    await this.saveProgress();
    setTimeout(() => this.slideDirection = null, 400);
  }

  async saveProgress() {
    if (!this.book) return;
    await this.dbService.updateBook(this.bookId, {
      currentIndex: this.currentIndex,
      lastRead: new Date()
    });
    await this.dbService.updateLastReadAndStreak();
  }

  speakSummary() {
    if (!this.book) return;
    const currentText = this.book.summary[this.currentIndex]?.text;
    if (currentText && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(currentText);
      window.speechSynthesis.speak(utterance);
    }
  }

  // Swipe Gestures
  onTouchStart(event: TouchEvent) {
    this.touchStartX = event.changedTouches[0].screenX;
  }

  onTouchEnd(event: TouchEvent) {
    this.touchEndX = event.changedTouches[0].screenX;
    this.handleSwipeGesture();
  }

  handleSwipeGesture() {
    const swipeThreshold = 50;
    if (this.touchStartX - this.touchEndX > swipeThreshold) {
      // Swiped Left -> Next
      this.nextPoint();
    } else if (this.touchEndX - this.touchStartX > swipeThreshold) {
      // Swiped Right -> Prev
      this.prevPoint();
    }
  }

  exitReader() {
    this.router.navigate(['/book', this.bookId]);
  }
}
