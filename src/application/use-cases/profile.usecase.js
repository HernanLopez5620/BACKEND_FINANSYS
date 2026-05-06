// application/use-cases/profile.usecase.js
class ProfileUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute(email) {
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      const error = new Error('Usuario no encontrado');
      error.statusCode = 404;
      throw error;
    }
    return user.toSafeObject();
  }
}

module.exports = ProfileUseCase;
