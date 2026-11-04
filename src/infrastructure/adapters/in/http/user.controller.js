// infrastructure/adapters/in/http/user.controller.js
// Adaptador de ENTRADA — traduce HTTP a casos de uso.
// Solo maneja req/res. Toda la lógica está en los casos de uso.

// infrastructure/adapters/in/http/user.controller.js
class UserController {
  constructor({ registerUseCase, loginUseCase, profileUseCase, getUsersUseCase,
                updateProfileUseCase, checkUsernameUseCase,
                forgotPasswordUseCase, resetPasswordUseCase, updateTemaUseCase,
                logoutUseCase, backupUseCase, loginGoogleUseCase }) {
    this.registerUseCase       = registerUseCase;
    this.loginUseCase          = loginUseCase;
    this.profileUseCase        = profileUseCase;
    this.getUsersUseCase       = getUsersUseCase;
    this.updateProfileUseCase  = updateProfileUseCase;
    this.checkUsernameUseCase  = checkUsernameUseCase;
    this.forgotPasswordUseCase = forgotPasswordUseCase;
    this.resetPasswordUseCase  = resetPasswordUseCase;
    this.updateTemaUseCase     = updateTemaUseCase;
    this.logoutUseCase         = logoutUseCase;
    this.backupUseCase         = backupUseCase;
    this.loginGoogleUseCase    = loginGoogleUseCase;
  }

  register = async (req, res) => {
    try {
      const result = await this.registerUseCase.execute(req.body);
      req.uid = result.user.uid; // para que el log quede atribuido al usuario
      return res.status(201).json({ ok: true, ...result });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ ok: false, msg: error.message });
    }
  };

  login = async (req, res) => {
    try {
      const result = await this.loginUseCase.execute(req.body);
      req.uid = result.user.uid; // para que el log quede atribuido al usuario
      return res.json({ ok: true, ...result });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ ok: false, msg: error.message });
    }
  };

  // Inicio de sesión / registro con Google (recibe el ID token de Google)
  loginGoogle = async (req, res) => {
    try {
      const result = await this.loginGoogleUseCase.execute(req.body || {});
      req.uid = result.user.uid; // para que el log quede atribuido al usuario
      return res.json({ ok: true, ...result });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ ok: false, msg: error.message });
    }
  };

  // Descarga la copia de seguridad (JSON) de los datos del usuario autenticado
  backup = async (req, res) => {
    try {
      const { buffer, mime, nombreArchivo } = await this.backupUseCase.execute({ userId: req.uid });
      res.setHeader('Content-Type', mime);
      res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);
      res.setHeader('Content-Length', buffer.length);
      res.setHeader('Cache-Control', 'no-store');
      return res.send(buffer);
    } catch (error) {
      return res.status(error.statusCode || 500).json({ ok: false, msg: error.message });
    }
  };

  profile = async (req, res) => {
    try {
      const user = await this.profileUseCase.execute(req.email);
      return res.json({ ok: true, user });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ ok: false, msg: error.message });
    }
  };

  updateProfile = async (req, res) => {
    try {
      const user = await this.updateProfileUseCase.execute(req.uid, req.body);
      return res.json({ ok: true, user });
    } catch (error) {
      console.error('[UPDATE PROFILE] Error:', error.message);
      return res.status(error.statusCode || 500).json({ ok: false, msg: error.message });
    }
  };

  checkUsername = async (req, res) => {
    try {
      const { username } = req.params;
      const regex = /^[a-zA-Z0-9_]{3,20}$/;
      if (!regex.test(username)) {
        return res.json({ ok: true, disponible: false, msg: 'Solo letras, números y _ (3-20 caracteres)' });
      }
      const existe = await this.checkUsernameUseCase.execute(username);
      return res.json({ ok: true, disponible: !existe, msg: !existe ? 'Usuario disponible' : 'Usuario ya está en uso' });
    } catch (error) {
      return res.status(500).json({ ok: false, msg: error.message });
    }
  };

  forgotPassword = async (req, res) => {
    try {
      const result = await this.forgotPasswordUseCase.execute(req.body);
      return res.json({ ok: true, ...result });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ ok: false, msg: error.message });
    }
  };

  resetPassword = async (req, res) => {
    try {
      const result = await this.resetPasswordUseCase.execute(req.body);
      return res.json({ ok: true, ...result });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ ok: false, msg: error.message });
    }
  };

  updateTema = async (req, res) => {
    try {
      const { tema } = req.body;
      const user = await this.updateTemaUseCase.execute(req.uid, tema);
      return res.json({ ok: true, user });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ ok: false, msg: error.message });
    }
  };

  // Cierra la sesión activa en el servidor (invalida el token)
  logout = async (req, res) => {
    try {
      await this.logoutUseCase.execute(req.uid, req.sid);
      return res.json({ ok: true, msg: 'Sesión cerrada' });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ ok: false, msg: error.message });
    }
  };

  // Verificación liviana: si llega hasta aquí, la sesión sigue siendo la activa
  session = (req, res) => res.json({ ok: true });

  getUsers = async (req, res) => {
    try {
      const users = await this.getUsersUseCase.execute();
      return res.json({ ok: true, users });
    } catch (error) {
      return res.status(500).json({ ok: false, msg: error.message });
    }
  };
}

module.exports = UserController;