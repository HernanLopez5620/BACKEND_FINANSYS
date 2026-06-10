// application/use-cases/check-username.usecase.js
class CheckUsernameUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute(username) {
    const user = await this.userRepository.findByUsername(username);
    return !!user;
  }
}

module.exports = CheckUsernameUseCase;