// src/__tests__/login.usecase.test.js
// Pruebas unitarias del caso de uso de login

const LoginUseCase = require('../application/use-cases/login.usecase');
const bcrypt       = require('bcryptjs');

process.env.JWT_SECRET = 'test_secret';

const mockUserRepository = {
  findByEmail: jest.fn(),
  setSesionId: jest.fn(),
};

describe('LoginUseCase', () => {
  let loginUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    loginUseCase = new LoginUseCase(mockUserRepository);
  });

  test('debe lanzar error 400 si faltan email o password', async () => {
    await expect(
      loginUseCase.execute({ email: '', password: '' })
    ).rejects.toMatchObject({ statusCode: 400, code: "VALIDATION_MISSING_FIELDS" });
  });

  test('debe lanzar error 404 si el usuario no existe', async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);

    await expect(
      loginUseCase.execute({ email: 'noexiste@gmail.com', password: '123456' })
    ).rejects.toMatchObject({ statusCode: 404, code: "AUTH_USER_NOT_FOUND" });
  });

  test('debe lanzar error 401 si la contraseña es incorrecta', async () => {
    const hash = await bcrypt.hash('correcta', 10);
    mockUserRepository.findByEmail.mockResolvedValue({
      uid: 1, email: 'test@gmail.com', password: hash
    });

    await expect(
      loginUseCase.execute({ email: 'test@gmail.com', password: 'incorrecta' })
    ).rejects.toMatchObject({ statusCode: 401, code: "AUTH_WRONG_PASSWORD" });
  });

  test('debe devolver token si las credenciales son correctas', async () => {
    const hash = await bcrypt.hash('123456', 10);
    mockUserRepository.findByEmail.mockResolvedValue({
      uid: 1, email: 'test@gmail.com', password: hash, username: 'carlos'
    });

    const result = await loginUseCase.execute({
      email: 'test@gmail.com',
      password: '123456',
    });

    expect(result).toHaveProperty('token');
    expect(result.msg).toBe('Login exitoso');
  });
});