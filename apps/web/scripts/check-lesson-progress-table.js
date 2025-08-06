import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkLessonProgress() {
  console.log('Checking user_lesson_progress table...\n');

  try {
    // Count total records
    const count = await prisma.userLessonProgress.count();
    console.log(`Total records in user_lesson_progress: ${count}`);

    // Get sample records
    const records = await prisma.userLessonProgress.findMany({
      take: 10,
      include: {
        user: true
      }
    });

    console.log('\nSample records:');
    records.forEach(record => {
      console.log(`- User: ${record.user.email}, Lesson: ${record.lessonId}, Course: ${record.courseCode}, Completed: ${record.completedAt ? 'Yes' : 'No'}`);
    });

    // Check old user_progress table
    console.log('\n\nChecking old user_progress table for comparison:');
    const oldProgress = await prisma.userProgress.findMany({
      take: 5
    });

    oldProgress.forEach(progress => {
      console.log(`\nUser ${progress.userId}:`);
      console.log(`- Italian completed: ${progress.completedLessonsIt || '[]'}`);
      console.log(`- Italian unlocked: ${progress.unlockedLessonsIt || '[]'}`);
      console.log(`- Romanian completed: ${progress.completedLessonsRo || '[]'}`);
      console.log(`- Romanian unlocked: ${progress.unlockedLessonsRo || '[]'}`);
    });

  } catch (error) {
    console.error('Error checking lesson progress:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkLessonProgress();
