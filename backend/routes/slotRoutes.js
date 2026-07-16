import express from 'express';
import { createSlot, getProviderSlots, deleteSlot, getAvailableSlots } from '../controllers/slotController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getAvailableSlots);
router.post('/', protect, authorize('provider'), createSlot);
router.get('/provider', protect, authorize('provider'), getProviderSlots);
router.delete('/:id', protect, authorize('provider'), deleteSlot);

export default router;
