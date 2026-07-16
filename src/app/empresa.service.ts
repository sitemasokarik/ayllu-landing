import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject } from 'rxjs';
import { API } from './config/api.config';

export interface Empresa {
  empresaID: number;
  razonSocial?: string;
  nombreComercial?: string;
  direccion?: string;
  email?: string;
  telefono?: string;
  telefonoSecundario?: string;
  whatsApp?: string;
  facebook?: string;
  instagram?: string;
  linkedIn?: string;
  horarioAtencion?: string;
  logo?: string;
}

@Injectable({ providedIn: 'root' })
export class EmpresaService {
  private empresaSubject = new BehaviorSubject<Empresa | null>(null);
  empresa$ = this.empresaSubject.asObservable();

  private apiEmpresa = API.empresa;

  constructor(private http: HttpClient) {}

  loadEmpresa(id: number = 1): void {
    this.http.get<{ data: Empresa }>(`${this.apiEmpresa}/getactiva`)
      .subscribe({
        next: (res) => {
          if (res?.data) {
            this.empresaSubject.next(this.normalize(res.data));
            return;
          }
          this.loadEmpresaById(id);
        },
        error: () => this.loadEmpresaById(id),
      });
  }

  private loadEmpresaById(id: number): void {
    this.http.get<{ data: Empresa }>(`${this.apiEmpresa}/getbyid/${id}`)
      .subscribe({
        next: (res) => this.empresaSubject.next(this.normalize(res.data)),
        error: (err) => console.error('Error cargando empresa', err),
      });
  }

  /** Teléfono de contacto (campo Telefono del admin). */
  getTelefono(empresa: Empresa | null | undefined): string {
    return empresa?.telefono?.trim() || '';
  }

  private normalize(raw: Empresa): Empresa {
    const data = raw as Empresa & Record<string, unknown>;
    const telefono = String(data.telefono ?? data['Telefono'] ?? '').trim();
    return {
      ...raw,
      email: String(data.email ?? data['Email'] ?? '').trim(),
      telefono,
      direccion: String(data.direccion ?? data['Direccion'] ?? '').trim(),
      facebook: String(data.facebook ?? data['Facebook'] ?? '').trim(),
      instagram: String(data.instagram ?? data['Instagram'] ?? '').trim(),
      horarioAtencion: String(data.horarioAtencion ?? data['HorarioAtencion'] ?? '').trim(),
      nombreComercial: String(data.nombreComercial ?? data['NombreComercial'] ?? '').trim(),
    };
  }
}
