import { expect } from 'chai';
import request from 'supertest';
import app from '../src/index.js';
import { connectDB } from '../src/config/db.js';
import User from '../src/models/User.js';
import Trip from '../src/models/Trip.js';
import Invitation from '../src/models/Invitation.js';
import { ERROR_MESSAGES } from '@trip-math/com';

describe('Trip Math API - Invitaciones (/api/invitations)', () => {
  let ownerToken = '';
  let ownerId = '';
  let guestToken = '';
  let guestId = '';
  let outsiderToken = '';
  let tripId = '';
  let invitationId = '';

  const ownerUser = {
    name: 'Daniel Inviter',
    email: 'owner.inv@tripmath.es',
    phone: '633 11 11 11',
    password: 'Password123',
  };

  const guestUser = {
    name: 'Samara Guest',
    email: 'guest.inv@tripmath.es',
    phone: '644 22 22 22',
    password: 'Password123',
  };

  const outsiderUser = {
    name: 'David Outsider',
    email: 'outsider.inv@tripmath.es',
    phone: '655 33 33 33',
    password: 'Password123',
  };

  before(async () => {
    await connectDB();

    await User.deleteMany({
      email: { $in: [ownerUser.email, guestUser.email, outsiderUser.email] },
    });
    await Trip.deleteMany({ title: 'Test Trip Invitaciones' });

    // Registrar los 3 usuarios
    const resOwner = await request(app).post('/api/auth/register').send(ownerUser);
    ownerToken = resOwner.body.token;
    ownerId = resOwner.body._id;

    const resGuest = await request(app).post('/api/auth/register').send(guestUser);
    guestToken = resGuest.body.token;
    guestId = resGuest.body._id;

    const resOutsider = await request(app).post('/api/auth/register').send(outsiderUser);
    outsiderToken = resOutsider.body.token;

    // Crear un viaje con el owner
    const resTrip = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Test Trip Invitaciones',
        destination: 'Nueva York',
        budget: 1800,
      });

    tripId = resTrip.body._id;
  });

  after(async () => {
    await Invitation.deleteMany({ trip: tripId });
    await Trip.deleteMany({ _id: tripId });
    await User.deleteMany({
      email: { $in: [ownerUser.email, guestUser.email, outsiderUser.email] },
    });
  });

  it('1. POST /api/invitations debe fallar con 404 si el teléfono no pertenece a ningún usuario registrado', async () => {
    const res = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        tripId,
        phone: '699 00 00 00', // Número no registrado
      });

    expect(res.status).to.equal(404);
    expect(res.body.message).to.equal(ERROR_MESSAGES.INVITATION.USER_NOT_REGISTERED);
  });

  it('2. POST /api/invitations debe impedir que el owner se invite a sí mismo (400)', async () => {
    const res = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        tripId,
        phone: ownerUser.phone,
      });

    expect(res.status).to.equal(400);
    expect(res.body.message).to.equal(ERROR_MESSAGES.INVITATION.CANNOT_INVITE_SELF);
  });

  it('3. POST /api/invitations debe bloquear con 403 si quien invita no es el owner del viaje', async () => {
    const res = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${outsiderToken}`)
      .send({
        tripId,
        phone: guestUser.phone,
      });

    expect(res.status).to.equal(403);
    expect(res.body.message).to.equal(ERROR_MESSAGES.TRIP.FORBIDDEN_MANAGE_MEMBERS);
  });

  it('4. POST /api/invitations debe crear la invitación correctamente para un usuario registrado', async () => {
    const res = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        tripId,
        phone: '0034 644 22 22 22', // Probamos normalización
      });

    expect(res.status).to.equal(201);
    expect(res.body.status).to.equal('pending');
    expect(res.body.invitedPhone).to.equal('+34644222222');
    expect(res.body.invitedUser._id).to.equal(guestId);

    invitationId = res.body._id;
  });

  it('5. POST /api/invitations debe impedir duplicar una invitación pendiente al mismo usuario (400)', async () => {
    const res = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        tripId,
        phone: guestUser.phone,
      });

    expect(res.status).to.equal(400);
    expect(res.body.message).to.equal(ERROR_MESSAGES.INVITATION.PENDING_INVITATION);
  });

  it('6. GET /api/invitations/me y GET /api/invitations/trip/:tripId deben listar la invitación pendiente', async () => {
    const resGuest = await request(app)
      .get('/api/invitations/me')
      .set('Authorization', `Bearer ${guestToken}`);

    expect(resGuest.status).to.equal(200);
    expect(resGuest.body).to.be.an('array').with.lengthOf(1);
    expect(resGuest.body[0]._id).to.equal(invitationId);

    const resTrip = await request(app)
      .get(`/api/invitations/trip/${tripId}`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(resTrip.status).to.equal(200);
    expect(resTrip.body).to.be.an('array').with.lengthOf(1);
  });

  it('7. PATCH /api/invitations/:id/respond debe bloquear con 403 si responde otro usuario distinto al invitado', async () => {
    const res = await request(app)
      .patch(`/api/invitations/${invitationId}/respond`)
      .set('Authorization', `Bearer ${outsiderToken}`)
      .send({ action: 'accept' });

    expect(res.status).to.equal(403);
    expect(res.body.message).to.equal(ERROR_MESSAGES.INVITATION.FORBIDDEN_ACTION);
  });

  it('8. PATCH /api/invitations/:id/respond (reject) debe rechazar la invitación y permitir volver a invitar', async () => {
    const resReject = await request(app)
      .patch(`/api/invitations/${invitationId}/respond`)
      .set('Authorization', `Bearer ${guestToken}`)
      .send({ action: 'reject' });

    expect(resReject.status).to.equal(200);
    expect(resReject.body.invitation.status).to.equal('rejected');

    // Volvemos a invitar al mismo usuario tras haber rechazado
    const resReinvite = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        tripId,
        phone: guestUser.phone,
      });

    expect(resReinvite.status).to.equal(201);
    invitationId = resReinvite.body._id;
  });

  it('9. PATCH /api/invitations/:id/respond (accept) debe aceptar y añadir al usuario a trip.members', async () => {
    const resAccept = await request(app)
      .patch(`/api/invitations/${invitationId}/respond`)
      .set('Authorization', `Bearer ${guestToken}`)
      .send({ action: 'accept' });

    expect(resAccept.status).to.equal(200);
    expect(resAccept.body.invitation.status).to.equal('accepted');

    // Comprobamos que el invitado ahora tiene acceso al viaje y figura como 'member'
    const resTrip = await request(app)
      .get(`/api/trips/${tripId}`)
      .set('Authorization', `Bearer ${guestToken}`);

    expect(resTrip.status).to.equal(200);
    expect(resTrip.body.members).to.be.an('array').with.lengthOf(2);
    const memberEntry = resTrip.body.members.find((m) => m.user._id === guestId);
    expect(memberEntry).to.exist;
    expect(memberEntry.role).to.equal('member');
  });

  it('10. POST /api/invitations debe fallar con 400 si intentan invitar a alguien que ya es miembro del viaje', async () => {
    const res = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        tripId,
        phone: guestUser.phone,
      });

    expect(res.status).to.equal(400);
    expect(res.body.message).to.equal(ERROR_MESSAGES.INVITATION.ALREADY_MEMBER);
  });

  it('11. DELETE /api/invitations/:id debe permitir al owner cancelar una invitación pendiente', async () => {
    // Invitamos al outsider para probar cancelación
    const resInvite = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        tripId,
        phone: outsiderUser.phone,
      });

    const pendingId = resInvite.body._id;

    // El invitado no puede cancelarla (solo el owner del viaje)
    const resForbidden = await request(app)
      .delete(`/api/invitations/${pendingId}`)
      .set('Authorization', `Bearer ${outsiderToken}`);

    expect(resForbidden.status).to.equal(403);

    // El owner sí puede cancelarla
    const resCancel = await request(app)
      .delete(`/api/invitations/${pendingId}`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(resCancel.status).to.equal(200);
    expect(resCancel.body._id).to.equal(pendingId);
  });
});