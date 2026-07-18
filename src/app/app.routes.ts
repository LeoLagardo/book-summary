import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/home/home.component').then(m => m.HomeComponent)
  },
  {
    path: 'library',
    loadComponent: () => import('./features/library/library.component').then(m => m.LibraryComponent)
  },
  {
    path: 'search',
    loadComponent: () => import('./features/search/search.component').then(m => m.SearchComponent)
  },
  {
    path: 'settings',
    loadComponent: () => import('./features/settings/settings.component').then(m => m.SettingsComponent)
  },
  {
    path: 'book/:id',
    loadComponent: () => import('./features/book-detail/book-detail.component').then(m => m.BookDetailComponent)
  },
  {
    path: 'reader/:id',
    loadComponent: () => import('./features/reader/reader.component').then(m => m.ReaderComponent)
  },
  {
    path: '**',
    redirectTo: ''
  }
];
