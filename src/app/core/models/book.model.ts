import { Timestamp } from '@angular/fire/firestore';

export interface SummaryPoint {
  text: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  category: string;
  cover: string;
  summary: SummaryPoint[];
  currentIndex: number;
  createdAt: any; // Timestamp or Date or string
  updatedAt: any; // Timestamp or Date or string
  lastRead: any; // Timestamp or Date or string
  timesOpened: number;
  favorite: boolean;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'amoled' | 'sepia';
  defaultView: 'grid' | 'list';
  notificationsEnabled: boolean;
  notificationTimes: string[]; // e.g. ["08:00", "13:00", "18:00", "22:00"]
  notificationInterval: number; // in hours, 0 means specific times
  notificationSource: 'random' | 'current' | 'favorites' | 'recently-added';
  customCategories: string[];
}

export interface AppStatistics {
  booksCount: number;
  summaryPointsCount: number;
  notificationsSent: number;
  booksRead: number;
  currentStreak: number;
  lastRead: any; // Timestamp/Date/string
}
