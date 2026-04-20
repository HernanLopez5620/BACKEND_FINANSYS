
class User {
  constructor({ uid, email, username, password, created_at }) {
    this.uid        = uid;
    this.email      = email;
    this.username   = username;
    this.password   = password;
    this.created_at = created_at;
  }

  toSafeObject() {
    const { password, ...safe } = this;
    return safe;
  }
}

module.exports = User;