import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PortalAuthService } from '../../service/portal-auth.service';
import { isValidEmail } from '../portal-validators';
import { getPageBanner } from '../../shared/landing-config.util';
import { LandingConfigService } from '../../shared/landing-config.service';

@Component({
  selector: 'app-portal-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './portal-login.component.html',
  styleUrl: './portal-login.component.css',
})
export class PortalLoginComponent implements OnInit {
  email = '';
  password = '';
  showPassword = false;
  loading = false;
  error = '';
  submitted = false;
  bannerUrl = '/assets/images/banner_nosotros.jpg';

  constructor(
    private portalAuth: PortalAuthService,
    private router: Router,
    private landingConfigService: LandingConfigService,
  ) {}

  ngOnInit(): void {
    if (this.portalAuth.isLoggedIn()) {
      this.router.navigate(['/mi-cuenta/cotizaciones']);
      return;
    }
    this.landingConfigService.getConfig().subscribe((cfg) => {
      this.bannerUrl = getPageBanner(cfg, 'login');
    });
  }

  onSubmit(form: NgForm): void {
    this.submitted = true;
    this.error = '';

    if (!form.valid) {
      return;
    }

    if (!isValidEmail(this.email)) {
      this.error = 'Ingresa un correo válido.';
      return;
    }

    this.loading = true;
    this.portalAuth.login(this.email.trim(), this.password).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/mi-cuenta/cotizaciones']);
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.error?.message || 'Credenciales incorrectas. Verifica tu correo y contraseña.';
      },
    });
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }
}
