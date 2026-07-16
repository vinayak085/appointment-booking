import express from 'express';
import { createBooking, getMyBookings, cancelBooking, rescheduleBooking } from '../controllers/bookingController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, authorize('user'), createBooking);
router.get('/me', protect, authorize('user'), getMyBookings);
router.delete('/:id', protect, authorize('user'), cancelBooking);
router.put('/:id/reschedule', protect, authorize('user'), rescheduleBooking);

export default router;
