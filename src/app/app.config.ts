import { ApplicationConfig, provideZoneChangeDetection, isDevMode, importProvidersFrom } from '@angular/core';
import { provideRouter, withHashLocation } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideServiceWorker } from '@angular/service-worker';
import { initializeApp, provideFirebaseApp } from '@angular/fire/app';
import { getFirestore, provideFirestore } from '@angular/fire/firestore';
import { getStorage, provideStorage } from '@angular/fire/storage';

import {
  LucideAngularModule,
  Home,
  BookOpen,
  Search,
  Settings,
  Sparkles,
  Clock,
  TrendingUp,
  Award,
  Tag,
  ChevronRight,
  ChevronLeft,
  Plus,
  Filter,
  SlidersHorizontal,
  ChevronDown,
  Play,
  Edit3,
  Trash2,
  Hash,
  Volume2,
  Moon,
  Sun,
  Download,
  Upload,
  Info
} from 'lucide-angular';

import { routes } from './app.routes';
import { environment } from '../environments/environment';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withHashLocation()),
    provideAnimationsAsync(),
    provideFirebaseApp(() => initializeApp(environment.firebase)),
    provideFirestore(() => getFirestore()),
    provideStorage(() => getStorage()),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000'
    }),
    importProvidersFrom(
      LucideAngularModule.pick({
        Home,
        BookOpen,
        Search,
        Settings,
        Sparkles,
        Clock,
        TrendingUp,
        Award,
        Tag,
        ChevronRight,
        ChevronLeft,
        Plus,
        Filter,
        SlidersHorizontal,
        ChevronDown,
        Play,
        Edit3,
        Trash2,
        Hash,
        Volume2,
        Moon,
        Sun,
        Download,
        Upload,
        Info
      })
    )
  ]
};
