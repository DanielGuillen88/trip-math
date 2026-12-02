import { expect } from 'chai';
import request from 'supertest';
import app from '../src/index.js';
import { connectDB } from '../src/config/db.js';
import User from '../src/models/User.js';
import Trip from '../src/models/Trip.js';
import Expense from '../src/models/Expense.js';
import Settlement from '../src/models/Settlement.js';
import { ERROR_MESSAGES } from '@trip-math/com';

describe('Trip Math API - Balances y Liquidaciones (/api/settlements)', () => {
  let aliceToken = '';
  let aliceId = '';
  let bobToken = '';
  let bobId = '';
  let charlieToken = '';
  let charlieId = '';
  let outsiderToken = '';
  let tripId = '';
  let createdSettlementId = '';

  const usersData = {
    alice: {
      name: 'Alice Settlement',
      email: 'alice.stl@tripmath.es',
      phone: '671 11 11 11',
      password: 'Password123',
    },
    bob: {
      name: 'Bob Settlement',
      email: 'bob.stl@tripmath.es',
      phone: '672 22 22 22',
      password: 'Password123',
    },
    charlie: {
      name: 'Charlie Settlement',
      email: 'charlie.stl@tripmath.es',
      phone: '673 33 33 33',
      password: 'Password123',
    },
    outsider: {
      name: 'Outsider Settlement',
      email: 'outsider.stl@tripmath.es',
      phone: '674 44 44 44',
      password: 'Password123',
    },
  };

  before(async () => {
    await connectDB();

    await User.deleteMany({
      email: { $in: Object.values(usersData).map((u) => u.email) },
    });
    await Trip.deleteMany({ title: 'Test Trip Liquidaciones' });

    const resAlice = await request(app).post('/api/auth/register').send(usersData.alice);
    aliceToken = resAlice.body.token;
    aliceId = resAlice.body._id;

    const resBob = await request(app).post('/api/auth/register').send(usersData.bob);
    bobToken = resBob.body.token;
    bobId = resBob.body._id;

    const resCharlie = await request(app).post('/api/auth/register').send(usersData.charlie);
    charlieToken = resCharlie.body.token;
    charlieId = resCharlie.body._id;

    const resOutsider = await request(app).post('/api/auth/register').send(usersData.outsider);
    outsiderToken = resOutsider.body.token;

    const trip = await Trip.create({
      title: 'Test Trip Liquidaciones',
      destination: 'Berlín',
      budget: 1200,
      owner: aliceId,
      members: [
        { user: aliceId, role: 'owner' },
        { user: bobId, role: 'member' },
        { user: charlieId, role: 'member' },
      ],
    });
    tripId = trip._id.toString();

    // Escenario matemático:
    // 1. Alice paga 90 € compartidos entre los 3 (30 € cada uno) -> Alice +60, Bob -30, Charlie -30
    await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        tripId,
        title: 'Apartamento',
        amount: 90,
        category: 'accommodation',
        expenseType: 'shared',
        splitType: 'equal',
      });

    // 2. Bob paga 30 € compartidos entre los 3 (10 € cada uno) -> Alice +50, Bob -10, Charlie -40
    await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${bobToken}`)
      .send({
        tripId,
        title: 'Transporte',
        amount: 30,
        category: 'transport',
        expenseType: 'shared',
        splitType: 'equal',
      });

    // 3. Charlie registra un gasto personal de 50 € (NO debe afectar a las deudas)
    await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${charlieToken}`)
      .send({
        tripId,
        title: 'Compras personales',
        amount: 50,
        category: 'shopping',
        expenseType: 'personal',
      });
  });

  after(async () => {
    await Settlement.deleteMany({ trip: tripId });
    await Expense.deleteMany({ trip: tripId });
    await Trip.deleteMany({ _id: tripId });
    await User.deleteMany({
      email: { $in: Object.values(usersData).map((u) => u.email) },
    });
  });

  it('1. GET /api/settlements/trip/:tripId debe bloquear con 403 a un usuario ajeno al viaje', async () => {
    const res = await request(app)
      .get(`/api/settlements/trip/${tripId}`)
      .set('Authorization', `Bearer ${outsiderToken}`);

    expect(res.status).to.equal(403);
    expect(res.body.message).to.equal(ERROR_MESSAGES.TRIP.FORBIDDEN_ACCESS);
  });

  it('2. GET /api/settlements/trip/:tripId debe calcular balances exactos y simplificar deudas (ignorando gastos personales)', async () => {
    const res = await request(app)
      .get(`/api/settlements/trip/${tripId}`)
      .set('Authorization', `Bearer ${aliceToken}`);

    expect(res.status).to.equal(200);
    expect(res.body.totalSharedSpent).to.equal(120);

    const byId = Object.fromEntries(
      res.body.memberBalances.map((b) => [b.user._id, b.netBalance])
    );
    expect(byId[aliceId]).to.equal(50);
    expect(byId[bobId]).to.equal(-10);
    expect(byId[charlieId]).to.equal(-40);

    // Transferencias sugeridas: Charlie -> Alice (40 €) y Bob -> Alice (10 €)
    expect(res.body.suggestedSettlements).to.have.lengthOf(2);
    expect(res.body.suggestedSettlements[0].from._id).to.equal(charlieId);
    expect(res.body.suggestedSettlements[0].to._id).to.equal(aliceId);
    expect(res.body.suggestedSettlements[0].amount).to.equal(40);
    expect(res.body.suggestedSettlements[1].from._id).to.equal(bobId);
    expect(res.body.suggestedSettlements[1].to._id).to.equal(aliceId);
    expect(res.body.suggestedSettlements[1].amount).to.equal(10);
  });

  it('3. POST /api/settlements debe fallar con 400 si pagador y receptor son la misma persona o importe <= 0', async () => {
    const resSame = await request(app)
      .post('/api/settlements')
      .set('Authorization', `Bearer ${charlieToken}`)
      .send({
        tripId,
        from: charlieId,
        to: charlieId,
        amount: 20,
      });

    expect(resSame.status).to.equal(400);
    expect(resSame.body.message).to.equal(ERROR_MESSAGES.SETTLEMENT.SAME_USER);

    const resAmount = await request(app)
      .post('/api/settlements')
      .set('Authorization', `Bearer ${charlieToken}`)
      .send({
        tripId,
        from: charlieId,
        to: aliceId,
        amount: 0,
      });

    expect(resAmount.status).to.equal(400);
    expect(resAmount.body.message).to.equal(ERROR_MESSAGES.SETTLEMENT.INVALID_AMOUNT);
  });

  it('4. POST /api/settlements debe registrar el pago y reducir las deudas pendientes en el siguiente cálculo', async () => {
    const resCreate = await request(app)
      .post('/api/settlements')
      .set('Authorization', `Bearer ${charlieToken}`)
      .send({
        tripId,
        from: charlieId,
        to: aliceId,
        amount: 40,
        paymentMethod: 'bizum',
        notes: 'Bizum alojamiento y metro',
      });

    expect(resCreate.status).to.equal(201);
    expect(resCreate.body.amount).to.equal(40);
    expect(resCreate.body.paymentMethod).to.equal('bizum');
    createdSettlementId = resCreate.body._id;

    // Al recalcular, Charlie debe quedar a 0 y solo debe faltar Bob -> Alice (10 €)
    const resBalances = await request(app)
      .get(`/api/settlements/trip/${tripId}`)
      .set('Authorization', `Bearer ${aliceToken}`);

    const byId = Object.fromEntries(
      resBalances.body.memberBalances.map((b) => [b.user._id, b.netBalance])
    );
    expect(byId[aliceId]).to.equal(10);
    expect(byId[bobId]).to.equal(-10);
    expect(byId[charlieId]).to.equal(0);

    expect(resBalances.body.suggestedSettlements).to.have.lengthOf(1);
    expect(resBalances.body.suggestedSettlements[0].from._id).to.equal(bobId);
    expect(resBalances.body.suggestedSettlements[0].amount).to.equal(10);
    expect(resBalances.body.settlementHistory).to.have.lengthOf(1);
  });

  it('5. DELETE /api/settlements/:id debe bloquear a un miembro no implicado (403) y permitir revertir al implicado/owner', async () => {
    // Bob no participó en el pago Charlie -> Alice ni es owner del viaje
    const resForbidden = await request(app)
      .delete(`/api/settlements/${createdSettlementId}`)
      .set('Authorization', `Bearer ${bobToken}`);

    expect(resForbidden.status).to.equal(403);
    expect(resForbidden.body.message).to.equal(ERROR_MESSAGES.SETTLEMENT.FORBIDDEN_ACTION);

    // Charlie (pagador) revierte la liquidación
    const resDelete = await request(app)
      .delete(`/api/settlements/${createdSettlementId}`)
      .set('Authorization', `Bearer ${charlieToken}`);

    expect(resDelete.status).to.equal(200);
    expect(resDelete.body._id).to.equal(createdSettlementId);
  });
});