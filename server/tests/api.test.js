import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';

describe('Health endpoint', () => {
  it('GET /health — возвращает статус', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status');
    expect(res.body).toHaveProperty('database');
  });
});

describe('Authenticated API endpoints', () => {
  let token;

  it('логинимся для получения токена', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@service.ru', password: 'admin123' });

    expect(res.status).toBe(200);
    token = res.body.token;
  });

  it('GET /api/data/profile — получение профиля', async () => {
    const res = await request(app)
      .get('/api/data/profile')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('email', 'admin@service.ru');
    expect(res.body).toHaveProperty('full_name');
    expect(res.body).toHaveProperty('role', 'admin');
  });

  it('PUT /api/data/profile — обновление профиля', async () => {
    const res = await request(app)
      .put('/api/data/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ full_name: 'Администратор Тест' });

    expect(res.status).toBe(200);
    expect(res.body.full_name).toBe('Администратор Тест');

    // возвращаем как было
    await request(app)
      .put('/api/data/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ full_name: 'Администратор' });
  });

  it('GET /api/data/profile — без токена (401)', async () => {
    const res = await request(app).get('/api/data/profile');

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Unauthorized');
  });

  it('GET /api/data/orders — список заказов', async () => {
    const res = await request(app)
      .get('/api/data/orders')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('GET /api/data/customers — список клиентов', async () => {
    const res = await request(app)
      .get('/api/data/customers')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('GET /api/data/technicians — список техников', async () => {
    const res = await request(app)
      .get('/api/data/technicians')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
