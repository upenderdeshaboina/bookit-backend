const { pool } = require('../config/db');

async function validatePromoCode(req, res) {
  try {
    const { code, amount } = req.body;
    if (!code || !amount) {
      return res.status(400).json({
        success: false,
        error: 'Promo code and amount are required'
      });
    }
    const result = await pool.query(`
      SELECT * FROM promo_codes 
      WHERE code = $1 
        AND is_active = true 
        AND (valid_from <= CURRENT_DATE OR valid_from IS NULL)
        AND (valid_until >= CURRENT_DATE OR valid_until IS NULL)
        AND (usage_limit IS NULL OR used_count < usage_limit)
    `, [code.toUpperCase()]);
    if (result.rows.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired promo code'
      });
    }
    const promo = result.rows[0];
    if (amount < promo.min_booking_amount) {
      return res.status(400).json({
        success: false,
        error: `Minimum booking amount of $${promo.min_booking_amount} required for this promo code`
      });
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
    const finalAmount = Math.max(0, amount - discountAmount);
    res.json({
      success: true,
      data: {
        code: promo.code,
        description: promo.description,
        discount_type: promo.discount_type,
        discount_value: promo.discount_value,
        discount_amount: discountAmount,
        original_amount: amount,
        final_amount: finalAmount
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

async function getAllPromoCodes(req, res) {
  try {
    const result = await pool.query(`
      SELECT * FROM promo_codes 
      ORDER BY created_at DESC
    `);
    res.json({
      success: true,
      data: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

async function createPromoCode(req, res) {
  try {
    const {
      code,
      description,
      discount_type,
      discount_value,
      min_booking_amount = 0,
      max_discount_amount,
      usage_limit,
      valid_from,
      valid_until
    } = req.body;
    const requiredFields = ['code', 'discount_type', 'discount_value'];
    for (const field of requiredFields) {
      if (!req.body[field]) {
        return res.status(400).json({
          success: false,
          error: `${field} is required`
        });
      }
    }
    if (!['percentage', 'fixed'].includes(discount_type)) {
      return res.status(400).json({
        success: false,
        error: 'Discount type must be either "percentage" or "fixed"'
      });
    }
    const result = await pool.query(`
      INSERT INTO promo_codes (
        code, description, discount_type, discount_value, 
        min_booking_amount, max_discount_amount, usage_limit,
        valid_from, valid_until
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `, [
      code.toUpperCase(), description, discount_type, discount_value,
      min_booking_amount, max_discount_amount, usage_limit,
      valid_from, valid_until
    ]);
    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Promo code created successfully'
    });
  } catch (error) {
    if (error.code === '23505') {
      res.status(400).json({
        success: false,
        error: 'Promo code already exists'
      });
    } else {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
}

async function updatePromoCode(req, res) {
  try {
    const { id } = req.params;
    const updateData = req.body;
    const filteredData = Object.fromEntries(
      Object.entries(updateData).filter(([_, value]) => value !== undefined)
    );
    if (Object.keys(filteredData).length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No valid fields to update'
      });
    }
    const setClause = Object.keys(filteredData)
      .map((key, index) => `${key} = $${index + 2}`)
      .join(', ');
    const values = [id, ...Object.values(filteredData)];
    const result = await pool.query(`
      UPDATE promo_codes 
      SET ${setClause}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `, values);
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Promo code not found'
      });
    }
    res.json({
      success: true,
      data: result.rows[0],
      message: 'Promo code updated successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

async function deletePromoCode(req, res) {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      DELETE FROM promo_codes 
      WHERE id = $1
      RETURNING *
    `, [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Promo code not found'
      });
    }
    res.json({
      success: true,
      message: 'Promo code deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

module.exports = {
  validatePromoCode,
  getAllPromoCodes,
  createPromoCode,
  updatePromoCode,
  deletePromoCode
};

