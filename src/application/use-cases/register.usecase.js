// application/use-cases/register.usecase.js
// Caso de uso: registrar un nuevo usuario.
// Solo conoce el puerto — no sabe nada de Express ni de pg.

const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');

class RegisterUseCase {
  // Se inyecta el repositorio por constructor (nunca se instancia adentro)
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute({ email, password, username }) {
    // 1. Validar que vengan los datos
    if (!email || !password || !username) {
      const error = new Error('Faltan datos');
      error.statusCode = 400;
      throw error;
    }

    // 2. Verificar que el usuario no exista
    const existing = await this.userRepository.findByEmail(email);
    if (existing) {
      const error = new Error('El usuario ya existe');
      error.statusCode = 409;
      throw error;
    }

    // 3. Hashear contraseña
    const salt           = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 4. Crear usuario
    const newUser = await this.userRepository.create(email, hashedPassword, username);

    // 5. Generar JWT
    const token = jwt.sign(
      { uid: newUser.uid, email: newUser.email },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    return { user: newUser.toSafeObject(), token };
  }
}

module.exports = RegisterUseCase;
