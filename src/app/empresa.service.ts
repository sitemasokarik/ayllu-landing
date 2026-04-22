// empresa.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';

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
  // ...otros campos
}

@Injectable({ providedIn: 'root' })
export class EmpresaService {
  private empresaSubject = new BehaviorSubject<Empresa | null>(null);
  empresa$ = this.empresaSubject.asObservable();

  private apiEmpresa = 'https://aylluperuback.premiumasp.net/api/v1/empresa';

  constructor(private http: HttpClient) {}

  loadEmpresa(id: number = 1): void {
    this.http.get<{data: Empresa}>(`${this.apiEmpresa}/getbyid/${id}`)
      .subscribe({
        next: res => this.empresaSubject.next(res.data),
        error: err => console.error('Error cargando empresa', err)
      });
  }
}
