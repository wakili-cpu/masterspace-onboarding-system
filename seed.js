import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding Masterspace database...');

  // Create admin/manager user
  const admin = await prisma.user.upsert({
    where: { email: 'admin@masterspace.com' },
    update: {},
    create: {
      email: 'admin@masterspace.com',
      password: await bcrypt.hash('admin123', 10),
      name: 'Masterspace Admin',
      role: 'MANAGER',
      department: 'Administration',
      startDate: new Date()
    }
  });
  console.log('✅ Created admin:', admin.email);

  // Create employee user
  const employee = await prisma.user.upsert({
    where: { email: 'employee@masterspace.com' },
    update: {},
    create: {
      email: 'employee@masterspace.com',
      password: await bcrypt.hash('employee123', 10),
      name: 'Jane Employee',
      role: 'EMPLOYEE',
      department: 'Engineering',
      startDate: new Date()
    }
  });
  console.log('✅ Created employee:', employee.email);

  // Create intern user
  const intern = await prisma.user.upsert({
    where: { email: 'intern@masterspace.com' },
    update: {},
    create: {
      email: 'intern@masterspace.com',
      password: await bcrypt.hash('intern123', 10),
      name: 'John Intern',
      role: 'INTERN',
      department: 'Internship Program',
      startDate: new Date()
    }
  });
  console.log('✅ Created intern:', intern.email);

  // Check if tasks already exist
  const existingTasks = await prisma.task.count();
  
  if (existingTasks === 0) {
    // Create sample tasks
    const tasks = await Promise.all([
      prisma.task.create({
        data: {
          title: 'Complete Profile Setup',
          description: 'Fill in your profile information and upload a profile picture',
          type: 'SIMPLE',
          order: 1
        }
      }),
      prisma.task.create({
        data: {
          title: 'Security Awareness Training',
          description: 'Complete the security awareness quiz to understand company policies',
          type: 'QUIZ',
          order: 2,
          dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        }
      }),
      prisma.task.create({
        data: {
          title: 'Submit Onboarding Project',
          description: 'Complete the introductory project and submit your GitHub repository link',
          type: 'SUBMISSION',
          order: 3,
          dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
        }
      }),
      prisma.task.create({
        data: {
          title: 'Review Company Handbook',
          description: 'Read and acknowledge the employee handbook',
          type: 'SIMPLE',
          order: 4
        }
      }),
      prisma.task.create({
        data: {
          title: 'Team Introduction Meeting',
          description: 'Schedule and complete team introduction meeting with your manager',
          type: 'SIMPLE',
          order: 5
        }
      })
    ]);
    console.log('✅ Created 5 sample tasks');

    // Add quiz assessment with time limit
    await prisma.assessment.create({
      data: {
        taskId: tasks[1].id,
        type: 'QUIZ',
        questions: JSON.stringify([
          {
            id: 'q1',
            question: 'What should you do if you receive a suspicious email?',
            options: [
              'Click the link to verify',
              'Forward it to IT security immediately',
              'Delete it without reading',
              'Reply asking for more information'
            ],
            correctAnswer: 'Forward it to IT security immediately'
          },
          {
            id: 'q2',
            question: 'How often should you change your password?',
            options: [
              'Every 30 days',
              'Every 90 days',
              'Only when forced',
              'Never'
            ],
            correctAnswer: 'Every 90 days'
          },
          {
            id: 'q3',
            question: 'What is the company policy on sharing confidential data?',
            options: [
              'Share with anyone in the company',
              'Share with friends outside work',
              'Only share on a need-to-know basis with proper authorization',
              'Post on social media for transparency'
            ],
            correctAnswer: 'Only share on a need-to-know basis with proper authorization'
          },
          {
            id: 'q4',
            question: 'Which of the following is a strong password practice?',
            options: [
              'Using "password123"',
              'Using your birthdate',
              'Using a combination of uppercase, lowercase, numbers, and symbols',
              'Writing it on a sticky note'
            ],
            correctAnswer: 'Using a combination of uppercase, lowercase, numbers, and symbols'
          },
          {
            id: 'q5',
            question: 'What should you do if you lose your company laptop?',
            options: [
              'Wait to see if it turns up',
              'Report to IT and Security immediately',
              'Buy a new one yourself',
              'Ignore it'
            ],
            correctAnswer: 'Report to IT and Security immediately'
          }
        ]),
        passingScore: 70,
        timeLimit: 30
      }
    });
    console.log('✅ Created quiz assessment with 30-minute time limit');

    // Add submission assessment
    await prisma.assessment.create({
      data: {
        taskId: tasks[2].id,
        type: 'SUBMISSION',
        passingScore: 70
      }
    });
    console.log('✅ Created submission assessment');
  }

  console.log('🎉 Seeding completed!');
  console.log('');
  console.log('📝 Login Credentials:');
  console.log('   👑 Admin:    admin@masterspace.com / admin123');
  console.log('   👤 Employee: employee@masterspace.com / employee123');
  console.log('   🎓 Intern:   intern@masterspace.com / intern123');
}

main()
  .catch(e => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });