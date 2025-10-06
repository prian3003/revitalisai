const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const Revitalisasi = require('./models/Revitalisasi');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/revitalisasi';

async function seedDatabase() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('MongoDB connected successfully');

    const count = await Revitalisasi.countDocuments();
    if (count > 0) {
      console.log(`Database already has ${count} records. Skipping seed.`);
      console.log('To re-seed, run: npm run seed:force');
      process.exit(0);
    }

    const dataPath = path.join(__dirname, 'data', 'revitalisasi.json');
    const rawData = fs.readFileSync(dataPath, 'utf-8');
    const data = JSON.parse(rawData);

    console.log(`Importing ${data.length} records...`);

    await Revitalisasi.insertMany(data);

    console.log('Database seeded successfully!');
    console.log(`Inserted ${data.length} records`);

    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
}

async function forceSeed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('MongoDB connected successfully');

    await Revitalisasi.deleteMany({});
    console.log('Cleared existing data');

    const dataPath = path.join(__dirname, 'data', 'revitalisasi.json');
    const rawData = fs.readFileSync(dataPath, 'utf-8');
    const data = JSON.parse(rawData);

    console.log(`Importing ${data.length} records...`);

    await Revitalisasi.insertMany(data);

    console.log('Database seeded successfully!');
    console.log(`Inserted ${data.length} records`);

    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
}

if (process.argv.includes('--force')) {
  forceSeed();
} else {
  seedDatabase();
}
