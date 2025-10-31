const express = require('express');
const ExperienceController = require('../controllers/experienceController');

const router = express.Router();

// GET /api/experiences - Get all experiences
router.get('/', ExperienceController.getAllExperiences);

// GET /api/experiences/:id - Get experience by ID with available slots
router.get('/:id', ExperienceController.getExperienceById);

// GET /api/experiences/:id/slots - Get available slots for an experience
router.get('/:id/slots', ExperienceController.getAvailableSlots);

// GET /api/experiences/slots/:slotId - Get slot by ID
router.get('/slots/:slotId', ExperienceController.getSlotById);

// POST /api/experiences - Create new experience (admin)
router.post('/', ExperienceController.createExperience);

// PUT /api/experiences/:id - Update experience (admin)
router.put('/:id', ExperienceController.updateExperience);

// DELETE /api/experiences/:id - Delete experience (admin)
router.delete('/:id', ExperienceController.deleteExperience);

// POST /api/experiences/:id/slots - Create slots for an experience (admin)
router.post('/:id/slots', ExperienceController.createSlots);

module.exports = router;

