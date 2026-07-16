import Slot from '../models/Slot.js';
import Booking from '../models/Booking.js';

// @desc    Create an available slot
// @route   POST /api/slots
// @access  Private (Provider only)
export const createSlot = async (req, res, next) => {
  try {
    const { startTime, endTime } = req.body;

    if (!startTime || !endTime) {
      res.status(400);
      throw new Error('Please provide startTime and endTime');
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    // Validate times
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      res.status(400);
      throw new Error('Invalid date formats');
    }

    if (start >= end) {
      res.status(400);
      throw new Error('Start time must be before end time');
    }

    if (start < new Date()) {
      res.status(400);
      throw new Error('Slot cannot be created in the past');
    }

    // Check for overlap for the same provider
    const overlappingSlot = await Slot.findOne({
      provider: req.user._id,
      $or: [
        { startTime: { $lt: end }, endTime: { $gt: start } },
      ],
    });

    if (overlappingSlot) {
      res.status(400);
      throw new Error('Overlap detected: You already have a slot during this time period');
    }

    const slot = await Slot.create({
      provider: req.user._id,
      startTime: start,
      endTime: end,
      isBooked: false,
    });

    res.status(201).json({
      success: true,
      data: slot,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get provider's own slots
// @route   GET /api/slots/provider
// @access  Private (Provider only)
export const getProviderSlots = async (req, res, next) => {
  try {
    const slots = await Slot.find({ provider: req.user._id })
      .sort({ startTime: 1 });

    res.status(200).json({
      success: true,
      count: slots.length,
      data: slots,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a slot
// @route   DELETE /api/slots/:id
// @access  Private (Provider only)
export const deleteSlot = async (req, res, next) => {
  try {
    const slot = await Slot.findById(req.params.id);

    if (!slot) {
      res.status(404);
      throw new Error('Slot not found');
    }

    // Ensure slot belongs to provider
    if (slot.provider.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to delete this slot');
    }

    // Check if slot is booked
    if (slot.isBooked) {
      res.status(400);
      throw new Error('Cannot delete a booked slot');
    }

    await Slot.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Slot deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get available slots for booking
// @route   GET /api/slots
// @access  Private/Public (Available to authenticated users)
export const getAvailableSlots = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, date, provider } = req.query;

    const query = { isBooked: false, startTime: { $gt: new Date() } };

    if (provider) {
      query.provider = provider;
    }

    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setUTCHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setUTCHours(23, 59, 59, 999);
      query.startTime = { $gte: startOfDay, $lte: endOfDay };
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const total = await Slot.countDocuments(query);
    
    const slots = await Slot.find(query)
      .populate('provider', 'name email timezone')
      .sort({ startTime: 1 })
      .skip(skip)
      .limit(limitNum);

    res.status(200).json({
      success: true,
      count: slots.length,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
        limit: limitNum,
      },
      data: slots,
    });
  } catch (error) {
    next(error);
  }
};
