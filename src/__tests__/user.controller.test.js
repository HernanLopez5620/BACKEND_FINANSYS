// src/__tests__/user.controller.test.js
const UserController = require('../infrastructure/adapters/in/http/user.controller');

const mockRegisterUseCase      = { execute: jest.fn() };
const mockLoginUseCase         = { execute: jest.fn() };
const mockProfileUseCase       = { execute: jest.fn() };
const mockGetUsersUseCase      = { execute: jest.fn() };
const mockUpdateProfileUseCase = { execute: jest.fn() };

const controller = new UserController({
  registerUseCase:      mockRegisterUseCase,
  loginUseCase:         mockLoginUseCase,
  profileUseCase:       mockProfileUseCase,
  getUsersUseCase:      mockGetUsersUseCase,
  updateProfileUseCase: mockUpdateProfileUseCase,
});

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json   = jest.fn().mockReturnValue(res);
  return res;
};

beforeEach(() => jest.clearAllMocks());

describe('UserController - register', () => {
  test('debe responder 201 con token si el registro es exitoso', async () => {
    mockRegisterUseCase.execute.mockResolvedValue({ token: 'abc', user: { uid: 1 } });
    const req = { body: { email: 'a@b.com', password: '123456', nombre: 'A', username: 'aaa' } };
    const res = mockRes();
    await controller.register(req, res);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true, token: 'abc' }));
  });

  test('debe responder con statusCode del error si falla', async () => {
    const error = new Error('ya existe'); error.statusCode = 409;
    mockRegisterUseCase.execute.mockRejectedValue(error);
    const req = { body: {} };
    const res = mockRes();
    await controller.register(req, res);
    expect(res.status).toHaveBeenCalledWith(409);
  });
});

describe('UserController - login', () => {
  test('debe responder ok con token si el login es exitoso', async () => {
    mockLoginUseCase.execute.mockResolvedValue({ token: 'xyz', msg: 'Login exitoso' });
    const req = { body: { email: 'a@b.com', password: '123456' } };
    const res = mockRes();
    await controller.login(req, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true, token: 'xyz' }));
  });

  test('debe responder con error si las credenciales son incorrectas', async () => {
    const error = new Error('Credenciales incorrectas'); error.statusCode = 401;
    mockLoginUseCase.execute.mockRejectedValue(error);
    const req = { body: {} };
    const res = mockRes();
    await controller.login(req, res);
    expect(res.status).toHaveBeenCalledWith(401);
  });
});

describe('UserController - profile', () => {
  test('debe responder con el perfil del usuario', async () => {
    mockProfileUseCase.execute.mockResolvedValue({ uid: 1, email: 'a@b.com' });
    const req = { email: 'a@b.com' };
    const res = mockRes();
    await controller.profile(req, res);
    expect(res.json).toHaveBeenCalledWith({ ok: true, user: { uid: 1, email: 'a@b.com' } });
  });

  test('debe responder 404 si el usuario no existe', async () => {
    const error = new Error('No encontrado'); error.statusCode = 404;
    mockProfileUseCase.execute.mockRejectedValue(error);
    const req = { email: 'noexiste@b.com' };
    const res = mockRes();
    await controller.profile(req, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });
});

describe('UserController - updateProfile', () => {
  test('debe responder con el usuario actualizado', async () => {
    mockUpdateProfileUseCase.execute.mockResolvedValue({ uid: 1, username: 'nuevo' });
    const req = { uid: 1, body: { username: 'nuevo' } };
    const res = mockRes();
    await controller.updateProfile(req, res);
    expect(res.json).toHaveBeenCalledWith({ ok: true, user: { uid: 1, username: 'nuevo' } });
  });

  test('debe responder 400 si no hay campos', async () => {
    const error = new Error('Sin campos'); error.statusCode = 400;
    mockUpdateProfileUseCase.execute.mockRejectedValue(error);
    const req = { uid: 1, body: {} };
    const res = mockRes();
    await controller.updateProfile(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });
});

describe('UserController - getUsers', () => {
  test('debe responder con lista de usuarios', async () => {
    mockGetUsersUseCase.execute.mockResolvedValue([{ uid: 1 }, { uid: 2 }]);
    const req = {};
    const res = mockRes();
    await controller.getUsers(req, res);
    expect(res.json).toHaveBeenCalledWith({ ok: true, users: [{ uid: 1 }, { uid: 2 }] });
  });

  test('debe responder 500 si ocurre un error', async () => {
    mockGetUsersUseCase.execute.mockRejectedValue(new Error('DB error'));
    const req = {};
    const res = mockRes();
    await controller.getUsers(req, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});
