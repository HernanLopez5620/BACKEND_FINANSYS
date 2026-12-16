const UpdateProfileUseCase = require('../application/use-cases/update-profile.usecase');
const { esAvatarValido, AVATARES } = require('../domain/avatares');

const repo = () => ({ updateProfile: jest.fn(async (uid, c) => ({ uid, ...c })) });

describe('catálogo de avatares', () => {
  test('acepta los del catálogo y rechaza el resto', () => {
    expect(esAvatarValido('avatar:cohete')).toBe(true);
    expect(esAvatarValido('avatar:inventado')).toBe(false);
    expect(esAvatarValido('https://malo.com/x.png')).toBe(false);
    expect(esAvatarValido(null)).toBe(false);
    expect(esAvatarValido(123)).toBe(false);
    expect(AVATARES.length).toBe(16);
  });
});

describe('UpdateProfileUseCase con avatar', () => {
  test('guarda un avatar válido', async () => {
    const r = repo();
    await new UpdateProfileUseCase(r).execute(1, { foto_url: 'avatar:huella' });
    expect(r.updateProfile).toHaveBeenCalledWith(1, expect.objectContaining({ foto_url: 'avatar:huella' }));
  });

  test('rechaza una URL externa y no toca la base', async () => {
    const r = repo();
    await expect(new UpdateProfileUseCase(r).execute(1, { foto_url: 'https://rastreo.com/p.gif' }))
      .rejects.toMatchObject({ code: 'VALIDATION_AVATAR_INVALID' });
    expect(r.updateProfile).not.toHaveBeenCalled();
  });

  test('rechaza un avatar que no existe', async () => {
    const r = repo();
    await expect(new UpdateProfileUseCase(r).execute(1, { foto_url: 'avatar:xx' }))
      .rejects.toMatchObject({ code: 'VALIDATION_AVATAR_INVALID' });
  });

  test('null o vacío quita el avatar', async () => {
    for (const v of [null, '']) {
      const r = repo();
      await new UpdateProfileUseCase(r).execute(1, { foto_url: v });
      expect(r.updateProfile).toHaveBeenCalledWith(1, expect.objectContaining({ foto_url: null }));
    }
  });

  test('sin foto en la petición no la toca (undefined)', async () => {
    const r = repo();
    await new UpdateProfileUseCase(r).execute(1, { nombre: 'Ana' });
    expect(r.updateProfile.mock.calls[0][1].foto_url).toBeUndefined();
  });

  test('sin nada que actualizar sigue fallando', async () => {
    await expect(new UpdateProfileUseCase(repo()).execute(1, {}))
      .rejects.toMatchObject({ code: 'VALIDATION_NOTHING_TO_UPDATE' });
  });

  test('usuario inexistente', async () => {
    const r = { updateProfile: jest.fn(async () => null) };
    await expect(new UpdateProfileUseCase(r).execute(9, { nombre: 'x' }))
      .rejects.toMatchObject({ code: 'AUTH_USER_NOT_FOUND' });
  });
});

// ── Login con Google: no debe pisar el avatar elegido ──
jest.mock('bcryptjs', () => ({ hash: async () => 'h' }), { virtual: true });
jest.mock('jsonwebtoken', () => ({ sign: () => 'tok' }), { virtual: true });
const LoginGoogleUseCase = require('../application/use-cases/login-google.usecase');

describe('Login con Google y avatares', () => {
  beforeAll(() => { process.env.JWT_SECRET = 'x'; });
  const armar = (foto_url) => {
    const user = { uid: 1, email: 'a@b.com', nombre: 'A', username: 'aaa', activo: true, foto_url };
    const userRepository = {
      findByEmail: async () => user,
      setFoto: jest.fn(async () => {}),
      setSesionId: jest.fn(async () => {}),
    };
    const googleVerifier = { verificar: async () => ({ email: 'a@b.com', emailVerified: true, foto: 'https://lh3.googleusercontent.com/x' }) };
    return { uc: new LoginGoogleUseCase({ userRepository, googleVerifier }), userRepository };
  };

  test('respeta el avatar elegido', async () => {
    const { uc, userRepository } = armar('avatar:conejo');
    const r = await uc.execute({ credential: 'c' });
    expect(userRepository.setFoto).not.toHaveBeenCalled();
    expect(r.user.foto_url).toBe('avatar:conejo');
  });
  test('sin foto guardada usa la de Google', async () => {
    const { uc, userRepository } = armar(null);
    const r = await uc.execute({ credential: 'c' });
    expect(userRepository.setFoto).toHaveBeenCalledTimes(1);
    expect(r.user.foto_url).toBe('https://lh3.googleusercontent.com/x');
  });
  test('si la foto de Google no cambió no escribe', async () => {
    const { uc, userRepository } = armar('https://lh3.googleusercontent.com/x');
    await uc.execute({ credential: 'c' });
    expect(userRepository.setFoto).not.toHaveBeenCalled();
  });
});

// ── Repositorio: arma bien la consulta ──
describe('UserPgRepository.updateProfile con foto', () => {
  test('incluye foto_url, y la devuelve junto con tema', async () => {
    jest.resetModules();
    const query = jest.fn(async () => ({ rows: [{ uid: 1 }] }));
    jest.doMock('../infrastructure/adapters/out/postgres/connection.database', () => ({ query }));
    jest.doMock('../domain/ports/user.repository.port', () => class {});
    jest.doMock('../domain/entities/user.entity', () => class {});
    const Repo = require('../infrastructure/adapters/out/postgres/user.pg.repository');
    await new Repo().updateProfile(7, { foto_url: 'avatar:huella' });
    const [sql, vals] = query.mock.calls[0];
    expect(sql).toMatch(/foto_url = \$1/);
    expect(sql).toMatch(/RETURNING .*tema.*foto_url/s);
    expect(vals).toEqual(['avatar:huella', 7]);
    query.mockClear();
    await new Repo().updateProfile(7, { foto_url: null });
    expect(query.mock.calls[0][1]).toEqual([null, 7]);
    query.mockClear();
    expect(await new Repo().updateProfile(7, { foto_url: undefined })).toBeNull();
    expect(query).not.toHaveBeenCalled();
  });
});