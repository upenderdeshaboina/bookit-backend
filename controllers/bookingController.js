const BookingModel = require('../models/bookingModel');
const SlotModel = require('../models/slotModel');
const ExperienceModel = require('../models/experienceModel');

async function createBooking(req, res) {
  try {
    const {
      experience_id,
      slot_id,
      customer_name,
      customer_email,
      customer_phone,
      participants,
      promo_code
    } = req.body;
    const requiredFields = ['experience_id', 'slot_id', 'customer_name', 'customer_email', 'participants'];
    for (const field of requiredFields) {
      if (!req.body[field]) {
        return res.status(400).json({
          success: false,
          error: `${field} is required`
        });
      }
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(customer_email)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email format'
      });
    }
    const experience = await ExperienceModel.getById(experience_id);
    if (!experience) {
      return res.status(404).json({
        success: false,
        error: 'Experience not found'
      });
    }
    const availability = await SlotModel.checkAvailability(slot_id, participants);
    if (!availability.available) {
      return res.status(400).json({
        success: false,
        error: availability.message
      });
    }
    let totalPrice = experience.price * participants;
    let discountAmount = 0;
    if (promo_code) {
      const promoDiscount = await validatePromoCode(promo_code, totalPrice);
      if (promoDiscount.valid) {
        discountAmount = promoDiscount.discount_amount;
        totalPrice = Math.max(0, totalPrice - discountAmount);
      } else {
        return res.status(400).json({
          success: false,
          error: promoDiscount.message
        });
      }
    }
    const bookingData = {
      experience_id,
      slot_id,
      customer_name,
      customer_email,
      customer_phone,
      participants,
      total_price: totalPrice,
      promo_code,
      discount_amount: discountAmount
    };
    const booking = await BookingModel.create(bookingData);
    res.status(201).json({
      success: true,
      data: booking,
      message: 'Booking created successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

async function getBookingById(req, res) {
  try {
    const { id } = req.params;
    const booking = await BookingModel.getById(id);
    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found'
      });
    }
    res.json({
      success: true,
      data: booking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

async function getBookingByReference(req, res) {
  try {
    const { reference } = req.params;
    const booking = await BookingModel.getByReference(reference);
    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found'
      });
    }
    res.json({
      success: true,
      data: booking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

async function getBookingsByEmail(req, res) {
  try {
    const { email } = req.params;
    const bookings = await BookingModel.getByEmail(email);
    res.json({
      success: true,
      data: bookings,
      count: bookings.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

async function cancelBooking(req, res) {
  try {
    const { id } = req.params;
    const result = await BookingModel.cancel(id);
    res.json({
      success: true,
      message: result.message
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

async function getAllBookings(req, res) {
  try {
    const { limit = 50, offset = 0 } = req.query;
    const bookings = await BookingModel.getAll(parseInt(limit), parseInt(offset));
    res.json({
      success: true,
      data: bookings,
      count: bookings.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

async function validatePromoCode(code, amount) {
  try {
    const { pool } = require('../config/db');
    const result = await pool.query(`
      SELECT * FROM promo_codes
      WHERE code = $1
        AND is_active = true
        AND (valid_from <= CURRENT_DATE OR valid_from IS NULL)
        AND (valid_until >= CURRENT_DATE OR valid_until IS NULL)
        AND (usage_limit IS NULL OR used_count < usage_limit)
    `, [code.toUpperCase()]);

    if (result.rows.length === 0) {
      return { valid: false, message: 'Invalid or expired promo code' };
    }

    const promo = result.rows[0];
    if (amount < promo.min_booking_amount) {
      return {
        valid: false,
        message: `Minimum booking amount of $${promo.min_booking_amount} required for this promo code`
      };
    }

    let discountAmount = 0;
    if (promo.discount_type === 'percentage') {
      discountAmount = (amount * promo.discount_value) / 100;
    } else if (promo.discount_type === 'fixed') {
      discountAmount = promo.discount_value;
    }

    if (promo.max_discount_amount && discountAmount > promo.max_discount_amount) {
      discountAmount = promo.max_discount_amount;
    }

    return {
      valid: true,
      discount_amount: discountAmount
    };
  } catch (error) {
    return { valid: false, message: 'Error validating promo code' };
  }
}

module.exports = {
  createBooking,
  getBookingById,
  getBookingByReference,
  getBookingsByEmail,
  cancelBooking,
  getAllBookings
};

