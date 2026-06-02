import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';

let adminToken;

describe('Auth endpoints', () => {
  it('POST /api/auth/login — успешный вход админа', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@service.ru', password: 'admin123' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.email).toBe('admin@service.ru');
    expect(res.body.user.role).toBe('admin');

    adminToken = res.body.token;
  });

  it('POST /api/auth/login — неверный пароль', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@service.ru', password: 'wrong' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });

  it('POST /api/auth/login — отсутствует email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ password: 'admin123' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Email and password are required');
  });

  it('GET /api/auth/me — с валидным токеном', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('admin@service.ru');
  });

  it('GET /api/auth/me — без токена', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Unauthorized');
  });

  it('POST /api/auth/register — создание нового пользователя', async () => {
    const email = `test_${Date.now()}@example.com`;
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email, password: 'test123', fullName: 'Тестовый Пользователь' });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.email).toBe(email);
    expect(res.body.user.role).toBe('user');
  });

  it('POST /api/auth/register — дубликат email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'admin@service.ru', password: 'test123', fullName: 'Admin Dupe' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('User already exists');
  });

  it('POST /api/auth/register — короткий пароль', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'short@example.com', password: '123', fullName: 'Short Pwd' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Password must be at least 6 characters');
  });
});
