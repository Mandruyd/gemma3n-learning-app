import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkLessonStructure() {
  console.log('Checking Italian course structure...\n');

  try {
    const sections = await prisma.section.findMany({
      where: {
        course: {
          code: 'it'
        }
      },
      include: {
        chapters: {
          include: {
            lessons: {
              orderBy: { order: 'asc' }
            }
          },
          orderBy: { order: 'asc' }
        }
      },
      orderBy: { order: 'asc' }
    });

    sections.forEach(section => {
      console.log(`\nSection ${section.order}: ${section.title}`);
      section.chapters.forEach(chapter => {
        console.log(`  Chapter ${chapter.order}: ${chapter.title}`);
        chapter.lessons.forEach(lesson => {
          console.log(`    - ${lesson.title} (${lesson.code})`);
        });
      });
    });

  } catch (error) {
    console.error('Error checking lesson structure:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkLessonStructure();
