import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import Swal from 'sweetalert2';
import { UserService } from '../service/user.service';
import { PortalAuthService } from '../service/portal-auth.service';
import { generarPDF } from './pdf-generator';
import { PresupuestadorConfig } from './presupuestador.config';
import { lastValueFrom } from 'rxjs';
import { parseMediaUrls } from '../shared/media.util';
import { getPageBanner } from '../shared/landing-config.util';
import { LandingConfigService } from '../shared/landing-config.service';
import { MediaCarouselComponent } from '../shared/media-carousel/media-carousel.component';
import {
  EventoTarifasConfig,
  calcularTotalAdicionales,
  formatAdicionalesSubtotal,
  parseEventoTarifas,
  puedeAgregarServicioAdicional,
  resolvePrecioPorInvitado,
  validarServicioAdicionalMinimo,
  validateInvitadosMinimos,
} from '../shared/evento-pricing.util';

@Component({
  selector: 'app-presupuestador',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MediaCarouselComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './presupuesto.component.html',
  styleUrl: './presupuesto.component.css'
})
export class PresupuestoComponent implements OnInit {

  title = 'Presupuestador';
  bannerUrl = '/assets/images/banner_presupuestador.jpg';

  loading: boolean = true;
  pdfGenerating = false;
  invitadosError: string | null = null;
  minFechaHoy = '';
  fechasReservadas: string[] = [];

  locales: any[] = [];
  serviciosAdicionales: any[] = [];
  paquetePersonal: any[] = [];
  categories: any[] = [];
  products: any[] = [];
  modalImage: string | null = null;
  modalImages: string[] = [];
  modalIndex = 0;
  personal: any[] = [];

  eventos: any[] = [];
  portalLoggedIn = false;
  // =========================================================
  // 🔥 OBJETO PRESUPUESTO COMPLETO Y CORRECTO
  // =========================================================
  presupuesto: any = {
    cliente: {
      nombre: "",
      apellido: "",
      telefono1: "",
      telefono2: "",
      correo: "",
      tipoDocumento: "",
      documento: "",
      personal: []
    },
    eventoID: null,
    evento: {
      tipo: "",
      invitados: 0,
      fecha1: "",
      fecha2: ""
    },

    local: null,

    categorias: {
      coctel: null,        // 1
      entrada: null,       // 3
      fondo: null,         // 4
      entremeses: []
    },

    adicionales: [],
    costoPorInvitado: 0,
    totales: {}
  };


  resumen = {
    local: null,
    coctel: null,
    entrada: null,
    fondo: null,
    entremeses: [],
    adicionales: [],
    total: 0
  };

  constructor(
    private userService: UserService,
    private portalAuth: PortalAuthService,
    private landingConfigService: LandingConfigService,
  ) {}
  pendingLoads = 4; // locales, categories, products, servicios
  onSubmit() {
    console.log("Formulario enviado");
    // más lógica luego
  }
  // =========================================================
  // 🟦 CARGA DE DATOS
  // =========================================================
  ngOnInit(): void {
    this.landingConfigService.getConfig().subscribe((cfg) => {
      this.bannerUrl = getPageBanner(cfg, 'presupuestador');
    });
    this.minFechaHoy = new Date().toISOString().slice(0, 10);
    localStorage.removeItem("presupuesto");
    this.presupuesto.categorias = {
      coctel: null,
      entrada: null,
      fondo: null,
      entremeses: [],
      mesasSillas: [],
      menajeria: [],
      fuentes: []
    };
    this.prefillContactFromPortal();
    this.loadLocales();
    this.loadCategories();
    this.loadProducts();
    this.loadServiciosAdicionales();
    this.loadEventos();
  }

  prefillContactFromPortal(): void {
    if (!this.portalAuth.isLoggedIn()) return;

    const user = this.portalAuth.getUser();
    if (!user) return;

    this.portalLoggedIn = true;
    const parts = (user.nombreCompleto || '').trim().split(/\s+/).filter(Boolean);
    this.presupuesto.cliente.nombre = parts[0] || '';
    this.presupuesto.cliente.apellido = parts.slice(1).join(' ') || '';
    this.presupuesto.cliente.correo = user.email || '';
    this.presupuesto.cliente.telefono1 = user.telefono || '';
    this.presupuesto.cliente.tipoDocumento = user.tipoDocumento || 'DNI';
    this.presupuesto.cliente.documento = user.numeroDocumento || '';
    if (user.clienteID) {
      this.presupuesto.cliente.clienteID = user.clienteID;
    }
    this.save();
  }
  onEventoChange() {
    const ev = this.eventos.find(e => e.eventoID === this.presupuesto.eventoID);

    if (ev) {
      this.presupuesto.evento.tipo = ev.nombre;
      localStorage.setItem("tipoEvento", ev.nombre);
    } else {
      this.presupuesto.evento.tipo = "";
      localStorage.removeItem("tipoEvento");
    }

    this.syncInvitadosValidation();
    this.calcularTotales();
    this.save();
  }

  private getSelectedEvento(): any | null {
    if (!this.presupuesto.eventoID) return null;
    return this.eventos.find((e) => e.eventoID === this.presupuesto.eventoID) ?? null;
  }

  getEventoTarifasConfig(): EventoTarifasConfig {
    const ev = this.getSelectedEvento();
    return parseEventoTarifas(ev?.tarifasInvitadoJson, ev?.nombre);
  }

  private syncInvitadosValidation(): void {
    const invitados = this.presupuesto.evento.invitados || 0;
    if (!this.presupuesto.eventoID || invitados <= 0) {
      this.invitadosError = null;
      this.syncAdicionalesPorInvitados();
      return;
    }
    const check = validateInvitadosMinimos(this.getEventoTarifasConfig(), invitados);
    this.invitadosError = check.ok ? null : (check.message ?? null);
    this.syncAdicionalesPorInvitados();
  }

  private syncAdicionalesPorInvitados(): void {
    const invitados = this.presupuesto.evento.invitados || 0;
    if (!Array.isArray(this.presupuesto.adicionales) || !this.presupuesto.adicionales.length) return;

    const validos = this.presupuesto.adicionales.filter((servicio: any) =>
      puedeAgregarServicioAdicional(servicio, invitados),
    );

    if (validos.length !== this.presupuesto.adicionales.length) {
      this.presupuesto.adicionales = validos;
      this.save();
    }
  }

  onInvitadosInput(): void {
    const raw = this.presupuesto.evento.invitados;
    let value = Number(raw);
    if (raw === '' || raw === null || raw === undefined || !Number.isFinite(value) || value < 0) {
      value = 0;
    }
    value = Math.floor(value);
    this.presupuesto.evento.invitados = value;
    this.syncInvitadosValidation();
    this.save();
    this.filtrarLocalesPorInvitados();
    this.calcularTotales();
    this.actualizarResumen();
  }

  loadEventos(): void {
    this.userService.getAllEventos().subscribe({
      next: (res: any) => {
        this.eventos = res.data || [];
      },
      error: err => {
        console.error("Error cargando Eventos:", err);
        Swal.fire("Error", "No se pudieron cargar las Eventos", "error");
      }
    });
  }
  async generarCotizacionSiNoExiste(): Promise<boolean> {
    const data = this.presupuesto;

    if (data.cotizacionID) return true;

    if (!(await this.ensureCliente())) return false;

    if (data.local?.localID) {
      try {
        const resFechas: any = await lastValueFrom(
          this.userService.getFechasReservadas(data.local.localID)
        );
        this.fechasReservadas = Array.isArray(resFechas?.data) ? resFechas.data.filter(Boolean) : [];
      } catch {
        this.fechasReservadas = [];
      }
      if (this.algunaFechaReservadaEnFormulario()) {
        this.limpiarFechasReservadasEnFormulario(true);
        return false;
      }
    }

    this.calcularTotales();
    const bodyCotizacion = this.buildCotizacionBody();

    try {
      const resCot: any = await lastValueFrom(
        this.userService.createCotizaciones(bodyCotizacion)
      );
      data.cotizacionID = resCot.data.cotizacionID;
      this.save();
      return true;
    } catch (error) {
      console.error('Error creando cotización landing:', error);
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo registrar la cotización',
        text: this.extractApiError(error, 'Revisa tus datos e intenta de nuevo.'),
        confirmButtonColor: '#f47820',
      });
      return false;
    }
  }

  private buildCotizacionProductos(): any[] {
    const c = this.presupuesto.categorias || {};
    const seen = new Set<number>();
    const productos: any[] = [];
    const categoryKeys = [
      'coctel', 'entrada', 'fondo', 'entremeses', 'menajeria',
      'mesasSillas', 'mesassillas', 'fuentes', 'mesas', 'sillas', 'mesasysillas',
    ];

    const agregar = (p: any) => {
      const id = Number(p?.productoID ?? p?.ProductoID ?? p?.productoId);
      if (!id || seen.has(id)) return;
      seen.add(id);
      productos.push({
        productoID: id,
        cantidad: 1,
        usuarioCreacion: 'Landing',
      });
    };

    categoryKeys.forEach((key) => {
      const val = c[key];
      if (Array.isArray(val)) val.forEach((p) => agregar(p));
      else agregar(val);
    });

    Object.keys(c).forEach((key) => {
      if (categoryKeys.includes(key)) return;
      const val = c[key];
      if (Array.isArray(val)) val.forEach((p) => agregar(p));
      else agregar(val);
    });

    return productos;
  }

  private buildCotizacionBody(): any {
    const data = this.presupuesto;
    const t = data.totales || {};
    const subtotalMenu = t.totalEvento || 0;
    const precioLocal = t.local || 0;
    const garantiaCatering = t.garantia || this.getEventoTarifasConfig().garantia;
    const garantiaLocal = t.garantiaLocal || 0;
    const adicionales = t.adicionales || 0;
    const totalEvento = subtotalMenu + precioLocal + garantiaCatering + garantiaLocal + adicionales;
    const tarifaPorInvitado = t.costoPorInvitado || 0;
    const precioPorCubierto =
      data.evento.invitados > 0 ? totalEvento / data.evento.invitados : 0;

    const servicios = (data.adicionales || [])
      .map((s: any) => ({
        servicioID: Number(s.servicioID ?? s.id),
        cantidad: data.evento.invitados || 0,
        precio: s.precio,
        usuarioCreacion: 'Landing',
      }))
      .filter((s: any) => s.servicioID > 0)
      .filter((s: any, index: number, arr: any[]) =>
        arr.findIndex((x) => x.servicioID === s.servicioID) === index);

    return {
      clienteID: data.cliente.clienteID,
      localID: data.local?.localID ?? 0,
      eventoID: data.eventoID,
      fechaTentativa: this.toApiDate(data.evento.fecha1),
      fechaTentativaOpcional: this.toApiDate(data.evento.fecha2),
      numeroInvitados: data.evento.invitados || 0,
      costoDePersonal: 0,
      garantia: garantiaCatering + garantiaLocal,
      subtotalMenu,
      totalEvento,
      tarifaMenuPorInvitado: tarifaPorInvitado,
      precioPorCubierto,
      precioPorCubiertoConDescuento: 0,
      totalCotizacion: 0,
      observacion: data.observacion ?? '',
      usuarioCreacion: 'Landing',
      origenCotizacion: 'Landing',
      estadoCotizacion: 'Activo',
      estado: true,
      cotizacionProducto: this.buildCotizacionProductos(),
      cotizacionServicio: servicios,
    };
  }

  private toApiDate(value: string | null | undefined): string | null {
    const normalized = (value || '').trim();
    return normalized || null;
  }

  private extractApiError(error: any, fallback: string): string {
    const payload = error?.error;
    if (payload?.data && Array.isArray(payload.data)) {
      const messages = payload.data
        .map((item: any) => item.errorMessage || item.ErrorMessage)
        .filter(Boolean);
      if (messages.length) return messages.join(' ');
    }
    if (payload?.message && payload.message !== 'Error de validación') {
      return payload.message;
    }
    return fallback;
  }

  private async ensureCliente(): Promise<boolean> {
    const data = this.presupuesto;

    if (data.cliente.clienteID) return true;

    if (this.portalAuth.isLoggedIn()) {
      const portalUser = this.portalAuth.getUser();
      if (portalUser?.clienteID) {
        data.cliente.clienteID = portalUser.clienteID;
        this.save();
        return true;
      }
    }

    const doc = (data.cliente.documento || '').trim();
    if (!doc) {
      return await this.crearClienteDesdeFormulario(data);
    }

    try {
      const existingClient: any = await lastValueFrom(this.userService.getByDocument(doc));
      if (existingClient?.data?.clienteID) {
        data.cliente.clienteID = existingClient.data.clienteID;
        this.save();
        return true;
      }
      return await this.crearClienteDesdeFormulario(data);
    } catch (error: any) {
      if (error?.status === 404) {
        return await this.crearClienteDesdeFormulario(data);
      }
      await Swal.fire({
        icon: 'error',
        title: 'Error con el cliente',
        text: this.extractApiError(error, 'No se pudo validar el cliente.'),
        confirmButtonColor: '#f47820',
      });
      return false;
    }
  }

  private async crearClienteDesdeFormulario(data: any): Promise<boolean> {
    try {
      const resCliente: any = await lastValueFrom(
        this.userService.createCliente({
          tipoDocumento: (data.cliente.tipoDocumento || '').trim(),
          numeroDocumento: (data.cliente.documento || '').trim(),
          nombreCompleto: `${data.cliente.nombre} ${data.cliente.apellido}`.trim(),
          email: data.cliente.correo,
          telefono: data.cliente.telefono1,
          telefonoSecundario: data.cliente.telefono2,
          direccion: data.cliente.direccion ?? '',
          ciudad: 'Lima',
          pais: 'Peru',
          tipoCliente: 'Natural',
          observaciones: '',
          esVIP: false,
          fechaNacimiento: null,
          usuarioCreacion: 'Landing',
        })
      );

      data.cliente.clienteID = resCliente.data.clienteID;
      this.save();
      return true;
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'Error al registrar cliente',
        text: this.extractApiError(error, 'Verifica nombre, correo y teléfono.'),
        confirmButtonColor: '#f47820',
      });
      return false;
    }
  }




  private normalizeKey(nombre: string): string {
    return nombre
      .toLowerCase()
      .replace(/\s+/g, '')           // elimina espacios
      .replace(/[^a-z0-9]/g, '');    // elimina caracteres raros
  }
  private finishLoad() {
    this.pendingLoads--;
    if (this.pendingLoads === 0) {
      this.loading = false;
    }
  }
  selectedCategory: any = null;
  selectedSubcategory: any = null;
  activeTab = 'local';

  setActiveTab(tab: string, cat?: any): void {
    this.activeTab = tab;
    if (cat) {
      this.selectCategory(cat);
    }
  }

  categoryTabId(cat: any): string {
    return 'cat-' + cat.categoriaID;
  }

  get progressChecks() {
    return [
      { label: 'Local', done: !!this.resumen.local },
      { label: 'Coctel', done: this.hasSelection(this.resumen.coctel) },
      { label: 'Entrada', done: this.hasSelection(this.resumen.entrada) },
      { label: 'Fondo', done: this.hasSelection(this.resumen.fondo) },
      { label: 'Entremeses', done: this.hasSelection(this.resumen.entremeses) },
    ];
  }

  get progressPercent(): number {
    const checks = this.progressChecks;
    const done = checks.filter((c) => c.done).length;
    return Math.round((done / checks.length) * 100);
  }

  get clienteCompleto(): boolean {
    const c = this.presupuesto.cliente;
    return !!(
      c.nombre?.trim() &&
      c.apellido?.trim() &&
      c.telefono1?.trim() &&
      c.correo?.trim()
    );
  }

  get eventoCompleto(): boolean {
    return !!(
      this.presupuesto.eventoID &&
      this.presupuesto.evento.invitados > 0 &&
      !this.invitadosError &&
      this.presupuesto.evento.fecha1
    );
  }

  hasSelection(val: any): boolean {
    if (!val) return false;
    if (Array.isArray(val)) return val.length > 0;
    return typeof val === 'object' ? !!val.nombre || !!val.productoID : !!val;
  }

  toProductList(val: any): any[] {
    if (!val) return [];
    return Array.isArray(val) ? val : [val];
  }

  normalizePhotos(entity: any): string[] {
    if (!entity) return [];
    const candidates = [
      entity.fotosUrls,
      entity.imagenesUrls,
      entity.urlsImagenes,
      entity.fotos,
      entity.imagen,
      entity.foto,
      entity.urlImagen,
    ];
    for (const c of candidates) {
      const parsed = parseMediaUrls(c);
      if (parsed.length) return parsed;
    }
    return [];
  }

  getProductPhotos(product: any): string[] {
    return product?.fotosUrls?.length ? product.fotosUrls : [];
  }

  getLocalPhotos(local: any): string[] {
    return local?.fotosUrls?.length ? local.fotosUrls : [];
  }
 
  seleccionarProducto(subcat: any, producto: any) {
    const key = this.normalizeKey(subcat.nombre);
    const categorias = this.presupuesto.categorias;

    // Inicializar estructura dinámica
    if (!categorias[key]) {
      categorias[key] = subcat.limite === 1 ? null : [];
    }

    const limite = subcat.limite ?? Infinity;

    // 🔹 Selección única
    if (!Array.isArray(categorias[key])) {
      if (categorias[key]?.productoID === producto.productoID) {
        categorias[key] = null; // deselecciona
      } else {
        categorias[key] = producto; // selecciona
      }
    }

    // 🔹 Multi-selección
    else {
      const existe = categorias[key].some(p => p.productoID === producto.productoID);

      if (existe) {
        categorias[key] = categorias[key].filter(p => p.productoID !== producto.productoID);
      } else {

        // 🔥 Validar límite desde la BD
        if (categorias[key].length >= limite) {
          Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'warning',
            title: `Máximo ${limite} ${subcat.nombre}`,
            showConfirmButton: false,
            timer: 2000
          });
          return;
        }

        categorias[key].push(producto);
      }
    }

    this.save();
    this.calcularTotales();
    this.actualizarResumen();

  }


  selectCategory(cat: any) {
    this.selectedCategory = cat;
    this.selectedSubcategory = null; // resetear subcategoría
  }

  selectSubcategory(sub: any, cat: any) {
    this.selectedSubcategory = { ...sub, categoriaPadreID: cat.categoriaID };
  }

  getSeleccionCount(subcat: any): number {
    const key = this.normalizeKey(subcat.nombre);
    const val = this.presupuesto.categorias[key];
    if (!val) return 0;
    return Array.isArray(val) ? val.length : 1;
  }

  getLimiteLabel(subcat: any): string {
    const limite = subcat.limite ?? 1;
    const count = this.getSeleccionCount(subcat);
    if (limite <= 1) {
      return count ? '1 de 1 seleccionado' : 'Elige 1 opción';
    }
    return `${count} de ${limite} seleccionados`;
  }

  isProductoSeleccionado(producto: any, subcat: any): boolean {
    const key = this.normalizeKey(subcat.nombre);
    const val = this.presupuesto.categorias[key];

    if (!val) return false;

    if (Array.isArray(val)) {
      return val.some(p => p.productoID === producto.productoID);
    }

    return val.productoID === producto.productoID;
  }





  localesFiltrados: any[] = []; // <- Nuevo array para mostrar en HTML

  filtrarLocalesPorInvitados() {
    const invitados = this.presupuesto.evento.invitados || 0;

    if (invitados <= 0) {
      // Si no hay invitados, mostrar todos
      this.localesFiltrados = [...this.locales];
      return;
    }

    this.localesFiltrados = this.locales.filter(local => local.capacidad >= invitados);
  }  

loadLocales(): void {
  this.userService.getAllLocales().subscribe({
    next: res => {
      this.locales = (res.data || [])
        .filter((local: any) => local.estado === true)
        .map((local: any) => ({
          ...local,
          fotosUrls: this.normalizePhotos(local),
        }));

      this.localesFiltrados = [...this.locales];

      this.finishLoad();
    },
    error: () => this.finishLoad()
  });
}

loadServiciosAdicionales(): void {
  this.userService.getAllServicios().subscribe({
      next: res => {
        this.serviciosAdicionales = (res.data || []).map(s => ({
          ...s,
          id: s.servicioID,
          fotosUrls: this.normalizePhotos(s),
        }));
        this.finishLoad();
      },
    error: () => this.finishLoad()
  });
}

  getLeafCategories(categories: any[]): any[] {
    let leaves: any[] = [];

    categories.forEach(cat => {
      if (cat.esHoja) {
        leaves.push(cat);
      }
      if (cat.subcategorias && cat.subcategorias.length > 0) {
        leaves = leaves.concat(this.getLeafCategories(cat.subcategorias));
        console.log(leaves);
      }
    });

    return leaves;
  }

loadCategories(): void {
  this.userService.getAllHierarchy().subscribe({
    next: res => {
      console.log(res);
      this.categories = res.data || [];

      // Crea un mapa dinámico de categorías
      this.presupuesto.categorias = {};

      const leaves = this.getLeafCategories(this.categories);

      leaves.forEach(sub => {
        const key = this.normalizeKey(sub.nombre);

        if (sub.limite === 1) {
          this.presupuesto.categorias[key] = null;
        } else {
          this.presupuesto.categorias[key] = [];  // Multi selección
        }
      });

      this.finishLoad();
    },
    error: () => this.finishLoad()
  });
}


 

  loadProducts(): void {
    this.userService.getAllProducts().subscribe({
      
      next: res => {
        console.log("products loaded:", res);
        this.products = (res.data || []).map((p: any) => ({
          ...p,
          fotosUrls: this.normalizePhotos(p),
        }));
        this.finishLoad();
      },
      error: () => this.finishLoad()
    });
  }

getProductsByLeafCategory(cat: any) {
  // Aquí cat es un objeto subcategoría
  if (!cat || !cat.categoriaID) return [];
  return this.products.filter(p => p.categoriaID === cat.categoriaID && p.estado === true);
}
 
  // =========================================================
  // 🔥 MÉTODOS DE SELECCIÓN
  // =========================================================
addProducto(subcategoria: any, producto: any) {
  if (!this.presupuesto.categorias) {
    this.presupuesto.categorias = {
      coctel: null,
      entrada: null,
      fondo: null,
      entremeses: [],
      mesasSillas: [],
      menajeria: [],
      fuentes: []
    };
  }

  const categoriaKey = subcategoria.nombre.toLowerCase(); // ejemplo: 'entrada', 'coctel'

  if (categoriaKey === 'entremeses') {
    // Entremeses permite varios productos
    const index = this.presupuesto.categorias.entremeses.findIndex(p => p.productoID === producto.productoID);
    if (index > -1) {
      this.presupuesto.categorias.entremeses.splice(index, 1); // quitar si ya está
    } else if (this.presupuesto.categorias.entremeses.length < 5) {
      this.presupuesto.categorias.entremeses.push(producto); // agregar
    } else {
      alert('Máximo 5 entremeses');
    }
  } else {
    // Categorías que permiten solo 1 producto
    if (this.presupuesto.categorias[categoriaKey] && this.presupuesto.categorias[categoriaKey].productoID === producto.productoID) {
      this.presupuesto.categorias[categoriaKey] = null; // deseleccionar
    } else {
      this.presupuesto.categorias[categoriaKey] = producto; // seleccionar
    }
  }

  this.actualizarResumen(); // actualizar resumen si tienes función
  this.save(); // <-- GUARDO EN LOCALSTORAGE AQUÍ
}



  removeProduct(catId: number, index: number) {
    const c = this.presupuesto.categorias;

    switch (catId) {
      case 2: c.entremeses.splice(index, 1); break;
      case 5: c.mesasSillas.splice(index, 1); break;
      case 6: c.menajeria.splice(index, 1); break;
      case 7: c.fuentes.splice(index, 1); break;
    }

    this.save();
    this.calcularTotales();
    this.actualizarResumen();
    
    Swal.fire("Eliminado", "Producto eliminado correctamente", "success");
  }


  selectLocal(local) {
    this.presupuesto.local = local;
    this.fechasReservadas = [];
    if (local?.localID) {
      this.userService.getFechasReservadas(local.localID).subscribe({
        next: (res) => {
          const raw = res?.data;
          this.fechasReservadas = Array.isArray(raw) ? raw.filter(Boolean) : [];
          this.limpiarFechasReservadasEnFormulario(true);
        },
        error: () => (this.fechasReservadas = []),
      });
    }
    this.save();
    this.actualizarResumen();
    this.calcularTotales();    
  }

  private limpiarFechasReservadasEnFormulario(mostrarAlerta = false): string[] {
    const bloqueadas: string[] = [];
    (['fecha1', 'fecha2'] as const).forEach((campo) => {
      const valor = this.presupuesto.evento[campo];
      if (valor && this.fechasReservadas.includes(valor)) {
        bloqueadas.push(this.formatFechaReservada(valor));
        this.presupuesto.evento[campo] = '';
      }
    });
    if (bloqueadas.length) {
      this.save();
      if (mostrarAlerta) {
        const soloUna = bloqueadas.length === 1;
        Swal.fire({
          icon: 'warning',
          title: 'Fecha confirmada por otro evento',
          text: soloUna
            ? `Solo ${bloqueadas[0]} ya está reservada en este local. Puedes usar la otra fecha tentativa si está libre.`
            : `Estas fechas ya están confirmadas en este local: ${bloqueadas.join(', ')}.`,
          timer: 4000,
          showConfirmButton: false,
        });
      }
    }
    return bloqueadas;
  }

  formatFechaReservada(isoDate: string): string {
    const [y, m, d] = isoDate.split('-');
    return `${d}/${m}/${y}`;
  }

  private algunaFechaReservadaEnFormulario(): boolean {
    const { fecha1, fecha2 } = this.presupuesto.evento;
    return (fecha1 && this.fechasReservadas.includes(fecha1))
      || (fecha2 && this.fechasReservadas.includes(fecha2));
  }

  onFechaChange(campo: 'fecha1' | 'fecha2'): void {
    const valor = this.presupuesto.evento[campo];
    if (!valor) {
      this.save();
      return;
    }
    if (valor < this.minFechaHoy) {
      this.presupuesto.evento[campo] = '';
      Swal.fire({ icon: 'warning', title: 'Fecha inválida', text: 'Solo fechas desde hoy en adelante.', timer: 2500, showConfirmButton: false });
      return;
    }
    if (this.fechasReservadas.includes(valor)) {
      this.presupuesto.evento[campo] = '';
      Swal.fire({ icon: 'warning', title: 'Fecha confirmada', text: 'Esa fecha ya fue reservada por otro evento en este local. Elige la otra fecha tentativa u otra disponible.', timer: 3500, showConfirmButton: false });
      return;
    }
    this.save();
  }

 

addAdicional(item: any) {
  const index = this.presupuesto.adicionales.findIndex(a => a.id === item.id);
  if (index > -1) {
    this.presupuesto.adicionales.splice(index, 1);
  } else {
    const invitados = this.presupuesto.evento.invitados || 0;
    const check = validarServicioAdicionalMinimo(item, invitados);
    if (!check.ok) {
      void Swal.fire({
        icon: 'warning',
        title: 'Invitados insuficientes',
        text: check.message,
        confirmButtonColor: '#f47820',
      });
      return;
    }
    this.presupuesto.adicionales.push(item);
  }
  this.save();
  this.calcularTotales();
  this.actualizarResumen();
}

puedeSeleccionarAdicional(servicio: any): boolean {
  const invitados = this.presupuesto.evento.invitados || 0;
  return this.isAdicionalSeleccionado(servicio) || puedeAgregarServicioAdicional(servicio, invitados);
}

mensajeMinimoAdicional(servicio: any): string | null {
  const invitados = this.presupuesto.evento.invitados || 0;
  if (this.isAdicionalSeleccionado(servicio) || puedeAgregarServicioAdicional(servicio, invitados)) {
    return null;
  }
  return validarServicioAdicionalMinimo(servicio, invitados).message ?? null;
}

isAdicionalSeleccionado(servicio: any): boolean {
  return this.presupuesto.adicionales.some(a => a.id === servicio.id);
}


  addPersonal(per) {
    this.presupuesto.personal.push(per);
    this.save();
    this.calcularTotales();
    this.actualizarResumen();
  }

  // =========================================================
  // 🧮 CALCULAR COSTO POR INVITADO
  // =========================================================
calcularCostoPorInvitado() {
  const invitados = this.presupuesto.evento.invitados || 0;
  if (!this.presupuesto.eventoID || invitados <= 0) {
    this.presupuesto.costoPorInvitado = 0;
    return 0;
  }

  const config = this.getEventoTarifasConfig();
  const precio = resolvePrecioPorInvitado(config, invitados) ?? 0;
  this.presupuesto.costoPorInvitado = precio;
  return precio;
}

calcularTotales() {
  this.syncInvitadosValidation();

  const invitados = this.presupuesto.evento.invitados || 0;
  const costoInv = this.calcularCostoPorInvitado();
  const config = this.getEventoTarifasConfig();

  const totalEvento = invitados * costoInv;
  const local = this.presupuesto.local?.precioAlquiler || 0;
  const garantia = config.garantia;
  const garantiaLocal = this.presupuesto.local?.garantia || 0;
  const adicionales = calcularTotalAdicionales(this.presupuesto.adicionales, invitados);

  const totalFinal = totalEvento + local + garantia + garantiaLocal + adicionales;

  this.presupuesto.totales = {
    costoPorInvitado: costoInv,
    totalEvento,
    local,
    garantia,
    garantiaLocal,
    adicionales,
    totalFinal,
    invitados,
    eventoNombre: this.presupuesto.evento.tipo || '',
  };

  this.save();
  this.actualizarResumen();
}


  actualizarResumen() {
    const c = this.presupuesto.categorias;

    this.resumen.local = this.presupuesto.local;
    this.resumen.coctel = c.coctel ?? null;
    this.resumen.entrada = c.entrada ?? null;
    this.resumen.fondo = c.fondo ?? null;
    this.resumen.entremeses = c.entremeses ?? [];
    this.resumen.adicionales = this.presupuesto.adicionales ?? [];
    this.resumen.total = this.presupuesto.totales?.totalFinal || 0;
  }

openImageModal(img: string, images?: string[]) {
  if (!img) return;
  const list = images?.filter(Boolean).length ? images!.filter(Boolean) : [img];
  this.modalImages = list;
  this.modalIndex = Math.max(0, list.indexOf(img));
  this.modalImage = list[this.modalIndex] ?? img;
}

closeImageModal() {
  this.modalImage = null;
  this.modalImages = [];
  this.modalIndex = 0;
}

nextModalImage(): void {
  if (this.modalImages.length <= 1) return;
  this.modalIndex = (this.modalIndex + 1) % this.modalImages.length;
  this.modalImage = this.modalImages[this.modalIndex];
}

prevModalImage(): void {
  if (this.modalImages.length <= 1) return;
  this.modalIndex = (this.modalIndex - 1 + this.modalImages.length) % this.modalImages.length;
  this.modalImage = this.modalImages[this.modalIndex];
}

get resumenCompleto(): boolean {
  const r = this.resumen;

  return !!(
    this.clienteCompleto &&
    this.eventoCompleto &&
    r.local &&
    this.hasSelection(r.coctel) &&
    this.hasSelection(r.entrada) &&
    this.hasSelection(r.fondo) &&
    this.hasSelection(r.entremeses)
  );
}

async descargarPDF() {
  if (this.pdfGenerating) return;

  this.calcularTotales();

  if (!this.clienteCompleto) {
    await Swal.fire({
      title: 'Datos incompletos',
      text: 'Completa el paso 1: nombre, apellido, correo y teléfono.',
      icon: 'warning',
      confirmButtonColor: '#f47820',
    });
    return;
  }

  if (this.invitadosError) {
    await Swal.fire({
      title: 'Invitados no válidos',
      text: this.invitadosError,
      icon: 'warning',
      confirmButtonColor: '#f47820',
    });
    return;
  }
  if (!this.eventoCompleto) {
    await Swal.fire({
      title: 'Datos del evento incompletos',
      text: 'Selecciona tipo de evento, invitados (mínimo requerido) y fecha tentativa.',
      icon: 'warning',
      confirmButtonColor: '#f47820',
    });
    return;
  }

  if (!this.resumen.local || !this.hasSelection(this.resumen.coctel) || !this.hasSelection(this.resumen.entrada)
    || !this.hasSelection(this.resumen.fondo) || !this.hasSelection(this.resumen.entremeses)) {
    await Swal.fire({
      title: 'Menú incompleto',
      text: 'Selecciona local, coctel, entrada, fondo y al menos un entremés.',
      icon: 'warning',
      confirmButtonColor: '#f47820',
    });
    return;
  }

  this.pdfGenerating = true;

  const cotizacionOk = await this.generarCotizacionSiNoExiste();
  if (!cotizacionOk) {
    this.pdfGenerating = false;
    return;
  }

  try {
    this.save();

    const presupuesto = {
      ...this.presupuesto,
      categorias: this.presupuesto.categorias,
      evento: this.presupuesto.evento,
      cliente: this.presupuesto.cliente,
      local: this.presupuesto.local,
      adicionales: this.presupuesto.adicionales,
      totales: this.presupuesto.totales,
    };
    const pdfBytes = await generarPDF(presupuesto);

    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `Proforma Ayllu - ${presupuesto.cliente.nombre} ${presupuesto.cliente.apellido}.pdf`.trim();
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    await Swal.fire({
      title: '¡Proforma generada!',
      text: 'Tu PDF se descargó correctamente. Un asesor de Ayllu se pondrá en contacto contigo.',
      icon: 'success',
      confirmButtonText: 'Entendido',
      confirmButtonColor: '#f47820',
    });

    // ============================
    // 5. BORRAR LOCALSTORAGE
    // ============================
    localStorage.removeItem("presupuesto");
    location.reload();
    // ============================
    // 6. REINICIAR TODO EL FORMULARIO
    // ============================
    this.presupuesto = {
      cliente: {
        nombre: "",
        apellido: "",
        telefono1: "",
        telefono2: "",
        correo: "",
        tipoDocumento: "",
        documento: "",
        personal: []
      },

      eventoID: null,

      evento: {
        tipo: "",
        invitados: 0,
        fecha1: "",
        fecha2: ""
      },

      local: null,

      categorias: {
        coctel: null,
        entrada: null,
        fondo: null,
        entremeses: []
      },

      adicionales: [],
      costoPorInvitado: 0,
      totales: {}
    };

  } catch (error) {
    console.error('Error generando PDF landing:', error);
    const detail = error instanceof Error ? error.message : 'Error desconocido';

    Swal.fire({
      title: 'Error al generar PDF',
      text: `No se pudo crear el archivo PDF. ${detail}`,
      icon: 'error',
      confirmButtonColor: '#f47820',
    });

  } finally {
    this.pdfGenerating = false;
  }
}




  // =========================================================
  // 💾 GUARDAR EN LOCALSTORAGE
  // =========================================================
  save() {
    localStorage.setItem("presupuesto", JSON.stringify(this.presupuesto));
  }

}
