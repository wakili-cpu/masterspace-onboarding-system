import express from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { prisma } from '../index.js';
import { authMiddleware, managerOnly } from '../middleware/auth.js';

const router = express.Router();

// Configure file upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = './uploads/tasks';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// ============================================
// GET USER TASKS
// ============================================
router.get('/', authMiddleware, async (req, res) => {
  try {
    const assignments = await prisma.assignment.findMany({
      where: { userId: req.user.id },
      include: {
        task: { include: { assessments: true } },
        submissions: true
      },
      orderBy: { task: { order: 'asc' } }
    });
    res.json(assignments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// GET SINGLE ASSIGNMENT
// ============================================
router.get('/:assignmentId', authMiddleware, async (req, res) => {
  try {
    const assignment = await prisma.assignment.findUnique({
      where: { id: parseInt(req.params.assignmentId) },
      include: {
        task: { include: { assessments: true } },
        submissions: true
      }
    });
    
    if (!assignment) return res.status(404).json({ error: 'Assignment not found' });
    if (assignment.userId !== req.user.id && req.user.role === 'EMPLOYEE') {
      return res.status(403).json({ error: 'Access denied' });
    }
    res.json(assignment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// UPDATE TASK STATUS
// ============================================
router.patch('/:assignmentId/status', authMiddleware, async (req, res) => {
  const { status } = req.body;
  try {
    const assignment = await prisma.assignment.update({
      where: { id: parseInt(req.params.assignmentId) },
      data: { status, completedAt: status === 'COMPLETED' ? new Date() : null }
    });
    res.json(assignment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// GET ALL EMPLOYEES AND INTERNS (MANAGER)
// ============================================
router.get('/employees', authMiddleware, managerOnly, async (req, res) => {
  try {
    const employees = await prisma.user.findMany({
      where: { role: { in: ['EMPLOYEE', 'INTERN'] } },
      select: { id: true, name: true, email: true, role: true, department: true, startDate: true }
    });
    res.json(employees);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// CREATE TASK WITH FILE UPLOAD (MANAGER)
// ============================================
router.post('/create-with-file', authMiddleware, managerOnly, upload.single('attachment'), async (req, res) => {
  const { title, description, type, order, dueDate, timeLimit, passingScore, questions } = req.body;
  
  try {
    const task = await prisma.task.create({
      data: {
        title,
        description: description || '',
        type: type || 'SIMPLE',
        order: parseInt(order) || 0,
        dueDate: dueDate ? new Date(dueDate) : null,
        attachment: req.file ? req.file.filename : null,
        attachmentPath: req.file ? req.file.path : null
      }
    });
    
    if (type === 'QUIZ') {
      await prisma.assessment.create({
        data: {
          taskId: task.id,
          type: 'QUIZ',
          questions: questions || JSON.stringify([
            { question: 'Sample Question', options: ['A', 'B', 'C', 'D'], correctAnswer: 'A' }
          ]),
          passingScore: passingScore ? parseInt(passingScore) : 70,
          timeLimit: timeLimit ? parseInt(timeLimit) : 30
        }
      });
    } else if (type === 'SUBMISSION') {
      await prisma.assessment.create({
        data: {
          taskId: task.id,
          type: 'SUBMISSION',
          passingScore: passingScore ? parseInt(passingScore) : 70
        }
      });
    }
    
    res.json({ task, file: req.file });
  } catch (error) {
    console.error('Error creating task:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// DELETE TASK (MANAGER)
// ============================================
router.delete('/:taskId', authMiddleware, managerOnly, async (req, res) => {
  try {
    await prisma.assessment.deleteMany({ where: { taskId: parseInt(req.params.taskId) } });
    await prisma.assignment.deleteMany({ where: { taskId: parseInt(req.params.taskId) } });
    await prisma.task.delete({ where: { id: parseInt(req.params.taskId) } });
    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Error deleting task:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// ASSIGN TASK TO USER (MANAGER)
// ============================================
router.post('/assign', authMiddleware, managerOnly, async (req, res) => {
  const { userId, taskId, dueDate } = req.body;
  
  try {
    const assignment = await prisma.assignment.upsert({
      where: { userId_taskId: { userId: parseInt(userId), taskId: parseInt(taskId) } },
      update: { dueDate: dueDate ? new Date(dueDate) : null },
      create: {
        userId: parseInt(userId),
        taskId: parseInt(taskId),
        status: 'NOT_STARTED',
        dueDate: dueDate ? new Date(dueDate) : null
      }
    });
    res.json(assignment);
  } catch (error) {
    console.error('Error assigning task:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// GET ALL TASKS (MANAGER)
// ============================================
router.get('/all/tasks', authMiddleware, managerOnly, async (req, res) => {
  try {
    const tasks = await prisma.task.findMany({
      include: {
        assessments: true,
        assignments: { include: { user: true } }
      },
      orderBy: { order: 'asc' }
    });
    res.json(tasks);
  } catch (error) {
    console.error('Error fetching all tasks:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;