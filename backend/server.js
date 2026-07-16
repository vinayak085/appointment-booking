import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import slotRoutes from './routes/slotRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';

// Load environment variables
dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/slots', slotRoutes);
app.use('/api/bookings', bookingRoutes);

// Root route
app.get('/', (req, res) => {
  res.send('Appointment Booking API is running...');
});

// Error handling
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  let mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/appointment-booking';
  
  try {
    console.log(`Connecting to MongoDB at: ${mongoUri}`);
    // Fast timeout of 2 seconds to fail quickly if Mongo is not running locally
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 2000 });
    console.log('MongoDB Connected successfully!');
  } catch (error) {
    console.warn(`Could not connect to MongoDB at ${mongoUri}. Falling back to In-Memory MongoDB...`);
    try {
      const mongoServer = await MongoMemoryServer.create();
      const fallbackUri = mongoServer.getUri();
      console.log(`In-Memory MongoDB Server started at: ${fallbackUri}`);
      await mongoose.connect(fallbackUri);
      console.log('Connected to In-Memory MongoDB successfully!');
    } catch (fallbackError) {
      console.error(`Fallback MongoDB failed: ${fallbackError.message}`);
      process.exit(1);
    }
  }

  app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
};

startServer();
