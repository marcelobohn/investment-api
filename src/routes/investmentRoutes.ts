// src/routes/investmentRoutes.ts
import { Router } from 'express';
import { create, getOne, withdraw, list } from '../controllers/investmentController';

const router = Router();

router.post('/', create);
router.get('/:id', getOne);
router.post('/:id/withdraw', withdraw);
router.get('/', list); // ?owner=xxx&page=1&limit=10

export default router;