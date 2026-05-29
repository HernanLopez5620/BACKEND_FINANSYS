// src/__tests__/jwt.middleware.test.js
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test_secret';

const { verifyToken } = require('../infrastructure/adapters/in/http/jwt.middleware');

const mockNext = jest.fn();

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json   = jest.fn().mockReturnValue(res);
  return res;
};

beforeEach(() => jest.clearAllMocks());

describe('verifyToken middleware', () => {
  test('debe responder 401 si no hay token', () => {
    const req = { headers: {} };
    const res = mockRes();

    verifyToken(req, res, mockNext);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Token no encontrado' });
    expect(mockNext).not.toHaveBeenCalled();
  });

  test('debe responder 401 si el token es inválido', () => {
    const req = { headers: { authorization: 'Bearer tokeninvalido' } };
    const res = mockRes();

    verifyToken(req, res, mockNext);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Token inválido' });
    expect(mockNext).not.toHaveBeenCalled();
  });

  test('debe llamar next y asignar email y uid si el token es válido', () => {
    const token = jwt.sign({ uid: 1, email: 'test@gmail.com' }, process.env.JWT_SECRET);
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = mockRes();

    verifyToken(req, res, mockNext);

    expect(mockNext).toHaveBeenCalled();
    expect(req.uid).toBe(1);
    expect(req.email).toBe('test@gmail.com');
  });
});
