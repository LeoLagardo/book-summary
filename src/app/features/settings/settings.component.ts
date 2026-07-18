import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { DatabaseService } from '../../core/services/database.service';
import { StorageService } from '../../core/services/storage.service';
import { NotificationService } from '../../core/services/notification.service';
import { ThemeService, AppTheme } from '../../core/services/theme.service';
import { AppSettings, Book } from '../../core/models/book.model';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, FormsModule],
  template: `
    <div class="container settings-screen">
      <header class="settings-header">
        <h1>Settings & Tools</h1>
        <p class="subtitle">Personalize your reader experience, import/export books, and configure local alerts.</p>
      </header>

      <!-- Active Book Mode: Add or Edit Book Panel -->
      <section class="section-card glass-panel editing-panel-card" id="edit-book-section" *ngIf="isEditMode || isAddMode">
        <div class="panel-header">
          <h2>{{ isEditMode ? 'Edit Book' : 'Add New Book' }}</h2>
          <button class="close-panel-btn" (click)="cancelBookEdit()">Cancel</button>
        </div>

        <div class="form-group">
          <label>Book Title*</label>
          <input type="text" [(ngModel)]="bookForm.title" placeholder="e.g. Atomic Habits">
        </div>

        <div class="form-group">
          <label>Author Name*</label>
          <input type="text" [(ngModel)]="bookForm.author" placeholder="e.g. James Clear">
        </div>

        <div class="form-group">
          <label>Category*</label>
          <select [(ngModel)]="bookForm.category">
            <option value="" disabled selected>Select Category</option>
            <option *ngFor="let cat of categories" [value]="cat">{{ cat }}</option>
          </select>

          <div class="add-custom-cat-row">
            <input type="text" placeholder="Or type new category" [(ngModel)]="newCustomCatName">
            <button class="add-cat-btn" (click)="addCustomCategory()">Add</button>
          </div>
        </div>

        <!-- Cover Image Selection -->
        <div class="form-group">
          <label>Cover Image (JPEG/PNG or URL)</label>
          <input type="text" [(ngModel)]="bookForm.cover" placeholder="Or enter an image URL directly">
          <div class="file-upload-wrapper">
            <input type="file" id="cover-file-upload" (change)="onCoverFileSelected($event)" accept="image/*">
            <p class="upload-tip" *ngIf="uploadingCover">Uploading cover image to Firebase Storage...</p>
          </div>
        </div>

        <!-- Summary Points Editor -->
        <div class="form-group">
          <label class="points-label-row">
            <span>Summary Points ({{ bookForm.summary ? bookForm.summary.length : 0 }})*</span>
            <button class="add-point-btn" (click)="addBlankSummaryPoint()">
              <lucide-icon name="plus" class="btn-icon"></lucide-icon> Add Point
            </button>
          </label>

          <div class="points-edit-list">
            <div class="point-edit-row" *ngFor="let point of bookForm.summary; let idx = index">
              <span class="point-num">{{ idx + 1 }}</span>
              <textarea [(ngModel)]="point.text" placeholder="Enter summary point text..."></textarea>
              <button class="delete-point-btn" (click)="deleteSummaryPoint(idx)">
                <lucide-icon name="trash-2" class="trash-icon"></lucide-icon>
              </button>
            </div>
          </div>
        </div>

        <!-- Validation warning -->
        <p class="validation-warning" *ngIf="formError">{{ formError }}</p>

        <!-- Save Actions -->
        <div class="panel-actions">
          <button class="save-btn gradient-card-purple" (click)="saveBook()">
            <lucide-icon name="save" class="btn-icon"></lucide-icon>
            <span>Save Book</span>
          </button>
          <button class="delete-book-btn" *ngIf="isEditMode" (click)="deleteBookFromDb()">
            <lucide-icon name="trash-2" class="btn-icon"></lucide-icon>
            <span>Delete Book</span>
          </button>
        </div>
      </section>

      <!-- Theme Switcher section -->
      <section class="section-card glass-panel" *ngIf="settings">
        <h2>Visual Appearance</h2>
        <p class="sec-desc">Choose a design variant that matches your current reading environment.</p>

        <div class="themes-grid">
          <button class="theme-btn light" [class.active]="currentTheme === 'light'" (click)="setTheme('light')">
            <div class="theme-preview"></div>
            <span>Light Mode</span>
          </button>

          <button class="theme-btn dark" [class.active]="currentTheme === 'dark'" (click)="setTheme('dark')">
            <div class="theme-preview"></div>
            <span>Dark Slate</span>
          </button>

          <button class="theme-btn amoled" [class.active]="currentTheme === 'amoled'" (click)="setTheme('amoled')">
            <div class="theme-preview"></div>
            <span>AMOLED Black</span>
          </button>

          <button class="theme-btn sepia" [class.active]="currentTheme === 'sepia'" (click)="setTheme('sepia')">
            <div class="theme-preview"></div>
            <span>Warm Sepia</span>
          </button>
        </div>
      </section>

      <!-- Grid/List Default Switcher -->
      <section class="section-card glass-panel" *ngIf="settings">
        <h2>Default Library Layout</h2>
        <div class="toggle-row">
          <span>Preferred layout mode when loading Library:</span>
          <div class="binary-toggle">
            <button [class.active]="settings.defaultView === 'grid'" (click)="updateDefaultView('grid')">
              <lucide-icon name="grid" class="btn-icon-sm"></lucide-icon> Grid
            </button>
            <button [class.active]="settings.defaultView === 'list'" (click)="updateDefaultView('list')">
              <lucide-icon name="list" class="btn-icon-sm"></lucide-icon> List
            </button>
          </div>
        </div>
      </section>

      <!-- Import Section with JSON -->
      <section class="section-card glass-panel">
        <h2>Import Books via JSON</h2>
        <p class="sec-desc">Batch import books directly. Paste an array format JSON structure to populate database.</p>

        <textarea
          class="json-import-box"
          placeholder='[
  {
    "title": "Atomic Habits",
    "author": "James Clear",
    "category": "Self Improvement",
    "cover": "",
    "summary": [
      { "text": "Every action you take is a vote for the person you wish to become." }
    ]
  }
]'
          [(ngModel)]="jsonImportText"
        ></textarea>

        <p class="error-text" *ngIf="importError">{{ importError }}</p>
        <p class="success-text" *ngIf="importSuccess">{{ importSuccess }}</p>

        <!-- Preview imported lists -->
        <div class="preview-import-container" *ngIf="importPreviewBooks.length > 0">
          <h3>Import Preview ({{ importPreviewBooks.length }} books recognized)</h3>
          <div class="preview-book-list">
            <div class="preview-book-item" *ngFor="let pBook of importPreviewBooks">
              <h4>{{ pBook.title }} <span>by {{ pBook.author }}</span></h4>
              <p>Category: {{ pBook.category }} | Summaries count: {{ pBook.summary ? pBook.summary.length : 0 }}</p>
            </div>
          </div>
        </div>

        <div class="import-actions">
          <button class="action-btn glass-panel" (click)="validateAndPreviewJson()">Validate & Preview</button>
          <button class="action-btn gradient-card-purple" [disabled]="importPreviewBooks.length === 0" (click)="commitImportedBooks()">
            Commit Import (Save to Firestore)
          </button>
        </div>
      </section>

      <!-- Export, Backup, and Reset Section -->
      <section class="section-card glass-panel">
        <h2>Backup & Storage Control</h2>
        <p class="sec-desc">Safeguard your reading logs, statistics, settings, and book definitions.</p>

        <div class="backup-actions-grid">
          <button class="backup-btn glass-panel" (click)="exportAllData()">
            <lucide-icon name="download" class="b-icon"></lucide-icon>
            <div>
              <strong>Export All Data</strong>
              <span>Save everything as a local JSON file</span>
            </div>
          </button>

          <label class="backup-btn glass-panel cursor-pointer">
            <lucide-icon name="upload" class="b-icon"></lucide-icon>
            <div>
              <strong>Restore Backup</strong>
              <span>Import a previously exported JSON backup</span>
            </div>
            <input type="file" (change)="onRestoreBackupSelected($event)" accept=".json" style="display: none;">
          </label>
        </div>

        <div class="reset-zone">
          <h3>Dangerous Actions</h3>
          <p>This will erase all custom settings, stored summary books, and streak data on Firebase permanently.</p>
          <button class="danger-btn" (click)="resetEntireApplication()">Reset Entire Application</button>
        </div>
      </section>

      <!-- Local Notification Alert Configurations -->
      <section class="section-card glass-panel" *ngIf="settings">
        <h2>Local Reminder Notifications</h2>
        <p class="sec-desc">Keep your reading habits active with service-worker powered native alert reminders.</p>

        <!-- Enable toggle -->
        <div class="notification-enable-row">
          <span>Enable Reading Reminders</span>
          <button class="toggle-switch-btn" [class.enabled]="settings.notificationsEnabled" (click)="toggleNotificationsEnabled()">
            <div class="switch-handle"></div>
          </button>
        </div>

        <div class="notification-sub-configs" *ngIf="settings.notificationsEnabled">
          <!-- Notification source selection -->
          <div class="config-group">
            <label>Reminders Material Source</label>
            <select [(ngModel)]="settings.notificationSource" (change)="saveCurrentSettings()">
              <option value="random">Random book from entire Library</option>
              <option value="current">Most recently read book</option>
              <option value="favorites">Favorite Books Only</option>
              <option value="recently-added">Top 5 Recently Added Books</option>
            </select>
          </div>

          <!-- Alert intervals selection -->
          <div class="config-group">
            <label>Notification Timing Model</label>
            <div class="toggle-sub-row">
              <button
                class="timing-model-btn"
                [class.active]="settings.notificationInterval === 0"
                (click)="setTimingModelSpecificTimes()"
              >Specific Times</button>
              <button
                class="timing-model-btn"
                [class.active]="settings.notificationInterval > 0"
                (click)="setTimingModelInterval()"
              >Fixed Intervals</button>
            </div>
          </div>

          <!-- Specific times edit panel -->
          <div class="config-group" *ngIf="settings.notificationInterval === 0">
            <label>Dispatch Times (HH:MM)</label>
            <div class="times-flex-list">
              <div class="time-item-chip" *ngFor="let time of settings.notificationTimes; let timeIdx = index">
                <span>{{ time }}</span>
                <button (click)="removeNotificationTime(timeIdx)">×</button>
              </div>
            </div>

            <div class="add-time-row">
              <input type="time" [(ngModel)]="newNotificationTime">
              <button class="add-time-btn" (click)="addNotificationTime()">Add Time</button>
            </div>
          </div>

          <!-- Fixed interval select panel -->
          <div class="config-group" *ngIf="settings.notificationInterval > 0">
            <label>Alert Trigger Interval</label>
            <select [(ngModel)]="settings.notificationInterval" (change)="saveCurrentSettings()">
              <option [value]="2">Every 2 Hours</option>
              <option [value]="4">Every 4 Hours</option>
              <option [value]="6">Every 6 Hours</option>
              <option [value]="8">Every 8 Hours</option>
              <option [value]="12">Every 12 Hours</option>
            </select>
          </div>

          <!-- Test instant dispatch trigger -->
          <button class="test-dispatch-btn" (click)="triggerTestNotification()">
            <lucide-icon name="sparkles" class="btn-icon-sm"></lucide-icon>
            <span>Trigger Sample Notification Alert Instantly</span>
          </button>
        </div>
      </section>

      <!-- App Info / Footer -->
      <section class="about-card glass-panel">
        <div class="about-row">
          <lucide-icon name="info" class="about-icon"></lucide-icon>
          <div>
            <h3>Book Summary Reader PWA</h3>
            <p>Version 1.0.0 • Developed for private personal use. Minimalist, premium and lightning fast summaries explorer with offline service caching support.</p>
          </div>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .settings-screen {
      padding-top: 40px;
      display: flex;
      flex-direction: column;
      gap: 32px;
    }

    .settings-header {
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

    .section-card {
      padding: 24px;
      border-radius: var(--border-radius-lg);

      h2 {
        font-size: 18px;
        font-weight: 700;
        margin: 0 0 4px 0;
      }

      .sec-desc {
        font-size: 13px;
        color: var(--text-secondary);
        margin: 0 0 20px 0;
      }
    }

    .editing-panel-card {
      border: 2px solid var(--primary-color);
      animation: expandPanel 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }

    @keyframes expandPanel {
      0% { opacity: 0; transform: scale(0.97); }
      100% { opacity: 1; transform: scale(1); }
    }

    .panel-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;

      h2 {
        margin: 0;
      }

      .close-panel-btn {
        background: none;
        border: none;
        color: var(--text-secondary);
        font-weight: 700;
        cursor: pointer;
        font-size: 13px;

        &:hover {
          color: var(--text-primary);
        }
      }
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-bottom: 16px;

      label {
        font-size: 12px;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--primary-color);
        letter-spacing: 0.5px;
      }

      input[type="text"], select, textarea {
        background: var(--bg-color);
        border: 1px solid var(--border-color);
        color: var(--text-primary);
        padding: 10px 14px;
        border-radius: var(--border-radius-md);
        font-size: 14px;
        font-family: inherit;
        font-weight: 500;
        outline: none;

        &:focus {
          border-color: var(--primary-color);
        }
      }

      textarea {
        min-height: 80px;
        resize: vertical;
      }

      .add-custom-cat-row {
        display: flex;
        gap: 8px;
        margin-top: 8px;

        input {
          flex: 1;
        }

        .add-cat-btn {
          background: var(--surface-solid);
          border: 1px solid var(--border-color);
          color: var(--text-primary);
          padding: 8px 16px;
          border-radius: var(--border-radius-md);
          font-weight: 600;
          font-size: 12px;
          cursor: pointer;

          &:hover {
            background: var(--border-color);
          }
        }
      }

      .file-upload-wrapper {
        margin-top: 6px;

        input[type="file"] {
          font-size: 12px;
          color: var(--text-secondary);
        }

        .upload-tip {
          font-size: 11px;
          color: var(--primary-color);
          font-weight: 600;
          margin: 4px 0 0 0;
        }
      }

      .points-label-row {
        display: flex;
        justify-content: space-between;
        align-items: center;

        .add-point-btn {
          background: var(--primary-glow);
          color: var(--primary-color);
          border: none;
          padding: 4px 10px;
          border-radius: var(--border-radius-full);
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 4px;
        }
      }
    }

    .points-edit-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-height: 300px;
      overflow-y: auto;
      padding: 4px;

      .point-edit-row {
        display: flex;
        align-items: center;
        gap: 8px;

        .point-num {
          font-size: 11px;
          font-weight: 800;
          color: var(--text-secondary);
          width: 20px;
          text-align: center;
        }

        textarea {
          flex: 1;
          min-height: 48px;
          font-size: 13px;
        }

        .delete-point-btn {
          background: none;
          border: none;
          outline: none;
          cursor: pointer;
          color: #ef4444;
          padding: 6px;

          &:hover {
            opacity: 0.8;
          }

          .trash-icon {
            width: 16px;
            height: 16px;
          }
        }
      }
    }

    .validation-warning {
      color: #ef4444;
      font-size: 12px;
      font-weight: 600;
      margin: 8px 0;
    }

    .panel-actions {
      display: flex;
      gap: 12px;
      margin-top: 20px;

      .save-btn {
        flex: 1;
        border: none;
        outline: none;
        padding: 12px;
        border-radius: var(--border-radius-full);
        color: #ffffff;
        font-weight: 700;
        font-size: 14px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
      }

      .delete-book-btn {
        background: rgba(239, 68, 68, 0.1);
        border: 1px solid rgba(239, 68, 68, 0.2);
        color: #ef4444;
        padding: 12px 20px;
        border-radius: var(--border-radius-full);
        font-weight: 700;
        font-size: 14px;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 6px;

        &:hover {
          background: rgba(239, 68, 68, 0.2);
        }
      }
    }

    .themes-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;

      @media (min-width: 500px) {
        grid-template-columns: repeat(4, 1fr);
      }

      .theme-btn {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        padding: 12px;
        border-radius: var(--border-radius-md);
        border: 1px solid var(--border-color);
        background: var(--surface-solid);
        color: var(--text-primary);
        cursor: pointer;
        transition: var(--transition-smooth);

        &:hover {
          transform: translateY(-2px);
        }

        &.active {
          border-color: var(--primary-color);
          background: var(--primary-glow);
          box-shadow: 0 4px 12px var(--primary-glow);
        }

        .theme-preview {
          width: 32px;
          height: 32px;
          border-radius: var(--border-radius-full);
          border: 1px solid var(--border-color);
        }

        &.light .theme-preview { background-color: #ffffff; }
        &.dark .theme-preview { background-color: #0f172a; }
        &.amoled .theme-preview { background-color: #000000; }
        &.sepia .theme-preview { background-color: #f4ecd8; }

        span {
          font-size: 12px;
          font-weight: 700;
        }
      }
    }

    .toggle-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;

      @media (max-width: 450px) {
        flex-direction: column;
        align-items: flex-start;
      }

      span {
        font-size: 13px;
        font-weight: 600;
        color: var(--text-secondary);
      }

      .binary-toggle {
        display: flex;
        border: 1px solid var(--border-color);
        border-radius: var(--border-radius-full);
        overflow: hidden;
        background: var(--bg-color);

        button {
          background: none;
          border: none;
          outline: none;
          cursor: pointer;
          padding: 8px 16px;
          font-size: 12px;
          font-weight: 700;
          color: var(--text-secondary);
          display: flex;
          align-items: center;
          gap: 6px;
          transition: var(--transition-smooth);

          &.active {
            background: var(--primary-color);
            color: #ffffff;
          }
        }
      }
    }

    .json-import-box {
      width: 100%;
      height: 120px;
      background: var(--bg-color);
      border: 1px solid var(--border-color);
      color: var(--text-primary);
      padding: 12px;
      border-radius: var(--border-radius-md);
      font-family: monospace;
      font-size: 12px;
      outline: none;
      resize: vertical;
      box-sizing: border-box;

      &:focus {
        border-color: var(--primary-color);
      }
    }

    .error-text {
      color: #ef4444;
      font-size: 12px;
      font-weight: 600;
      margin: 8px 0 0 0;
    }

    .success-text {
      color: #10b981;
      font-size: 12px;
      font-weight: 600;
      margin: 8px 0 0 0;
    }

    .preview-import-container {
      margin-top: 16px;
      border: 1px solid var(--border-color);
      border-radius: var(--border-radius-md);
      padding: 12px;
      background: var(--bg-color);

      h3 {
        font-size: 12px;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--primary-color);
        margin: 0 0 8px 0;
      }

      .preview-book-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        max-height: 150px;
        overflow-y: auto;
      }

      .preview-book-item {
        border-bottom: 1px solid var(--border-color);
        padding-bottom: 6px;

        h4 {
          font-size: 13px;
          font-weight: 700;
          margin: 0;

          span {
            font-weight: 500;
            color: var(--text-secondary);
            font-size: 11px;
          }
        }

        p {
          font-size: 10px;
          color: var(--text-secondary);
          margin: 2px 0 0 0;
        }
      }
    }

    .import-actions {
      display: flex;
      gap: 12px;
      margin-top: 16px;

      .action-btn {
        flex: 1;
        border: none;
        outline: none;
        cursor: pointer;
        padding: 10px;
        border-radius: var(--border-radius-full);
        font-weight: 700;
        font-size: 13px;
        transition: var(--transition-smooth);

        &.glass-panel {
          background: var(--surface-solid);
          border: 1px solid var(--border-color);
          color: var(--text-primary);

          &:hover {
            background: var(--border-color);
          }
        }

        &.gradient-card-purple {
          color: #ffffff;
          box-shadow: 0 4px 12px var(--primary-glow);
        }

        &:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      }
    }

    .backup-actions-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
      margin-bottom: 24px;

      @media (max-width: 450px) {
        grid-template-columns: 1fr;
      }

      .backup-btn {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 14px;
        border-radius: var(--border-radius-md);
        background: var(--surface-solid);
        border: 1px solid var(--border-color);
        cursor: pointer;
        text-align: left;
        transition: var(--transition-smooth);

        &:hover {
          transform: translateY(-2px);
          background: var(--primary-glow);
          border-color: var(--primary-color);
        }

        .b-icon {
          width: 24px;
          height: 24px;
          color: var(--primary-color);
        }

        strong {
          display: block;
          font-size: 13px;
          font-weight: 700;
          color: var(--text-primary);
        }

        span {
          font-size: 11px;
          color: var(--text-secondary);
        }
      }
    }

    .reset-zone {
      border-top: 1px solid var(--border-color);
      padding-top: 16px;

      h3 {
        font-size: 13px;
        font-weight: 700;
        color: #ef4444;
        margin: 0;
      }

      p {
        font-size: 11px;
        color: var(--text-secondary);
        margin: 4px 0 12px 0;
      }

      .danger-btn {
        background: none;
        border: 1px solid rgba(239, 68, 68, 0.3);
        color: #ef4444;
        padding: 8px 16px;
        border-radius: var(--border-radius-full);
        font-weight: 700;
        font-size: 12px;
        cursor: pointer;
        transition: var(--transition-smooth);

        &:hover {
          background: rgba(239, 68, 68, 0.1);
          transform: translateY(-1px);
        }
      }
    }

    /* Reminders alert list CSS */
    .notification-enable-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;

      span {
        font-size: 14px;
        font-weight: 700;
      }

      .toggle-switch-btn {
        background: var(--border-color);
        border: none;
        outline: none;
        width: 48px;
        height: 24px;
        border-radius: var(--border-radius-full);
        position: relative;
        cursor: pointer;
        transition: var(--transition-smooth);

        &.enabled {
          background: var(--primary-color);

          .switch-handle {
            left: 26px;
          }
        }

        .switch-handle {
          position: absolute;
          top: 3px;
          left: 4px;
          width: 18px;
          height: 18px;
          background: #ffffff;
          border-radius: var(--border-radius-full);
          transition: var(--transition-smooth);
        }
      }
    }

    .notification-sub-configs {
      display: flex;
      flex-direction: column;
      gap: 16px;
      border-top: 1px solid var(--border-color);
      padding-top: 16px;
      margin-top: 12px;
    }

    .config-group {
      display: flex;
      flex-direction: column;
      gap: 6px;

      label {
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--primary-color);
        letter-spacing: 0.5px;
      }

      select {
        background: var(--bg-color);
        border: 1px solid var(--border-color);
        color: var(--text-primary);
        padding: 8px 12px;
        border-radius: var(--border-radius-md);
        font-size: 13px;
        outline: none;
      }

      .toggle-sub-row {
        display: flex;
        border: 1px solid var(--border-color);
        border-radius: var(--border-radius-full);
        overflow: hidden;
        align-self: flex-start;

        .timing-model-btn {
          background: none;
          border: none;
          outline: none;
          cursor: pointer;
          padding: 6px 14px;
          font-size: 11px;
          font-weight: 700;
          color: var(--text-secondary);
          transition: var(--transition-smooth);

          &.active {
            background: var(--primary-color);
            color: #ffffff;
          }
        }
      }
    }

    .times-flex-list {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;

      .time-item-chip {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px;
        border-radius: var(--border-radius-full);
        background: var(--border-color);
        font-size: 12px;
        font-weight: 600;

        button {
          background: none;
          border: none;
          cursor: pointer;
          font-weight: 700;
          color: var(--text-secondary);

          &:hover {
            color: var(--text-primary);
          }
        }
      }
    }

    .add-time-row {
      display: flex;
      gap: 8px;
      margin-top: 6px;

      input[type="time"] {
        background: var(--bg-color);
        border: 1px solid var(--border-color);
        color: var(--text-primary);
        padding: 6px 10px;
        border-radius: var(--border-radius-md);
        font-size: 12px;
      }

      .add-time-btn {
        background: var(--surface-solid);
        border: 1px solid var(--border-color);
        color: var(--text-primary);
        padding: 6px 12px;
        border-radius: var(--border-radius-md);
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;

        &:hover {
          background: var(--border-color);
        }
      }
    }

    .test-dispatch-btn {
      align-self: flex-start;
      display: flex;
      align-items: center;
      gap: 6px;
      background: var(--primary-glow);
      color: var(--primary-color);
      border: 1px solid var(--primary-color);
      border-radius: var(--border-radius-full);
      padding: 8px 16px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      margin-top: 8px;
      transition: var(--transition-smooth);

      &:hover {
        transform: translateY(-1px);
        background: var(--primary-color);
        color: #ffffff;
      }
    }

    .about-card {
      padding: 16px;
      border-radius: var(--border-radius-md);

      .about-row {
        display: flex;
        gap: 12px;

        .about-icon {
          width: 24px;
          height: 24px;
          color: var(--primary-color);
          flex-shrink: 0;
        }

        h3 {
          font-size: 14px;
          font-weight: 700;
          margin: 0;
        }

        p {
          font-size: 11px;
          color: var(--text-secondary);
          margin: 4px 0 0 0;
          line-height: 1.4;
        }
      }
    }
  `]
})
export class SettingsComponent implements OnInit {
  private dbService = inject(DatabaseService);
  private storageService = inject(StorageService);
  private notificationService = inject(NotificationService);
  private themeService = inject(ThemeService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  settings: AppSettings | null = null;
  categories: string[] = [];

  // Book Editor Model
  isEditMode = false;
  isAddMode = false;
  bookIdBeingEdited = '';
  bookForm: Partial<Book> = {
    title: '',
    author: '',
    category: '',
    cover: '',
    summary: [],
    currentIndex: 0,
    timesOpened: 0,
    favorite: false
  };

  uploadingCover = false;
  newCustomCatName = '';
  formError = '';

  // JSON Import models
  jsonImportText = '';
  importError = '';
  importSuccess = '';
  importPreviewBooks: Book[] = [];

  // Local alert timers
  newNotificationTime = '08:00';

  get currentTheme(): AppTheme {
    return this.themeService.currentTheme();
  }

  async ngOnInit() {
    this.dbService.getSettings().subscribe(settings => {
      this.settings = settings;
      this.categories = Array.from(new Set([
        'Business', 'Programming', 'Finance', 'Health', 'Productivity', 'Psychology', 'Self Improvement', 'Leadership', 'History', 'Science',
        ...(settings?.customCategories || [])
      ]));
    });

    // Check queryParams to see if we came to edit a book or add a book
    this.route.queryParams.subscribe(async params => {
      const editBookId = params['editBook'];
      if (editBookId) {
        const bookToEdit = await firstValueFrom(this.dbService.getBook(editBookId));
        if (bookToEdit) {
          this.isEditMode = true;
          this.isAddMode = false;
          this.bookIdBeingEdited = editBookId;
          this.bookForm = JSON.parse(JSON.stringify(bookToEdit));

          setTimeout(() => {
            document.getElementById('edit-book-section')?.scrollIntoView({ behavior: 'smooth' });
          }, 300);
        }
      } else {
        this.resetBookForm();
        this.isAddMode = true;
        this.isEditMode = false;
      }
    });
  }

  resetBookForm() {
    this.bookForm = {
      title: '',
      author: '',
      category: '',
      cover: '',
      summary: [{ text: '' }],
      currentIndex: 0,
      timesOpened: 0,
      favorite: false
    };
  }

  setTheme(theme: AppTheme) {
    this.themeService.setTheme(theme);
    if (this.settings) {
      this.settings.theme = theme;
      this.saveCurrentSettings();
    }
  }

  updateDefaultView(view: 'grid' | 'list') {
    if (this.settings) {
      this.settings.defaultView = view;
      this.saveCurrentSettings();
    }
  }

  async toggleNotificationsEnabled() {
    if (this.settings) {
      const nextVal = !this.settings.notificationsEnabled;
      this.settings.notificationsEnabled = nextVal;
      this.saveCurrentSettings();

      if (nextVal) {
        await this.notificationService.requestPermission();
      } else {
        this.notificationService.scheduleNotifications();
      }
    }
  }

  async saveCurrentSettings() {
    if (this.settings) {
      await this.dbService.saveSettings(this.settings);
    }
  }

  addCustomCategory() {
    const newCat = this.newCustomCatName.trim();
    if (newCat && this.settings) {
      const currentCustoms = this.settings.customCategories || [];
      if (!currentCustoms.includes(newCat)) {
        this.settings.customCategories = [...currentCustoms, newCat];
        this.saveCurrentSettings();
        this.newCustomCatName = '';
      }
    }
  }

  // Cover uploading
  async onCoverFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (file) {
      this.uploadingCover = true;
      try {
        const url = await this.storageService.uploadCover(file, this.bookIdBeingEdited || 'temp_add');
        this.bookForm.cover = url;
      } catch (e) {
        console.error(e);
      } finally {
        this.uploadingCover = false;
      }
    }
  }

  // Points Editing
  addBlankSummaryPoint() {
    if (!this.bookForm.summary) {
      this.bookForm.summary = [];
    }
    this.bookForm.summary.push({ text: '' });
  }

  deleteSummaryPoint(index: number) {
    if (this.bookForm.summary) {
      this.bookForm.summary.splice(index, 1);
    }
  }

  async saveBook() {
    this.formError = '';
    const title = this.bookForm.title?.trim();
    const author = this.bookForm.author?.trim();
    const category = this.bookForm.category;
    const summary = this.bookForm.summary?.filter(p => p.text?.trim() !== '');

    if (!title || !author || !category || !summary || summary.length === 0) {
      this.formError = 'Please fill all required fields (*) and add at least 1 valid summary point.';
      return;
    }

    const payload: any = {
      ...this.bookForm,
      title,
      author,
      category,
      summary
    };

    if (this.isEditMode) {
      await this.dbService.updateBook(this.bookIdBeingEdited, payload);
      this.router.navigate(['/book', this.bookIdBeingEdited]);
    } else {
      const currentBooks = await firstValueFrom(this.dbService.getBooks());
      const isDuplicate = currentBooks.some(b => b.title.toLowerCase() === title.toLowerCase() && b.author.toLowerCase() === author.toLowerCase());

      if (isDuplicate) {
        this.formError = 'A book with this title and author already exists in your library.';
        return;
      }

      const newId = await this.dbService.createBook(payload);
      this.router.navigate(['/book', newId]);
    }
  }

  async deleteBookFromDb() {
    if (confirm('Are you absolutely sure you want to delete this book summary? This cannot be undone.')) {
      if (this.bookForm.cover) {
        await this.storageService.deleteCover(this.bookForm.cover);
      }
      await this.dbService.deleteBook(this.bookIdBeingEdited);
      this.router.navigate(['/library']);
    }
  }

  cancelBookEdit() {
    if (this.isEditMode) {
      this.router.navigate(['/book', this.bookIdBeingEdited]);
    } else {
      this.resetBookForm();
    }
  }

  // JSON Importing
  validateAndPreviewJson() {
    this.importError = '';
    this.importSuccess = '';
    this.importPreviewBooks = [];

    if (!this.jsonImportText.trim()) {
      this.importError = 'JSON text box is empty.';
      return;
    }

    try {
      const parsed = JSON.parse(this.jsonImportText);
      const list = Array.isArray(parsed) ? parsed : [parsed];

      const validBooks: Book[] = [];
      for (const item of list) {
        if (!item.title || !item.author || !item.category || !item.summary || !Array.isArray(item.summary)) {
          this.importError = 'JSON structure is invalid. Each book must include a title, author, category, and a summary array.';
          return;
        }
        validBooks.push(item);
      }

      this.importPreviewBooks = validBooks;
      this.importSuccess = 'JSON parsed successfully. Review the preview below and press Commit Import.';
    } catch (e) {
      this.importError = 'Could not parse JSON. Check for formatting errors, unclosed brackets, or invalid keys.';
    }
  }

  async commitImportedBooks() {
    try {
      const currentBooks = await firstValueFrom(this.dbService.getBooks());
      let count = 0;

      for (const pBook of this.importPreviewBooks) {
        const isDup = currentBooks.some(b => b.title.toLowerCase() === pBook.title.toLowerCase() && b.author.toLowerCase() === pBook.author.toLowerCase());
        if (!isDup) {
          await this.dbService.createBook({
            title: pBook.title,
            author: pBook.author,
            category: pBook.category,
            cover: pBook.cover || '',
            summary: pBook.summary,
            currentIndex: 0,
            timesOpened: 0,
            favorite: false,
            createdAt: null,
            updatedAt: null,
            lastRead: null
          });
          count++;
        }
      }

      this.importSuccess = `Successfully imported ${count} new books!`;
      this.importPreviewBooks = [];
      this.jsonImportText = '';
    } catch (e) {
      this.importError = 'An error occurred while saving the books to Firestore.';
    }
  }

  // Export & Restores
  async exportAllData() {
    const books = await firstValueFrom(this.dbService.getBooks());
    const stats = await firstValueFrom(this.dbService.getStatistics());
    const settings = await firstValueFrom(this.dbService.getSettings());

    const backup = {
      books,
      stats,
      settings
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backup, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `book_summary_pwa_backup_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }

  async onRestoreBackupSelected(event: any) {
    const file: File = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (e: any) => {
        try {
          const backup = JSON.parse(e.target.result);
          if (backup.settings) {
            await this.dbService.saveSettings(backup.settings);
          }
          if (backup.stats) {
            await this.dbService.saveStatistics(backup.stats);
          }
          if (backup.books && Array.isArray(backup.books)) {
            for (const book of backup.books) {
              await this.dbService.createBook({
                title: book.title,
                author: book.author,
                category: book.category,
                cover: book.cover || '',
                summary: book.summary || [],
                currentIndex: book.currentIndex || 0,
                timesOpened: book.timesOpened || 0,
                favorite: book.favorite || false,
                createdAt: null,
                updatedAt: null,
                lastRead: null
              });
            }
          }
          alert('Backup restored successfully!');
          window.location.reload();
        } catch (e) {
          alert('Could not restore backup. Invalid file format.');
        }
      };
      reader.readAsText(file);
    }
  }

  async resetEntireApplication() {
    if (confirm('Are you absolutely sure you want to reset everything? This will clear all settings, books, and metrics on Firebase.')) {
      const books = await firstValueFrom(this.dbService.getBooks());
      for (const b of books) {
        await this.dbService.deleteBook(b.id);
      }
      alert('Application reset complete!');
      window.location.reload();
    }
  }

  // Local alert timers editing
  addNotificationTime() {
    if (this.newNotificationTime && this.settings) {
      const currentTimes = this.settings.notificationTimes || [];
      if (!currentTimes.includes(this.newNotificationTime)) {
        this.settings.notificationTimes = [...currentTimes, this.newNotificationTime].sort();
        this.saveCurrentSettings();
        this.notificationService.scheduleNotifications();
      }
    }
  }

  removeNotificationTime(index: number) {
    if (this.settings && this.settings.notificationTimes) {
      this.settings.notificationTimes.splice(index, 1);
      this.saveCurrentSettings();
      this.notificationService.scheduleNotifications();
    }
  }

  setTimingModelSpecificTimes() {
    if (this.settings) {
      this.settings.notificationInterval = 0;
      this.saveCurrentSettings();
      this.notificationService.scheduleNotifications();
    }
  }

  setTimingModelInterval() {
    if (this.settings) {
      this.settings.notificationInterval = 2; // default to 2 hours
      this.saveCurrentSettings();
      this.notificationService.scheduleNotifications();
    }
  }

  triggerTestNotification() {
    this.notificationService.triggerNotification();
  }
}
