import express from 'express';
import { prisma } from '../index.js';
import { authMiddleware, managerOnly } from '../middleware/auth.js';

const router = express.Router();

// ============================================
// SUBMIT ASSESSMENT (QUIZ OR SUBMISSION)
// ============================================
router.post('/submit', authMiddleware, async (req, res) => {
  const { assignmentId, assessmentId, answer } = req.body;
  
  try {
    const assessment = await prisma.assessment.findUnique({
      where: { id: parseInt(assessmentId) }
    });
    
    if (!assessment) {
      return res.status(404).json({ error: 'Assessment not found' });
    }
    
    let score = null;
    let autoComplete = false;
    
    if (assessment.type === 'QUIZ') {
      const questions = assessment.questions;
      const userAnswers = JSON.parse(answer);
      let correctCount = 0;
      
      if (Array.isArray(questions)) {
        questions.forEach((q, idx) => {
          if (userAnswers[idx] === q.correctAnswer) correctCount++;
        });
        score = (correctCount / questions.length) * 100;
        autoComplete = score >= assessment.passingScore;
      }
    }
    
    const submission = await prisma.submission.create({
      data: {
        assignmentId: parseInt(assignmentId),
        assessmentId: parseInt(assessmentId),
        answer: typeof answer === 'string' ? answer : JSON.stringify(answer),
        score,
        submittedAt: new Date()
      }
    });
    
    if (autoComplete) {
      await prisma.assignment.update({
        where: { id: parseInt(assignmentId) },
        data: { status: 'COMPLETED', completedAt: new Date() }
      });
    }
    
    res.json({ submission, score, autoComplete });
  } catch (error) {
    console.error('Submission error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// GET PENDING SUBMISSIONS (MANAGER)
// ============================================
router.get('/pending', authMiddleware, managerOnly, async (req, res) => {
  try {
    const submissions = await prisma.submission.findMany({
      where: { score: null, assessment: { type: 'SUBMISSION' } },
      include: {
        assignment: {
          include: { 
            user: { select: { id: true, name: true, email: true } },
            task: { select: { id: true, title: true } }
          }
        }
      },
      orderBy: { submittedAt: 'asc' }
    });
    res.json(submissions);
  } catch (error) {
    console.error('Error fetching pending submissions:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// GET SPECIFIC SUBMISSION (MANAGER)
// ============================================
router.get('/submission/:submissionId', authMiddleware, managerOnly, async (req, res) => {
  try {
    const submission = await prisma.submission.findUnique({
      where: { id: parseInt(req.params.submissionId) },
      include: {
        assignment: {
          include: {
            user: { select: { id: true, name: true, email: true } },
            task: { include: { assessments: true } }
          }
        },
        assessment: true
      }
    });
    
    if (!submission) {
      return res.status(404).json({ error: 'Submission not found' });
    }
    
    res.json(submission);
  } catch (error) {
    console.error('Error fetching submission:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// REVIEW SUBMISSION (MANAGER)
// ============================================
router.post('/review/:submissionId', authMiddleware, managerOnly, async (req, res) => {
  const { score, feedback } = req.body;
  
  if (score === undefined || score < 0 || score > 100) {
    return res.status(400).json({ error: 'Valid score (0-100) is required' });
  }
  
  try {
    const submission = await prisma.submission.update({
      where: { id: parseInt(req.params.submissionId) },
      data: {
        score: parseInt(score),
        feedback: feedback || '',
        reviewedAt: new Date(),
        reviewedBy: req.user.id
      }
    });
    
    if (score >= 70) {
      await prisma.assignment.update({
        where: { id: submission.assignmentId },
        data: { status: 'COMPLETED', completedAt: new Date() }
      });
    }
    
    res.json(submission);
  } catch (error) {
    console.error('Error reviewing submission:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// UPDATE ASSESSMENT TIME LIMIT (MANAGER)
// ============================================
router.patch('/:assessmentId/time-limit', authMiddleware, managerOnly, async (req, res) => {
  const { timeLimit } = req.body;
  
  if (!timeLimit || timeLimit < 1) {
    return res.status(400).json({ error: 'Valid time limit (minimum 1 minute) is required' });
  }
  
  try {
    const assessment = await prisma.assessment.update({
      where: { id: parseInt(req.params.assessmentId) },
      data: { timeLimit: parseInt(timeLimit) }
    });
    res.json(assessment);
  } catch (error) {
    console.error('Error updating time limit:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;