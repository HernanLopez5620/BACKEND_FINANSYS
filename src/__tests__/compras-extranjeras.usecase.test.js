// src/__tests__/compras-extranjeras.usecase.test.js
const {
  GuardarCompraUseCase,
  ListarComprasUseCase,
  EliminarCompraUseCase,
} = require('../application/use-cases/compras-extranjeras.usecase');

const mockCompraRepository = {
  create:      jest.fn(),
  findByUser:  jest.fn(),
  delete:      jest.fn(),
};

const datosValidos = {
  nombre:        'Compra Amazon',
  monto_origen:  50,
  moneda_origen: 'USD',
  monto_cop:     200000,
  tasa:          4000,
};

describe('GuardarCompraUseCase', () => {
  let guardarCompra;

  beforeEach(() => {
    jest.clearAllMocks();
    guardarCompra = new GuardarCompraUseCase(mockCompraRepository);
  });

  test('debe lanzar error 400 si falta algún campo requerido', async () => {
    await expect(
      guardarCompra.execute(1, { nombre: 'Amazon' })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  test('debe lanzar error 400 si monto_origen está ausente', async () => {
    const { monto_origen, ...sinMonto } = datosValidos;
    await expect(
      guardarCompra.execute(1, sinMonto)
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  test('debe guardar la compra si todos los datos son válidos', async () => {
    const compraCreada = { id: 1, ...datosValidos };
    mockCompraRepository.create.mockResolvedValue(compraCreada);

    const result = await guardarCompra.execute(1, datosValidos);

    expect(result).toEqual(compraCreada);
    expect(mockCompraRepository.create).toHaveBeenCalledWith(1, datosValidos);
  });
});

describe('ListarComprasUseCase', () => {
  let listarCompras;

  beforeEach(() => {
    jest.clearAllMocks();
    listarCompras = new ListarComprasUseCase(mockCompraRepository);
  });

  test('debe retornar las compras del usuario', async () => {
    const compras = [{ id: 1 }, { id: 2 }];
    mockCompraRepository.findByUser.mockResolvedValue(compras);

    const result = await listarCompras.execute(1);

    expect(result).toHaveLength(2);
    expect(mockCompraRepository.findByUser).toHaveBeenCalledWith(1);
  });

  test('debe retornar lista vacía si no hay compras', async () => {
    mockCompraRepository.findByUser.mockResolvedValue([]);

    const result = await listarCompras.execute(1);

    expect(result).toEqual([]);
  });
});

describe('EliminarCompraUseCase', () => {
  let eliminarCompra;

  beforeEach(() => {
    jest.clearAllMocks();
    eliminarCompra = new EliminarCompraUseCase(mockCompraRepository);
  });

  test('debe llamar al repositorio con id y userId correctos', async () => {
    mockCompraRepository.delete.mockResolvedValue(true);

    await eliminarCompra.execute(5, 1);

    expect(mockCompraRepository.delete).toHaveBeenCalledWith(5, 1);
  });

  test('debe retornar el resultado del repositorio', async () => {
    mockCompraRepository.delete.mockResolvedValue(true);

    const result = await eliminarCompra.execute(5, 1);

    expect(result).toBe(true);
  });
});
