import { expect } from 'chai';
import request from 'supertest';
import app from '../src/index.js';
import { connectDB } from '../src/config/db.js';
import User from '../src/models/User.js';
import Trip from '../src/models/Trip.js';
import Expense from '../src/models/Expense.js';
import Settlement from '../src/models/Settlement.js';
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
        budget: 500,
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

  it('7b. Debe fallar con 400 si el presupuesto es 0, decimal o negativo', async () => {
    for (const invalidBudget of [0, -50, 99.95]) {
      const res = await request(app)
        .post('/api/trips')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          title: 'Viaje Presupuesto Inválido',
          destination: 'Lisboa',
          budget: invalidBudget,
        });

      expect(res.status).to.equal(400);
      expect(res.body.message).to.equal(ERROR_MESSAGES.TRIP.INVALID_BUDGET);
    }
  });

  it('7c. Debe autocompletar startDate con endDate cuando solo se envía endDate', async () => {
    const res = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Viaje Solo Fecha Fin',
        destination: 'Oporto',
        budget: 400,
        endDate: '2026-11-20',
      });

    expect(res.status).to.equal(201);
    expect(res.body.startDate.slice(0, 10)).to.equal('2026-11-20');
    expect(res.body.endDate.slice(0, 10)).to.equal('2026-11-20');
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
  describe('Gestión de miembros: expulsión y salida voluntaria', () => {
    let memberTripId = '';
    let memberId = '';
    let expenseId = '';

    before(async () => {
      // Obtener ID del usuario secundario (intruderUser actúa aquí como miembro invitado)
      const resMe = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${intruderToken}`);
      memberId = resMe.body._id;

      // Crear un viaje con ambos usuarios dentro (owner + member)
      const trip = await Trip.create({
        title: 'Test Trip Miembros',
        destination: 'Praga',
        budget: 900,
        owner: ownerId,
        members: [
          { user: ownerId, role: 'owner' },
          { user: memberId, role: 'member' },
        ],
      });
      memberTripId = trip._id.toString();

      // Registrar un gasto compartido de 40 € pagado por el owner (member debe 20 €)
      const resExpense = await request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          tripId: memberTripId,
          title: 'Cena compartida',
          amount: 40,
          category: 'food',
          expenseType: 'shared',
          splitType: 'equal',
        });
      expenseId = resExpense.body._id;
    });

    after(async () => {
      await Settlement.deleteMany({ trip: memberTripId });
      await Expense.deleteMany({ trip: memberTripId });
      await Trip.deleteMany({ _id: memberTripId });
    });

    it('12. DELETE /api/trips/:id/members/:userId debe impedir al owner expulsarse a sí mismo (400)', async () => {
      const res = await request(app)
        .delete(`/api/trips/${memberTripId}/members/${ownerId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).to.equal(400);
      expect(res.body.message).to.equal(ERROR_MESSAGES.TRIP.FORBIDDEN_REMOVE_OWNER);
    });

    it('13. POST /api/trips/:id/leave debe impedir al owner abandonar su propio viaje (400)', async () => {
      const res = await request(app)
        .post(`/api/trips/${memberTripId}/leave`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).to.equal(400);
      expect(res.body.message).to.equal(ERROR_MESSAGES.TRIP.FORBIDDEN_REMOVE_OWNER);
    });

    it('14. DELETE /api/trips/:id/members/:userId debe bloquear con 403 si quien expulsa no es el owner', async () => {
      const res = await request(app)
        .delete(`/api/trips/${memberTripId}/members/${ownerId}`)
        .set('Authorization', `Bearer ${intruderToken}`);

      expect(res.status).to.equal(403);
      expect(res.body.message).to.equal(ERROR_MESSAGES.TRIP.FORBIDDEN_MANAGE_MEMBERS);
    });

    it('15. DELETE /api/trips/:id/members/:userId debe bloquear con 400 si el miembro tiene deudas pendientes', async () => {
      const res = await request(app)
        .delete(`/api/trips/${memberTripId}/members/${memberId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).to.equal(400);
      expect(res.body.message).to.equal(ERROR_MESSAGES.TRIP.PENDING_SETTLEMENTS);
    });

    it('16. POST /api/trips/:id/leave debe bloquear con 400 si el miembro intenta salir con deudas pendientes', async () => {
      const res = await request(app)
        .post(`/api/trips/${memberTripId}/leave`)
        .set('Authorization', `Bearer ${intruderToken}`);

      expect(res.status).to.equal(400);
      expect(res.body.message).to.equal(ERROR_MESSAGES.TRIP.PENDING_SETTLEMENTS);
    });

    it('17. POST /api/trips/:id/leave debe permitir abandonar el viaje una vez saldada la deuda', async () => {
      // Saldar los 20 € pendientes mediante una liquidación
      const resSettle = await request(app)
        .post('/api/settlements')
        .set('Authorization', `Bearer ${intruderToken}`)
        .send({
          tripId: memberTripId,
          from: memberId,
          to: ownerId,
          amount: 20,
          paymentMethod: 'bizum',
        });
      expect(resSettle.status).to.equal(201);

      // Ahora el miembro sí puede salir del viaje
      const resLeave = await request(app)
        .post(`/api/trips/${memberTripId}/leave`)
        .set('Authorization', `Bearer ${intruderToken}`);

      expect(resLeave.status).to.equal(200);
      expect(resLeave.body.tripId).to.equal(memberTripId);

      // Verificar que ya no aparece en trip.members
      const resTrip = await request(app)
        .get(`/api/trips/${memberTripId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(resTrip.body.members).to.have.lengthOf(1);
    });

    it('18. DELETE /api/trips/:id/members/:userId debe permitir al owner expulsar a un miembro con saldo a cero', async () => {
      // Volvemos a añadir al miembro (con saldo 0 porque los gastos y pagos previos ya cuadraban)
      await Trip.findByIdAndUpdate(memberTripId, {
        $push: { members: { user: memberId, role: 'member' } },
      });

      const resRemove = await request(app)
        .delete(`/api/trips/${memberTripId}/members/${memberId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(resRemove.status).to.equal(200);
      expect(resRemove.body.trip.members).to.have.lengthOf(1);
    });
  });
});