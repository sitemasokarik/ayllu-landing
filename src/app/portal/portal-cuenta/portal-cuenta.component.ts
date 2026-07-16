import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { PortalAuthService } from '../../service/portal-auth.service';

@Component({
  selector: 'app-portal-cuenta',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './portal-cuenta.component.html',
  styleUrl: './portal-cuenta.component.css',
})
export class PortalCuentaComponent implements OnInit {
  userName = '';
  firstName = 'Cliente';
  userInitials = 'CL';

  constructor(private portalAuth: PortalAuthService) {}

  ngOnInit(): void {
    this.userName = this.portalAuth.getUser()?.nombreCompleto || 'Cliente';
    this.firstName = this.userName.split(' ')[0] || 'Cliente';
    this.userInitials = this.buildInitials(this.userName);
  }

  private buildInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'CL';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
}
