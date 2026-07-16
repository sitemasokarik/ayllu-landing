import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { routes } from './app/app.routes';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { ClienteTokenInterceptor } from './interceptors/cliente-token.interceptor';
import { provideSwalTypographyFix } from './app/shared/swal-typography.fix';

bootstrapApplication(AppComponent, {
  providers: [
    provideRouter(
      routes,
      withInMemoryScrolling({
        scrollPositionRestoration: 'top',
        anchorScrolling: 'enabled',
      })
    ),
    provideHttpClient(withInterceptors([ClienteTokenInterceptor])),
    provideAnimations(),
    provideSwalTypographyFix(),
  ],
}).catch((err) => console.error(err));
