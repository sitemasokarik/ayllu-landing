import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit } from '@angular/core';

import { CommonModule } from '@angular/common';

import { FormsModule } from '@angular/forms';

import { RouterLink, ActivatedRoute } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { PortalAuthService } from '../../service/portal-auth.service';

import { environment } from '../../../environments/environment';

import { generarPDF } from '../../presupuesto/pdf-generator';

import {

  buildMenuSections,

  buildServiciosList,

  mapCotizacionToPresupuesto,

  splitNombreCompleto,

} from '../cotizacion-portal.util';



@Component({

  selector: 'app-portal-cotizaciones',

  standalone: true,

  imports: [CommonModule, FormsModule, RouterLink],

  schemas: [CUSTOM_ELEMENTS_SCHEMA],

  templateUrl: './portal-cotizaciones.component.html',

  styleUrl: './portal-cotizaciones.component.css',

})

export class PortalCotizacionesComponent implements OnInit {

  private readonly apiOrigin = environment.apiBaseUrl.replace(/\/api\/v1\/?$/, '');



  loading = true;

  error = '';

  cotizaciones: any[] = [];

  showPagoModal = false;

  pagoLoading = false;

  pagoError = '';

  pagoSuccess = '';

  selectedCotizacion: any = null;

  mediosPago: any = null;

  voucherFile: File | null = null;

  voucherMonto = 0;

  voucherObservacion = '';

  montoAdelantoReserva = 1000;

  pagoTab: 'voucher' | 'tarjeta' = 'voucher';
  mpLoading = false;
  mpPublicKey = '';
  fechaReservadaElegida = '';



  showDetalleModal = false;

  detalleLoading = false;

  detalleError = '';

  detalle: any = null;

  detalleMenuSections: { title: string; items: string[] }[] = [];

  detalleServicios: string[] = [];

  pdfLoading = false;



  constructor(private portalAuth: PortalAuthService, private route: ActivatedRoute) {}



  ngOnInit(): void {

    this.loadCotizaciones();

    this.route.queryParamMap.subscribe((params) => {
      const mp = params.get('mp');
      if (mp === 'ok') this.pagoSuccess = 'Pago con tarjeta registrado. Tu reserva quedó confirmada.';
      if (mp === 'fail') this.pagoError = 'El pago con tarjeta no se completó.';
      if (mp === 'pending') this.pagoSuccess = 'Pago pendiente de confirmación.';
    });

    this.portalAuth.getMediosPago().subscribe({

      next: (res) => {

        const monto = Number(res?.data?.montoAdelantoReserva);

        if (monto > 0) this.montoAdelantoReserva = monto;

      },

    });

  }



  loadCotizaciones(): void {

    this.loading = true;

    this.portalAuth.getMisCotizaciones().subscribe({

      next: (res) => {

        this.cotizaciones = res?.data || [];

        this.loading = false;

      },

      error: () => {

        this.error = 'No se pudieron cargar tus cotizaciones.';

        this.loading = false;

      },

    });

  }



  abrirDetalle(c: any): void {

    this.selectedCotizacion = c;

    this.detalle = null;

    this.detalleError = '';

    this.detalleMenuSections = [];

    this.detalleServicios = [];

    this.showDetalleModal = true;

    this.cargarDetalle(c.cotizacionID);

  }



  cerrarDetalle(): void {

    this.showDetalleModal = false;

    this.detalle = null;

    this.detalleError = '';

    this.detalleLoading = false;

    this.pdfLoading = false;

  }



  private cargarDetalle(cotizacionId: number): void {

    this.detalleLoading = true;

    this.portalAuth.getCotizacionDetalle(cotizacionId).subscribe({

      next: (res) => {

        this.detalle = res?.data ?? null;

        if (this.detalle) {

          this.detalleMenuSections = buildMenuSections(this.detalle);

          this.detalleServicios = buildServiciosList(this.detalle);

        }

        this.detalleLoading = false;

      },

      error: () => {

        this.detalleError = 'No se pudo cargar el detalle de la cotización.';

        this.detalleLoading = false;

      },

    });

  }



  async descargarPdf(c?: any): Promise<void> {

    if (this.pdfLoading) return;



    const row = c ?? this.selectedCotizacion;

    if (!row?.cotizacionID) return;



    try {

      this.pdfLoading = true;

      this.detalleError = '';



      let detalle = this.detalle;

      if (!detalle || detalle.cotizacionID !== row.cotizacionID) {

        const res: any = await firstValueFrom(this.portalAuth.getCotizacionDetalle(row.cotizacionID));

        detalle = res?.data;

      }



      if (!detalle) {

        this.detalleError = 'No se encontró la cotización para generar el PDF.';

        return;

      }



      const presupuesto = mapCotizacionToPresupuesto(detalle);

      const pdfBytes = await generarPDF(presupuesto);

      const blob = new Blob([pdfBytes], { type: 'application/pdf' });

      const url = URL.createObjectURL(blob);



      const nombres = splitNombreCompleto(detalle.clienteNombre ?? '');

      const fileName = `Proforma Ayllu - ${nombres.nombres} ${nombres.apellidos}`.trim() + '.pdf';



      const a = document.createElement('a');

      a.href = url;

      a.download = fileName;

      document.body.appendChild(a);

      a.click();

      a.remove();

      URL.revokeObjectURL(url);

    } catch {

      this.detalleError = 'No se pudo generar el PDF. Intenta nuevamente.';

    } finally {

      this.pdfLoading = false;

    }

  }



  abrirPago(c: any): void {

    this.selectedCotizacion = c;

    this.voucherFile = null;

    this.voucherMonto = this.getMontoAdelanto();

    this.voucherObservacion = '';

    this.pagoError = '';

    this.pagoSuccess = '';

    this.pagoTab = 'voucher';

    const fechas = this.getFechasDisponibles(c);
    this.fechaReservadaElegida = fechas.length === 1 ? fechas[0] : '';

    this.showPagoModal = true;

    this.portalAuth.getMediosPago().subscribe({

      next: (res) => {

        this.mediosPago = res?.data;

        const monto = Number(res?.data?.montoAdelantoReserva);

        if (monto > 0) {

          this.montoAdelantoReserva = monto;

          this.voucherMonto = monto;

        }

      },

      error: () => (this.pagoError = 'No se pudieron cargar los medios de pago.'),

      });

  }

  pagarConMercadoPago(): void {
    if (!this.selectedCotizacion) return;
    if (!this.validarFechaSeleccionada()) return;
    this.mpLoading = true;
    this.pagoError = '';
    const fecha = this.getFechaReservadaPayload();
    this.portalAuth.createMercadoPagoPreference(this.selectedCotizacion.cotizacionID, fecha).subscribe({
      next: (res) => {
        this.mpLoading = false;
        const initPoint = res?.data?.initPoint;
        this.mpPublicKey = res?.data?.publicKey || '';
        if (initPoint) {
          window.location.href = initPoint;
          return;
        }
        this.pagoError = 'No se pudo iniciar el pago con tarjeta.';
      },
      error: (err) => {
        this.mpLoading = false;
        this.pagoError = err?.error?.message || 'No se pudo iniciar Mercado Pago.';
      },
    });
  }



  cerrarPago(): void {

    this.showPagoModal = false;

    this.selectedCotizacion = null;

  }



  onVoucherSelected(event: Event): void {

    const input = event.target as HTMLInputElement;

    this.voucherFile = input.files?.[0] || null;

  }



  enviarVoucher(): void {

    if (!this.selectedCotizacion || !this.voucherFile) {

      this.pagoError = 'Adjunta el comprobante de pago (imagen o PDF).';

      return;

    }

    if (!this.validarFechaSeleccionada()) return;

    this.pagoLoading = true;

    this.pagoError = '';

    const fecha = this.getFechaReservadaPayload();
    const monto = this.montoAdelantoReserva;

    this.portalAuth

      .uploadVoucher(this.selectedCotizacion.cotizacionID, this.voucherFile, monto, this.voucherObservacion, fecha)

      .subscribe({

        next: () => {

          this.pagoLoading = false;

          this.pagoSuccess = 'Voucher enviado. Tu cotización quedó pendiente de revisión.';

          this.cerrarPago();

          this.loadCotizaciones();

        },

        error: (err) => {

          this.pagoLoading = false;

          this.pagoError = err?.error?.message || 'No se pudo enviar el voucher.';

        },

      });

  }



  assetUrl(path?: string | null): string {

    if (!path) return '';

    if (path.startsWith('http')) return path;

    return `${this.apiOrigin}${path}`;

  }



  getTotal(c: { totalCotizacion?: number; totalEvento?: number }): number {

    const cotizado = Number(c.totalCotizacion || 0);

    if (cotizado > 0) return cotizado;

    return Number(c.totalEvento || 0);

  }

  getMontoAdelanto(): number {

    return this.montoAdelantoReserva;

  }



  getDetalleTotal(): number {

    if (!this.detalle) return 0;

    const total = Number(this.detalle.totalCotizacion || 0);

    if (total > 0) return total;

    return Number(this.detalle.totalEvento || 0);

  }



  getEstadoClass(estado: string): string {

    const value = (estado || '').toLowerCase();

    if (value === 'activo') return 'portal-table__estado--activo';

    if (value === 'evento') return 'portal-table__estado--evento';

    if (value === 'pendiente') return 'portal-table__estado--pendiente';

    if (value === 'anulado') return 'portal-table__estado--anulado';

    return 'portal-table__estado--default';

  }

  tieneDosFechas(c: { fechaTentativa?: string; fechaTentativaOpcional?: string } | null | undefined): boolean {
    return !!(c?.fechaTentativa && c?.fechaTentativaOpcional);
  }

  getFechasDisponibles(c: { fechaTentativa?: string; fechaTentativaOpcional?: string } | null | undefined): string[] {
    const fechas: string[] = [];
    if (c?.fechaTentativa) {
      const principal = this.toDateKey(c.fechaTentativa);
      if (principal) fechas.push(principal);
    }
    if (c?.fechaTentativaOpcional) {
      const opcional = this.toDateKey(c.fechaTentativaOpcional);
      if (opcional && !fechas.includes(opcional)) fechas.push(opcional);
    }
    return fechas;
  }

  private toDateKey(value: string): string {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return '';
    return parsed.toISOString().slice(0, 10);
  }

  private getFechaReservadaPayload(): string | undefined {
    const fechas = this.getFechasDisponibles(this.selectedCotizacion);
    if (fechas.length === 0) return undefined;
    if (fechas.length === 1) return fechas[0];
    return this.fechaReservadaElegida || undefined;
  }

  private validarFechaSeleccionada(): boolean {
    const fechas = this.getFechasDisponibles(this.selectedCotizacion);
    if (fechas.length <= 1) return true;
    if (!this.fechaReservadaElegida) {
      this.pagoError = 'Elige la fecha del evento que deseas reservar con el adelanto.';
      return false;
    }
    return true;
  }

  formatFechaLabel(dateKey: string): string {
    const [year, month, day] = dateKey.split('-');
    if (!year || !month || !day) return dateKey;
    return `${day}/${month}/${year}`;
  }

}


