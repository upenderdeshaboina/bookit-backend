const { pool } = require('../config/db');
const { v4: uuidv4 } = require('uuid');

async function create(bookingData) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const {
      experience_id,
      slot_id,
      customer_name,
      customer_email,
      customer_phone,
      participants,
      total_price,
      promo_code,
      discount_amount
    } = bookingData;
    const booking_reference = `BK${Date.now()}${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
    const bookingResult = await client.query(`
      INSERT INTO bookings (
        experience_id, slot_id, customer_name, customer_email,
        customer_phone, participants, total_price, promo_code,
        discount_amount, booking_reference
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `, [
      experience_id, slot_id, customer_name, customer_email,
      customer_phone, participants, total_price, promo_code,
      discount_amount, booking_reference
    ]);
    await client.query(`
      UPDATE slots
      SET available_spots = available_spots - $1,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
    `, [participants, slot_id]);
    if (promo_code) {
      await client.query(`
        UPDATE promo_codes 
        SET used_count = used_count + 1,
            updated_at = CURRENT_TIMESTAMP
        WHERE code = $1
      `, [promo_code]);
    }
    await client.query('COMMIT');
    return bookingResult.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw new Error(`Error creating booking: ${error.message}`);
  } finally {
    client.release();
  }
}

async function getById(id) {
  try {
    const result = await pool.query(`
      SELECT 
        b.*,
        e.title as experience_title,
        e.location,
        s.date,
        s.start_time,
        s.end_time
      FROM bookings b
      JOIN experiences e ON b.experience_id = e.id
      JOIN slots s ON b.slot_id = s.id
      WHERE b.id = $1
    `, [id]);
    return result.rows[0] || null;
  } catch (error) {
    throw new Error(`Error fetching booking: ${error.message}`);
  }
}

async function getByReference(reference) {
  try {
    const result = await pool.query(`
      SELECT 
        b.*,
        e.title as experience_title,
        e.location,
        s.date,
        s.start_time,
        s.end_time
      FROM bookings b
      JOIN experiences e ON b.experience_id = e.id
      JOIN slots s ON b.slot_id = s.id
      WHERE b.booking_reference = $1
    `, [reference]);
    return result.rows[0] || null;
  } catch (error) {
    throw new Error(`Error fetching booking: ${error.message}`);
  }
}

async function getByEmail(email) {
  try {
    const result = await pool.query(`
      SELECT 
        b.*,
        e.title as experience_title,
        e.location,
        s.date,
        s.start_time,
        s.end_time
      FROM bookings b
      JOIN experiences e ON b.experience_id = e.id
      JOIN slots s ON b.slot_id = s.id
      WHERE b.customer_email = $1
      ORDER BY b.created_at DESC
    `, [email]);
    return result.rows;
  } catch (error) {
    throw new Error(`Error fetching bookings: ${error.message}`);
  }
}

async function updateStatus(id, status) {
  try {
    const result = await pool.query(`
      UPDATE bookings 
      SET booking_status = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING *
    `, [status, id]);
    return result.rows[0];
  } catch (error) {
    throw new Error(`Error updating booking status: ${error.message}`);
  }
}

async function cancel(id) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const bookingResult = await client.query(`
      SELECT slot_id, participants, promo_code
      FROM bookings 
      WHERE id = $1 AND booking_status = 'confirmed'
    `, [id]);
    if (bookingResult.rows.length === 0) {
      throw new Error('Booking not found or already cancelled');
    }
    const booking = bookingResult.rows[0];
    await client.query(`
      UPDATE bookings 
      SET booking_status = 'cancelled', updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `, [id]);
    await client.query(`
      UPDATE slots 
      SET available_spots = available_spots + $1,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
    `, [booking.participants, booking.slot_id]);
    if (booking.promo_code) {
      await client.query(`
        UPDATE promo_codes 
        SET used_count = used_count - 1,
            updated_at = CURRENT_TIMESTAMP
        WHERE code = $1
      `, [booking.promo_code]);
    }
    await client.query('COMMIT');
    return { success: true, message: 'Booking cancelled successfully' };
  } catch (error) {
    await client.query('ROLLBACK');
    throw new Error(`Error cancelling booking: ${error.message}`);
  } finally {
    client.release();
  }
}

async function getAll(limit = 50, offset = 0) {
  try {
    const result = await pool.query(`
      SELECT 
        b.*,
        e.title as experience_title,
        e.location,
        s.date,
        s.start_time,
        s.end_time
      FROM bookings b
      JOIN experiences e ON b.experience_id = e.id
      JOIN slots s ON b.slot_id = s.id
      ORDER BY b.created_at DESC
      LIMIT $1 OFFSET $2
    `, [limit, offset]);
    return result.rows;
  } catch (error) {
    throw new Error(`Error fetching bookings: ${error.message}`);
  }
}

module.exports = {
  create,
  getById,
  getByReference,
  getByEmail,
  updateStatus,
  cancel,
  getAll
};

