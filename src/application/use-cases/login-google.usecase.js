// application/use-cases/login-google.usecase.js
// Caso de uso: iniciar sesión (o crear la cuenta) con Google.
//  - El token de Google se verifica SIEMPRE en el servidor.
//  - Solo se aceptan correos verificados por Google.
//  - Si el correo ya existe, se entra a esa cuenta; si no, se crea una nueva.
//  - Respeta la sesión única: igual que el login normal, invalida la sesión anterior.
const { AppError } = require('../../shared/app-error');
const { esAvatar } = require('../../domain/avatares');

const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const crypto = require('crypto');

const fotoValida = (url) => {
  if (typeof url !== 'string' || url.length > 500) return null;
  try {
    return new URL(url).protocol === 'https:' ? url : null;
  } catch (_) {
    return null;
  }
};

class LoginGoogleUseCase {
  constructor({ userRepository, googleVerifier }) {
    this.userRepository = userRepository;
    this.googleVerifier = googleVerifier;
  }

  // username válido (3-20: letras, números y _) y libre, a partir del correo
  async _usernameLibre(email) {
    let base = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '').slice(0, 14);
    if (base.length < 3) base = (base + 'user').slice(0, 14);
    for (let i = 0; i < 20; i++) {
      const sufijo = i === 0 ? '' : String(Math.floor(1000 + Math.random() * 9000));
      const candidato = (base + sufijo).slice(0, 20);
      if (!(await this.userRepository.findByUsername(candidato))) return candidato;
    }
    return ('u' + crypto.randomBytes(8).toString('hex')).slice(0, 20);
  }

  async execute({ credential }) {
    if (!credential || typeof credential !== 'string') {
      throw new AppError('AUTH_GOOGLE_TOKEN_MISSING');
    }

    const g = await this.googleVerifier.verificar(credential);
    if (!g.email || !g.emailVerified) {
      throw new AppError('AUTH_GOOGLE_EMAIL_UNVERIFIED');
    }

    let user = await this.userRepository.findByEmail(g.email);
    let nuevo = false;

    if (!user) {
      // Cuenta nueva: contraseña aleatoria imposible de adivinar (entra solo con Google
      // o, más adelante, restableciendo la contraseña).
      const hash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
      const username = await this._usernameLibre(g.email);
      const nombre = (g.nombre || username).slice(0, 100);
      user = await this.userRepository.create(g.email, hash, nombre, username);
      nuevo = true;
    }

    if (user.activo === false) throw new AppError('AUTH_ACCOUNT_DISABLED');

    // Foto de perfil de Google: solo se guarda una URL https de tamaño razonable,
    // y solo si cambió (así no se escribe en la base en cada inicio de sesión).
    // Si el usuario eligió un avatar del catálogo, se respeta y NO se pisa con la de Google.
    const foto = fotoValida(g.foto);
    if (foto && !esAvatar(user.foto_url) && foto !== user.foto_url) {
      await this.userRepository.setFoto(user.uid, foto);
      user.foto_url = foto;
    }

    // Sesión única
    const sid = crypto.randomUUID();
    await this.userRepository.setSesionId(user.uid, sid);

    const token = jwt.sign(
      { uid: user.uid, email: user.email, sid },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    return {
      msg: nuevo ? 'Cuenta creada con Google' : 'Login exitoso',
      nuevo,
      token,
      user: {
        uid:      user.uid,
        email:    user.email,
        nombre:   user.nombre,
        username: user.username,
        tema:     user.tema || 'claro',
        rol:      user.rol  || 'usuario',
        foto_url: user.foto_url || null,
      },
    };
  }
}

module.exports = LoginGoogleUseCase;