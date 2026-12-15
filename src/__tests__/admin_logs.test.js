// Pruebas de la lista de actividad del panel de administrador (filtros y búsqueda por persona).

const { ListarLogsAdminUseCase } = require('../application/use-cases/admin.usecase');

const crear = () => {
  const repo = { listarLogs: jest.fn().mockResolvedValue({ total: 0, page: 1, limit: 30, logs: [] }) };
  return { repo, useCase: new ListarLogsAdminUseCase(repo) };
};
const filtrosEnviados = (repo) => repo.listarLogs.mock.calls[0][0];

describe('ListarLogsAdminUseCase', () => {
  test('sin filtros: valores por defecto', async () => {
    const { repo, useCase } = crear();
    await useCase.execute({});
    expect(filtrosEnviados(repo)).toEqual({
      uid: null, q: null, metodo: null, soloErrores: false, page: 1, limit: 30,
    });
  });

  test('la búsqueda por persona se limpia de espacios', async () => {
    const { repo, useCase } = crear();
    await useCase.execute({ q: '   ana maría  ' });
    expect(filtrosEnviados(repo).q).toBe('ana maría');
  });

  test('una búsqueda vacía o solo de espacios no filtra', async () => {
    const { repo, useCase } = crear();
    await useCase.execute({ q: '    ' });
    expect(filtrosEnviados(repo).q).toBeNull();
  });

  test('la búsqueda se corta a 100 caracteres', async () => {
    const { repo, useCase } = crear();
    await useCase.execute({ q: 'a'.repeat(300) });
    expect(filtrosEnviados(repo).q).toHaveLength(100);
  });

  test('la búsqueda se combina con método y solo errores', async () => {
    const { repo, useCase } = crear();
    await useCase.execute({ q: 'luis', metodo: 'post', errores: 'true' });
    expect(filtrosEnviados(repo)).toMatchObject({ q: 'luis', metodo: 'POST', soloErrores: true });
  });

  test('ignora un método que no existe', async () => {
    const { repo, useCase } = crear();
    await useCase.execute({ metodo: 'HACK' });
    expect(filtrosEnviados(repo).metodo).toBeNull();
  });

  test('uid inválido lanza error de validación', async () => {
    const { useCase } = crear();
    await expect(useCase.execute({ uid: 'abc' })).rejects.toMatchObject({ code: 'VALIDATION_INVALID_UID' });
  });

  test('limita la página y el tamaño', async () => {
    const { repo, useCase } = crear();
    await useCase.execute({ page: '-5', limit: '9999' });
    expect(filtrosEnviados(repo)).toMatchObject({ page: 1, limit: 100 });
  });
});