// infrastructure/adapters/out/export/estadisticas-textos.js
// Textos (es / en / pt) y formatos del reporte de estadísticas del administrador.

const IDIOMAS = ['es', 'en', 'pt'];
const IDIOMA_POR_DEFECTO = 'es';

const T = {
  es: {
    locale: 'es-CO',
    titulo: 'FinanSys · Estadísticas del sistema',
    ultimosDias: (n) => `Últimos ${n} días`,
    generado: 'Generado',
    // Resumen
    resumen: 'Resumen',
    indicador: 'Indicador',
    valor: 'Valor',
    kpiUsuariosNuevos: 'Usuarios nuevos',
    kpiPeticiones: 'Peticiones al servidor',
    kpiErrores: 'Peticiones con error',
    kpiPorcErrores: '% de peticiones con error',
    kpiMovimientos: 'Movimientos registrados',
    kpiGastos: 'Gastos (cantidad)',
    kpiIngresos: 'Ingresos (cantidad)',
    kpiMontoGastos: 'Monto total de gastos',
    kpiMontoIngresos: 'Monto total de ingresos',
    kpiSesiones: 'Sesiones detectadas',
    kpiSesionPromedio: 'Duración promedio de sesión (min)',
    notaSesion: (min) =>
      `La duración de sesión es una estimación: se calcula con la actividad registrada y se corta tras ${min} min sin actividad.`,
    // Gráficas
    graficas: 'Gráficas',
    gUsuarios: 'Usuarios nuevos por semana',
    gActividad: 'Actividad por día (peticiones)',
    gErrores: 'Errores por día',
    gCategorias: 'Categorías más usadas (movimientos)',
    gSesiones: 'Tiempo de sesión por usuario (min)',
    promedio: 'Promedio',
    sinDatos: 'Sin datos en este período',
    // Tablas
    hUsuarios: 'Usuarios por semana',
    hActividad: 'Actividad por día',
    hCategorias: 'Categorías',
    hSesiones: 'Sesiones por usuario',
    semana: 'Semana (inicio)',
    nuevos: 'Usuarios nuevos',
    dia: 'Día',
    peticiones: 'Peticiones',
    errores: 'Errores',
    activos: 'Usuarios activos',
    categoria: 'Categoría',
    movimientos: 'Movimientos',
    monto: 'Monto',
    usuario: 'Usuario',
    sesiones: 'Sesiones',
    minTotal: 'Minutos totales',
    minPromedio: 'Promedio por sesión (min)',
    total: 'Total',
    pagina: (a, b) => `Página ${a} de ${b}`,
    moneda: '$',
  },
  en: {
    locale: 'en-US',
    titulo: 'FinanSys · System statistics',
    ultimosDias: (n) => `Last ${n} days`,
    generado: 'Generated',
    resumen: 'Summary',
    indicador: 'Indicator',
    valor: 'Value',
    kpiUsuariosNuevos: 'New users',
    kpiPeticiones: 'Server requests',
    kpiErrores: 'Requests with errors',
    kpiPorcErrores: '% of requests with errors',
    kpiMovimientos: 'Recorded transactions',
    kpiGastos: 'Expenses (count)',
    kpiIngresos: 'Income (count)',
    kpiMontoGastos: 'Total expense amount',
    kpiMontoIngresos: 'Total income amount',
    kpiSesiones: 'Sessions detected',
    kpiSesionPromedio: 'Average session length (min)',
    notaSesion: (min) =>
      `Session length is an estimate: it is calculated from recorded activity and cut after ${min} min of inactivity.`,
    graficas: 'Charts',
    gUsuarios: 'New users per week',
    gActividad: 'Activity per day (requests)',
    gErrores: 'Errors per day',
    gCategorias: 'Most used categories (transactions)',
    gSesiones: 'Session time per user (min)',
    promedio: 'Average',
    sinDatos: 'No data in this period',
    hUsuarios: 'Users per week',
    hActividad: 'Activity per day',
    hCategorias: 'Categories',
    hSesiones: 'Sessions per user',
    semana: 'Week (start)',
    nuevos: 'New users',
    dia: 'Day',
    peticiones: 'Requests',
    errores: 'Errors',
    activos: 'Active users',
    categoria: 'Category',
    movimientos: 'Transactions',
    monto: 'Amount',
    usuario: 'User',
    sesiones: 'Sessions',
    minTotal: 'Total minutes',
    minPromedio: 'Average per session (min)',
    total: 'Total',
    pagina: (a, b) => `Page ${a} of ${b}`,
    moneda: '$',
  },
  pt: {
    locale: 'pt-BR',
    titulo: 'FinanSys · Estatísticas do sistema',
    ultimosDias: (n) => `Últimos ${n} dias`,
    generado: 'Gerado',
    resumen: 'Resumo',
    indicador: 'Indicador',
    valor: 'Valor',
    kpiUsuariosNuevos: 'Novos usuários',
    kpiPeticiones: 'Requisições ao servidor',
    kpiErrores: 'Requisições com erro',
    kpiPorcErrores: '% de requisições com erro',
    kpiMovimientos: 'Movimentos registrados',
    kpiGastos: 'Despesas (quantidade)',
    kpiIngresos: 'Receitas (quantidade)',
    kpiMontoGastos: 'Valor total de despesas',
    kpiMontoIngresos: 'Valor total de receitas',
    kpiSesiones: 'Sessões detectadas',
    kpiSesionPromedio: 'Duração média da sessão (min)',
    notaSesion: (min) =>
      `A duração da sessão é uma estimativa: é calculada com a atividade registrada e cortada após ${min} min sem atividade.`,
    graficas: 'Gráficos',
    gUsuarios: 'Novos usuários por semana',
    gActividad: 'Atividade por dia (requisições)',
    gErrores: 'Erros por dia',
    gCategorias: 'Categorias mais usadas (movimentos)',
    gSesiones: 'Tempo de sessão por usuário (min)',
    promedio: 'Média',
    sinDatos: 'Sem dados neste período',
    hUsuarios: 'Usuários por semana',
    hActividad: 'Atividade por dia',
    hCategorias: 'Categorias',
    hSesiones: 'Sessões por usuário',
    semana: 'Semana (início)',
    nuevos: 'Novos usuários',
    dia: 'Dia',
    peticiones: 'Requisições',
    errores: 'Erros',
    activos: 'Usuários ativos',
    categoria: 'Categoria',
    movimientos: 'Movimentos',
    monto: 'Valor',
    usuario: 'Usuário',
    sesiones: 'Sessões',
    minTotal: 'Minutos totais',
    minPromedio: 'Média por sessão (min)',
    total: 'Total',
    pagina: (a, b) => `Página ${a} de ${b}`,
    moneda: 'R$',
  },
};

function normalizarIdioma(valor) {
  const v = String(valor || '').toLowerCase().slice(0, 2);
  return IDIOMAS.includes(v) ? v : IDIOMA_POR_DEFECTO;
}

const textos = (idioma) => T[normalizarIdioma(idioma)];

// "2026-12-04" -> "04/12"  (día/mes, sin año: las gráficas son de pocos meses)
function diaMes(iso) {
  const [, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}`;
}
// "2026-12-04" -> "04/12/2026"
function fechaCompleta(iso) {
  const [y, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

const numero = (n, t, dec = 0) =>
  Number(n || 0).toLocaleString(t.locale, { minimumFractionDigits: dec, maximumFractionDigits: dec });

const dinero = (n, t) => `${t.moneda} ${numero(n, t)}`;

module.exports = { IDIOMAS, normalizarIdioma, textos, diaMes, fechaCompleta, numero, dinero };