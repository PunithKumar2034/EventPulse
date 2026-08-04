require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Routes
const eventsRouter = require('./routes/events');
const checkinRouter = require('./routes/checkin');
const resultsRouter = require('./routes/results');
const leaderboardRouter = require('./routes/leaderboard');
const statsRouter = require('./routes/stats');
const notificationsRouter = require('./routes/notifications');

app.use('/api/events', eventsRouter);
app.use('/api/checkin', checkinRouter);
app.use('/api/results', resultsRouter);
app.use('/api/leaderboard', leaderboardRouter);
app.use('/api/stats', statsRouter);
app.use('/api/notifications', notificationsRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date() });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Backend Server running on http://0.0.0.0:${PORT} (Accessible on Local Network)`);
});
