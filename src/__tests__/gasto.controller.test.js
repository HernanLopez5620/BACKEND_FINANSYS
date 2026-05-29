// src/__tests__/gasto.controller.test.js
const GastoController = require('../infrastructure/adapters/in/http/gasto.controller');

const mockCrearGastoUseCase         = { execute: jest.fn() };
const mockListarGastosUseCase       = { execute: jest.fn() };
const mockEliminarGastoUseCase      = { execute: jest.fn() };
const mockActualizarGastoUseCase    = { execute: jest.fn() };
const mockResumenMesUseCase         = { execute: jest.fn() };
const mockPorCategoriaUseCase       = { execute: jest.fn() };
const mockComparacionMensualUseCase = { execute: jest.fn() };

const controller = new GastoController({
  crearGastoUseCase:         mockCrearGastoUseCase,
  listarGastosUseCase:       mockListarGastosUseCase,
  eliminarGastoUseCase:      mockEliminarGastoUseCase,
  actualizarGastoUseCase:    mockActualizarGastoUseCase,
  resumenMesUseCase:         mockResumenMesUseCase,
  porCategoriaUseCase:       mockPorCategoriaUseCase,
  comparacionMensualUseCase: mockComparacionMensualUseCase,
});

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json   = jest.fn().mockReturnValue(res);
  return res;
};

beforeEach(() => jest.clearAllMocks());

describe('GastoController - listar', () => {
  test('debe responder con lista de gastos', async () => {
    mockListarGastosUseCase.execute.mockResolvedValue([{ id: 1 }, { id: 2 }]);
    const req = { uid: 1, query: {} };
    const res = mockRes();

    await controller.listar(req, res);

    expect(res.json).toHaveBeenCalledWith({ ok: true, data: [{ id: 1 }, { id: 2 }] });
  });

  test('debe responder 500 si ocurre un error', async () => {
    const error = new Error('DB error'); error.statusCode = 500;
    mockListarGastosUseCase.execute.mockRejectedValue(error);
    const req = { uid: 1, query: {} };
    const res = mockRes();

    await controller.listar(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe('GastoController - crear', () => {
  test('debe responder 201 con el gasto creado', async () => {
    mockCrearGastoUseCase.execute.mockResolvedValue({ id: 1, monto: 50000 });
    const req = { uid: 1, body: { categoria_id: 2, monto: 50000, fecha: '2026-05-01' } };
    const res = mockRes();

    await controller.crear(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ ok: true, data: { id: 1, monto: 50000 } });
  });

  test('debe responder 400 si faltan campos', async () => {
    const error = new Error('campos requeridos'); error.statusCode = 400;
    mockCrearGastoUseCase.execute.mockRejectedValue(error);
    const req = { uid: 1, body: {} };
    const res = mockRes();

    await controller.crear(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });
});

describe('GastoController - actualizar', () => {
  test('debe responder con el gasto actualizado', async () => {
    mockActualizarGastoUseCase.execute.mockResolvedValue({ id: 1, monto: 99000 });
    const req = { uid: 1, params: { id: 1 }, body: { monto: 99000 } };
    const res = mockRes();

    await controller.actualizar(req, res);

    expect(res.json).toHaveBeenCalledWith({ ok: true, data: { id: 1, monto: 99000 } });
  });

  test('debe responder 404 si el gasto no existe', async () => {
    const error = new Error('No encontrado'); error.statusCode = 404;
    mockActualizarGastoUseCase.execute.mockRejectedValue(error);
    const req = { uid: 1, params: { id: 99 }, body: {} };
    const res = mockRes();

    await controller.actualizar(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });
});

describe('GastoController - eliminar', () => {
  test('debe responder con mensaje de éxito', async () => {
    mockEliminarGastoUseCase.execute.mockResolvedValue(true);
    const req = { uid: 1, params: { id: 1 } };
    const res = mockRes();

    await controller.eliminar(req, res);

    expect(res.json).toHaveBeenCalledWith({ ok: true, msg: 'Gasto eliminado' });
  });

  test('debe responder 404 si el gasto no existe', async () => {
    const error = new Error('No encontrado'); error.statusCode = 404;
    mockEliminarGastoUseCase.execute.mockRejectedValue(error);
    const req = { uid: 1, params: { id: 99 } };
    const res = mockRes();

    await controller.eliminar(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });
});

describe('GastoController - resumen', () => {
  test('debe responder con el resumen del mes', async () => {
    mockResumenMesUseCase.execute.mockResolvedValue({ ingresos: 5000000, gastos: 2000000, balance: 3000000 });
    const req = { uid: 1, query: { mes: 5, anio: 2026 } };
    const res = mockRes();

    await controller.resumen(req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true }));
  });

  test('debe responder 500 si ocurre un error', async () => {
    mockResumenMesUseCase.execute.mockRejectedValue(new Error('error'));
    const req = { uid: 1, query: {} };
    const res = mockRes();

    await controller.resumen(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe('GastoController - porCategoria', () => {
  test('debe responder con gastos por categoría', async () => {
    mockPorCategoriaUseCase.execute.mockResolvedValue([{ categoria: 'Comida', total: 300000 }]);
    const req = { uid: 1, query: { mes: 5, anio: 2026 } };
    const res = mockRes();

    await controller.porCategoria(req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true }));
  });

  test('debe responder 500 si ocurre un error', async () => {
    mockPorCategoriaUseCase.execute.mockRejectedValue(new Error('error'));
    const req = { uid: 1, query: {} };
    const res = mockRes();

    await controller.porCategoria(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe('GastoController - comparacion', () => {
  test('debe responder con comparación mensual', async () => {
    mockComparacionMensualUseCase.execute.mockResolvedValue([{ mes: '2026-05', total: 1500000 }]);
    const req = { uid: 1 };
    const res = mockRes();

    await controller.comparacion(req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true }));
  });

  test('debe responder 500 si ocurre un error', async () => {
    mockComparacionMensualUseCase.execute.mockRejectedValue(new Error('error'));
    const req = { uid: 1 };
    const res = mockRes();

    await controller.comparacion(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});
