import { Component, OnInit, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EmpresaService } from '../empresa.service';
import { API } from '../config/api.config';
import { getPageBanner } from '../shared/landing-config.util';
import { LandingConfigService } from '../shared/landing-config.service';

interface Contacto {
  nombreCompleto: string;
  correo: string;
  telefono: string;
  servicio: string;
  mensaje: string;
  usuarioCreacion: string;
  estado: boolean;
}

@Component({
  selector: 'app-contactanos',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, HttpClientModule, FormsModule, RouterLink],
  templateUrl: './contactanos.component.html',
  styleUrls: ['./contactanos.component.css'],
})
export class ContactanosComponent implements OnInit {
  contacto: Contacto = {
    nombreCompleto: '',
    correo: '',
    telefono: '',
    servicio: '',
    mensaje: '',
    usuarioCreacion: '1',
    estado: true,
  };

  private apiContacto = `${API.contactanos}/create`;

  submitting = false;
  successMessage = '';
  errorMessage = '';
  bannerUrl = '/assets/images/banner_contacto.jpg';

  constructor(
    private http: HttpClient,
    public empresaService: EmpresaService,
    private landingConfigService: LandingConfigService,
  ) {}

  ngOnInit(): void {
    this.empresaService.loadEmpresa();
    this.landingConfigService.getConfig().subscribe((cfg) => {
      this.bannerUrl = getPageBanner(cfg, 'contacto');
    });
  }

  enviarContacto() {
    this.submitting = true;
    this.successMessage = '';
    this.errorMessage = '';

    this.http.post(this.apiContacto, this.contacto).subscribe({
      next: () => {
        this.successMessage = '¡Mensaje enviado con éxito!';
        this.contacto = {
          nombreCompleto: '',
          correo: '',
          telefono: '',
          servicio: '',
          mensaje: '',
          usuarioCreacion: '1',
          estado: true,
        };
        this.submitting = false;
      },
      error: () => {
        this.errorMessage = 'Ocurrió un error al enviar el mensaje. Inténtalo más tarde.';
        this.submitting = false;
      },
    });
  }
}
