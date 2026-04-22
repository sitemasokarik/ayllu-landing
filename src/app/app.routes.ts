import { Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';
import { FormComponent } from './form/form.component';
import { SideNavComponent } from './side-nav/side-nav.component';
import { NosotrosComponent } from './nosotros/nosotros.component';
import { PresupuestoComponent } from './presupuesto/presupuesto.component';
import { ContactanosComponent } from './contactanos/contactanos.component';
import { ServiciosComponent } from './servicios/servicios.component';
import { LocalesComponent } from './locales/locales.component';

export const routes: Routes = [
  {
    path: '',
    component: SideNavComponent,
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      { path: 'home', component: HomeComponent },
      { path: 'nosotros', component: NosotrosComponent },
      { path: 'locales', component: LocalesComponent },
      { path: 'servicios', component: ServiciosComponent },
      { path: 'contactanos', component: ContactanosComponent },
      { path: 'presupuesto-evento', component: PresupuestoComponent },
      { path: 'form1', component: FormComponent },
      // ...
    ]
  }
];



