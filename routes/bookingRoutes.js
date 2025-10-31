const express = require('express');
const BookingController = require('../controllers/bookingController');

const router = express.Router();

// POST /api/bookings - Create a new booking
router.post('/', BookingController.createBooking);

// GET /api/bookings/reference/:reference - Get booking by reference
router.get('/reference/:reference', BookingController.getBookingByReference);

// GET /api/bookings/email/:email - Get bookings by email
router.get('/email/:email', BookingController.getBookingsByEmail);

// GET /api/bookings/:id - Get booking by ID
router.get('/:id', BookingController.getBookingById);

// DELETE /api/bookings/:id - Cancel booking
router.delete('/:id', BookingController.cancelBooking);

// GET /api/bookings - Get all bookings (admin)
router.get('/', BookingController.getAllBookings);

module.exports = router;

