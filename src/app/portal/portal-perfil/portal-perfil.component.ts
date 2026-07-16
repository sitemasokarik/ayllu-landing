import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PortalAuthService } from '../../service/portal-auth.service';

@Component({
  selector: 'app-portal-perfil',
  standalone: true,
  imports: [CommonModule, FormsModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './portal-perfil.component.html',
  styleUrl: './portal-perfil.component.css',
})
export class PortalPerfilComponent implements OnInit {
  nombres = '';
  apellidos = '';
  email = '';
  telefono = '';
  numeroDocumento = '';
  passwordActual = '';
  passwordNueva = '';
  confirmPassword = '';
  loading = true;
  saving = false;
  savingPwd = false;
  error = '';
  success = '';
  pwdError = '';
  pwdSuccess = '';

  constructor(private portalAuth: PortalAuthService) {}

  ngOnInit(): void {
    this.portalAuth.getPerfil().subscribe({
      next: (res) => {
        const p = res?.data;
        this.nombres = p?.nombres || '';
        this.apellidos = p?.apellidos || '';
        this.email = p?.email || '';
        this.telefono = p?.telefono || '';
        this.numeroDocumento = p?.numeroDocumento || '';
        this.loading = false;
      },
      error: () => {
        this.error = 'No se pudo cargar tu perfil.';
        this.loading = false;
      },
    });
  }

  guardarPerfil(): void {
    this.error = '';
    this.success = '';
    this.saving = true;
    this.portalAuth.updatePerfil({ nombres: this.nombres, apellidos: this.apellidos, telefono: this.telefono, email: this.email }).subscribe({
      next: () => {
        this.saving = false;
        this.success = 'Datos actualizados correctamente.';
        this.portalAuth.refreshSessionFromPerfil().subscribe();
      },
      error: (err) => {
        this.saving = false;
        this.error = err?.error?.message || 'No se pudo actualizar el perfil.';
      },
    });
  }

  cambiarPassword(): void {
    this.pwdError = '';
    this.pwdSuccess = '';
    if (this.passwordNueva.length < 6) {
      this.pwdError = 'La nueva contraseña debe tener al menos 6 caracteres.';
      return;
    }
    if (this.passwordNueva !== this.confirmPassword) {
      this.pwdError = 'Las contraseñas no coinciden.';
      return;
    }
    this.savingPwd = true;
    this.portalAuth.changePassword(this.passwordActual, this.passwordNueva).subscribe({
      next: () => {
        this.savingPwd = false;
        this.pwdSuccess = 'Contraseña actualizada.';
        this.passwordActual = '';
        this.passwordNueva = '';
        this.confirmPassword = '';
      },
      error: (err) => {
        this.savingPwd = false;
        this.pwdError = err?.error?.message || 'No se pudo cambiar la contraseña.';
      },
    });
  }
}
