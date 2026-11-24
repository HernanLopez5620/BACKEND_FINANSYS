const LoginGoogleUseCase = require('../application/use-cases/login-google.usecase');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'secreto_de_prueba_secreto_de_prueba';

const armar = ({ existente = null, foto = 'https://lh3.googleusercontent.com/a/foto' } = {}) => {
  const repo = {
    findByEmail: jest.fn(async () => existente),
    findByUsername: jest.fn(async () => null),
    create: jest.fn(async (email, hash, nombre, username) => ({ uid: 7, email, nombre, username, foto_url: null })),
    setSesionId: jest.fn(async () => {}),
    setFoto: jest.fn(async () => {}),
  };
  const verifier = { verificar: jest.fn(async () => ({ email: 'a@b.com', emailVerified: true, nombre: 'Ana', foto })) };
  return { repo, uc: new LoginGoogleUseCase({ userRepository: repo, googleVerifier: verifier }) };
};

describe('LoginGoogleUseCase — foto de perfil', () => {
  test('cuenta nueva: guarda y devuelve la foto', async () => {
    const { repo, uc } = armar();
    const r = await uc.execute({ credential: 'tok' });
    expect(r.nuevo).toBe(true);
    expect(repo.setFoto).toHaveBeenCalledWith(7, 'https://lh3.googleusercontent.com/a/foto');
    expect(r.user.foto_url).toBe('https://lh3.googleusercontent.com/a/foto');
  });
  test('cuenta existente con la misma foto: no vuelve a escribir', async () => {
    const { repo, uc } = armar({ existente: { uid: 1, email: 'a@b.com', nombre: 'Ana', username: 'ana', foto_url: 'https://lh3.googleusercontent.com/a/foto' } });
    const r = await uc.execute({ credential: 'tok' });
    expect(repo.setFoto).not.toHaveBeenCalled();
    expect(r.user.foto_url).toBe('https://lh3.googleusercontent.com/a/foto');
  });
  test('cuenta existente sin foto: la agrega', async () => {
    const { repo, uc } = armar({ existente: { uid: 1, email: 'a@b.com', nombre: 'Ana', username: 'ana', foto_url: null } });
    await uc.execute({ credential: 'tok' });
    expect(repo.setFoto).toHaveBeenCalledTimes(1);
  });
  test.each([['http://x.com/a.png'], ['javascript:alert(1)'], ['no es url'], [null], ['https://x.com/' + 'a'.repeat(600)]])(
    'rechaza foto no segura: %p', async (foto) => {
      const { repo, uc } = armar({ foto });
      const r = await uc.execute({ credential: 'tok' });
      expect(repo.setFoto).not.toHaveBeenCalled();
      expect(r.user.foto_url).toBeNull();
    });
});