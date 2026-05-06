// infrastructure/container.js — inyección de dependencias completa

// Repositorios
const UserPgRepository    = require('./adapters/out/postgres/user.pg.repository');
const GastoPgRepository   = require('./adapters/out/postgres/gasto.pg.repository');

// Casos de uso — usuarios
const RegisterUseCase     = require('../application/use-cases/register.usecase');
const LoginUseCase        = require('../application/use-cases/login.usecase');
const ProfileUseCase      = require('../application/use-cases/profile.usecase');
const GetUsersUseCase     = require('../application/use-cases/get-users.usecase');

// Casos de uso — gastos
const {
  CrearGastoUseCase, ListarGastosUseCase, EliminarGastoUseCase,
  ActualizarGastoUseCase, ResumenMesUseCase, PorCategoriaUseCase,
  ComparacionMensualUseCase
} = require('../application/use-cases/gastos/gastos.usecase');

// Controladores
const UserController      = require('./adapters/in/http/user.controller');
const GastoController     = require('./adapters/in/http/gasto.controller');

// Routers
const createUserRouter    = require('./adapters/in/http/user.routes');
const createGastoRouter   = require('./adapters/in/http/gasto.routes');

// 1. Repositorios
const userRepository  = new UserPgRepository();
const gastoRepository = new GastoPgRepository();

// 2. Casos de uso usuarios
const registerUseCase  = new RegisterUseCase(userRepository);
const loginUseCase     = new LoginUseCase(userRepository);
const profileUseCase   = new ProfileUseCase(userRepository);
const getUsersUseCase  = new GetUsersUseCase(userRepository);

// 3. Casos de uso gastos
const crearGastoUseCase         = new CrearGastoUseCase(gastoRepository);
const listarGastosUseCase       = new ListarGastosUseCase(gastoRepository);
const eliminarGastoUseCase      = new EliminarGastoUseCase(gastoRepository);
const actualizarGastoUseCase    = new ActualizarGastoUseCase(gastoRepository);
const resumenMesUseCase         = new ResumenMesUseCase(gastoRepository);
const porCategoriaUseCase       = new PorCategoriaUseCase(gastoRepository);
const comparacionMensualUseCase = new ComparacionMensualUseCase(gastoRepository);

// 4. Controladores
const userController = new UserController({ registerUseCase, loginUseCase, profileUseCase, getUsersUseCase });
const gastoController = new GastoController({
  crearGastoUseCase, listarGastosUseCase, eliminarGastoUseCase,
  actualizarGastoUseCase, resumenMesUseCase, porCategoriaUseCase,
  comparacionMensualUseCase
});

// 5. Routers
const userRouter  = createUserRouter(userController);
const gastoRouter = createGastoRouter(gastoController);

module.exports = { userRouter, gastoRouter };
