
// Contenedor de dependencias — el único lugar donde todo se conecta

// Adaptador de salida (base de datos)
const UserPgRepository  = require('./adapters/out/postgres/user.pg.repository');


const RegisterUseCase   = require('../application/use-cases/register.usecase');
const LoginUseCase      = require('../application/use-cases/login.usecase');
const ProfileUseCase    = require('../application/use-cases/profile.usecase');
const GetUsersUseCase   = require('../application/use-cases/get-users.usecase');


const UserController    = require('./adapters/in/http/user.controller');
const createUserRouter  = require('./adapters/in/http/user.routes');


const userRepository = new UserPgRepository();


const registerUseCase  = new RegisterUseCase(userRepository);
const loginUseCase     = new LoginUseCase(userRepository);
const profileUseCase   = new ProfileUseCase(userRepository);
const getUsersUseCase  = new GetUsersUseCase(userRepository);


const userController = new UserController({
  registerUseCase,
  loginUseCase,
  profileUseCase,
  getUsersUseCase,
});

// 4. Crear router con el controlador listo
const userRouter = createUserRouter(userController);

module.exports = { userRouter };
