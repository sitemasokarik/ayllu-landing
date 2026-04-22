import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { provideRouter } from '@angular/router';
import { routes } from './app/app.routes';
import { provideHttpClient } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import Iconify from '@iconify/iconify';

export const appConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(),  // ✅ Provee HttpClient a todos los standalone components
    provideAnimations()   // Opcional
  ]
};

bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error(err));
