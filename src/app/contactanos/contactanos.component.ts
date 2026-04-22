import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

interface Empresa {
  empresaID: number;
  direccion: string;
  email: string;
  facebook: string;
  instagram: string;
  linkedIn: string;
  logo: string;
  nombreComercial: string;
  whatsApp: string;
}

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
  imports: [CommonModule, HttpClientModule, FormsModule],
  templateUrl: './contactanos.component.html',
  styleUrls: ['./contactanos.component.css']
})
export class ContactanosComponent implements OnInit {
  empresa: Empresa | null = null;
  loading = true;

  // Form model
  contacto: Contacto = {
    nombreCompleto: '',
    correo: '',
    telefono: '',
    servicio: '',
    mensaje: '',
    usuarioCreacion: '1', // Puedes cambiar según usuario actual
    estado: true
  };

  private apiEmpresa = 'https://aylluperuback.premiumasp.net/api/v1/empresa';
  private apiContacto = 'https://aylluperuback.premiumasp.net/api/v1/contactanos/create';

  submitting = false;
  successMessage = '';
  errorMessage = '';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadEmpresa();
  }

  loadEmpresa(id: number = 1): void {
    const start = Date.now();
    this.http.get<{ data: Empresa }>(`${this.apiEmpresa}/getbyid/${id}`)
      .subscribe({
        next: res => {
          const elapsed = Date.now() - start;
          const delay = Math.max(1000 - elapsed, 0); // mínimo 1 segundo
          setTimeout(() => {
            this.empresa = res.data;
            this.loading = false;
          }, delay);
        },
        error: err => {
          console.error('Error cargando empresa', err);
          this.loading = false;
        }
      });
  }


  enviarContacto() {
    this.submitting = true;
    this.successMessage = '';
    this.errorMessage = '';

    this.http.post(this.apiContacto, this.contacto)
      .subscribe({
        next: () => {
          this.successMessage = '¡Gracias! Tu mensaje ha sido enviado.';
          this.contacto = {
            nombreCompleto: '',
            correo: '',
            telefono: '',
            servicio: '',
            mensaje: '',
            usuarioCreacion: '1',
            estado: true
          };
          this.submitting = false;
        },
        error: err => {
          console.error('Error enviando contacto', err);
          this.errorMessage = 'Ocurrió un error al enviar el mensaje. Inténtalo más tarde.';
          this.submitting = false;
        }
      });
  }
}
