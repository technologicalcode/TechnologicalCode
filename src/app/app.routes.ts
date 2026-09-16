import { Routes } from '@angular/router';
import { HomePage } from './home/home-page';

export const routes: Routes = [
  {
    path: '',
    component: HomePage,
  },
  {
    path: 'cotiza',
    redirectTo: '',
    pathMatch: 'full',
  },
  {
    path: 'projects/landing-elaborada',
    loadComponent: () =>
      import('./pages/projects/landingPageC/landing-page-c.component').then(
        (m) => m.LandingPageCComponent,
      ),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
