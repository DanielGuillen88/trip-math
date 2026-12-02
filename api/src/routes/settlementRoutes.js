import express from 'express';
import { getTripBalances, createSettlement, deleteSettlement } from '../controllers/settlements/index.js';

const router = express.Router();

router.get('/trip/:tripId', getTripBalances);
router.post('/', createSettlement);
router.delete('/:id', deleteSettlement);

export default router;