#!/usr/bin/env node

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkImport() {
  console.log('📊 Checking imported course data...\n');
  
  try {
    // Check courses
    const courses = await prisma.course.findMany({
      include: {
        sections: {
          include: {
            chapters: {
              include: {
                lessons: true
              }
            }
          }
        }
      }
    });

    console.log(`✅ Found ${courses.length} courses:`);
    
    for (const course of courses) {
      console.log(`\n📚 ${course.name} (${course.code})`);
      console.log(`   ${course.description}`);
      console.log(`   Sections: ${course.sections.length}`);
      
      for (const section of course.sections) {
        console.log(`   📖 ${section.title} (${section.code})`);
        console.log(`      Chapters: ${section.chapters.length}`);
        
        for (const chapter of section.chapters) {
          console.log(`      📑 ${chapter.title}`);
          console.log(`         Lessons: ${chapter.lessons.length}`);
          
          for (const lesson of chapter.lessons) {
            console.log(`         📝 ${lesson.title} (${lesson.code})`);
          }
        }
      }
    }
    
    // Count totals
    const totalSections = courses.reduce((sum, course) => sum + course.sections.length, 0);
    const totalChapters = courses.reduce((sum, course) => 
      sum + course.sections.reduce((sectionSum, section) => sectionSum + section.chapters.length, 0), 0);
    const totalLessons = courses.reduce((sum, course) => 
      sum + course.sections.reduce((sectionSum, section) => 
        sectionSum + section.chapters.reduce((chapterSum, chapter) => chapterSum + chapter.lessons.length, 0), 0), 0);
    
    console.log('\n📈 Summary:');
    console.log(`   Courses: ${courses.length}`);
    console.log(`   Sections: ${totalSections}`);
    console.log(`   Chapters: ${totalChapters}`);
    console.log(`   Lessons: ${totalLessons}`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkImport();
