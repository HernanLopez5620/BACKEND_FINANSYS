// src/__tests__/gastos.usecase.test.js
const {
  CrearGastoUseCase,
  ListarGastosUseCase,
  EliminarGastoUseCase,
  ActualizarGastoUseCase,
  ResumenMesUseCase,
  PorCategoriaUseCase,
  ComparacionMensualUseCase,
} = require('../application/use-cases/gastos/gastos.usecase');

const mockGastoRepository = {
  create:              jest.fn(),
  findByUser:          jest.fn(),
  findById:            jest.fn(),
  delete:              jest.fn(),
  update:              jest.fn(),
  resumenMes:          jest.fn(),
  porCategoria:        jest.fn(),
  comparacionMensual:  jest.fn(),
};

describe('CrearGastoUseCase', () => {
  let crearGasto;

  beforeEach(() => {
    jest.clearAllMocks();
    crearGasto = new CrearGastoUseCase(mockGastoRepository);
  });

  test('debe lanzar error 400 si faltan categoria_id, monto o fecha', async () => {
    await expect(
      crearGasto.execute({ userId: 1, monto: null, fecha: null })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  test('debe lanzar error 400 si falta categoria_id', async () => {
    await expect(
      crearGasto.execute({ userId: 1, monto: 5000, fecha: '2026-05-01' })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  test('debe crear gasto con todos los campos requeridos', async () => {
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

  test('debe usar tipo "gasto" por defecto si no se provee', async () => {
    mockGastoRepository.create.mockResolvedValue({ id: 2 });

    await crearGasto.execute({
      userId: 1,
      categoria_id: 2,
      monto: 20000,
      fecha: '2026-05-10',
    });

    expect(mockGastoRepository.create).toHaveBeenCalledWith(
      1, 2, 20000, undefined, '2026-05-10', 'gasto'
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
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  test('debe eliminar el gasto si existe', async () => {
    mockGastoRepository.findById.mockResolvedValue({ id: 1 });
    mockGastoRepository.delete.mockResolvedValue(true);

    const eliminar = new EliminarGastoUseCase(mockGastoRepository);
    await eliminar.execute(1, 1);

    expect(mockGastoRepository.delete).toHaveBeenCalledWith(1, 1);
  });
});

describe('ActualizarGastoUseCase', () => {
  test('debe lanzar error 404 si el gasto no existe', async () => {
    mockGastoRepository.findById.mockResolvedValue(null);

    const actualizar = new ActualizarGastoUseCase(mockGastoRepository);

    await expect(
      actualizar.execute(99, 1, { monto: 5000 })
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  test('debe actualizar el gasto si existe', async () => {
    mockGastoRepository.findById.mockResolvedValue({ id: 1 });
    mockGastoRepository.update.mockResolvedValue({ id: 1, monto: 5000 });

    const actualizar = new ActualizarGastoUseCase(mockGastoRepository);
    const result = await actualizar.execute(1, 1, { monto: 5000 });

    expect(result).toEqual({ id: 1, monto: 5000 });
    expect(mockGastoRepository.update).toHaveBeenCalledWith(1, 1, { monto: 5000 });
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

  test('debe incluir ahorro si viene en los datos', async () => {
    mockGastoRepository.resumenMes.mockResolvedValue([
      { tipo: 'ingreso', total: '3000000' },
      { tipo: 'gasto',   total: '1000000' },
      { tipo: 'ahorro',  total: '500000'  },
    ]);

    const resumen = new ResumenMesUseCase(mockGastoRepository);
    const result  = await resumen.execute(1, 5, 2026);

    expect(result.ahorro).toBe(500000);
    expect(result.balance).toBe(2000000);
  });
});

describe('PorCategoriaUseCase', () => {
  test('debe retornar gastos agrupados por categoría', async () => {
    const data = [{ categoria: 'Comida', total: '300000' }];
    mockGastoRepository.porCategoria.mockResolvedValue(data);

    const porCategoria = new PorCategoriaUseCase(mockGastoRepository);
    const result = await porCategoria.execute(1, 5, 2026);

    expect(result).toEqual(data);
    expect(mockGastoRepository.porCategoria).toHaveBeenCalledWith(1, 5, 2026);
  });
});

describe('ComparacionMensualUseCase', () => {
  test('debe retornar comparación mensual del usuario', async () => {
    const data = [{ mes: '2026-04', total: '1000000' }, { mes: '2026-05', total: '1500000' }];
    mockGastoRepository.comparacionMensual.mockResolvedValue(data);

    const comparacion = new ComparacionMensualUseCase(mockGastoRepository);
    const result = await comparacion.execute(1);

    expect(result).toHaveLength(2);
    expect(mockGastoRepository.comparacionMensual).toHaveBeenCalledWith(1);
  });
});
