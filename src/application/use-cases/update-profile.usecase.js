// application/use-cases/update-profile.usecase.js
const { AppError } = require('../../shared/app-error');
const { esAvatarValido } = require('../../domain/avatares');

class UpdateProfileUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute(uid, { nombre, username, password, foto_url } = {}) {
    const cambiaFoto = foto_url !== undefined;

    if (!nombre && !username && !password && !cambiaFoto) {
      throw new AppError('VALIDATION_NOTHING_TO_UPDATE');
    }

    // Foto: solo se permite un avatar del catálogo, o null/'' para quitarlo.
    // Nunca se aceptan direcciones web arbitrarias.
    let foto;
    if (cambiaFoto) {
      if (foto_url === null || foto_url === '') {
        foto = null;
      } else if (esAvatarValido(foto_url)) {
        foto = foto_url;
      } else {
        throw new AppError('VALIDATION_AVATAR_INVALID');
      }
    }

    const user = await this.userRepository.updateProfile(uid, {
      nombre, username, password, foto_url: foto,
    });
    if (!user) {
      throw new AppError('AUTH_USER_NOT_FOUND');
    }
    return user;
  }
}

module.exports = UpdateProfileUseCase;