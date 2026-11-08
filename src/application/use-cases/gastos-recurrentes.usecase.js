// application/use-cases/gastos-recurrentes.usecase.js
// Gastos (o ingresos) que se repiten: arriendo, suscripciones, salario...
const { AppError } = require('../../shared/app-error');
const { FRECUENCIAS, esFechaValida, pendientes } = require('../../domain/services/recurrencia');

// Fecha de hoy en la zona de la app (por defecto Colombia), como 'YYYY-MM-DD'
const hoyTexto = (ahora = new Date()) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: process.env.APP_TZ || 'America/Bogota',
    year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(ahora);

const validarMonto = (m) => {
  const n = Number(m);
  if (m === '' || m === null || m === undefined || !Number.isFinite(n) || n <= 0) {
    throw new AppError('VALIDATION_INVALID_AMOUNT');
  }
  return n;
};

class CrearGastoRecurrenteUseCase {
  constructor(repo, procesar) { this.repo = repo; this.procesar = procesar; }

  async execute(userId, b = {}) {
    const faltan = ['categoria_id', 'monto', 'frecuencia', 'fecha_inicio']
      .filter((k) => b[k] === undefined || b[k] === null || b[k] === '');
    if (faltan.length) throw new AppError('VALIDATION_MISSING_FIELDS', { fields: faltan.join(', ') });

    const monto = validarMonto(b.monto);
    if (!FRECUENCIAS.includes(b.frecuencia)) throw new AppError('VALIDATION_INVALID_FREQUENCY');
    if (!esFechaValida(b.fecha_inicio)) throw new AppError('VALIDATION_INVALID_DATE');
    if (b.fecha_fin && !esFechaValida(b.fecha_fin)) throw new AppError('VALIDATION_INVALID_DATE');
    if (b.fecha_fin && b.fecha_fin < b.fecha_inicio) throw new AppError('VALIDATION_INVALID_DATE');
    const tipo = b.tipo || 'gasto';
    if (!['gasto', 'ingreso'].includes(tipo)) throw new AppError('VALIDATION_INVALID_TYPE');

    const regla = await this.repo.create(userId, {
      categoria_id: b.categoria_id, monto,
      descripcion: (b.descripcion || '').toString().slice(0, 255),
      tipo, frecuencia: b.frecuencia,
      fecha_inicio: b.fecha_inicio, fecha_fin: b.fecha_fin || null,
    });
    // Si empieza hoy o en el pasado, se registran de una vez los movimientos que ya tocaban
    const generados = await this.procesar.execute(userId);
    return { regla: (await this.repo.findById(regla.id, userId)) || regla, generados };
  }
}

class ListarGastosRecurrentesUseCase {
  constructor(repo) { this.repo = repo; }
  async execute(userId) { return this.repo.findByUser(userId); }
}

class ActualizarGastoRecurrenteUseCase {
  constructor(repo) { this.repo = repo; }

  async execute(id, userId, b = {}) {
    const actual = await this.repo.findById(id, userId);
    if (!actual) throw new AppError('NOT_FOUND_RECURRING');

    const c = {};
    if (b.categoria_id !== undefined) c.categoria_id = b.categoria_id;
    if (b.monto !== undefined) c.monto = validarMonto(b.monto);
    if (b.descripcion !== undefined) c.descripcion = String(b.descripcion).slice(0, 255);
    if (b.tipo !== undefined) {
      if (!['gasto', 'ingreso'].includes(b.tipo)) throw new AppError('VALIDATION_INVALID_TYPE');
      c.tipo = b.tipo;
    }
    if (b.frecuencia !== undefined) {
      if (!FRECUENCIAS.includes(b.frecuencia)) throw new AppError('VALIDATION_INVALID_FREQUENCY');
      c.frecuencia = b.frecuencia;
    }
    if (b.fecha_fin !== undefined) {
      if (b.fecha_fin !== null && !esFechaValida(b.fecha_fin)) throw new AppError('VALIDATION_INVALID_DATE');
      c.fecha_fin = b.fecha_fin;
    }
    if (b.activo !== undefined) c.activo = !!b.activo;
    if (Object.keys(c).length === 0) throw new AppError('VALIDATION_NOTHING_TO_UPDATE');

    // Al reactivar una regla pausada, no se "ponen al día" los meses que estuvo pausada:
    // la próxima fecha pasa a ser la primera ocurrencia desde hoy.
    if (c.activo === true && !actual.activo) {
      const { siguiente } = require('../../domain/services/recurrencia');
      const hoy = hoyTexto();
      c.proxima_fecha = actual.proxima_fecha >= hoy
        ? actual.proxima_fecha
        : siguiente(actual.fecha_inicio, c.frecuencia || actual.frecuencia, ayer(hoy));
    }
    return this.repo.update(id, userId, c);
  }
}

// Día anterior (para "primera ocurrencia desde hoy, incluido hoy")
const ayer = (texto) => {
  const [y, m, d] = texto.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d - 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
};

class EliminarGastoRecurrenteUseCase {
  constructor(repo) { this.repo = repo; }
  async execute(id, userId) {
    const ok = await this.repo.delete(id, userId);
    if (!ok) throw new AppError('NOT_FOUND_RECURRING');
  }
}

/** Crea los movimientos vencidos de todas las reglas activas del usuario. Devuelve cuántos creó. */
class ProcesarGastosRecurrentesUseCase {
  constructor(repo, ahora = () => new Date()) { this.repo = repo; this.ahora = ahora; }

  async execute(userId) {
    const hoy = hoyTexto(this.ahora());
    const reglas = await this.repo.findVencidas(userId, hoy);
    let total = 0;
    for (const r of reglas) {
      const { fechas, proxima } = pendientes({
        inicio: r.fecha_inicio, frecuencia: r.frecuencia, proxima: r.proxima_fecha, hoy, fin: r.fecha_fin,
      });
      if (fechas.length === 0) continue;
      const activa = !(r.fecha_fin && proxima > r.fecha_fin); // terminó su vigencia
      total += await this.repo.registrarGeneracion(r, fechas, proxima, activa);
    }
    return total;
  }
}

module.exports = {
  CrearGastoRecurrenteUseCase, ListarGastosRecurrentesUseCase, ActualizarGastoRecurrenteUseCase,
  EliminarGastoRecurrenteUseCase, ProcesarGastosRecurrentesUseCase, hoyTexto,
};