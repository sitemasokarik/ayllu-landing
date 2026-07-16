import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { API } from '../config/api.config';

export interface ClientePortal {
  clienteID: number;
  nombreCompleto: string;
  email: string;
  tipoDocumento: string;
  numeroDocumento: string;
  telefono?: string;
}

@Injectable({ providedIn: 'root' })
export class PortalAuthService {
  private readonly TOKEN_KEY = 'cliente_token';
  private readonly USER_KEY = 'cliente_user';
  private readonly EXPIRES_KEY = 'cliente_expires_at';
  private readonly base = `${API.cliente}/portal`;
  private readonly authStateSubject = new BehaviorSubject<boolean>(this.readLoggedInState());

  readonly authState$ = this.authStateSubject.asObservable();

  constructor(private http: HttpClient) {}

  register(payload: {
    email: string;
    password: string;
    nombres: string;
    apellidos: string;
    numeroDocumento: string;
    telefono: string;
  }): Observable<any> {
    return this.http.post(`${this.base}/register`, payload);
  }

  login(email: string, password: string): Observable<any> {
    return this.http.post(`${this.base}/login`, { email, password }).pipe(
      tap((res: any) => {
        const data = res?.data;
        if (data?.token) {
          this.saveSession(data.token, {
            clienteID: data.clienteID,
            nombreCompleto: data.nombreCompleto,
            email: data.email,
            tipoDocumento: data.tipoDocumento ?? '',
            numeroDocumento: data.numeroDocumento ?? '',
            telefono: data.telefono,
          });
        }
      }),
    );
  }

  getPerfil(): Observable<any> {
    return this.http.get(`${this.base}/perfil`);
  }

  updatePerfil(payload: {
    nombres: string;
    apellidos: string;
    telefono: string;
    email: string;
  }): Observable<any> {
    return this.http.put(`${this.base}/perfil`, payload);
  }

  changePassword(passwordActual: string, passwordNueva: string): Observable<any> {
    return this.http.put(`${this.base}/cambiar-contrasena`, { passwordActual, passwordNueva });
  }

  getMisCotizaciones(): Observable<any> {
    return this.http.get(`${this.base}/mis-cotizaciones`);
  }

  getCotizacionDetalle(cotizacionId: number): Observable<any> {
    return this.http.get(`${this.base}/mis-cotizaciones/${cotizacionId}`);
  }

  getMediosPago(): Observable<any> {
    return this.http.get(`${this.base}/medios-pago`);
  }

  uploadVoucher(
    cotizacionId: number,
    file: File,
    monto: number,
    observacion?: string,
    fechaReservadaElegida?: string,
  ): Observable<any> {
    const form = new FormData();
    form.append('Archivo', file);
    form.append('Monto', String(monto));
    if (observacion) form.append('Observacion', observacion);
    if (fechaReservadaElegida) form.append('FechaReservadaElegida', fechaReservadaElegida);
    return this.http.post(`${this.base}/cotizaciones/${cotizacionId}/voucher`, form);
  }

  createMercadoPagoPreference(cotizacionId: number, fechaReservadaElegida?: string): Observable<any> {
    return this.http.post(`${this.base}/cotizaciones/${cotizacionId}/mercadopago/preference`, {
      fechaReservadaElegida: fechaReservadaElegida || null,
    });
  }

  getPagoEstado(cotizacionId: number): Observable<any> {
    return this.http.get(`${this.base}/cotizaciones/${cotizacionId}/pago-estado`);
  }

  getTickets(): Observable<any> {
    return this.http.get(`${this.base}/tickets`);
  }

  getTicketDetalle(ticketId: number): Observable<any> {
    return this.http.get(`${this.base}/tickets/${ticketId}`);
  }

  crearTicket(payload: {
    titulo: string;
    descripcion: string;
    destino: 'ventas' | 'soporte';
    cotizacionID?: number;
  }): Observable<any> {
    return this.http.post(`${this.base}/tickets`, payload);
  }

  enviarMensaje(ticketID: number, mensaje: string): Observable<any> {
    return this.http.post(`${this.base}/tickets/mensaje`, { ticketID, mensaje });
  }

  saveSession(token: string, user: ClientePortal): void {
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
    localStorage.setItem(this.TOKEN_KEY, token);
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    localStorage.setItem(this.EXPIRES_KEY, expiresAt.toString());
    this.authStateSubject.next(true);
  }

  updateUser(user: Partial<ClientePortal>): void {
    const current = this.getUser();
    if (!current) return;
    this.saveSession(this.getToken()!, { ...current, ...user });
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  getUser(): ClientePortal | null {
    const raw = localStorage.getItem(this.USER_KEY);
    return raw ? JSON.parse(raw) : null;
  }

  isLoggedIn(): boolean {
    const loggedIn = this.readLoggedInState();
    if (!loggedIn && this.authStateSubject.value) {
      this.authStateSubject.next(false);
    }
    return loggedIn;
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    localStorage.removeItem(this.EXPIRES_KEY);
    this.authStateSubject.next(false);
  }

  private readLoggedInState(): boolean {
    const token = this.getToken();
    const expires = localStorage.getItem(this.EXPIRES_KEY);
    if (!token || !expires) return false;
    return Date.now() <= Number(expires);
  }

  refreshSessionFromPerfil(): Observable<any> {
    return this.getPerfil().pipe(
      tap((res: any) => {
        const p = res?.data;
        if (!p) return;
        this.updateUser({
          clienteID: p.clienteID,
          nombreCompleto: p.nombreCompleto,
          email: p.email,
          telefono: p.telefono,
          numeroDocumento: p.numeroDocumento,
          tipoDocumento: p.tipoDocumento,
        });
      })
    );
  }
}
