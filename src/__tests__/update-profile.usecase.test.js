// src/__tests__/update-profile.usecase.test.js
const UpdateProfileUseCase = require('../application/use-cases/update-profile.usecase');

const mockUserRepository = {
  updateProfile: jest.fn(),
};

describe('UpdateProfileUseCase', () => {
  let updateProfileUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    updateProfileUseCase = new UpdateProfileUseCase(mockUserRepository);
  });

  test('debe lanzar error 400 si no se envía ningún campo', async () => {
    await expect(
      updateProfileUseCase.execute(1, {})
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  test('debe lanzar error 404 si el usuario no existe', async () => {
    mockUserRepository.updateProfile.mockResolvedValue(null);

    await expect(
      updateProfileUseCase.execute(99, { username: 'nuevo' })
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  test('debe actualizar y retornar el usuario si los datos son válidos', async () => {
    const updatedUser = { uid: 1, username: 'nuevo', email: 'test@gmail.com' };
    mockUserRepository.updateProfile.mockResolvedValue(updatedUser);

    const result = await updateProfileUseCase.execute(1, { username: 'nuevo' });

    expect(result).toEqual(updatedUser);
    expect(mockUserRepository.updateProfile).toHaveBeenCalledWith(1, {
      nombre: undefined,
      username: 'nuevo',
      password: undefined,
    });
  });

  test('debe permitir actualizar solo el password', async () => {
    const updatedUser = { uid: 1, email: 'test@gmail.com' };
    mockUserRepository.updateProfile.mockResolvedValue(updatedUser);

    const result = await updateProfileUseCase.execute(1, { password: 'nueva123' });

    expect(result).toEqual(updatedUser);
    expect(mockUserRepository.updateProfile).toHaveBeenCalledTimes(1);
  });
});
