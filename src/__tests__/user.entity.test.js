// src/__tests__/user.entity.test.js
// Pruebas unitarias de la entidad User

const User = require('../domain/entities/user.entity');

describe('User Entity', () => {
  const userData = {
    uid:        1,
    email:      'test@gmail.com',
    username:   'carlos',
    password:   'hash_secreto',
    created_at: new Date(),
  };

  test('debe crear una entidad User correctamente', () => {
    const user = new User(userData);
    expect(user.uid).toBe(1);
    expect(user.email).toBe('test@gmail.com');
    expect(user.username).toBe('carlos');
  });

  test('toSafeObject debe excluir el password', () => {
    const user = new User(userData);
    const safe = user.toSafeObject();

    expect(safe).not.toHaveProperty('password');
    expect(safe).toHaveProperty('email');
    expect(safe).toHaveProperty('uid');
  });
});
