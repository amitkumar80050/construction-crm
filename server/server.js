const app = require('./app');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

const http = require('http');
const { Server } = require('socket.io');
const initSocket = require('./sockets');


process.on('unhandledRejection', (reason) => {
  console.error('⚠️  Unhandled Rejection:', reason);
});

// Load environment variables
dotenv.config();

const PORT = process.env.PORT || 5000;

// Connect to MongoDB only if MONGO_URI is defined
if (process.env.MONGO_URI) {
  mongoose.connect(process.env.MONGO_URI)
    .then(async () => {
      console.log('✅ MongoDB connected successfully');
      try {
        const User = require('./models/User');
        const Team = require('./models/Team');
        const targetAdmin = await User.findOne({ email: 'amityadav80050@gmail.com' });
        const legacyAdmin = await User.findOne({ email: 'admin@buildtrackpro.com' });
        if (!targetAdmin || legacyAdmin) {
          const Lead = require('./models/Lead');
          const SiteVisit = require('./models/SiteVisit');
          const Remark = require('./models/Remark');
          const Notification = require('./models/Notification');
          const Attendance = require('./models/Attendance');
          await Promise.all([
            User.deleteMany({}),
            Lead.deleteMany({}),
            SiteVisit.deleteMany({}),
            Remark.deleteMany({}),
            Notification.deleteMany({}),
            Attendance.deleteMany({}),
          ]);
          const admin = await User.create({
            userId: 'USR-0001',
            name: 'Amit yadav',
            email: 'amityadav80050@gmail.com',
            password: 'password123',
            phone: '09169137366',
            role: 'admin',
            department: 'management',
            teamIds: [],
            status: 'ACTIVE',
            emailVerified: true,
            isActive: true,
          });
          let lucknowTeam = await Team.findOne({ nameKey: 'lucknow' });
          if (!lucknowTeam) {
            lucknowTeam = await Team.create({
              name: 'lucknow',
              code: 'LKO',
              department: 'sales',
              description: 'Lucknow team',
              status: 'ACTIVE',
              createdBy: admin._id,
            });
          }
          const manager = await User.create({
            userId: 'USR-0002',
            name: 'amit kumar',
            email: 'Amityadav50800@gmail.com',
            password: 'password123',
            phone: '9169137366',
            role: 'manager',
            department: 'operations',
            teamIds: [lucknowTeam._id],
            status: 'ACTIVE',
            emailVerified: true,
            isActive: true,
            createdBy: admin._id,
          });
          lucknowTeam.teamLead = manager._id;
          await lucknowTeam.save();
          await User.create({
            userId: 'USR-0003',
            name: 'sonu yadav',
            email: 'sy690767@gmail.com',
            password: 'password123',
            phone: '8960625370',
            role: 'telecaller',
            department: 'sales',
            teamIds: [lucknowTeam._id],
            status: 'ACTIVE',
            emailVerified: true,
            isActive: true,
            createdBy: admin._id,
          });
          await User.create({
            userId: 'USR-0004',
            name: 'sumit yadav',
            email: 'sumityadav80050@gmail.com',
            password: 'password123',
            phone: '8960625370',
            role: 'Sales Executive',
            department: 'sales',
            teamIds: [lucknowTeam._id],
            status: 'ACTIVE',
            emailVerified: true,
            isActive: true,
            createdBy: admin._id,
          });
          console.log('✅ Replaced database users with the 4 requested users');
        }
      } catch (migErr) {
        console.warn('User migration warning:', migErr.message);
      }
      startServer();
    })
    .catch((err) => {
      console.error('❌ MongoDB connection error:', err.message);
      console.log('⚠️  Starting server without MongoDB connection');
      startServer();
    });
} else {
  console.log('⚠️  MONGO_URI not found in .env file');
  console.log('⚠️  Starting server without MongoDB connection');
  startServer();
}

// Replace app.listen(PORT, ...) with:
const httpServer = http.createServer(app);
const socketEnvOrigins = (process.env.CLIENT_URL || process.env.Lead_URL || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);
const socketOrigins = Array.from(new Set([
  ...socketEnvOrigins,
  'https://construction-crm-ouey.vercel.app',
  'https://construction-crm-git-main-amit-a56b.vercel.app',
  'http://localhost:3000',
]));
const io = new Server(httpServer, {
  cors: {
    origin: (origin, callback) => {
      if (!origin || socketOrigins.includes(origin) || /^https:\/\/construction-crm[\w-]*\.vercel\.app$/.test(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Socket CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  },
});
initSocket(io);

function startServer() {
  httpServer.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
  });
}