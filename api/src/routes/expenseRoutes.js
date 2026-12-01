// api/src/routes/expenseRoutes.js
import express from 'express';
import { createExpense, getTripExpenses, updateExpense, deleteExpense } from '../controllers/expenses/index.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/', createExpense);
router.get('/trip/:tripId', getTripExpenses);
router.route('/:id').put(updateExpense).delete(deleteExpense);

export default router;