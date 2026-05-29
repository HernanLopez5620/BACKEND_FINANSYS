// domain/entities/gasto.entity.js
class Gasto {
  constructor({ id, user_id, categoria_id, monto, descripcion, fecha, tipo, created_at }) {
    this.id           = id;
    this.user_id      = user_id;
    this.categoria_id = categoria_id;
    this.monto        = parseFloat(monto);
    this.descripcion  = descripcion;
    this.fecha        = fecha;
    this.tipo         = tipo;
    this.created_at   = created_at;
  }
}

module.exports = Gasto;
