
const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');

class LoginUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute({ email, password }) {
    // Validar datos
    if (!email || !password) {
      const error = new Error('Faltan datos de email o password');
      error.statusCode = 400;
      throw error;
    }

    // Buscar usuario
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      const error = new Error('Usuario no encontrado');
      error.statusCode = 404;
      throw error;
    }

    // Verificar contraseña
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      const error = new Error('Contraseña incorrecta');
      error.statusCode = 401;
      throw error;
    }

    // Generar JWT
    const token = jwt.sign(
      { email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    return { msg: 'Login exitoso', token };
  }
}

module.exports = LoginUseCase;
