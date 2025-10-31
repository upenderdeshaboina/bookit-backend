const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
// Sample experiences data
const experiences = [
  {
    title: "Mountain Hiking Adventure",
    description: "Experience the breathtaking views from the highest peaks. A challenging 8-hour hike through pristine mountain trails with experienced guides.",
    price: 89.99,
    duration: 8,
    location: "Rocky Mountains, Colorado",
    image_url: "https://images.unsplash.com/photo-1551632811-561732d1e306?w=800&h=600&fit=crop",
    max_participants: 12
  },
  {
    title: "City Food Tour",
    description: "Discover the hidden culinary gems of the city. Taste authentic local dishes and learn about the culture through food.",
    price: 65.00,
    duration: 4,
    location: "Downtown District",
    image_url: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&h=600&fit=crop",
    max_participants: 15
  },
  {
    title: "Sunset Kayaking",
    description: "Paddle through calm waters as the sun sets over the horizon. Perfect for beginners and experienced kayakers alike.",
    price: 75.50,
    duration: 3,
    location: "Crystal Lake",
    image_url: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&h=600&fit=crop",
    max_participants: 8
  },
  {
    title: "Photography Workshop",
    description: "Learn professional photography techniques from award-winning photographers. Bring your camera and capture stunning images.",
    price: 120.00,
    duration: 6,
    location: "Art Gallery District",
    image_url: "https://images.unsplash.com/photo-1606983340126-99ab4feaa64a?w=800&h=600&fit=crop",
    max_participants: 10
  },
  {
    title: "Wine Tasting Experience",
    description: "Sample premium wines from local vineyards. Learn about wine making process and food pairing techniques.",
    price: 95.00,
    duration: 2,
    location: "Valley Vineyards",
    image_url: "https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?w=800&h=600&fit=crop",
    max_participants: 20
  },
  {
    title: "Rock Climbing Adventure",
    description: "Challenge yourself with our guided rock climbing experience. All equipment provided, suitable for all skill levels.",
    price: 110.00,
    duration: 5,
    location: "Granite Cliffs",
    image_url: "https://images.unsplash.com/photo-1522163182402-834f871fd851?w=800&h=600&fit=crop",
    max_participants: 6
  }
];

// Sample promo codes
const promoCodes = [
  {
    code: "SAVE10",
    description: "10% off on bookings over $100",
    discount_type: "percentage",
    discount_value: 10,
    min_booking_amount: 100,
    max_discount_amount: 50,
    usage_limit: 100,
    valid_until: "2025-12-31"
  },
  {
    code: "FLAT100",
    description: "$100 off on bookings over $200",
    discount_type: "fixed",
    discount_value: 100,
    min_booking_amount: 200,
    usage_limit: 50,
    valid_until: "2025-12-31"
  },
  {
    code: "WELCOME20",
    description: "20% off for new customers",
    discount_type: "percentage",
    discount_value: 20,
    min_booking_amount: 50,
    max_discount_amount: 30,
    usage_limit: 200,
    valid_until: "2024-12-31"
  }
];

// Generate sample slots for each experience
function generateSlots(experienceId, startDate, days = 30) {
  const slots = [];
  const timeSlots = [
    { start: "09:00", end: "12:00" },
    { start: "13:00", end: "16:00" },
    { start: "17:00", end: "20:00" }
  ];

  for (let i = 0; i < days; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    
    // Skip some random days to make it more realistic
    if (Math.random() < 0.3) continue;
    
    timeSlots.forEach(timeSlot => {
      // Randomly skip some time slots
      if (Math.random() < 0.2) return;
      
      slots.push({
        experience_id: experienceId,
        date: date.toISOString().split('T')[0],
        start_time: timeSlot.start,
        end_time: timeSlot.end,
        total_spots: Math.floor(Math.random() * 8) + 4, // 4-12 spots
        available_spots: 0 // Will be updated after creation
      });
    });
  }
  
  return slots;
}

async function seedDatabase() {
  try {
    console.log('Starting database seeding...');

    
    // Import database modules after dotenv is loaded
    const { pool, initializeDatabase } = require('../config/db');
    
    // Initialize database and tables
    await initializeDatabase();
    
    // Clear existing data
    console.log('Clearing existing data...');
    await pool.query('DELETE FROM bookings');
    await pool.query('DELETE FROM slots');
    await pool.query('DELETE FROM experiences');
    await pool.query('DELETE FROM promo_codes');
    
    // Insert experiences
    console.log('Inserting experiences...');
    const experienceIds = [];
    for (const exp of experiences) {
      const result = await pool.query(`
        INSERT INTO experiences (title, description, price, duration, location, image_url, max_participants)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id
      `, [exp.title, exp.description, exp.price, exp.duration, exp.location, exp.image_url, exp.max_participants]);
      
      experienceIds.push(result.rows[0].id);
    }
    
    // Insert slots for each experience
    console.log('Creating time slots...');
    const startDate = new Date();
    startDate.setDate(startDate.getDate() + 1); // Start from tomorrow
    
    for (let i = 0; i < experienceIds.length; i++) {
      const slots = generateSlots(experienceIds[i], startDate);
      
      for (const slot of slots) {
        await pool.query(`
          INSERT INTO slots (experience_id, date, start_time, end_time, total_spots, available_spots)
          VALUES ($1, $2, $3, $4, $5, $5)
        `, [slot.experience_id, slot.date, slot.start_time, slot.end_time, slot.total_spots]);
      }
    }
    
    // Insert promo codes
    console.log('Adding promo codes...');
    for (const promo of promoCodes) {
      await pool.query(`
        INSERT INTO promo_codes (code, description, discount_type, discount_value, min_booking_amount, max_discount_amount, usage_limit, valid_until)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, [promo.code, promo.description, promo.discount_type, promo.discount_value, promo.min_booking_amount, promo.max_discount_amount, promo.usage_limit, promo.valid_until]);
    }
    
    // Get final counts
    const expCount = await pool.query('SELECT COUNT(*) FROM experiences');
    const slotCount = await pool.query('SELECT COUNT(*) FROM slots');
    const promoCount = await pool.query('SELECT COUNT(*) FROM promo_codes');
    
    console.log(' Database seeded successfully!');
    console.log(`Created ${expCount.rows[0].count} experiences`);
    console.log(` Created ${slotCount.rows[0].count} time slots`);
    console.log(` Created ${promoCount.rows[0].count} promo codes`);
    
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    try {
      const { pool } = require('../config/db');
      if (pool) {
        await pool.end();
      }
    } catch (_) {}
  }
}

// Run seeding if this file is executed directly
if (require.main === module) {
  seedDatabase();
}

module.exports = { seedDatabase };
