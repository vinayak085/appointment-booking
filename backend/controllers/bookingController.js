import Booking from '../models/Booking.js';
import Slot from '../models/Slot.js';

// @desc    Book a slot
// @route   POST /api/bookings
// @access  Private (User only)
export const createBooking = async (req, res, next) => {
  try {
    const { slotId } = req.body;

    if (!slotId) {
      res.status(400);
      throw new Error('Please provide a slotId');
    }

    // Atomically find slot and mark as booked to prevent race condition/double-booking
    const slot = await Slot.findOneAndUpdate(
      { _id: slotId, isBooked: false },
      { isBooked: true },
      { new: true }
    );

    if (!slot) {
      res.status(400);
      throw new Error('Slot is not available or already booked');
    }

    const booking = await Booking.create({
      user: req.user._id,
      provider: slot.provider,
      slot: slot._id,
      status: 'booked',
    });

    res.status(201).json({
      success: true,
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's bookings
// @route   GET /api/bookings/me
// @access  Private (User only)
export const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate('slot')
      .populate('provider', 'name email timezone')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel a booking
// @route   DELETE /api/bookings/:id
// @access  Private (User only)
export const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      res.status(404);
      throw new Error('Booking not found');
    }

    // Check if the booking belongs to the user
    if (booking.user.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to cancel this booking');
    }

    if (booking.status === 'cancelled') {
      res.status(400);
      throw new Error('Booking is already cancelled');
    }

    // Cancel booking
    booking.status = 'cancelled';
    await booking.save();

    // Release slot
    await Slot.findByIdAndUpdate(booking.slot, { isBooked: false });

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reschedule a booking
// @route   PUT /api/bookings/:id/reschedule
// @access  Private (User only)
export const rescheduleBooking = async (req, res, next) => {
  try {
    const { newSlotId } = req.body;
    const bookingId = req.params.id;

    if (!newSlotId) {
      res.status(400);
      throw new Error('Please provide a newSlotId');
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      res.status(404);
      throw new Error('Booking not found');
    }

    // Ensure authorization
    if (booking.user.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to reschedule this booking');
    }

    if (booking.status === 'cancelled') {
      res.status(400);
      throw new Error('Cannot reschedule a cancelled booking');
    }

    // If new slot is the same as the current slot, just return success
    if (booking.slot.toString() === newSlotId) {
      res.status(200).json({
        success: true,
        message: 'Rescheduled to the same slot',
        data: booking,
      });
      return;
    }

    // Find and book the new slot atomically
    const newSlot = await Slot.findOneAndUpdate(
      { _id: newSlotId, isBooked: false },
      { isBooked: true },
      { new: true }
    );

    if (!newSlot) {
      res.status(400);
      throw new Error('The requested new slot is not available or already booked');
    }

    // Release the old slot
    const oldSlotId = booking.slot;
    await Slot.findByIdAndUpdate(oldSlotId, { isBooked: false });

    // Update the booking details
    booking.slot = newSlot._id;
    booking.provider = newSlot.provider;
    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Booking rescheduled successfully',
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};
