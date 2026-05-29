// src/__tests__/get-users.usecase.test.js
const GetUsersUseCase = require('../application/use-cases/get-users.usecase');

const mockUserRepository = {
  findAll: jest.fn(),
};

describe('GetUsersUseCase', () => {
  let getUsersUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    getUsersUseCase = new GetUsersUseCase(mockUserRepository);
  });

  test('debe retornar lista de usuarios', async () => {
    const users = [
      { uid: 1, email: 'a@gmail.com', username: 'alice' },
      { uid: 2, email: 'b@gmail.com', username: 'bob' },
    ];
    mockUserRepository.findAll.mockResolvedValue(users);

    const result = await getUsersUseCase.execute();

    expect(result).toHaveLength(2);
    expect(mockUserRepository.findAll).toHaveBeenCalledTimes(1);
  });

  test('debe retornar lista vacía si no hay usuarios', async () => {
    mockUserRepository.findAll.mockResolvedValue([]);

    const result = await getUsersUseCase.execute();

    expect(result).toEqual([]);
  });
});
