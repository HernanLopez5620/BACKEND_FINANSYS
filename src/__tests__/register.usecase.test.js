// src/__tests__/register.usecase.test.js
// Pruebas unitarias del caso de uso de registro

const RegisterUseCase = require('../application/use-cases/register.usecase');

process.env.JWT_SECRET = 'test_secret';

// Mock del repositorio — no toca la BD real
const mockUserRepository = {
  findByEmail: jest.fn(),
  findByUsername: jest.fn(),
  create:      jest.fn(),
  setSesionId: jest.fn(),
};

describe('RegisterUseCase', () => {
  let registerUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    registerUseCase = new RegisterUseCase(mockUserRepository);
  });

  test('debe lanzar error 400 si faltan datos', async () => {
    await expect(
      registerUseCase.execute({ email: '', password: '', username: '' })
    ).rejects.toMatchObject({ statusCode: 400, code: "VALIDATION_MISSING_FIELDS" });
  });

  test('debe lanzar error 409 si el usuario ya existe', async () => {
    mockUserRepository.findByEmail.mockResolvedValue({
      uid: 1, email: 'test@gmail.com'
    });

    await expect(
      registerUseCase.execute({
        email: 'test@gmail.com',
        password: '123456',
        nombre: 'Carlos',
        username: 'carlos',
      })
    ).rejects.toMatchObject({ statusCode: 409, code: "CONFLICT_EMAIL_TAKEN" });
  });

  test('debe crear usuario y devolver token si los datos son válidos', async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);
    mockUserRepository.findByUsername.mockResolvedValue(null);
    mockUserRepository.create.mockResolvedValue({
      uid: 1,
      email: 'nuevo@gmail.com',
      username: 'nuevo',
      toSafeObject: () => ({ uid: 1, email: 'nuevo@gmail.com', username: 'nuevo' }),
    });

    const result = await registerUseCase.execute({
      email: 'nuevo@gmail.com',
      password: '123456',
      nombre: 'Nuevo',
      username: 'nuevo',
    });

    expect(result).toHaveProperty('token');
    expect(result).toHaveProperty('user');
    expect(mockUserRepository.create).toHaveBeenCalledTimes(1);
  });
});