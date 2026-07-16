export interface MenuSection {
  title: string;
  items: string[];
}

export function splitNombreCompleto(nombreCompleto: string): { nombres: string; apellidos: string } {
  if (!nombreCompleto?.trim()) return { nombres: '', apellidos: '' };
  const parts = nombreCompleto.trim().split(/\s+/);
  if (parts.length <= 1) return { nombres: parts[0], apellidos: '' };
  if (parts.length === 2) return { nombres: parts[0], apellidos: parts[1] };
  if (parts.length === 3) return { nombres: `${parts[0]} ${parts[1]}`, apellidos: parts[2] };
  const mitad = Math.floor(parts.length / 2);
  return {
    nombres: parts.slice(0, mitad).join(' '),
    apellidos: parts.slice(mitad).join(' '),
  };
}

export function formatIsoDate(value?: string | Date | null): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

function toProductItem(cp: any) {
  const p = cp?.producto ?? cp?.Producto;
  if (!p) return null;
  return {
    productoID: p.productoID ?? p.ProductoID,
    nombre: p.nombre ?? p.Nombre,
    precio: Number(p.precio ?? p.Precio ?? 0),
    categoria: p.categoria ?? p.Categoria ?? '',
  };
}

function categorizeKey(categoria: string): string {
  const c = (categoria || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (c.includes('coctel')) return 'coctel';
  if (c.includes('entrada')) return 'entrada';
  if (c.includes('fondo')) return 'fondo';
  if (c.includes('entremes')) return 'entremeses';
  if (c.includes('mesa') || c.includes('silla')) return 'mesasSillas';
  if (c.includes('menaj')) return 'menajeria';
  if (c.includes('fuente')) return 'fuentes';
  return 'otros';
}

export function mapCotizacionToPresupuesto(detalle: any): any {
  const categorias: any = {
    coctel: null,
    entrada: null,
    fondo: null,
    entremeses: [],
    mesasSillas: [],
    menajeria: [],
    fuentes: [],
  };

  const productos = detalle?.cotizacionProducto ?? detalle?.CotizacionProducto ?? [];
  for (const cp of productos) {
    const item = toProductItem(cp);
    if (!item) continue;
    const key = categorizeKey(item.categoria);
    if (key === 'coctel' || key === 'entrada' || key === 'fondo') {
      categorias[key] = item;
    } else if (key === 'entremeses' || key === 'mesasSillas' || key === 'menajeria' || key === 'fuentes') {
      categorias[key].push(item);
    }
  }

  const serviciosRaw = detalle?.cotizacionServicio ?? detalle?.CotizacionServicio ?? [];
  const adicionales = serviciosRaw.map((s: any) => {
    const svc = s?.servicioAdicional ?? s?.ServicioAdicional ?? {};
    return {
      servicioID: s?.servicioID ?? s?.ServicioID,
      nombre: svc?.nombre ?? svc?.Nombre ?? 'Servicio adicional',
      precio: Number(svc?.precio ?? svc?.Precio ?? 0),
    };
  });

  const totalAdicionales = adicionales.reduce((sum: number, a: any) => sum + Number(a.precio || 0), 0);
  const nombres = splitNombreCompleto(detalle?.clienteNombre ?? detalle?.ClienteNombre ?? '');

  return {
    cotizacionID: detalle?.cotizacionID ?? detalle?.CotizacionID,
    cliente: {
      nombre: nombres.nombres,
      apellido: nombres.apellidos,
      telefono1: detalle?.clienteTelefono ?? detalle?.ClienteTelefono ?? '',
      correo: detalle?.clienteEmail ?? detalle?.ClienteEmail ?? '',
      documento: detalle?.clienteDocumento ?? detalle?.ClienteDocumento ?? '',
    },
    eventoID: detalle?.eventoID ?? detalle?.EventoID,
    evento: {
      tipo: detalle?.eventoNombre ?? detalle?.EventoNombre ?? 'Evento',
      invitados: Number(detalle?.numeroInvitados ?? detalle?.NumeroInvitados ?? 0),
      fecha1: formatIsoDate(detalle?.fechaTentativa ?? detalle?.FechaTentativa),
      fecha2: formatIsoDate(detalle?.fechaTentativaOpcional ?? detalle?.FechaTentativaOpcional),
    },
    local: {
      localID: detalle?.localID ?? detalle?.LocalID,
      nombre: detalle?.localNombre ?? detalle?.LocalNombre ?? '',
      direccion: detalle?.localDireccion ?? detalle?.LocalDireccion ?? '',
      capacidad: detalle?.localCapacidad ?? detalle?.LocalCapacidad ?? 0,
      precioAlquiler: Number(detalle?.localPrecioAlquiler ?? detalle?.LocalPrecioAlquiler ?? 0),
      horasEvento: detalle?.localHorasEvento ?? detalle?.LocalHorasEvento ?? 0,
    },
    categorias,
    adicionales,
    observacion: detalle?.observacion ?? detalle?.Observacion ?? '',
    totales: {
      costoPorInvitado: Number(detalle?.tarifaMenuPorInvitado ?? detalle?.TarifaMenuPorInvitado ?? 0),
      totalEvento: Number(detalle?.subtotalMenu ?? detalle?.SubtotalMenu ?? 0),
      local: Number(detalle?.localPrecioAlquiler ?? detalle?.LocalPrecioAlquiler ?? 0),
      garantia: Number(detalle?.garantia ?? detalle?.Garantia ?? 0),
      adicionales: totalAdicionales,
    },
  };
}

export function buildMenuSections(detalle: any): MenuSection[] {
  const grouped = new Map<string, string[]>();
  const productos = detalle?.cotizacionProducto ?? detalle?.CotizacionProducto ?? [];

  for (const cp of productos) {
    const item = toProductItem(cp);
    if (!item?.nombre) continue;
    const title = item.categoria?.trim() || 'Menú';
    const list = grouped.get(title) ?? [];
    list.push(item.nombre);
    grouped.set(title, list);
  }

  return Array.from(grouped.entries()).map(([title, items]) => ({ title, items }));
}

export function buildServiciosList(detalle: any): string[] {
  const servicios = detalle?.cotizacionServicio ?? detalle?.CotizacionServicio ?? [];
  return servicios
    .map((s: any) => {
      const svc = s?.servicioAdicional ?? s?.ServicioAdicional;
      const nombre = svc?.nombre ?? svc?.Nombre;
      const precio = Number(svc?.precio ?? svc?.Precio ?? 0);
      if (!nombre) return null;
      return precio > 0 ? `${nombre} (S/ ${precio.toFixed(2)})` : nombre;
    })
    .filter(Boolean) as string[];
}
