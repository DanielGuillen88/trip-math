import { expect } from 'chai';
import request from 'supertest';
import app from '../src/index.js';
import { connectDB } from '../src/config/db.js';
import User from '../src/models/User.js';
import Trip from '../src/models/Trip.js';
import { ERROR_MESSAGES } from '@trip-math/com';

describe('Trip Math API - Gestión de Viajes (/api/trips)', () => {
  let ownerToken = '';
  let ownerId = '';
  let intruderToken = '';
  let createdTripId = '';

  const ownerUser = {
    name: 'Daniel Owner',
    email: 'owner.trip@tripmath.es',
    phone: '611 11 11 11',
    password: 'Password123',
  };

  const intruderUser = {
    name: 'Usuario Intruso',
    email: 'intruder.trip@tripmath.es',
    phone: '622 22 22 22',
    password: 'Password123',
  };

  before(async () => {
    await connectDB();

    // Limpiar posibles restos de ejecuciones anteriores
    await User.deleteMany({ email: { $in: [ownerUser.email, intruderUser.email] } });
    await Trip.deleteMany({ title: { $regex: /^Test Trip/ } });

    // Registrar ambos usuarios y guardar sus tokens
    const resOwner = await request(app).post('/api/auth/register').send(ownerUser);
    ownerToken = resOwner.body.token;
    ownerId = resOwner.body._id;

    const resIntruder = await request(app).post('/api/auth/register').send(intruderUser);
    intruderToken = resIntruder.body.token;
  });

  after(async () => {
    await Trip.deleteMany({ owner: ownerId });
    await User.deleteMany({ email: { $in: [ownerUser.email, intruderUser.email] } });
    // await mongoose.connection.close();
  });

  it('1. POST /api/trips debe bloquear el acceso con 401 si no hay token', async () => {
    const res = await request(app)
      .post('/api/trips')
      .send({ title: 'Test Trip Sin Token', destination: 'China' });

    expect(res.status).to.equal(401);
    expect(res.body.message).to.equal(ERROR_MESSAGES.AUTH.NOT_AUTHORIZED);
  });

  it('2. POST /api/trips debe fallar con 400 si falta el título o el destino', async () => {
    const res = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'Test Trip Incompleto' }); // Falta destination

    expect(res.status).to.equal(400);
    expect(res.body.message).to.equal(ERROR_MESSAGES.TRIP.MISSING_FIELDS);
  });

  it('3. POST /api/trips debe fallar con 400 si el presupuesto es negativo', async () => {
    const res = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Test Trip Presupuesto Mal',
        destination: 'Bali',
        budget: -50,
      });

    expect(res.status).to.equal(400);
    expect(res.body.message).to.equal(ERROR_MESSAGES.TRIP.INVALID_BUDGET);
  });

  it('4. POST /api/trips debe fallar con 400 si endDate es anterior a startDate', async () => {
    const res = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Test Trip Fechas Mal',
        destination: 'New York',
        startDate: '2026-10-15',
        endDate: '2026-10-10',
      });

    expect(res.status).to.equal(400);
    expect(res.body.message).to.equal(ERROR_MESSAGES.TRIP.INVALID_DATES);
  });

  it('5. POST /api/trips debe crear el viaje correctamente y asignar al creador como owner en members', async () => {
    const res = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Test Trip Japón 2026',
        destination: 'Japon',
        description: 'Ruta de 12 días',
        startDate: '2026-11-01',
        endDate: '2026-11-12',
        budget: 2500,
        currency: 'EUR',
      });

    expect(res.status).to.equal(201);
    expect(res.body.title).to.equal('Test Trip Japón 2026');
    expect(res.body.destination).to.equal('Japon');
    expect(res.body.budget).to.equal(2500);
    expect(res.body.owner._id).to.equal(ownerId);
    expect(res.body.members).to.be.an('array').with.lengthOf(1);
    expect(res.body.members[0].user._id).to.equal(ownerId);
    expect(res.body.members[0].role).to.equal('owner');

    createdTripId = res.body._id;
  });

  it('6. GET /api/trips debe listar los viajes del creador pero devolver [] a un usuario sin viajes', async () => {
    const resOwner = await request(app)
      .get('/api/trips')
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(resOwner.status).to.equal(200);
    expect(resOwner.body).to.be.an('array').with.lengthOf(1);
    expect(resOwner.body[0]._id).to.equal(createdTripId);

    const resIntruder = await request(app)
      .get('/api/trips')
      .set('Authorization', `Bearer ${intruderToken}`);

    expect(resIntruder.status).to.equal(200);
    expect(resIntruder.body).to.be.an('array').with.lengthOf(0);
  });

  it('7. GET /api/trips/:id debe devolver el viaje al miembro y bloquear con 403 a un intruso', async () => {
    const resOwner = await request(app)
      .get(`/api/trips/${createdTripId}`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(resOwner.status).to.equal(200);
    expect(resOwner.body._id).to.equal(createdTripId);

    const resIntruder = await request(app)
      .get(`/api/trips/${createdTripId}`)
      .set('Authorization', `Bearer ${intruderToken}`);

    expect(resIntruder.status).to.equal(403);
    expect(resIntruder.body.message).to.equal(ERROR_MESSAGES.TRIP.FORBIDDEN_ACCESS);
  });

  it('8. PUT /api/trips/:id debe bloquear con 403 si intenta editar alguien que no es el owner', async () => {
    const res = await request(app)
      .put(`/api/trips/${createdTripId}`)
      .set('Authorization', `Bearer ${intruderToken}`)
      .send({ title: 'Viaje Hackeado' });

    expect(res.status).to.equal(403);
    expect(res.body.message).to.equal(ERROR_MESSAGES.TRIP.FORBIDDEN_EDIT);
  });

  it('9. PUT /api/trips/:id debe permitir al owner actualizar destino y presupuesto', async () => {
    const res = await request(app)
      .put(`/api/trips/${createdTripId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        destination: 'Tokio, Kioto y Osaka',
        budget: 3000,
      });

    expect(res.status).to.equal(200);
    expect(res.body.destination).to.equal('Tokio, Kioto y Osaka');
    expect(res.body.budget).to.equal(3000);
  });

  it('10. DELETE /api/trips/:id debe bloquear con 403 si intenta borrar alguien que no es el owner', async () => {
    const res = await request(app)
      .delete(`/api/trips/${createdTripId}`)
      .set('Authorization', `Bearer ${intruderToken}`);

    expect(res.status).to.equal(403);
    expect(res.body.message).to.equal(ERROR_MESSAGES.TRIP.FORBIDDEN_DELETE);
  });

  it('11. DELETE /api/trips/:id debe permitir al owner eliminar el viaje y devolver 404 después', async () => {
    const resDelete = await request(app)
      .delete(`/api/trips/${createdTripId}`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(resDelete.status).to.equal(200);
    expect(resDelete.body._id).to.equal(createdTripId);

    const resGetAfter = await request(app)
      .get(`/api/trips/${createdTripId}`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(resGetAfter.status).to.equal(404);
    expect(resGetAfter.body.message).to.equal(ERROR_MESSAGES.TRIP.NOT_FOUND);
  });
});