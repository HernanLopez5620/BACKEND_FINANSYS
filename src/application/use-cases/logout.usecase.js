// application/use-cases/logout.usecase.js
// Caso de uso: cerrar la sesión activa del usuario (sesión única).
 
class LogoutUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }
 
  async execute(uid, sid) {
    await this.userRepository.clearSesionId(uid, sid);
    return { msg: 'Sesión cerrada' };
  }
}
 
module.exports = LogoutUseCase;
 