import { Component, OnDestroy, OnInit, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { EmpresaService } from '../empresa.service';
import { PortalAuthService } from '../service/portal-auth.service';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { Subject } from 'rxjs';
import { filter, takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-header',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, RouterModule],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent implements OnInit, OnDestroy {
  empresa: any = {};
  loading = true;
  clienteLogueado = false;
  clienteNombre = '';
  clienteInitials = 'CL';
  private readonly destroy$ = new Subject<void>();

  constructor(
    public empresaService: EmpresaService,
    private portalAuth: PortalAuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.syncAuthState();

    this.portalAuth.authState$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.syncAuthState());

    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe(() => this.syncAuthState());

    this.empresaService.empresa$.subscribe(data => {
      this.empresa = data;
      this.loading = !data;
    });

    if (!this.empresa) {
      this.empresaService.loadEmpresa();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  cerrarSesion(): void {
    this.portalAuth.logout();
    this.syncAuthState();
    this.router.navigate(['/home']);
  }

  private syncAuthState(): void {
    this.clienteLogueado = this.portalAuth.isLoggedIn();
    this.clienteNombre = this.portalAuth.getUser()?.nombreCompleto || '';
    this.clienteInitials = this.buildInitials(this.clienteNombre);
  }

  private buildInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'CL';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
}