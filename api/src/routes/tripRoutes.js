import express from 'express';
import {
  createTrip,
  getMyTrips,
  getTripById,
  updateTrip,
  deleteTrip,
} from '../controllers/trips/index.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.route('/').post(createTrip).get(getMyTrips);
router.route('/:id').get(getTripById).put(updateTrip).delete(deleteTrip);

export default router;