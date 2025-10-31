const express = require('express');
const PromoController = require('../controllers/promoController');

const router = express.Router();

// POST /api/promo/validate - Validate promo code
router.post('/validate', PromoController.validatePromoCode);

// GET /api/promo - Get all promo codes (admin)
router.get('/', PromoController.getAllPromoCodes);

// POST /api/promo - Create promo code (admin)
router.post('/', PromoController.createPromoCode);

// PUT /api/promo/:id - Update promo code (admin)
router.put('/:id', PromoController.updatePromoCode);

// DELETE /api/promo/:id - Delete promo code (admin)
router.delete('/:id', PromoController.deletePromoCode);

module.exports = router;

