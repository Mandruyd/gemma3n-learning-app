import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkUnlockBehavior() {
  console.log('Checking recent lesson progress updates...\n');

  try {
    // Get the most recent lesson progress updates
    const recentProgress = await prisma.userLessonProgress.findMany({
      where: {
        courseCode: 'it',
        status: 'unlocked',
        unlockedAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
        }
      },
      include: {
        lesson: {
          include: {
            chapter: {
              include: {
                section: true
              }
            }
          }
        },
        user: true
      },
      orderBy: {
        unlockedAt: 'desc'
      },
      take: 10
    });

    console.log('Recent unlocked lessons:');
    recentProgress.forEach(progress => {
      console.log(`\n- User: ${progress.user.email}`);
      console.log(`  Lesson: ${progress.lesson.title} (${progress.lesson.code})`);
      console.log(`  Section: ${progress.lesson.chapter.section.title} - Chapter: ${progress.lesson.chapter.title}`);
      console.log(`  Unlocked at: ${progress.unlockedAt}`);
    });

    // Check for duplicate unlock patterns
    const userUnlocks = {};
    recentProgress.forEach(progress => {
      const key = progress.userId;
      if (!userUnlocks[key]) {
        userUnlocks[key] = [];
      }
      userUnlocks[key].push({
        lesson: progress.lesson.title,
        section: progress.lesson.chapter.section.order,
        chapter: progress.lesson.chapter.order,
        time: progress.unlockedAt
      });
    });

    console.log('\n\nChecking for multiple unlocks in same timeframe:');
    Object.entries(userUnlocks).forEach(([userId, unlocks]) => {
      // Group by time (within 5 seconds)
      const timeGroups = {};
      unlocks.forEach(unlock => {
        const timeKey = Math.floor(unlock.time.getTime() / 5000) * 5000; // Round to 5 seconds
        if (!timeGroups[timeKey]) {
          timeGroups[timeKey] = [];
        }
        timeGroups[timeKey].push(unlock);
      });

      Object.entries(timeGroups).forEach(([time, group]) => {
        if (group.length > 1) {
          console.log(`\nUser ${userId} had ${group.length} lessons unlocked simultaneously:`);
          group.forEach(unlock => {
            console.log(`  - ${unlock.lesson} (Section ${unlock.section}, Chapter ${unlock.chapter})`);
          });
        }
      });
    });

  } catch (error) {
    console.error('Error checking unlock behavior:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUnlockBehavior();
