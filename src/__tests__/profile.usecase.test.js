// src/__tests__/profile.usecase.test.js
const ProfileUseCase = require('../application/use-cases/profile.usecase');

const mockUserRepository = {
  findByEmail: jest.fn(),
};

describe('ProfileUseCase', () => {
  let profileUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    profileUseCase = new ProfileUseCase(mockUserRepository);
  });

  test('debe lanzar error 404 si el usuario no existe', async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);

    await expect(
      profileUseCase.execute('noexiste@gmail.com')
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  test('debe retornar el perfil seguro si el usuario existe', async () => {
    const safeUser = { uid: 1, email: 'test@gmail.com', username: 'carlos' };
    mockUserRepository.findByEmail.mockResolvedValue({
      toSafeObject: () => safeUser,
    });

    const result = await profileUseCase.execute('test@gmail.com');

    expect(result).toEqual(safeUser);
    expect(result).not.toHaveProperty('password');
  });
});
