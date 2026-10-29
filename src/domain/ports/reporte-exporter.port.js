// domain/ports/reporte-exporter.port.js
// Puerto — convierte un reporte financiero ya armado en un archivo descargable.
// Cada adaptador (PDF, Excel, ...) devuelve un Buffer con el archivo.

class ReporteExporterPort {
  // reporte: { usuario, periodo, generadoEn, resumen, categorias, comparacion, movimientos }
  async generar(reporte) { throw new Error('No implementado'); }
}

module.exports = ReporteExporterPort;