import express from 'express';
import { prisma } from '../index.js';
import { authMiddleware, managerOnly } from '../middleware/auth.js';

const router = express.Router();

// ============================================
// EMPLOYEE PROGRESS
// ============================================
router.get('/my-progress', authMiddleware, async (req, res) => {
  try {
    const assignments = await prisma.assignment.findMany({
      where: { userId: req.user.id },
      include: { task: true, submissions: true },
      orderBy: { task: { order: 'asc' } }
    });
    
    const total = assignments.length;
    const completed = assignments.filter(a => a.status === 'COMPLETED').length;
    
    res.json({
      assignments,
      progress: {
        total,
        completed,
        percentage: total > 0 ? (completed / total) * 100 : 0
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// MANAGER DASHBOARD
// ============================================
router.get('/manager', authMiddleware, managerOnly, async (req, res) => {
  try {
    const employees = await prisma.user.findMany({
      where: { role: { in: ['EMPLOYEE', 'INTERN'] } },
      include: {
        assignments: {
          include: { task: true, submissions: true }
        }
      }
    });
    
    const dashboardData = employees.map(emp => {
      const total = emp.assignments.length;
      const completed = emp.assignments.filter(a => a.status === 'COMPLETED').length;
      const scores = emp.assignments.flatMap(a => a.submissions).filter(s => s.score).map(s => s.score);
      const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
      
      return {
        id: emp.id,
        name: emp.name,
        email: emp.email,
        role: emp.role,
        department: emp.department,
        totalTasks: total,
        completedTasks: completed,
        completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
        avgScore: Math.round(avgScore)
      };
    });
    
    const avgCompletion = dashboardData.length > 0
      ? dashboardData.reduce((s, e) => s + e.completionRate, 0) / dashboardData.length
      : 0;
    
    const departmentStats = {};
    dashboardData.forEach(emp => {
      if (!departmentStats[emp.department]) {
        departmentStats[emp.department] = { total: 0, completed: 0, count: 0 };
      }
      departmentStats[emp.department].total += emp.totalTasks;
      departmentStats[emp.department].completed += emp.completedTasks;
      departmentStats[emp.department].count++;
    });
    
    Object.keys(departmentStats).forEach(dept => {
      departmentStats[dept].completionRate = departmentStats[dept].total > 0
        ? Math.round((departmentStats[dept].completed / departmentStats[dept].total) * 100)
        : 0;
    });
    
    res.json({
      employees: dashboardData,
      departmentStats,
      overallStats: {
        totalEmployees: dashboardData.length,
        avgCompletion: Math.round(avgCompletion),
        totalTasks: dashboardData.reduce((s, e) => s + e.totalTasks, 0)
      }
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;