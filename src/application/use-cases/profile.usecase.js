// application/use-cases/profile.usecase.js
class ProfileUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute(email) {
  console.log('[PROFILE] Buscando usuario con email:', email);
  const user = await this.userRepository.findByEmail(email);
  console.log('[PROFILE] Usuario encontrado:', user);
  if (!user) {
    const error = new Error('Usuario no encontrado');
    error.statusCode = 404;
    throw error;
  }
  return user.toSafeObject();
  }
}

module.exports = ProfileUseCase;
