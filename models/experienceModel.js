const { pool } = require('../config/db');

async function getAll() {
  try {
    const result = await pool.query(`
      SELECT 
        e.*,
        COUNT(DISTINCT s.id) as total_slots,
        COUNT(DISTINCT b.id) as total_bookings
      FROM experiences e
      LEFT JOIN slots s ON e.id = s.experience_id
      LEFT JOIN bookings b ON e.id = b.experience_id
      GROUP BY e.id
      ORDER BY e.created_at DESC
    `);
    return result.rows;
  } catch (error) {
    throw new Error(`Error fetching experiences: ${error.message}`);
  }
}

async function getById(id) {
  try {
    const result = await pool.query(`
      SELECT 
        e.*,
        COUNT(DISTINCT s.id) as total_slots,
        COUNT(DISTINCT b.id) as total_bookings
      FROM experiences e
      LEFT JOIN slots s ON e.id = s.experience_id
      LEFT JOIN bookings b ON e.id = b.experience_id
      WHERE e.id = $1
      GROUP BY e.id
    `, [id]);
    if (result.rows.length === 0) {
      return null;
    }
    return result.rows[0];
  } catch (error) {
    throw new Error(`Error fetching experience: ${error.message}`);
  }
}

async function getAvailableSlots(experienceId) {
  try {
    const result = await pool.query(`
      SELECT 
        s.*,
        COALESCE(SUM(b.participants), 0) as booked_participants,
        (s.total_spots - COALESCE(SUM(b.participants), 0)) as available_spots
      FROM slots s
      LEFT JOIN bookings b ON s.id = b.slot_id AND b.booking_status = 'confirmed'
      WHERE s.experience_id = $1 
        AND s.date >= CURRENT_DATE
      GROUP BY s.id
      HAVING (s.total_spots - COALESCE(SUM(b.participants), 0)) > 0
      ORDER BY s.date, s.start_time
    `, [experienceId]);
    return result.rows;
  } catch (error) {
    throw new Error(`Error fetching available slots: ${error.message}`);
  }
}

async function create(experienceData) {
  try {
    const { title, description, price, duration, location, image_url, max_participants } = experienceData;
    const result = await pool.query(`
      INSERT INTO experiences (title, description, price, duration, location, image_url, max_participants)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `, [title, description, price, duration, location, image_url, max_participants]);
    return result.rows[0];
  } catch (error) {
    throw new Error(`Error creating experience: ${error.message}`);
  }
}

async function update(id, experienceData) {
  try {
    const { title, description, price, duration, location, image_url, max_participants } = experienceData;
    const result = await pool.query(`
      UPDATE experiences 
      SET title = $1, description = $2, price = $3, duration = $4, 
          location = $5, image_url = $6, max_participants = $7,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $8
      RETURNING *
    `, [title, description, price, duration, location, image_url, max_participants, id]);
    return result.rows[0];
  } catch (error) {
    throw new Error(`Error updating experience: ${error.message}`);
  }
}

async function del(id) {
  try {
    const result = await pool.query('DELETE FROM experiences WHERE id = $1 RETURNING *', [id]);
    return result.rows[0];
  } catch (error) {
    throw new Error(`Error deleting experience: ${error.message}`);
  }
}

module.exports = {
  getAll,
  getById,
  getAvailableSlots,
  create,
  update,
  delete: del
};

