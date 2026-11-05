// application/use-cases/update-profile.usecase.js
const { AppError } = require('../../shared/app-error');
class UpdateProfileUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute(uid, { nombre, username, password }) {
    if (!nombre && !username && !password) {
      throw new AppError('VALIDATION_NOTHING_TO_UPDATE');
    }
    const user = await this.userRepository.updateProfile(uid, { nombre, username, password });
    if (!user) {
      throw new AppError('AUTH_USER_NOT_FOUND');
    }
    return user;
  }
}

module.exports = UpdateProfileUseCase;