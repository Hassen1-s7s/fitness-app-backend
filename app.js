const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const {sendEmail} = require('./utils/sendEmail');
const authRoutes = require('./routes/authRoutes');

require('dotenv').config();

const app = express();
const router = express.Router();


app.use(cors({
  origin: function (origin, callback) {

    const allowedOrigins = [
      'http://localhost:5174',
      'http://localhost:5173', 
      'http://localhost:3000',
      'http://127.0.0.1:5174',
      process.env.APP_URL
    ].filter(Boolean); 

    if (!origin || origin.includes('localhost') || origin.includes('127.0.0.1')) {
      callback(null, true);
    } 
  
    else if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));


app.options('*', cors());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/auth", authRoutes);

router.post("/send/mail", async (req, res, next) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message) {
    return next(
      res.status(400).json({
        success: false,
        message: "Please provide all details",
      })
    );
  }
  try {
    await sendEmail({
      email: "hassenbenamira@gmail.com",
      subject: "GYM WEBSITE CONTACT",
      message,
      userEmail: email,
    });
    res.status(200).json({
      success: true,
      message: "Message Sent Successfully.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: " Internal Server Error",
    });
  }
});

app.use(router);


const PORT = process.env.PORT || 9996;
const APP_URL = process.env.APP_URL || 'http://localhost:5174';

app.listen(PORT, () => {
  console.log(`🚀 Server listening at port ${PORT}`);
  console.log(`🌐 CORS enabled for: ${APP_URL}`);
  console.log(`📧 Contact endpoint: http://localhost:${PORT}/send/mail`);
});


process.on('SIGINT', () => {
  console.log('Server shutting down...');
  process.exit(0);
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));