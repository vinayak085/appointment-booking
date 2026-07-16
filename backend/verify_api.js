import mongoose from 'mongoose';
import express from 'express';
import dotenv from 'dotenv';
import { MongoMemoryServer } from 'mongodb-memory-server';
import authRoutes from './routes/authRoutes.js';
import slotRoutes from './routes/slotRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import { errorHandler } from './middleware/errorMiddleware.js';
import User from './models/User.js';
import Slot from './models/Slot.js';
import Booking from './models/Booking.js';

dotenv.config();

const PORT = 5001;

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/slots', slotRoutes);
app.use('/api/bookings', bookingRoutes);
app.use(errorHandler);

let server;
let mongoServer;

async function runTests() {
  try {
    console.log('Starting In-Memory MongoDB Server...');
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    console.log(`In-Memory MongoDB started at: ${mongoUri}`);

    console.log('Connecting mongoose...');
    await mongoose.connect(mongoUri);
    console.log('Database connected.');

    server = app.listen(PORT, () => {
      console.log(`Test server running on port ${PORT}`);
    });

    const baseUrl = `http://localhost:${PORT}/api`;

    // 1. Register a Provider
    console.log('\n--- Test 1: Register Provider ---');
    const providerRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Dr. Jane Smith',
        email: 'jane@smith.com',
        password: 'password123',
        role: 'provider',
        timezone: 'America/New_York'
      })
    });
    const providerJson = await providerRes.json();
    if (!providerJson.success) throw new Error('Provider registration failed: ' + JSON.stringify(providerJson));
    const providerToken = providerJson.data.token;
    const providerId = providerJson.data._id;
    console.log('Provider registered successfully!');

    // 2. Register a User
    console.log('\n--- Test 2: Register User ---');
    const userRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'John Doe',
        email: 'john@doe.com',
        password: 'password123',
        role: 'user',
        timezone: 'Asia/Kolkata'
      })
    });
    const userJson = await userRes.json();
    if (!userJson.success) throw new Error('User registration failed: ' + JSON.stringify(userJson));
    const userToken = userJson.data.token;
    console.log('User registered successfully!');

    // 3. Create available Slots
    console.log('\n--- Test 3: Create Slots ---');
    const now = new Date();
    // Slot 1: Tomorrow 10:00 - 11:00 UTC
    const slot1Start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 10, 0));
    const slot1End = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 11, 0));
    
    // Slot 2: Tomorrow 11:00 - 12:00 UTC
    const slot2Start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 11, 0));
    const slot2End = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 12, 0));

    const createSlot1 = await fetch(`${baseUrl}/slots`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${providerToken}`
      },
      body: JSON.stringify({ startTime: slot1Start.toISOString(), endTime: slot1End.toISOString() })
    });
    const slot1Json = await createSlot1.json();
    if (!slot1Json.success) throw new Error('Slot 1 creation failed: ' + JSON.stringify(slot1Json));
    const slot1Id = slot1Json.data._id;
    console.log('Slot 1 created.');

    const createSlot2 = await fetch(`${baseUrl}/slots`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${providerToken}`
      },
      body: JSON.stringify({ startTime: slot2Start.toISOString(), endTime: slot2End.toISOString() })
    });
    const slot2Json = await createSlot2.json();
    const slot2Id = slot2Json.data._id;
    console.log('Slot 2 created.');

    // 4. Overlap Check
    console.log('\n--- Test 4: Overlap Prevention ---');
    const overlapStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 10, 30));
    const overlapEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 11, 30));
    const overlapRes = await fetch(`${baseUrl}/slots`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${providerToken}`
      },
      body: JSON.stringify({ startTime: overlapStart.toISOString(), endTime: overlapEnd.toISOString() })
    });
    const overlapJson = await overlapRes.json();
    if (overlapJson.success) {
      throw new Error('Overlap validation failed! Overlapping slot was created.');
    }
    console.log('Overlap successfully blocked:', overlapJson.message);

    // 5. Get Available Slots with Filters
    console.log('\n--- Test 5: Get Available Slots ---');
    const filterDate = slot1Start.toISOString().split('T')[0];
    const getSlotsRes = await fetch(`${baseUrl}/slots?provider=${providerId}&date=${filterDate}&page=1&limit=5`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    const getSlotsJson = await getSlotsRes.json();
    if (!getSlotsJson.success || getSlotsJson.data.length !== 2) {
      throw new Error('Get available slots filter failed: ' + JSON.stringify(getSlotsJson));
    }
    console.log(`Found ${getSlotsJson.data.length} slots. Pagination matches.`);

    // 6. Book a Slot & Prevent Double Booking
    console.log('\n--- Test 6: Book Slot & Concurrency Check ---');
    // We will fire two concurrent book requests for Slot 1
    const [bookRes1, bookRes2] = await Promise.all([
      fetch(`${baseUrl}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ slotId: slot1Id })
      }),
      fetch(`${baseUrl}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ slotId: slot1Id })
      })
    ]);

    const book1Json = await bookRes1.json();
    const book2Json = await bookRes2.json();

    const successCount = (book1Json.success ? 1 : 0) + (book2Json.success ? 1 : 0);
    if (successCount !== 1) {
      throw new Error(`Double booking prevention failed! Success count: ${successCount}. Book1: ${JSON.stringify(book1Json)}, Book2: ${JSON.stringify(book2Json)}`);
    }
    console.log('Double booking successfully prevented. Only one request succeeded.');

    const activeBooking = book1Json.success ? book1Json.data : book2Json.data;

    // 7. Get My Bookings
    console.log('\n--- Test 7: Get My Bookings ---');
    const myBookingsRes = await fetch(`${baseUrl}/bookings/me`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    const myBookingsJson = await myBookingsRes.json();
    if (!myBookingsJson.success || myBookingsJson.data.length !== 1) {
      throw new Error('Failed to retrieve user bookings: ' + JSON.stringify(myBookingsJson));
    }
    console.log('Bookings retrieved successfully.');

    // 8. Reschedule Booking
    console.log('\n--- Test 8: Reschedule Booking ---');
    const rescheduleRes = await fetch(`${baseUrl}/bookings/${activeBooking._id}/reschedule`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
      body: JSON.stringify({ newSlotId: slot2Id })
    });
    const rescheduleJson = await rescheduleRes.json();
    if (!rescheduleJson.success) {
      throw new Error('Reschedule failed: ' + JSON.stringify(rescheduleJson));
    }
    console.log('Reschedule completed.');

    // Verify slots status
    const verifiedOldSlot = await Slot.findById(slot1Id);
    const verifiedNewSlot = await Slot.findById(slot2Id);
    if (verifiedOldSlot.isBooked || !verifiedNewSlot.isBooked) {
      throw new Error('Slot booking statuses not updated correctly after rescheduling!');
    }
    console.log('Confirmed old slot is freed and new slot is booked.');

    // 9. Cancel Booking
    console.log('\n--- Test 9: Cancel Booking ---');
    const cancelRes = await fetch(`${baseUrl}/bookings/${activeBooking._id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    const cancelJson = await cancelRes.json();
    if (!cancelJson.success) {
      throw new Error('Cancel booking failed: ' + JSON.stringify(cancelJson));
    }
    const cancelledSlot = await Slot.findById(slot2Id);
    if (cancelledSlot.isBooked) {
      throw new Error('Cancelled slot was not marked as available!');
    }
    console.log('Booking successfully cancelled and slot is available again.');

    console.log('\n==================================');
    console.log('ALL TESTS PASSED SUCCESSFULLY! ✅');
    console.log('==================================');

  } catch (error) {
    console.error('\n❌ TEST FAILED:', error.message);
    console.error(error);
  } finally {
    if (server) server.close();
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
    console.log('Mongoose & Mongo Server stopped. Exit.');
    process.exit(0);
  }
}

runTests();
