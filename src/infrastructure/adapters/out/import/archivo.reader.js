// infrastructure/adapters/out/import/archivo.reader.js
// Lee un archivo .csv o .xlsx y lo devuelve como matriz de filas (array de arrays).
const ExcelJS = require('exceljs');
const { AppError } = require('../../../../shared/app-error');
const { parseCsv } = require('../../../../domain/services/importacion');

const esXlsx = (buffer) => buffer.length > 4 && buffer[0] === 0x50 && buffer[1] === 0x4b; // 'PK' (zip)

// UTF-8; si trae caracteres rotos (Excel en español suele guardar en Windows-1252), se lee como latin1
const decodificarTexto = (buffer) => {
  const utf8 = buffer.toString('utf8');
  return utf8.includes('�') ? buffer.toString('latin1') : utf8;
};

const leerXlsx = async (buffer) => {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  const hoja = wb.worksheets[0];
  if (!hoja) return [];
  const filas = [];
  hoja.eachRow({ includeEmpty: true }, (row, n) => {
    // row.values empieza en el índice 1
    filas[n - 1] = Array.from({ length: row.cellCount }, (_, i) => {
      const v = row.getCell(i + 1).value;
      return v === undefined ? null : v;
    });
  });
  return Array.from(filas, (f) => f || []);
};

/** @returns {Promise<any[][]>} @throws AppError IMPORT_INVALID_FILE */
const leerArchivo = async (buffer, nombre = '') => {
  try {
    const ext = nombre.toLowerCase().split('.').pop();
    if (ext === 'xls') throw new Error('xls no soportado');
    if (esXlsx(buffer) || ext === 'xlsx') return await leerXlsx(buffer);
    return parseCsv(decodificarTexto(buffer));
  } catch (_) {
    throw new AppError('IMPORT_INVALID_FILE');
  }
};

module.exports = { leerArchivo };