import { Routes } from '@angular/router';

/** Routes that exist only in development; the production build swaps this file for dev.routes.prod.ts. */
export const devRoutes: Routes = [
  {
    path: 'ui',
    loadComponent: () => import('../ui/gallery/ui-gallery').then((m) => m.UiGallery),
  },
];
