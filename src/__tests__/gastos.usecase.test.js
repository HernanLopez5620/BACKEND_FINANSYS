// src/__tests__/gastos.usecase.test.js
const {
  CrearGastoUseCase,
  ListarGastosUseCase,
  EliminarGastoUseCase,
  ResumenMesUseCase,
} = require('../application/use-cases/gastos.usecase');

const mockGastoRepository = {
  create:     jest.fn(),
  findByUser: jest.fn(),
  findById:   jest.fn(),
  delete:     jest.fn(),
  resumenMes: jest.fn(),
};

describe('CrearGastoUseCase', () => {
  let crearGasto;

  beforeEach(() => {
    jest.clearAllMocks();
    crearGasto = new CrearGastoUseCase(mockGastoRepository);
  });

  test('debe lanzar error 400 si faltan monto o fecha', async () => {
    await expect(
      crearGasto.execute({ userId: 1, monto: null, fecha: null })
    ).rejects.toMatchObject({ statusCode: 400, code: "VALIDATION_MISSING_FIELDS" });
  });

  test('debe rechazar un ingreso si no trae categoria_id', async () => {
    await expect(
      crearGasto.execute({
        userId: 1,
        monto: 5000,
        fecha: '2026-05-01',
        tipo: 'ingreso',
      })
    ).rejects.toMatchObject({ statusCode: 400 });

    expect(mockGastoRepository.create).not.toHaveBeenCalled();
  });

  test('debe crear un ingreso si trae categoria_id', async () => {
    mockGastoRepository.create.mockResolvedValue({ id: 1 });

    await crearGasto.execute({
      userId: 1,
      categoria_id: 6,
      monto: 5000,
      fecha: '2026-05-01',
      tipo: 'ingreso',
    });

    expect(mockGastoRepository.create).toHaveBeenCalledWith(
      1, 6, 5000, undefined, '2026-05-01', 'ingreso'
    );
  });

  test('debe crear gasto con categoria_id si se provee', async () => {
    mockGastoRepository.create.mockResolvedValue({ id: 1 });

    await crearGasto.execute({
      userId: 1,
      categoria_id: 4,
      monto: 85000,
      fecha: '2026-05-01',
      tipo: 'gasto',
    });

    expect(mockGastoRepository.create).toHaveBeenCalledWith(
      1, 4, 85000, undefined, '2026-05-01', 'gasto'
    );
  });
});

describe('ListarGastosUseCase', () => {
  test('debe retornar lista de gastos del usuario', async () => {
    const gastos = [{ id: 1, monto: 85000 }, { id: 2, monto: 142000 }];
    mockGastoRepository.findByUser.mockResolvedValue(gastos);

    const listar = new ListarGastosUseCase(mockGastoRepository);
    const result = await listar.execute(1, {});

    expect(result).toHaveLength(2);
    expect(mockGastoRepository.findByUser).toHaveBeenCalledWith(1, {});
  });
});

describe('EliminarGastoUseCase', () => {
  test('debe lanzar error 404 si el gasto no existe', async () => {
    mockGastoRepository.findById.mockResolvedValue(null);

    const eliminar = new EliminarGastoUseCase(mockGastoRepository);

    await expect(
      eliminar.execute(99, 1)
    ).rejects.toMatchObject({ statusCode: 404, code: "NOT_FOUND_EXPENSE" });
  });

  test('debe eliminar el gasto si existe', async () => {
    mockGastoRepository.findById.mockResolvedValue({ id: 1 });
    mockGastoRepository.delete.mockResolvedValue(true);

    const eliminar = new EliminarGastoUseCase(mockGastoRepository);
    await eliminar.execute(1, 1);

    expect(mockGastoRepository.delete).toHaveBeenCalledWith(1, 1);
  });
});

describe('ResumenMesUseCase', () => {
  test('debe calcular balance correctamente', async () => {
    mockGastoRepository.resumenMes.mockResolvedValue([
      { tipo: 'ingreso', total: '5000000' },
      { tipo: 'gasto',   total: '2500000' },
    ]);

    const resumen = new ResumenMesUseCase(mockGastoRepository);
    const result  = await resumen.execute(1, 5, 2026);
    

    expect(result.ingresos).toBe(5000000);
expect(result.gastos).toBe(2500000);
expect(result.balance).toBe(2500000);
  });
});