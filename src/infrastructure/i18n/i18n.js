// infrastructure/i18n/i18n.js
// Traducciones del servidor (reportes y copia de seguridad) con i18next.
// Idiomas: es, en, pt.  Orden de respaldo: idioma pedido → en → es.
// Los recursos se cargan de archivos JSON versionados en el repo (sin red).

const i18next = require('i18next');

const IDIOMAS = ['es', 'en', 'pt'];
const POR_DEFECTO = 'es'; // si el cliente no manda idioma (clientes antiguos)

const recursos = {};
IDIOMAS.forEach((l) => {
  recursos[l] = {
    common:  require(`./locales/${l}/common.json`),
    reports: require(`./locales/${l}/reports.json`),
    email:   require(`./locales/${l}/email.json`),
  };
});

const instancia = i18next.createInstance();
instancia.init({
  resources: recursos,
  ns: ['common', 'reports', 'email'],
  defaultNS: 'common',
  fallbackLng: ['en', 'es'],
  supportedLngs: IDIOMAS,
  interpolation: { escapeValue: false },   // los textos van a PDF/Excel, no a HTML
  initImmediate: false,                    // carga síncrona (i18next ≤ 23)
  initAsync: false,                        // carga síncrona (i18next ≥ 24)
});

// 'es', 'es-CO', 'EN_us', 'pt-BR' → 'es' | 'en' | 'pt'.  Sin valor → español.  Idioma no soportado → inglés.
function normalizarLocale(valor) {
  if (valor === undefined || valor === null || valor === '') return POR_DEFECTO;
  const base = String(valor).toLowerCase().split(/[-_]/)[0];
  return IDIOMAS.includes(base) ? base : 'en';
}

// Devuelve una función t('clave') ligada al idioma y al espacio de nombres
function getT(locale, ns = 'reports') {
  return instancia.getFixedT(normalizarLocale(locale), ns);
}

module.exports = { getT, normalizarLocale, IDIOMAS };