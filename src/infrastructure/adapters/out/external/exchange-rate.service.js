// infrastructure/adapters/out/external/exchange-rate.service.js
// Adaptador de salida — consume la API externa de tasas de cambio

const axios = require('axios');

const API_KEY  = process.env.EXCHANGE_RATE_API_KEY;
const BASE_URL = `https://v6.exchangerate-api.com/v6/${API_KEY}`;

class ExchangeRateService {

  // Obtener tasa de cambio de USD a COP (y otras monedas)
  async getUsdToCop() {
    const response = await axios.get(`${BASE_URL}/latest/USD`);
    const rates    = response.data.conversion_rates;
    return {
      base:         'USD',
      cop:          rates.COP,
      eur:          rates.EUR,
      gbp:          rates.GBP,
      ultima_actualizacion: response.data.time_last_update_utc,
    };
  }

  // Convertir un monto de una moneda a otra
  async convertir(monto, de, a) {
    const response = await axios.get(`${BASE_URL}/pair/${de}/${a}/${monto}`);
    return {
      monto_original:   monto,
      moneda_origen:    de,
      moneda_destino:   a,
      monto_convertido: response.data.conversion_result,
      tasa:             response.data.conversion_rate,
    };
  }
}

module.exports = new ExchangeRateService();
