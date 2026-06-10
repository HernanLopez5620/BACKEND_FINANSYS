// infrastructure/container.js — inyección de dependencias completa

// Repositorios
// infrastructure/container.js
const UserPgRepository      = require('./adapters/out/postgres/user.pg.repository');
const GastoPgRepository     = require('./adapters/out/postgres/gasto.pg.repository');
const RegisterUseCase       = require('../application/use-cases/register.usecase');
const LoginUseCase          = require('../application/use-cases/login.usecase');
const ProfileUseCase        = require('../application/use-cases/profile.usecase');
const GetUsersUseCase       = require('../application/use-cases/get-users.usecase');
const UpdateProfileUseCase  = require('../application/use-cases/update-profile.usecase');
const CheckUsernameUseCase  = require('../application/use-cases/check-username.usecase');
const ForgotPasswordUseCase = require('../application/use-cases/forgot-password.usecase');
const ResetPasswordUseCase  = require('../application/use-cases/reset-password.usecase');
const {
  CrearGastoUseCase, ListarGastosUseCase, EliminarGastoUseCase,
  ActualizarGastoUseCase, ResumenMesUseCase, PorCategoriaUseCase,
  ComparacionMensualUseCase
} = require('../application/use-cases/gastos/gastos.usecase');
const UserController  = require('./adapters/in/http/user.controller');
const GastoController = require('./adapters/in/http/gasto.controller');
const createUserRouter  = require('./adapters/in/http/user.routes');
const createGastoRouter = require('./adapters/in/http/gasto.routes');

const userRepository  = new UserPgRepository();
const gastoRepository = new GastoPgRepository();

const registerUseCase       = new RegisterUseCase(userRepository);
const loginUseCase          = new LoginUseCase(userRepository);
const profileUseCase        = new ProfileUseCase(userRepository);
const getUsersUseCase       = new GetUsersUseCase(userRepository);
const updateProfileUseCase  = new UpdateProfileUseCase(userRepository);
const checkUsernameUseCase  = new CheckUsernameUseCase(userRepository);
const forgotPasswordUseCase = new ForgotPasswordUseCase(userRepository);
const resetPasswordUseCase  = new ResetPasswordUseCase(userRepository);

const crearGastoUseCase         = new CrearGastoUseCase(gastoRepository);
const listarGastosUseCase       = new ListarGastosUseCase(gastoRepository);
const eliminarGastoUseCase      = new EliminarGastoUseCase(gastoRepository);
const actualizarGastoUseCase    = new ActualizarGastoUseCase(gastoRepository);
const resumenMesUseCase         = new ResumenMesUseCase(gastoRepository);
const porCategoriaUseCase       = new PorCategoriaUseCase(gastoRepository);
const comparacionMensualUseCase = new ComparacionMensualUseCase(gastoRepository);

const userController = new UserController({
  registerUseCase, loginUseCase, profileUseCase,
  getUsersUseCase, updateProfileUseCase, checkUsernameUseCase,
  forgotPasswordUseCase,
  resetPasswordUseCase,
});

const gastoController = new GastoController({
  crearGastoUseCase, listarGastosUseCase, eliminarGastoUseCase,
  actualizarGastoUseCase, resumenMesUseCase, porCategoriaUseCase,
  comparacionMensualUseCase
});

const userRouter  = createUserRouter(userController);
const gastoRouter = createGastoRouter(gastoController);

module.exports = { userRouter, gastoRouter };