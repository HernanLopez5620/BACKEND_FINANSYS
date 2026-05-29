// src/__tests__/register.usecase.test.js
const RegisterUseCase = require('../application/use-cases/register.usecase');

process.env.JWT_SECRET = 'test_secret';

const mockUserRepository = {
  findByEmail:    jest.fn(),
  findByUsername: jest.fn(),
  create:         jest.fn(),
};

describe('RegisterUseCase', () => {
  let registerUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    registerUseCase = new RegisterUseCase(mockUserRepository);
  });

  test('debe lanzar error 400 si faltan datos (sin nombre)', async () => {
    await expect(
      registerUseCase.execute({ email: 'test@gmail.com', password: '123456', username: 'carlos' })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  test('debe lanzar error 400 si todos los campos están vacíos', async () => {
    await expect(
      registerUseCase.execute({ email: '', password: '', username: '', nombre: '' })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  test('debe lanzar error 400 si el username es inválido', async () => {
    await expect(
      registerUseCase.execute({
        email: 'test@gmail.com',
        password: '123456',
        nombre: 'Carlos',
        username: 'ab', // muy corto
      })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  test('debe lanzar error 409 si el email ya existe', async () => {
    mockUserRepository.findByEmail.mockResolvedValue({ uid: 1, email: 'test@gmail.com' });

    await expect(
      registerUseCase.execute({
        email: 'test@gmail.com',
        password: '123456',
        nombre: 'Carlos',
        username: 'carlos123',
      })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  test('debe lanzar error 409 si el username ya existe', async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);
    mockUserRepository.findByUsername.mockResolvedValue({ uid: 2, username: 'carlos123' });

    await expect(
      registerUseCase.execute({
        email: 'nuevo@gmail.com',
        password: '123456',
        nombre: 'Carlos',
        username: 'carlos123',
      })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  test('debe crear usuario y devolver token si los datos son válidos', async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);
    mockUserRepository.findByUsername.mockResolvedValue(null);
    mockUserRepository.create.mockResolvedValue({
      uid: 1,
      email: 'nuevo@gmail.com',
      username: 'nuevo123',
      toSafeObject: () => ({ uid: 1, email: 'nuevo@gmail.com', username: 'nuevo123' }),
    });

    const result = await registerUseCase.execute({
      email:    'nuevo@gmail.com',
      password: '123456',
      nombre:   'Nuevo Usuario',
      username: 'nuevo123',
    });

    expect(result).toHaveProperty('token');
    expect(result).toHaveProperty('user');
    expect(mockUserRepository.create).toHaveBeenCalledTimes(1);
  });
});
