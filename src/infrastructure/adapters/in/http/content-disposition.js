// infrastructure/adapters/in/http/content-disposition.js
// Cabecera Content-Disposition para descargas, con nombre en ASCII (compatibilidad)
// y filename* (RFC 5987/6266) en UTF-8 para nombres con acentos u otros alfabetos.

const ascii = (nombre) =>
  nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '')   // quita acentos
        .replace(/[^\x20-\x7e]/g, '_')                       // lo no ASCII → _
        .replace(/["\\]/g, '_');

const rfc5987 = (nombre) =>
  encodeURIComponent(nombre).replace(/['()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());

function contentDisposition(nombre) {
  return `attachment; filename="${ascii(nombre)}"; filename*=UTF-8''${rfc5987(nombre)}`;
}

module.exports = { contentDisposition };