// application/use-cases/profile.usecase.js
const { AppError } = require('../../shared/app-error');
class ProfileUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute(email) {
  console.log('[PROFILE] Buscando usuario con email:', email);
  const user = await this.userRepository.findByEmail(email);
  console.log('[PROFILE] Usuario encontrado:', user);
  if (!user) {
    throw new AppError('AUTH_USER_NOT_FOUND');
  }
  return user.toSafeObject();
  }
}

module.exports = ProfileUseCase;