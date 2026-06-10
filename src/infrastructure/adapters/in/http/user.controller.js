// infrastructure/adapters/in/http/user.controller.js
// Adaptador de ENTRADA — traduce HTTP a casos de uso.
// Solo maneja req/res. Toda la lógica está en los casos de uso.

class UserController {
  constructor({ registerUseCase, loginUseCase, profileUseCase, getUsersUseCase, 
              updateProfileUseCase, checkUsernameUseCase,
              forgotPasswordUseCase, resetPasswordUseCase }) { // ← nuevos
  this.registerUseCase       = registerUseCase;
  this.loginUseCase          = loginUseCase;
  this.profileUseCase        = profileUseCase;
  this.getUsersUseCase       = getUsersUseCase;
  this.updateProfileUseCase  = updateProfileUseCase;
  this.checkUsernameUseCase  = checkUsernameUseCase;
  this.forgotPasswordUseCase = forgotPasswordUseCase; // ← nuevo
  this.resetPasswordUseCase  = resetPasswordUseCase;  // ← nuevo
    }

  register = async (req, res) => {
    try {
      const result = await this.registerUseCase.execute(req.body);
      return res.status(201).json({ ok: true, ...result });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ ok: false, msg: error.message });
    }
  };

  login = async (req, res) => {
    try {
      const result = await this.loginUseCase.execute(req.body);
      return res.json({ ok: true, ...result });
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
    console.error('[UPDATE PROFILE] Error:', error.message); // ← agregar
    return res.status(error.statusCode || 500).json({ ok: false, msg: error.message });
  }
};

  getUsers = async (req, res) => {
    try {
      const users = await this.getUsersUseCase.execute();
      return res.json({ ok: true, users });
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
}

module.exports = UserController;


