import express from 'express';
import { createTrip, getMyTrips, getTripById, updateTrip, deleteTrip, leaveTrip, removeTripMember } from '../controllers/trips/index.js';

const router = express.Router();

router.post('/', createTrip);
router.get('/', getMyTrips);
router.get('/:id', getTripById);
router.put('/:id', updateTrip);
router.delete('/:id', deleteTrip);

// Gestión de miembros del viaje
router.delete('/:id/leave', leaveTrip);
router.delete('/:id/members/:userId', removeTripMember);

export default router;