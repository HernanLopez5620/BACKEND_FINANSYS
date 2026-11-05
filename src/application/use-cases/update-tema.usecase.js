// application/use-cases/update-tema.usecase.js
const { AppError } = require('../../shared/app-error');
class UpdateTemaUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute(uid, tema) {
    const temasValidos = ['claro', 'oscuro', 'operagx'];
    if (!temasValidos.includes(tema)) {
      throw new AppError('VALIDATION_INVALID_THEME');
    }
    return await this.userRepository.updateTema(uid, tema);
  }
}

module.exports = UpdateTemaUseCase;