import { expect } from 'chai';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/index.js';
import { connectDB } from '../src/config/db.js';
import User from '../src/models/User.js';
import { ERROR_MESSAGES } from '@trip-math/com';

describe('Trip Math API - Autenticación (/api/auth)', () => {
  let authToken = '';

  const testUser = {
    name: 'Daniel Guillen',
    email: 'daniel.test@tripmath.es',
    phone: '612 34 56 78', // Con espacios para probar la normalización a +34612345678
    password: 'Password123',
  };

  // Conectar a MongoDB y limpiar usuarios de prueba antes de empezar
  before(async () => {
    await connectDB();
    await User.deleteMany({ email: testUser.email });
  });

  // Limpiar y cerrar conexión al terminar la suite
  after(async () => {
    await User.deleteMany({ email: testUser.email });
    await mongoose.connection.close();
  });

  it('1. GET /api/health debe responder 200 OK', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).to.equal(200);
    expect(res.body.status).to.equal('ok');
  });

  it('2. POST /api/auth/register debe registrar usuario, normalizar teléfono a +34 y devolver token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(testUser);

    expect(res.status).to.equal(201);
    expect(res.body).to.have.property('token');
    expect(res.body.phone).to.equal('+34612345678');
    expect(res.body).to.not.have.property('password');
  });

  it('3. POST /api/auth/register debe fallar con 400 si el teléfono ya existe', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Otro Usuario',
        email: 'otro@tripmath.es',
        phone: '0034612345678', // Mismo teléfono escrito con 0034
        password: 'Password123',
      });

    expect(res.status).to.equal(400);
    expect(res.body.message).to.equal(ERROR_MESSAGES.AUTH.PHONE_ALREADY_EXISTS);
  });

  it('4. POST /api/auth/register debe fallar con 400 si el nombre no tiene apellido', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Daniel',
        email: 'solo.nombre@tripmath.es',
        phone: '699887766',
        password: 'Password123',
      });

    expect(res.status).to.equal(400);
    expect(res.body.message).to.equal(ERROR_MESSAGES.AUTH.INVALID_FULL_NAME);
  });

  it('5. POST /api/auth/login debe permitir iniciar sesión con teléfono (formato 0034) y devolver token', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        phone: '0034612345678',
        password: testUser.password,
      });

    expect(res.status).to.equal(200);
    expect(res.body).to.have.property('token');
    expect(res.body.email).to.equal(testUser.email);

    authToken = res.body.token;
  });

  it('6. POST /api/auth/login debe devolver 401 con contraseña incorrecta', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        phone: '612345678',
        password: 'WrongPassword',
      });

    expect(res.status).to.equal(401);
    expect(res.body.message).to.equal(ERROR_MESSAGES.AUTH.INVALID_CREDENTIALS);
  });

  it('7. GET /api/auth/me debe devolver los datos del usuario con Bearer token válido', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).to.equal(200);
    expect(res.body.name).to.equal(testUser.name);
    expect(res.body.phone).to.equal('+34612345678');
  });

  it('8. GET /api/auth/me debe bloquear el acceso con 401 si no hay token', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).to.equal(401);
    expect(res.body.message).to.equal(ERROR_MESSAGES.AUTH.NOT_AUTHORIZED);
  });
});