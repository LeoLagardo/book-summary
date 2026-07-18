import { Injectable, inject } from '@angular/core';
import { DatabaseService } from './database.service';
import { firstValueFrom } from 'rxjs';
import { Book } from '../models/book.model';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private dbService = inject(DatabaseService);
  private intervalId: any = null;

  constructor() {
    this.initNotifications();
  }

  async requestPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      console.warn('This browser does not support notifications.');
      return 'denied';
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      this.scheduleNotifications();
    }
    return permission;
  }

  async initNotifications() {
    if ('Notification' in window && Notification.permission === 'granted') {
      this.scheduleNotifications();
    }
  }

  async scheduleNotifications() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }

    const settings = await firstValueFrom(this.dbService.getSettings());
    if (!settings || !settings.notificationsEnabled) {
      return;
    }

    if (settings.notificationInterval > 0) {
      const intervalMs = settings.notificationInterval * 60 * 60 * 1000;
      this.intervalId = setInterval(() => {
        this.triggerNotification();
      }, intervalMs);
    } else if (settings.notificationTimes && settings.notificationTimes.length > 0) {
      this.intervalId = setInterval(() => {
        const now = new Date();
        const currentHourMin = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

        if (settings.notificationTimes.includes(currentHourMin)) {
          this.triggerNotification();
        }
      }, 60000);
    }
  }

  async triggerNotification() {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      return;
    }

    const settings = await firstValueFrom(this.dbService.getSettings());
    const books = await firstValueFrom(this.dbService.getBooks());

    if (!books || books.length === 0) return;

    let selectedBook: Book | null = null;
    let selectedPointText = '';

    const source = settings.notificationSource;
    let pool: Book[] = [...books];

    if (source === 'favorites') {
      pool = books.filter(b => b.favorite);
    } else if (source === 'current') {
      const sortedByRead = [...books].sort((a, b) => {
        const timeA = a.lastRead ? (a.lastRead.toDate ? a.lastRead.toDate().getTime() : new Date(a.lastRead).getTime()) : 0;
        const timeB = b.lastRead ? (b.lastRead.toDate ? b.lastRead.toDate().getTime() : new Date(b.lastRead).getTime()) : 0;
        return timeB - timeA;
      });
      if (sortedByRead.length > 0) {
        pool = [sortedByRead[0]];
      }
    } else if (source === 'recently-added') {
      const sortedByCreated = [...books].sort((a, b) => {
        const timeA = a.createdAt ? (a.createdAt.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt).getTime()) : 0;
        const timeB = b.createdAt ? (b.createdAt.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt).getTime()) : 0;
        return timeB - timeA;
      });
      pool = sortedByCreated.slice(0, 5);
    }

    if (pool.length === 0) {
      pool = [...books];
    }

    selectedBook = pool[Math.floor(Math.random() * pool.length)];

    if (selectedBook && selectedBook.summary && selectedBook.summary.length > 0) {
      const randPointIndex = Math.floor(Math.random() * selectedBook.summary.length);
      selectedPointText = selectedBook.summary[randPointIndex].text;

      await this.dbService.incrementNotificationsSent();

      const options: NotificationOptions = {
        body: selectedPointText,
        icon: selectedBook.cover || 'public/icons/icon-192x192.png',
        tag: `summary-point-${selectedBook.id}-${randPointIndex}`,
        data: {
          bookId: selectedBook.id,
          pointIndex: randPointIndex,
          url: `#/reader/${selectedBook.id}?index=${randPointIndex}`
        }
      };

      // Best practice for PWAs: trigger notifications using ServiceWorkerRegistration to avoid mobile platform crashes
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.ready;
        if (registration) {
          await registration.showNotification(selectedBook.title, options);
          return;
        }
      }

      // Safe desktop fallback if service worker is not initialized or supported
      try {
        const notification = new Notification(selectedBook.title, options);
        notification.onclick = () => {
          window.focus();
          window.location.hash = `#/reader/${selectedBook!.id}?index=${randPointIndex}`;
        };
      } catch (e) {
        console.warn('Notification constructor failed:', e);
      }
    }
  }
}
