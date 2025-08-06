import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkLessons() {
  console.log('Checking Italian lessons...\n');
  
  try {
    const lessons = await prisma.lesson.findMany({
      where: {
        chapter: {
          section: {
            course: {
              code: 'it'
            }
          }
        }
      },
      select: {
        id: true,
        code: true,
        title: true,
        chapter: {
          select: {
            section: {
              select: {
                code: true
              }
            }
          }
        }
      },
      orderBy: {
        order: 'asc'
      }
    });

    console.log(`Found ${lessons.length} Italian lessons:`);
    lessons.forEach(lesson => {
      console.log(`  - Code: "${lesson.code}" | Title: "${lesson.title}" | ID: ${lesson.id} | Section: ${lesson.chapter.section.code}`);
    });

  } catch (error) {
    console.error('Error checking lessons:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkLessons();
