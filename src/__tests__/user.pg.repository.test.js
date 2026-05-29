// src/__tests__/user.pg.repository.test.js
jest.mock('../infrastructure/adapters/out/postgres/connection.database', () => ({
  query: jest.fn(),
}));

const db = require('../infrastructure/adapters/out/postgres/connection.database');
const UserPgRepository = require('../infrastructure/adapters/out/postgres/user.pg.repository');

const repo = new UserPgRepository();

beforeEach(() => jest.clearAllMocks());

describe('UserPgRepository - findByEmail', () => {
  test('debe retornar un User si existe', async () => {
    db.query.mockResolvedValue({ rows: [{ uid: 1, email: 'a@b.com', username: 'abc' }] });
    const result = await repo.findByEmail('a@b.com');
    expect(result).not.toBeNull();
    expect(result.email).toBe('a@b.com');
  });

  test('debe retornar null si no existe', async () => {
    db.query.mockResolvedValue({ rows: [] });
    const result = await repo.findByEmail('noexiste@b.com');
    expect(result).toBeNull();
  });
});

describe('UserPgRepository - findByUsername', () => {
  test('debe retornar un User si existe', async () => {
    db.query.mockResolvedValue({ rows: [{ uid: 1, email: 'a@b.com', username: 'carlos' }] });
    const result = await repo.findByUsername('carlos');
    expect(result).not.toBeNull();
    expect(result.username).toBe('carlos');
  });

  test('debe retornar null si no existe', async () => {
    db.query.mockResolvedValue({ rows: [] });
    const result = await repo.findByUsername('noexiste');
    expect(result).toBeNull();
  });
});

describe('UserPgRepository - findById', () => {
  test('debe retornar un User si existe', async () => {
    db.query.mockResolvedValue({ rows: [{ uid: 1, email: 'a@b.com', username: 'abc' }] });
    const result = await repo.findById(1);
    expect(result).not.toBeNull();
  });

  test('debe retornar null si no existe', async () => {
    db.query.mockResolvedValue({ rows: [] });
    const result = await repo.findById(99);
    expect(result).toBeNull();
  });
});

describe('UserPgRepository - findAll', () => {
  test('debe retornar lista de usuarios', async () => {
    db.query.mockResolvedValue({ rows: [{ uid: 1 }, { uid: 2 }] });
    const result = await repo.findAll();
    expect(result).toHaveLength(2);
  });
});

describe('UserPgRepository - create', () => {
  test('debe crear y retornar un User', async () => {
    db.query.mockResolvedValue({ rows: [{ uid: 1, email: 'a@b.com', username: 'abc', password: 'hash' }] });
    const result = await repo.create('a@b.com', 'hash', 'Nombre', 'abc');
    expect(result).not.toBeNull();
    expect(result.email).toBe('a@b.com');
  });
});

describe('UserPgRepository - updateProfile', () => {
  test('debe actualizar nombre y retornar el usuario', async () => {
    db.query.mockResolvedValue({ rows: [{ uid: 1, email: 'a@b.com', nombre: 'Nuevo', username: 'abc' }] });
    const result = await repo.updateProfile(1, { nombre: 'Nuevo' });
    expect(result).not.toBeNull();
    expect(result.nombre).toBe('Nuevo');
  });

  test('debe retornar null si no hay campos', async () => {
    const result = await repo.updateProfile(1, {});
    expect(result).toBeNull();
  });

  test('debe lanzar error 400 si username es inválido', async () => {
    await expect(
      repo.updateProfile(1, { username: 'ab' })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  test('debe hashear password si se provee', async () => {
    db.query.mockResolvedValue({ rows: [{ uid: 1, email: 'a@b.com', username: 'abc' }] });
    const result = await repo.updateProfile(1, { password: 'nueva123' });
    expect(result).not.toBeNull();
    expect(db.query).toHaveBeenCalledTimes(1);
  });
});
