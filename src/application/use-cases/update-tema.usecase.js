// application/use-cases/update-tema.usecase.js
class UpdateTemaUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute(uid, tema) {
    const temasValidos = ['claro', 'oscuro', 'operagx'];
    if (!temasValidos.includes(tema)) {
      const error = new Error('Tema inválido');
      error.statusCode = 400;
      throw error;
    }
    return await this.userRepository.updateTema(uid, tema);
  }
}

module.exports = UpdateTemaUseCase;