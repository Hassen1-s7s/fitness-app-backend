// backend/routes/authRoutes.js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const User = require('../models/User');

const router = express.Router();

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ success: false, message: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};


router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, height, weight, gender } = req.body;
    
    const existingUser = await User.findOne({ email });
    if (existingUser) {
        return res.status(401).json({
          success: false,
          message: 'An account with this email exists already'
        });
    }

    const heightInMeters = height / 100;
    const bmi = (weight / (heightInMeters * heightInMeters)).toFixed(1);
    const idealWeight = gender === 'Male' 
      ? (height - 100) * 0.9 
      : (height - 100) * 0.85;

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await new User({
      name,
      email,
      password: hashedPassword,
      height,
      weight,
      gender,
      bmi,
      idealWeight
    }).save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: '30d'
    });

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        bmi: user.bmi,
        height: user.height,
        weight: user.weight,
        gender: user.gender,
        idealWeight: user.idealWeight
      }
    });
  } catch (error) {
    console.log(error.message)
    res.status(500).json({
      success: false,
      message: 'حدث خطأ في السيرفر'
    });
  }
});

router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});


router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { height, weight } = req.body;
    
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    
    if (height) user.height = height;
    if (weight) user.weight = weight;
    
    const heightInMeters = user.height / 100;
    user.bmi = (user.weight / (heightInMeters * heightInMeters)).toFixed(1);
    user.idealWeight = user.gender === 'Male' 
      ? (user.height - 100) * 0.9 
      : (user.height - 100) * 0.85;

    await user.save();

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        height: user.height,
        weight: user.weight,
        bmi: user.bmi,
        idealWeight: user.idealWeight,
        gender: user.gender
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;