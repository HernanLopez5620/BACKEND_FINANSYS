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
const UpdateTemaUseCase = require('../application/use-cases/update-tema.usecase');
const LogoutUseCase    = require('../application/use-cases/logout.usecase');
const AdminPgRepository = require('./adapters/out/postgres/admin.pg.repository');
const { ResumenAdminUseCase, ListarUsuariosAdminUseCase, ListarLogsAdminUseCase } = require('../application/use-cases/admin.usecase');
const AdminController   = require('./adapters/in/http/admin.controller');
const EstadisticasPgRepository = require('./adapters/out/postgres/estadisticas.pg.repository');
const { EstadisticasAdminUseCase } = require('../application/use-cases/estadisticas-admin.usecase');
const { ExportarEstadisticasUseCase } = require('../application/use-cases/exportar-estadisticas.usecase');
const EstadisticasPdfExporter   = require('./adapters/out/export/estadisticas-pdf.exporter');
const EstadisticasExcelExporter = require('./adapters/out/export/estadisticas-excel.exporter');
const { generarGraficos }       = require('./adapters/out/export/estadisticas-charts');
const ExportarReporteUseCase = require('../application/use-cases/exportar-reporte.usecase');
const PdfExporter       = require('./adapters/out/export/pdf.exporter');
const ExcelExporter     = require('./adapters/out/export/excel.exporter');
const BackupUseCase    = require('../application/use-cases/backup.usecase');
const BackupPgRepository = require('./adapters/out/postgres/backup.pg.repository');
const LoginGoogleUseCase   = require('../application/use-cases/login-google.usecase');
const GoogleVerifierService = require('./adapters/out/external/google-verifier.service');
const createAdminRouter = require('./adapters/in/http/admin.routes');

const {
  CrearGastoUseCase, ListarGastosUseCase, EliminarGastoUseCase,
  ActualizarGastoUseCase, ResumenMesUseCase, PorCategoriaUseCase,
  ComparacionMensualUseCase
} = require('../application/use-cases/gastos.usecase');
const UserController  = require('./adapters/in/http/user.controller');
const GastoController = require('./adapters/in/http/gasto.controller');
const createUserRouter  = require('./adapters/in/http/user.routes');
const createGastoRouter = require('./adapters/in/http/gastos.routes');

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
const updateTemaUseCase = new UpdateTemaUseCase(userRepository);
const logoutUseCase     = new LogoutUseCase(userRepository);


const crearGastoUseCase         = new CrearGastoUseCase(gastoRepository);
const listarGastosUseCase       = new ListarGastosUseCase(gastoRepository);
const eliminarGastoUseCase      = new EliminarGastoUseCase(gastoRepository);
const actualizarGastoUseCase    = new ActualizarGastoUseCase(gastoRepository);
const resumenMesUseCase         = new ResumenMesUseCase(gastoRepository);
const porCategoriaUseCase       = new PorCategoriaUseCase(gastoRepository);
const comparacionMensualUseCase = new ComparacionMensualUseCase(gastoRepository);



const backupUseCase = new BackupUseCase({ backupRepository: new BackupPgRepository() });

const loginGoogleUseCase = new LoginGoogleUseCase({
  userRepository,
  googleVerifier: new GoogleVerifierService(),
});

const userController = new UserController({
  registerUseCase, loginUseCase, profileUseCase,
  getUsersUseCase, updateProfileUseCase, checkUsernameUseCase,
  forgotPasswordUseCase,
  resetPasswordUseCase,
  updateTemaUseCase,
  logoutUseCase,
  backupUseCase,
  loginGoogleUseCase,
});

const exportarReporteUseCase = new ExportarReporteUseCase({
  gastoRepository,
  userRepository,
  exporters: { pdf: new PdfExporter(), xlsx: new ExcelExporter() },
});

const gastoController = new GastoController({
  crearGastoUseCase, listarGastosUseCase, eliminarGastoUseCase,
  actualizarGastoUseCase, resumenMesUseCase, porCategoriaUseCase,
  comparacionMensualUseCase, exportarReporteUseCase
});

const adminRepository = new AdminPgRepository();
const estadisticasAdminUseCase = new EstadisticasAdminUseCase(new EstadisticasPgRepository());
const exportarEstadisticasUseCase = new ExportarEstadisticasUseCase({
  estadisticasAdminUseCase,
  exporters: { pdf: new EstadisticasPdfExporter(), xlsx: new EstadisticasExcelExporter() },
  graficos: generarGraficos,
});
const adminController = new AdminController({
  resumenAdminUseCase:        new ResumenAdminUseCase(adminRepository),
  listarUsuariosAdminUseCase: new ListarUsuariosAdminUseCase(adminRepository),
  listarLogsAdminUseCase:     new ListarLogsAdminUseCase(adminRepository),
  estadisticasAdminUseCase,
  exportarEstadisticasUseCase,
});

const userRouter  = createUserRouter(userController);
const adminRouter = createAdminRouter(adminController);
const gastoRouter = createGastoRouter(gastoController);

module.exports = { userRouter, gastoRouter, adminRouter };