// application/use-cases/metas-ahorro.usecase.js
// Metas de ahorro: un objetivo (ej. "Viaje") al que se le suman aportes y retiros.
// No afectan los gastos ni el balance del mes: es un ahorro aparte.
const { AppError } = require('../../shared/app-error');
const { esFechaValida } = require('../../domain/services/recurrencia');
const { conProgreso } = require('../../domain/services/metas');
const { hoyTexto } = require('./gastos-recurrentes.usecase');

const validarMonto = (m) => {
  const n = Number(m);
  if (m === '' || m === null || m === undefined || !Number.isFinite(n) || n <= 0) {
    throw new AppError('VALIDATION_INVALID_AMOUNT');
  }
  return Math.round(n * 100) / 100;
};

const validarNombre = (v) => {
  const nombre = (v ?? '').toString().trim();
  if (!nombre) throw new AppError('VALIDATION_MISSING_FIELDS', { fields: 'nombre' });
  return nombre.slice(0, 100);
};

const validarFechaLimite = (f) => {
  if (f === null || f === '') return null;
  if (!esFechaValida(f)) throw new AppError('VALIDATION_INVALID_DATE');
  return f;
};

class CrearMetaUseCase {
  constructor(repo, hoy = hoyTexto) { this.repo = repo; this.hoy = hoy; }
  async execute(userId, b = {}) {
    const faltan = ['nombre', 'monto_objetivo']
      .filter((k) => b[k] === undefined || b[k] === null || b[k] === '');
    if (faltan.length) throw new AppError('VALIDATION_MISSING_FIELDS', { fields: faltan.join(', ') });
    const meta = await this.repo.create(userId, {
      nombre: validarNombre(b.nombre),
      icono: (b.icono || '🎯').toString().slice(0, 8),
      monto_objetivo: validarMonto(b.monto_objetivo),
      fecha_limite: validarFechaLimite(b.fecha_limite ?? null),
    });
    return conProgreso(meta, this.hoy());
  }
}

class ListarMetasUseCase {
  constructor(repo, hoy = hoyTexto) { this.repo = repo; this.hoy = hoy; }
  async execute(userId) {
    const hoy = this.hoy();
    return (await this.repo.findByUser(userId)).map((m) => conProgreso(m, hoy));
  }
}

class ActualizarMetaUseCase {
  constructor(repo, hoy = hoyTexto) { this.repo = repo; this.hoy = hoy; }
  async execute(id, userId, b = {}) {
    if (!(await this.repo.findById(id, userId))) throw new AppError('NOT_FOUND_GOAL');
    const campos = {};
    if (b.nombre !== undefined)         campos.nombre = validarNombre(b.nombre);
    if (b.icono !== undefined && b.icono !== null && b.icono !== '') campos.icono = b.icono.toString().slice(0, 8);
    if (b.monto_objetivo !== undefined) campos.monto_objetivo = validarMonto(b.monto_objetivo);
    if (b.fecha_limite !== undefined)   campos.fecha_limite = validarFechaLimite(b.fecha_limite);
    const meta = await this.repo.update(id, userId, campos);
    if (!meta) throw new AppError('NOT_FOUND_GOAL');
    return conProgreso(meta, this.hoy());
  }
}

class EliminarMetaUseCase {
  constructor(repo) { this.repo = repo; }
  async execute(id, userId) {
    if (!(await this.repo.delete(id, userId))) throw new AppError('NOT_FOUND_GOAL');
  }
}

// body: { monto (positivo), tipo: 'aporte' | 'retiro', fecha?, nota? }
class RegistrarAporteUseCase {
  constructor(repo, hoy = hoyTexto) { this.repo = repo; this.hoy = hoy; }
  async execute(metaId, userId, b = {}) {
    if (b.monto === undefined || b.monto === null || b.monto === '') {
      throw new AppError('VALIDATION_MISSING_FIELDS', { fields: 'monto' });
    }
    const monto = validarMonto(b.monto);
    const tipo = b.tipo || 'aporte';
    if (!['aporte', 'retiro'].includes(tipo)) throw new AppError('VALIDATION_INVALID_TYPE');
    const hoy = this.hoy();
    const fecha = b.fecha || hoy;
    if (!esFechaValida(fecha) || fecha > hoy) throw new AppError('VALIDATION_INVALID_DATE');

    if (!(await this.repo.findById(metaId, userId))) throw new AppError('NOT_FOUND_GOAL');
    const creado = await this.repo.addAporte(metaId, userId, {
      monto: tipo === 'retiro' ? -monto : monto,
      fecha,
      nota: (b.nota || '').toString().slice(0, 255),
    });
    if (!creado) throw new AppError('GOAL_INSUFFICIENT_FUNDS');
    return conProgreso(await this.repo.findById(metaId, userId), hoy);
  }
}

class ListarAportesUseCase {
  constructor(repo) { this.repo = repo; }
  async execute(metaId, userId) {
    if (!(await this.repo.findById(metaId, userId))) throw new AppError('NOT_FOUND_GOAL');
    return this.repo.findAportes(metaId, userId);
  }
}

class EliminarAporteUseCase {
  constructor(repo, hoy = hoyTexto) { this.repo = repo; this.hoy = hoy; }
  async execute(metaId, aporteId, userId) {
    if (!(await this.repo.findById(metaId, userId))) throw new AppError('NOT_FOUND_GOAL');
    if (!(await this.repo.findAporte(aporteId, metaId, userId))) throw new AppError('NOT_FOUND_CONTRIBUTION');
    if (!(await this.repo.deleteAporte(aporteId, metaId, userId))) throw new AppError('GOAL_INSUFFICIENT_FUNDS');
    return conProgreso(await this.repo.findById(metaId, userId), this.hoy());
  }
}

module.exports = {
  CrearMetaUseCase, ListarMetasUseCase, ActualizarMetaUseCase, EliminarMetaUseCase,
  RegistrarAporteUseCase, ListarAportesUseCase, EliminarAporteUseCase,
};