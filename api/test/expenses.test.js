import { expect } from 'chai';
import request from 'supertest';
import app from '../src/index.js';
import { connectDB } from '../src/config/db.js';
import User from '../src/models/User.js';
import Trip from '../src/models/Trip.js';
import Expense from '../src/models/Expense.js';
import { ERROR_MESSAGES } from '@trip-math/com';

describe('Trip Math API - Gestión de Gastos (/api/expenses)', () => {
  let aliceToken = '';
  let aliceId = '';
  let bobToken = '';
  let bobId = '';
  let charlieToken = '';
  let charlieId = '';
  let outsiderToken = '';
  let tripId = '';
  let sharedExpenseId = '';

  const usersData = {
    alice: {
      name: 'Alice Owner',
      email: 'alice.exp@tripmath.es',
      phone: '661 11 11 11',
      password: 'Password123',
    },
    bob: {
      name: 'Bob Member',
      email: 'bob.exp@tripmath.es',
      phone: '662 22 22 22',
      password: 'Password123',
    },
    charlie: {
      name: 'Charlie Member',
      email: 'charlie.exp@tripmath.es',
      phone: '663 33 33 33',
      password: 'Password123',
    },
    outsider: {
      name: 'Outsider User',
      email: 'outsider.exp@tripmath.es',
      phone: '664 44 44 44',
      password: 'Password123',
    },
  };

  before(async () => {
    await connectDB();

    await User.deleteMany({
      email: { $in: Object.values(usersData).map((u) => u.email) },
    });
    await Trip.deleteMany({ title: 'Test Trip Gastos' });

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

    // Creamos el viaje con Alice y añadimos a Bob y Charlie como miembros
    const trip = await Trip.create({
      title: 'Test Trip Gastos',
      destination: 'Ámsterdam',
      budget: 1500,
      owner: aliceId,
      members: [
        { user: aliceId, role: 'owner' },
        { user: bobId, role: 'member' },
        { user: charlieId, role: 'member' },
      ],
    });
    tripId = trip._id.toString();
  });

  after(async () => {
    await Expense.deleteMany({ trip: tripId });
    await Trip.deleteMany({ _id: tripId });
    await User.deleteMany({
      email: { $in: Object.values(usersData).map((u) => u.email) },
    });
  });

  it('1. POST /api/expenses debe bloquear con 403 si quien crea el gasto no pertenece al viaje', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${outsiderToken}`)
      .send({
        tripId,
        title: 'Gasto Intruso',
        amount: 50,
        category: 'Comida',
      });

    expect(res.status).to.equal(403);
    expect(res.body.message).to.equal(ERROR_MESSAGES.TRIP.FORBIDDEN_ACCESS);
  });

  it('2. POST /api/expenses debe fallar con 400 si el importe es <= 0 o categoría inválida', async () => {
    const resAmount = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        tripId,
        title: 'Café gratis',
        amount: 0,
        category: 'Comida',
      });

    expect(resAmount.status).to.equal(400);
    expect(resAmount.body.message).to.equal(ERROR_MESSAGES.EXPENSE.INVALID_AMOUNT);

    const resCat = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        tripId,
        title: 'Algo raro',
        amount: 20,
        category: 'invalid_cat',
      });

    expect(resCat.status).to.equal(400);
    expect(resCat.body.message).to.equal(ERROR_MESSAGES.EXPENSE.INVALID_CATEGORY);
  });

  it('3. POST /api/expenses (equal) debe repartir 100 € entre 3 miembros cuadrando los céntimos (33.34 + 33.33 + 33.33)', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        tripId,
        title: 'Cena bienvenida',
        amount: 100,
        category: 'Comida',
        expenseType: 'shared',
        splitType: 'equal',
      });

    expect(res.status).to.equal(201);
    expect(res.body.amount).to.equal(100);
    expect(res.body.splits).to.be.an('array').with.lengthOf(3);

    const amounts = res.body.splits.map((s) => s.amount);
    expect(amounts).to.deep.equal([33.34, 33.33, 33.33]);

    sharedExpenseId = res.body._id;
  });

  it('4. POST /api/expenses (exact) debe fallar con 400 si la suma de splits no coincide con amount', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${bobToken}`)
      .send({
        tripId,
        title: 'Entradas museo',
        amount: 60,
        category: 'Actividades',
        expenseType: 'shared',
        splitType: 'exact',
        splits: [
          { user: aliceId, amount: 25 },
          { user: bobId, amount: 25 },
        ], // Suman 50 != 60
      });

    expect(res.status).to.equal(400);
    expect(res.body.message).to.equal(ERROR_MESSAGES.EXPENSE.SPLIT_MISMATCH);
  });

  it('5. POST /api/expenses (exact) debe crear el gasto cuando los importes exactos suman el total', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${bobToken}`)
      .send({
        tripId,
        title: 'Entradas museo',
        amount: 60,
        category: 'Actividades',
        expenseType: 'shared',
        splitType: 'exact',
        splits: [
          { user: aliceId, amount: 35 },
          { user: bobId, amount: 25 },
        ],
      });

    expect(res.status).to.equal(201);
    expect(res.body.splitType).to.equal('exact');
    expect(res.body.splits).to.have.lengthOf(2);
  });

  it('6. POST /api/expenses (personal) debe guardar splits vacío y ser privado para quien lo creó', async () => {
    const resCreate = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${bobToken}`)
      .send({
        tripId,
        title: 'Souvenir personal de Bob',
        amount: 18.5,
        category: 'Compras',
        expenseType: 'personal',
      });

    expect(resCreate.status).to.equal(201);
    expect(resCreate.body.splitType).to.equal('none');
    expect(resCreate.body.splits).to.deep.equal([]);

    // Bob debe ver 3 gastos (2 compartidos + 1 personal suyo)
    const resBobList = await request(app)
      .get(`/api/expenses/trip/${tripId}`)
      .set('Authorization', `Bearer ${bobToken}`);

    expect(resBobList.status).to.equal(200);
    expect(resBobList.body).to.have.lengthOf(3);

    // Charlie solo debe ver los 2 gastos compartidos (no el personal de Bob)
    const resCharlieList = await request(app)
      .get(`/api/expenses/trip/${tripId}`)
      .set('Authorization', `Bearer ${charlieToken}`);

    expect(resCharlieList.status).to.equal(200);
    expect(resCharlieList.body).to.have.lengthOf(2);
  });

  it('7. PUT /api/expenses/:id debe bloquear con 403 a un miembro que ni pagó el gasto ni es owner', async () => {
    const res = await request(app)
      .put(`/api/expenses/${sharedExpenseId}`)
      .set('Authorization', `Bearer ${charlieToken}`)
      .send({ title: 'Cena modificada sin permiso' });

    expect(res.status).to.equal(403);
    expect(res.body.message).to.equal(ERROR_MESSAGES.EXPENSE.FORBIDDEN_ACTION);
  });

  it('8. PUT /api/expenses/:id y DELETE /api/expenses/:id deben permitir editar y borrar al pagador/owner', async () => {
    const resUpdate = await request(app)
      .put(`/api/expenses/${sharedExpenseId}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'Cena bienvenida actualizada',
        amount: 90,
      });

    expect(resUpdate.status).to.equal(200);
    expect(resUpdate.body.title).to.equal('Cena bienvenida actualizada');
    expect(resUpdate.body.splits.map((s) => s.amount)).to.deep.equal([30, 30, 30]);

    const resDelete = await request(app)
      .delete(`/api/expenses/${sharedExpenseId}`)
      .set('Authorization', `Bearer ${aliceToken}`);

    expect(resDelete.status).to.equal(200);
    expect(resDelete.body._id).to.equal(sharedExpenseId);
  });
});