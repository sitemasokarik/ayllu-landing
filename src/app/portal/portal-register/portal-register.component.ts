import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PortalAuthService } from '../../service/portal-auth.service';
import { isValidDni, isValidEmail, isValidPeruPhone, isStrongEnoughPassword, passwordsMatch } from '../portal-validators';
import { getPageBanner } from '../../shared/landing-config.util';
import { LandingConfigService } from '../../shared/landing-config.service';

@Component({
  selector: 'app-portal-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './portal-register.component.html',
  styleUrl: './portal-register.component.css',
})
export class PortalRegisterComponent implements OnInit {
  nombres = '';
  apellidos = '';
  numeroDocumento = '';
  email = '';
  telefono = '';
  password = '';
  confirmPassword = '';
  showPassword = false;
  loading = false;
  submitted = false;
  error = '';
  success = '';
  bannerUrl = '/assets/images/banner_contacto.jpg';

  constructor(
    private portalAuth: PortalAuthService,
    private router: Router,
    private landingConfigService: LandingConfigService,
  ) {}

  ngOnInit(): void {
    this.landingConfigService.getConfig().subscribe((cfg) => {
      this.bannerUrl = getPageBanner(cfg, 'registro');
    });
  }

  get docInvalid(): boolean {
    return !isValidDni(this.numeroDocumento);
  }

  get telefonoInvalid(): boolean {
    return !isValidPeruPhone(this.telefono);
  }

  get confirmInvalid(): boolean {
    return !!this.confirmPassword && !passwordsMatch(this.password, this.confirmPassword);
  }

  onSubmit(form: NgForm): void {
    this.submitted = true;
    this.error = '';
    this.success = '';

    if (form.invalid || this.docInvalid || this.telefonoInvalid || this.confirmInvalid) {
      this.error = 'Revisa los campos marcados antes de continuar.';
      return;
    }

    if (!isValidEmail(this.email)) {
      this.error = 'Ingresa un correo electrónico válido';
      return;
    }

    if (!isStrongEnoughPassword(this.password)) {
      this.error = 'La contraseña debe tener al menos 6 caracteres';
      return;
    }

    this.loading = true;

    this.portalAuth
      .register({
        email: this.email.trim(),
        password: this.password,
        nombres: this.nombres.trim(),
        apellidos: this.apellidos.trim(),
        numeroDocumento: this.numeroDocumento.replace(/\D/g, ''),
        telefono: this.telefono.replace(/\D/g, ''),
      })
      .subscribe({
        next: (res: any) => {
          this.loading = false;
          const vinculadas = res?.data?.totalCotizacionesVinculadas ?? 0;
          this.success =
            vinculadas > 0
              ? `¡Cuenta creada! Encontramos ${vinculadas} cotización(es) previas con tu DNI.`
              : 'Registro exitoso. Ya puedes iniciar sesión.';
          setTimeout(() => this.router.navigate(['/login']), 2000);
        },
        error: (err) => {
          this.loading = false;
          this.error = err?.error?.message || 'No se pudo completar el registro';
        },
      });
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }
}
