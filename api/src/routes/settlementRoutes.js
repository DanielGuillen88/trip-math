import express from 'express';
import {
  getTripBalances,
  createSettlement,
  deleteSettlement,
} from '../controllers/settlements/index.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/trip/:tripId', getTripBalances);
router.post('/', createSettlement);
router.delete('/:id', deleteSettlement);

export default router;