// application/use-cases/update-profile.usecase.js
class UpdateProfileUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute(uid, { nombre, username, password }) {
    if (!nombre && !username && !password) {
      const error = new Error('Debes enviar al menos un campo para actualizar');
      error.statusCode = 400;
      throw error;
    }
    const user = await this.userRepository.updateProfile(uid, { nombre, username, password });
    if (!user) {
      const error = new Error('Usuario no encontrado');
      error.statusCode = 404;
      throw error;
    }
    return user;
  }
}

module.exports = UpdateProfileUseCase;