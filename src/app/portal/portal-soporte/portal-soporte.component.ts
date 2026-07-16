import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PortalAuthService } from '../../service/portal-auth.service';

@Component({
  selector: 'app-portal-soporte',
  standalone: true,
  imports: [CommonModule, FormsModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './portal-soporte.component.html',
  styleUrl: './portal-soporte.component.css',
})
export class PortalSoporteComponent implements OnInit {
  tickets: any[] = [];
  cotizaciones: any[] = [];
  loading = true;
  creating = false;
  titulo = '';
  descripcion = '';
  destino: 'ventas' | 'soporte' = 'ventas';
  cotizacionID: number | null = null;
  error = '';
  success = '';
  selectedTicket: any = null;
  nuevoMensaje = '';

  constructor(private portalAuth: PortalAuthService) {}

  ngOnInit(): void {
    this.portalAuth.getTickets().subscribe({
      next: (res) => {
        this.tickets = res?.data || [];
        this.loading = false;
      },
      error: () => {
        this.error = 'No se pudieron cargar tus tickets.';
        this.loading = false;
      },
    });
    this.portalAuth.getMisCotizaciones().subscribe({
      next: (res) => (this.cotizaciones = res?.data || []),
    });
  }

  crearTicket(): void {
    this.error = '';
    this.success = '';
    if (!this.titulo.trim() || !this.descripcion.trim()) {
      this.error = 'Completa título y descripción.';
      return;
    }
    this.creating = true;
    this.portalAuth
      .crearTicket({
        titulo: this.titulo.trim(),
        descripcion: this.descripcion.trim(),
        destino: this.destino,
        cotizacionID: this.cotizacionID || undefined,
      })
      .subscribe({
        next: () => {
          this.creating = false;
          this.success = 'Ticket enviado. Te responderemos pronto.';
          this.titulo = '';
          this.descripcion = '';
          this.cotizacionID = null;
          this.portalAuth.getTickets().subscribe((res) => (this.tickets = res?.data || []));
        },
        error: (err) => {
          this.creating = false;
          this.error = err?.error?.message || 'No se pudo crear el ticket.';
        },
      });
  }

  verTicket(ticketId: number): void {
    this.portalAuth.getTicketDetalle(ticketId).subscribe({
      next: (res) => (this.selectedTicket = res?.data),
      error: () => (this.error = 'No se pudo cargar el ticket.'),
    });
  }

  enviarMensaje(): void {
    if (!this.selectedTicket || !this.nuevoMensaje.trim()) return;
    this.portalAuth.enviarMensaje(this.selectedTicket.ticketID, this.nuevoMensaje.trim()).subscribe({
      next: () => {
        this.nuevoMensaje = '';
        this.verTicket(this.selectedTicket.ticketID);
      },
    });
  }
}
