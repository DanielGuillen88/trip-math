import express from 'express';
import { createExpense, getTripExpenses, updateExpense, deleteExpense } from '../controllers/expenses/index.js';

const router = express.Router();

router.post('/', createExpense);
router.get('/trip/:tripId', getTripExpenses);
router.route('/:id').put(updateExpense).delete(deleteExpense);

export default router;