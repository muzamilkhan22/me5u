require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');

const authRoutes = require('./routes/auth');
const videoRoutes = require('./routes/videos');

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('combined'));

// Basic rate limiter
const limiter = rateLimit({ windowMs: 15*60*1000, max: 200 });
app.use(limiter);

mongoose.connect(process.env.MONGO_URI, {});

app.use('/api/auth', authRoutes);
app.use('/api/videos', videoRoutes);

app.get('/', (req, res) => res.json({ ok: true, message: 'Download-only backend' }));

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Server listening ${port}`));
