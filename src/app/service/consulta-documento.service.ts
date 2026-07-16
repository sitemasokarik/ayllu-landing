import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { API } from '../config/api.config';

export interface ConsultaDocumentoResult {
  esValido: boolean;
  numeroDocumento: string;
  nombreORazonSocial?: string;
  direccion?: string;
  mensaje?: string;
  consultaApi: boolean;
}

@Injectable({ providedIn: 'root' })
export class ConsultaDocumentoService {
  constructor(private http: HttpClient) {}

  consultarDni(numero: string): Observable<ConsultaDocumentoResult> {
    const doc = numero.replace(/\D/g, '');
    return this.http.get<any>(`${API.consultaDocumento}/dni/${doc}`).pipe(
      map((res) => this.mapResponse(res))
    );
  }

  consultarRuc(numero: string): Observable<ConsultaDocumentoResult> {
    const doc = numero.replace(/\D/g, '');
    return this.http.get<any>(`${API.consultaDocumento}/ruc/${doc}`).pipe(
      map((res) => this.mapResponse(res))
    );
  }

  private mapResponse(res: any): ConsultaDocumentoResult {
    const data = res?.data ?? res;
    return {
      esValido: data.esValido ?? data.EsValido ?? false,
      numeroDocumento: data.numeroDocumento ?? data.NumeroDocumento ?? '',
      nombreORazonSocial: data.nombreORazonSocial ?? data.NombreORazonSocial,
      direccion: data.direccion ?? data.Direccion,
      mensaje: data.mensaje ?? data.Mensaje,
      consultaApi: data.consultaApi ?? data.ConsultaApi ?? false,
    };
  }
}
