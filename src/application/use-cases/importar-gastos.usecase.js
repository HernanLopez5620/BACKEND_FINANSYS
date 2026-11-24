// application/use-cases/importar-gastos.usecase.js
// Importar movimientos desde un CSV o Excel en dos pasos:
//   1) previsualizar: lee el archivo y marca qué filas son válidas, con error o duplicadas.
//   2) confirmar: guarda las filas que el usuario aprobó (todo o nada).
const { AppError } = require('../../shared/app-error');
const { esFechaValida } = require('../../domain/services/recurrencia');
const { MAX_FILAS, construirFilas, claveDuplicado } = require('../../domain/services/importacion');
const { hoyTexto } = require('./gastos-recurrentes.usecase');

const MAX_BYTES = 4 * 1024 * 1024;

class PrevisualizarImportacionUseCase {
  constructor(repo, leerArchivo, hoy = hoyTexto) { this.repo = repo; this.leerArchivo = leerArchivo; this.hoy = hoy; }

  async execute(userId, { nombre_archivo, contenido_base64 } = {}) {
    if (!contenido_base64 || typeof contenido_base64 !== 'string') {
      throw new AppError('VALIDATION_MISSING_FIELDS', { fields: 'contenido_base64' });
    }
    const buffer = Buffer.from(contenido_base64, 'base64');
    if (!buffer.length || buffer.length > MAX_BYTES) throw new AppError('IMPORT_INVALID_FILE');

    const matriz = await this.leerArchivo(buffer, (nombre_archivo || '').toString());
    const categorias = await this.repo.categoriasDisponibles(userId);
    const { filas, faltan } = construirFilas(matriz, categorias, this.hoy());

    if (faltan.length) throw new AppError('IMPORT_MISSING_COLUMNS', { columns: faltan.join(', ') });
    if (!filas.length) throw new AppError('IMPORT_NO_ROWS');
    if (filas.length > MAX_FILAS) throw new AppError('IMPORT_TOO_MANY_ROWS', { max: MAX_FILAS });

    // Duplicados: mismo día, monto, tipo, categoría y descripción que algo ya guardado
    const fechas = filas.filter((f) => f.fecha).map((f) => f.fecha).sort();
    let existentes = new Set();
    if (fechas.length) {
      const rows = await this.repo.existentes(userId, fechas[0], fechas[fechas.length - 1]);
      existentes = new Set(rows.map((r) => claveDuplicado({ ...r, monto: Number(r.monto) })));
    }
    const vistas = new Set();
    filas.forEach((f) => {
      f.duplicada = false;
      if (f.errores.length) return;
      const k = claveDuplicado(f);
      f.duplicada = existentes.has(k) || vistas.has(k); // también repetidas dentro del mismo archivo
      vistas.add(k);
    });

    const sinCoincidencia = [...new Set(
      filas.filter((f) => f.errores.includes('UNKNOWN_CATEGORY') && f.categoria_nombre).map((f) => f.categoria_nombre)
    )];
    return {
      filas,
      resumen: {
        total: filas.length,
        validas: filas.filter((f) => !f.errores.length).length,
        con_error: filas.filter((f) => f.errores.length).length,
        duplicadas: filas.filter((f) => f.duplicada).length,
      },
      categorias_sin_coincidencia: sinCoincidencia,
    };
  }
}

class ConfirmarImportacionUseCase {
  constructor(repo, hoy = hoyTexto) { this.repo = repo; this.hoy = hoy; }

  async execute(userId, { filas } = {}) {
    if (!Array.isArray(filas)) throw new AppError('VALIDATION_MISSING_FIELDS', { fields: 'filas' });
    if (!filas.length) throw new AppError('IMPORT_NO_ROWS');
    if (filas.length > MAX_FILAS) throw new AppError('IMPORT_TOO_MANY_ROWS', { max: MAX_FILAS });

    const hoy = this.hoy();
    const permitidas = new Set((await this.repo.categoriasDisponibles(userId)).map((c) => String(c.id)));

    // Se vuelve a validar todo: el servidor no confía en lo que mande el cliente
    const limpias = filas.map((f) => {
      const monto = Number(f.monto);
      if (!Number.isFinite(monto) || monto <= 0) throw new AppError('VALIDATION_INVALID_AMOUNT');
      if (!esFechaValida(f.fecha) || f.fecha > hoy) throw new AppError('VALIDATION_INVALID_DATE');
      if (!['gasto', 'ingreso'].includes(f.tipo)) throw new AppError('VALIDATION_INVALID_TYPE');
      if (!permitidas.has(String(f.categoria_id))) throw new AppError('IMPORT_INVALID_CATEGORY');
      return {
        fecha: f.fecha,
        monto: Math.round(monto * 100) / 100,
        tipo: f.tipo,
        categoria_id: f.categoria_id,
        descripcion: (f.descripcion || '').toString().slice(0, 255),
      };
    });
    return { importados: await this.repo.insertarVarios(userId, limpias) };
  }
}

module.exports = { PrevisualizarImportacionUseCase, ConfirmarImportacionUseCase, MAX_BYTES };