const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');

// Load environment variables
dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Base Test Route
app.get('/', (req, res) => {
  res.send('Sahaay API is running...');
});

// Routes (We will uncomment these as we create each file)
app.use('/api/auth', require('./routers/authRoutes'));
app.use('/api/workers', require('./routers/workerRoutes'));
// app.use('/api/bookings', require('./routers/bookingRoutes'));
app.use('/api/admin', require('./routers/adminRoutes'));
// app.use('/api/reviews', require('./routers/reviewRoutes'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));