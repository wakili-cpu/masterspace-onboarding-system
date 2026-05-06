import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { PrismaClient } from '@prisma/client';
import authRoutes from './routes/auth.js';
import taskRoutes from './routes/tasks.js';
import assessmentRoutes from './routes/assessments.js';
import dashboardRoutes from './routes/dashboard.js';

// Load environment variables
dotenv.config();

// Initialize Prisma Client
export const prisma = new PrismaClient();

const app = express();

// ============================================
// ENSURE UPLOADS DIRECTORY EXISTS
// ============================================
const uploadsDir = path.join(process.cwd(), 'uploads', 'tasks');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log('✅ Created uploads directory');
}

// ============================================
// MIDDLEWARE
// ============================================

// CORS middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001', 'http://127.0.0.1:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// JSON parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files for uploads
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ============================================
// HEALTH CHECK ENDPOINTS
// ============================================

// Basic health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    message: 'Masterspace Backend is running',
    uptime: process.uptime()
  });
});

// Database connection test
app.get('/api/test-db', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1 as connected`;
    const userCount = await prisma.user.count();
    const taskCount = await prisma.task.count();
    res.json({ 
      connected: true, 
      users: userCount,
      tasks: taskCount,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Database test error:', error);
    res.status(500).json({ 
      connected: false, 
      error: error.message 
    });
  }
});

// Server info endpoint
app.get('/api/info', (req, res) => {
  res.json({
    name: 'Masterspace Onboarding System',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    nodeVersion: process.version
  });
});

// ============================================
// API ROUTES
// ============================================

// Authentication routes (login, register, me)
app.use('/api/auth', authRoutes);

// Task management routes (CRUD operations)
app.use('/api/tasks', taskRoutes);

// Assessment routes (quiz submission, review, pending)
app.use('/api/assessments', assessmentRoutes);

// Dashboard routes (progress, manager stats)
app.use('/api/dashboard', dashboardRoutes);

// ============================================
// FALLBACK ROUTES
// ============================================

// 404 handler - Route not found
app.use('*', (req, res) => {
  res.status(404).json({ 
    error: 'Route not found',
    path: req.originalUrl,
    method: req.method,
    availableEndpoints: [
      'GET /api/health',
      'GET /api/test-db',
      'GET /api/info',
      'POST /api/auth/register',
      'POST /api/auth/login',
      'GET /api/auth/me',
      'GET /api/tasks',
      'GET /api/tasks/all/tasks',
      'POST /api/tasks/create-with-file',
      'POST /api/tasks/assign',
      'DELETE /api/tasks/:taskId',
      'POST /api/assessments/submit',
      'GET /api/assessments/pending',
      'GET /api/dashboard/my-progress',
      'GET /api/dashboard/manager'
    ]
  });
});

// ============================================
// GLOBAL ERROR HANDLER
// ============================================

app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  
  // Multer file upload error (file too large)
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ 
      error: 'File too large', 
      message: 'Maximum file size is 10MB' 
    });
  }
  
  // Multer file upload error (invalid file type)
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({ 
      error: 'Invalid file', 
      message: 'Unexpected file field' 
    });
  }
  
  // JWT authentication errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ 
      error: 'Invalid token', 
      message: 'Authentication token is invalid' 
    });
  }
  
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ 
      error: 'Token expired', 
      message: 'Authentication token has expired. Please login again.' 
    });
  }
  
  // Prisma database errors
  if (err.code === 'P2002') {
    return res.status(409).json({ 
      error: 'Duplicate entry', 
      message: 'A record with this value already exists' 
    });
  }
  
  if (err.code === 'P2025') {
    return res.status(404).json({ 
      error: 'Not found', 
      message: 'The requested record was not found' 
    });
  }
  
  if (err.code === 'P2003') {
    return res.status(400).json({ 
      error: 'Foreign key constraint failed', 
      message: 'Related record does not exist' 
    });
  }
  
  // Default internal server error
  res.status(500).json({ 
    error: 'Internal server error', 
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong',
    timestamp: new Date().toISOString()
  });
});

// ============================================
// START SERVER
// ============================================

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════════════════════════╗
║                                                                               ║
║                    🚀 MASTERSPACE BACKEND IS RUNNING                          ║
║                                                                               ║
║     📍 Server:     http://localhost:${PORT}                                    ║
║     ✅ Health:     http://localhost:${PORT}/api/health                         ║
║     🗄️  Database:  PostgreSQL                                                 ║
║     📁 Uploads:    ${uploadsDir}                                              ║
║                                                                               ║
║     📊 Available Endpoints:                                                   ║
║     ─────────────────────────────────────────────────────────────────────────║
║     GET  /api/health              - Health check                              ║
║     GET  /api/test-db             - Test database connection                  ║
║     POST /api/auth/register       - Register new user                         ║
║     POST /api/auth/login          - Login user                                ║
║     GET  /api/tasks               - Get user tasks                            ║
║     GET  /api/tasks/all/tasks     - Get all tasks (manager)                   ║
║     POST /api/tasks/create-with-file - Create task with file upload          ║
║     POST /api/tasks/assign        - Assign task to user                       ║
║     DELETE /api/tasks/:taskId     - Delete task                               ║
║     POST /api/assessments/submit  - Submit quiz or submission                 ║
║     GET  /api/assessments/pending - Get pending submissions (manager)         ║
║     GET  /api/dashboard/my-progress - Get user progress                       ║
║     GET  /api/dashboard/manager   - Manager dashboard stats                   ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
  `);
});

// ============================================
// GRACEFUL SHUTDOWN HANDLING
// ============================================

const gracefulShutdown = async (signal) => {
  console.log(`\n[${new Date().toISOString()}] ${signal} received. Shutting down gracefully...`);
  
  // Close the server first
  server.close(async () => {
    console.log(`[${new Date().toISOString()}] HTTP server closed`);
    
    // Disconnect Prisma from database
    await prisma.$disconnect();
    console.log(`[${new Date().toISOString()}] Database disconnected`);
    
    console.log(`[${new Date().toISOString()}] Graceful shutdown completed`);
    process.exit(0);
  });
  
  // Force shutdown after 10 seconds if graceful shutdown fails
  setTimeout(() => {
    console.error(`[${new Date().toISOString()}] Could not close connections in time, forcefully shutting down`);
    process.exit(1);
  }, 10000);
};

// Handle shutdown signals
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error(`[${new Date().toISOString()}] Uncaught Exception:`, error);
  gracefulShutdown('UNCAUGHT_EXCEPTION');
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error(`[${new Date().toISOString()}] Unhandled Rejection:`, reason);
  gracefulShutdown('UNHANDLED_REJECTION');
});

export default app;