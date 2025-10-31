const ExperienceModel = require('../models/experienceModel');
const SlotModel = require('../models/slotModel');

async function getAllExperiences(req, res) {
  try {
    const experiences = await ExperienceModel.getAll();
    res.json({
      success: true,
      data: experiences,
      count: experiences.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

async function getExperienceById(req, res) {
  try {
    const { id } = req.params;
    const experience = await ExperienceModel.getById(id);
    if (!experience) {
      return res.status(404).json({
        success: false,
        error: 'Experience not found'
      });
    }
    const availableSlots = await ExperienceModel.getAvailableSlots(id);
    res.json({
      success: true,
      data: {
        ...experience,
        available_slots: availableSlots
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

async function getAvailableSlots(req, res) {
  try {
    const { id } = req.params;
    const experience = await ExperienceModel.getById(id);
    if (!experience) {
      return res.status(404).json({
        success: false,
        error: 'Experience not found'
      });
    }
    const availableSlots = await ExperienceModel.getAvailableSlots(id);
    res.json({
      success: true,
      data: availableSlots,
      count: availableSlots.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

async function createExperience(req, res) {
  try {
    const experienceData = req.body;
    const requiredFields = ['title', 'description', 'price', 'duration', 'location'];
    for (const field of requiredFields) {
      if (!experienceData[field]) {
        return res.status(400).json({
          success: false,
          error: `${field} is required`
        });
      }
    }
    const experience = await ExperienceModel.create(experienceData);
    res.status(201).json({
      success: true,
      data: experience,
      message: 'Experience created successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

async function updateExperience(req, res) {
  try {
    const { id } = req.params;
    const experienceData = req.body;
    const experience = await ExperienceModel.update(id, experienceData);
    if (!experience) {
      return res.status(404).json({
        success: false,
        error: 'Experience not found'
      });
    }
    res.json({
      success: true,
      data: experience,
      message: 'Experience updated successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

async function deleteExperience(req, res) {
  try {
    const { id } = req.params;
    const experience = await ExperienceModel.delete(id);
    if (!experience) {
      return res.status(404).json({
        success: false,
        error: 'Experience not found'
      });
    }
    res.json({
      success: true,
      message: 'Experience deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

async function getSlotById(req, res) {
  try {
    const { slotId } = req.params;
    const slot = await SlotModel.getById(slotId);
    if (!slot) {
      return res.status(404).json({
        success: false,
        error: 'Slot not found'
      });
    }
    res.json({
      success: true,
      data: slot
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

async function createSlots(req, res) {
  try {
    const { id } = req.params;
    const { slots } = req.body;
    if (!slots || !Array.isArray(slots)) {
      return res.status(400).json({
        success: false,
        error: 'Slots array is required'
      });
    }
    for (const slot of slots) {
      const requiredFields = ['date', 'start_time', 'end_time', 'total_spots'];
      for (const field of requiredFields) {
        if (!slot[field]) {
          return res.status(400).json({
            success: false,
            error: `Slot ${field} is required`
          });
        }
      }
    }
    const createdSlots = await SlotModel.createSlots(id, slots);
    res.status(201).json({
      success: true,
      data: createdSlots,
      message: 'Slots created successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

module.exports = {
  getAllExperiences,
  getExperienceById,
  getAvailableSlots,
  getSlotById,
  createExperience,
  updateExperience,
  deleteExperience,
  createSlots
};

