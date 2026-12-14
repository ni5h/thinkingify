import { Routes } from '@angular/router';
import { adminGuard, authGuard, parentGuard } from './core/session/auth.guard';

// Every page in the app is a "route": a web address that points to a screen.
// Pages we haven't built yet use the friendly Coming Soon page.
// When we build a real page, we change its line here to point to the new screen.
const comingSoon = (path: string, emoji: string, title: string, blurb: string) => ({
  path,
  loadComponent: () => import('./features/coming-soon/coming-soon.component'),
  data: { emoji, title, blurb },
});

export const routes: Routes = [
  // The pages you can see before signing in.
  { path: 'sign-in', loadComponent: () => import('./features/auth/sign-in.component') },
  { path: 'waiting-for-approval', loadComponent: () => import('./features/auth/waiting-approval.component') },
  // For grown-ups.
  { path: 'family', canActivate: [parentGuard], loadComponent: () => import('./features/family/family.component') },
  { path: 'admin', canActivate: [adminGuard], loadComponent: () => import('./features/admin/admin.component') },
  {
    // The frame (menu + activity panel) wraps all the pages inside it.
    // The guard makes sure only children who are signed in get this far.
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell.component'),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./features/home/home.component') },
      { path: 'discover', loadComponent: () => import('./features/discover/discover.component') },
      { path: 'books/:id', loadComponent: () => import('./features/book-detail/book-detail.component') },
      { path: 'add-book', loadComponent: () => import('./features/add-book/add-book.component') },
      comingSoon('readers-corner', '⭐', "Reader's Corner", 'Read and share book reviews with your school.'),
      comingSoon('story-studio', '✏️', 'Story Studio', 'Write your own stories and read stories by other students.'),
      { path: 'exchanges', loadComponent: () => import('./features/exchanges/exchanges.component') },
      { path: 'bookshelf', loadComponent: () => import('./features/bookshelf/bookshelf.component') },
      { path: 'wishlist', loadComponent: () => import('./features/wishlist/wishlist.component') },
      comingSoon('stories', '📝', 'My Stories & Drafts', 'Everything you have written, all in one place.'),
      comingSoon('collaborations', '🤝', 'My Collaborations', 'Write stories together with your classmates.'),
      { path: 'profile', loadComponent: () => import('./features/profile/profile.component') },
    ],
  },
  // If someone types a web address that doesn't exist, take them Home.
  { path: '**', redirectTo: '' },
];
