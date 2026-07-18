import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  collection,
  collectionData,
  doc,
  docData,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  getDocs,
  Timestamp
} from '@angular/fire/firestore';
import { Observable, firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import { Book, AppSettings, AppStatistics } from '../models/book.model';

@Injectable({
  providedIn: 'root'
})
export class DatabaseService {
  private firestore = inject(Firestore);

  // default initial settings
  private defaultSettings: AppSettings = {
    theme: 'dark',
    defaultView: 'grid',
    notificationsEnabled: false,
    notificationTimes: ['08:00', '13:00', '18:00', '22:00'],
    notificationInterval: 0,
    notificationSource: 'random',
    customCategories: []
  };

  // default initial statistics
  private defaultStatistics: AppStatistics = {
    booksCount: 0,
    summaryPointsCount: 0,
    notificationsSent: 0,
    booksRead: 0,
    currentStreak: 0,
    lastRead: null
  };

  constructor() {
    this.initializeDefaultCollections();
  }

  // Safe lazy initializer for configuration files
  async initializeDefaultCollections() {
    try {
      const settingsDoc = doc(this.firestore, 'settings/user_settings');
      const statsDoc = doc(this.firestore, 'statistics/user_statistics');

      // Attempt to check and populate defaults if not set on the database level
      const booksSnapshot = await getDocs(collection(this.firestore, 'books'));
      if (booksSnapshot.empty) {
        // Safe placeholder for empty libraries
      }
    } catch (e) {
      console.warn('Firebase connection pending configuration settings.', e);
    }
  }

  // Books
  getBooks(): Observable<Book[]> {
    const booksCol = collection(this.firestore, 'books');
    return collectionData(booksCol, { idField: 'id' }) as Observable<Book[]>;
  }

  getBook(id: string): Observable<Book | undefined> {
    const bookDoc = doc(this.firestore, `books/${id}`);
    return docData(bookDoc as any, { idField: 'id' }) as Observable<Book | undefined>;
  }

  async createBook(book: Omit<Book, 'id'>): Promise<string> {
    const booksCol = collection(this.firestore, 'books');
    const docRef = await addDoc(booksCol, {
      ...book,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
      lastRead: book.lastRead || null
    });
    await this.recalculateStats();
    return docRef.id;
  }

  async updateBook(id: string, updates: Partial<Book>): Promise<void> {
    const bookDoc = doc(this.firestore, `books/${id}`);
    await updateDoc(bookDoc as any, {
      ...updates,
      updatedAt: Timestamp.now()
    });
    await this.recalculateStats();
  }

  async deleteBook(id: string): Promise<void> {
    const bookDoc = doc(this.firestore, `books/${id}`);
    await deleteDoc(bookDoc as any);
    await this.recalculateStats();
  }

  // Settings (Stored in document "user_settings" under "settings" collection)
  getSettings(): Observable<AppSettings> {
    const settingsDoc = doc(this.firestore, 'settings/user_settings');
    return docData(settingsDoc as any).pipe(
      map(data => {
        if (!data) {
          return this.defaultSettings;
        }
        return { ...this.defaultSettings, ...data } as AppSettings;
      })
    );
  }

  async saveSettings(settings: AppSettings): Promise<void> {
    const settingsDoc = doc(this.firestore, 'settings/user_settings');
    await setDoc(settingsDoc as any, settings, { merge: true });
  }

  // Statistics (Stored in document "user_statistics" under "statistics" collection)
  getStatistics(): Observable<AppStatistics> {
    const statsDoc = doc(this.firestore, 'statistics/user_statistics');
    return docData(statsDoc as any).pipe(
      map(data => {
        if (!data) {
          return this.defaultStatistics;
        }
        return { ...this.defaultStatistics, ...data } as AppStatistics;
      })
    );
  }

  async saveStatistics(stats: AppStatistics): Promise<void> {
    const statsDoc = doc(this.firestore, 'statistics/user_statistics');
    await setDoc(statsDoc as any, stats, { merge: true });
  }

  async incrementNotificationsSent(): Promise<void> {
    const statsDoc = doc(this.firestore, 'statistics/user_statistics');
    const statsSnap = await firstValueFrom(this.getStatistics());
    await setDoc(statsDoc as any, {
      ...statsSnap,
      notificationsSent: (statsSnap.notificationsSent || 0) + 1
    }, { merge: true });
  }

  async updateLastReadAndStreak(): Promise<void> {
    const statsDoc = doc(this.firestore, 'statistics/user_statistics');
    const statsSnap = await firstValueFrom(this.getStatistics());

    const now = new Date();
    let currentStreak = statsSnap.currentStreak || 0;

    if (statsSnap.lastRead) {
      const lastReadDate = statsSnap.lastRead.toDate ? statsSnap.lastRead.toDate() : new Date(statsSnap.lastRead);
      const diffTime = Math.abs(now.getTime() - lastReadDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        currentStreak += 1;
      } else if (diffDays > 1) {
        currentStreak = 1;
      }
    } else {
      currentStreak = 1;
    }

    await setDoc(statsDoc as any, {
      ...statsSnap,
      currentStreak,
      lastRead: Timestamp.now()
    }, { merge: true });
  }

  async recalculateStats(): Promise<void> {
    const booksCol = collection(this.firestore, 'books');
    const querySnapshot = await getDocs(booksCol);

    let booksCount = 0;
    let summaryPointsCount = 0;
    let booksRead = 0;

    querySnapshot.forEach((doc) => {
      const book = doc.data() as Book;
      booksCount++;
      if (book.summary && Array.isArray(book.summary)) {
        summaryPointsCount += book.summary.length;
        if (book.summary.length > 0 && book.currentIndex >= book.summary.length - 1) {
          booksRead++;
        }
      }
    });

    const statsDoc = doc(this.firestore, 'statistics/user_statistics');
    const currentStats = await firstValueFrom(this.getStatistics());
    await setDoc(statsDoc as any, {
      ...currentStats,
      booksCount,
      summaryPointsCount,
      booksRead
    }, { merge: true });
  }
}
