const { pool } = require('../config/db');

async function createSlots(experienceId, slotsData) {
  try {
    const slots = [];
    for (const slot of slotsData) {
      const { date, start_time, end_time, total_spots } = slot;
      const result = await pool.query(`
        INSERT INTO slots (experience_id, date, start_time, end_time, total_spots, available_spots)
        VALUES ($1, $2, $3, $4, $5, $5)
        ON CONFLICT (experience_id, date, start_time) 
        DO UPDATE SET 
          end_time = EXCLUDED.end_time,
          total_spots = EXCLUDED.total_spots,
          available_spots = EXCLUDED.available_spots,
          updated_at = CURRENT_TIMESTAMP
        RETURNING *
      `, [experienceId, date, start_time, end_time, total_spots]);
      slots.push(result.rows[0]);
    }
    return slots;
  } catch (error) {
    throw new Error(`Error creating slots: ${error.message}`);
  }
}

async function getById(slotId) {
  try {
    const result = await pool.query(`
      SELECT s.*, e.title as experience_title, e.price
      FROM slots s
      JOIN experiences e ON s.experience_id = e.id
      WHERE s.id = $1
    `, [slotId]);
    return result.rows[0] || null;
  } catch (error) {
    throw new Error(`Error fetching slot: ${error.message}`);
  }
}

async function checkAvailability(slotId, participants = 1) {
  try {
    const result = await pool.query(`
      SELECT 
        s.*,
        COALESCE(SUM(b.participants), 0) as booked_participants,
        (s.total_spots - COALESCE(SUM(b.participants), 0)) as available_spots
      FROM slots s
      LEFT JOIN bookings b ON s.id = b.slot_id AND b.booking_status = 'confirmed'
      WHERE s.id = $1
      GROUP BY s.id
    `, [slotId]);
    if (result.rows.length === 0) {
      return { available: false, message: 'Slot not found' };
    }
    const slot = result.rows[0];
    const availableSpots = slot.available_spots;
    if (availableSpots >= participants) {
      return { 
        available: true, 
        availableSpots,
        slot: slot
      };
    } else {
      return { 
        available: false, 
        message: `Only ${availableSpots} spots available, requested ${participants}`,
        availableSpots
      };
    }
  } catch (error) {
    throw new Error(`Error checking slot availability: ${error.message}`);
  }
}

async function updateAvailability(slotId, participants) {
  try {
    const result = await pool.query(`
      UPDATE slots 
      SET available_spots = available_spots - $1,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING *
    `, [participants, slotId]);
    return result.rows[0];
  } catch (error) {
    throw new Error(`Error updating slot availability: ${error.message}`);
  }
}

async function getByExperienceId(experienceId) {
  try {
    const result = await pool.query(`
      SELECT 
        s.*,
        COALESCE(SUM(b.participants), 0) as booked_participants,
        (s.total_spots - COALESCE(SUM(b.participants), 0)) as available_spots
      FROM slots s
      LEFT JOIN bookings b ON s.id = b.slot_id AND b.booking_status = 'confirmed'
      WHERE s.experience_id = $1
      GROUP BY s.id
      ORDER BY s.date, s.start_time
    `, [experienceId]);
    return result.rows;
  } catch (error) {
    throw new Error(`Error fetching slots: ${error.message}`);
  }
}

async function deleteByExperienceId(experienceId) {
  try {
    const result = await pool.query('DELETE FROM slots WHERE experience_id = $1 RETURNING *', [experienceId]);
    return result.rows;
  } catch (error) {
    throw new Error(`Error deleting slots: ${error.message}`);
  }
}

module.exports = {
  createSlots,
  getById,
  checkAvailability,
  updateAvailability,
  getByExperienceId,
  deleteByExperienceId
};

