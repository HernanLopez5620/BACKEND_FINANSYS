
class UserRepositoryPort {
  async findByEmail(email)              { throw new Error('No implementado'); }
  async findById(id)                    { throw new Error('No implementado'); }
  async findAll()                       { throw new Error('No implementado'); }
  async create(email, hashedPassword, username) { throw new Error('No implementado'); }
}

module.exports = UserRepositoryPort;
