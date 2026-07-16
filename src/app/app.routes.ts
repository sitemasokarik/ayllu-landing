import { Routes } from '@angular/router';
import { SideNavComponent } from './side-nav/side-nav.component';
import { portalAuthGuard } from './portal/portal-auth.guard';

export const routes: Routes = [
  {
    path: 'portal/cotizaciones',
    redirectTo: 'mi-cuenta/cotizaciones',
    pathMatch: 'full',
  },
  {
    path: 'portal/login',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: '',
    component: SideNavComponent,
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      {
        path: 'home',
        loadComponent: () => import('./home/home.component').then((m) => m.HomeComponent),
        title: 'Inicio | Ayllu Eventos',
      },
      {
        path: 'nosotros',
        loadComponent: () => import('./nosotros/nosotros.component').then((m) => m.NosotrosComponent),
        title: 'Nosotros | Ayllu Eventos',
      },
      {
        path: 'locales',
        loadComponent: () => import('./locales/locales.component').then((m) => m.LocalesComponent),
        title: 'Locales | Ayllu Eventos',
      },
      {
        path: 'servicios',
        loadComponent: () => import('./servicios/servicios.component').then((m) => m.ServiciosComponent),
        title: 'Servicios | Ayllu Eventos',
      },
      {
        path: 'contactanos',
        loadComponent: () => import('./contactanos/contactanos.component').then((m) => m.ContactanosComponent),
        title: 'Contáctanos | Ayllu Eventos',
      },
      {
        path: 'presupuesto-evento',
        loadComponent: () => import('./presupuesto/presupuesto.component').then((m) => m.PresupuestoComponent),
        title: 'Presupuestador | Ayllu Eventos',
      },
      {
        path: 'login',
        loadComponent: () =>
          import('./portal/portal-login/portal-login.component').then((m) => m.PortalLoginComponent),
        title: 'Iniciar sesión | Ayllu Eventos',
      },
      {
        path: 'registro',
        loadComponent: () =>
          import('./portal/portal-register/portal-register.component').then((m) => m.PortalRegisterComponent),
        title: 'Registro | Ayllu Eventos',
      },
      {
        path: 'mi-cuenta',
        canActivate: [portalAuthGuard],
        loadComponent: () =>
          import('./portal/portal-cuenta/portal-cuenta.component').then((m) => m.PortalCuentaComponent),
        children: [
          { path: '', redirectTo: 'cotizaciones', pathMatch: 'full' },
          {
            path: 'cotizaciones',
            loadComponent: () =>
              import('./portal/portal-cotizaciones/portal-cotizaciones.component').then((m) => m.PortalCotizacionesComponent),
          },
          {
            path: 'perfil',
            loadComponent: () =>
              import('./portal/portal-perfil/portal-perfil.component').then((m) => m.PortalPerfilComponent),
          },
          {
            path: 'soporte',
            loadComponent: () =>
              import('./portal/portal-soporte/portal-soporte.component').then((m) => m.PortalSoporteComponent),
          },
        ],
      },
      {
        path: 'form1',
        loadComponent: () => import('./form/form.component').then((m) => m.FormComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'home' },
];
