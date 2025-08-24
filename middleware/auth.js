const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authMiddleware = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '') || req.cookies?.token;
    
    if (!token) {
      return res.status(401).render('auth/login', { error: 'Access denied. Please login.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      return res.status(401).render('auth/login', { error: 'User not found.' });
    }

    req.user = user;
    res.locals.user = user;
    next();
  } catch (error) {
    res.status(401).render('auth/login', { error: 'Invalid token.' });
  }
};

module.exports = authMiddleware;