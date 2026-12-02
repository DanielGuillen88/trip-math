import express from 'express';
import { sendInvitation, getMyInvitations, getTripInvitations, respondInvitation, cancelInvitation } from '../controllers/invitations/index.js';

const router = express.Router();

router.post('/', sendInvitation);
router.get('/me', getMyInvitations);
router.get('/trip/:tripId', getTripInvitations);
router.patch('/:id/respond', respondInvitation);
router.delete('/:id', cancelInvitation);

export default router;