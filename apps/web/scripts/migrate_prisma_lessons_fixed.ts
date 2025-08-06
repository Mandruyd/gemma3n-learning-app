#!/usr/bin/env tsx

import { PrismaClient } from '@prisma/client';
import fs from 'fs/promises';
import path from 'path';

// Use direct connection to avoid pooling issues with prepared statements
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DIRECT_URL || "postgresql://postgres.default:your-super-secret-and-long-postgres-password@localhost:5432/postgres"
    }
  }
});

interface CourseMetadata {
  code?: string;
  language?: string;
  title: string;
  description: string;
  metadata?: Record<string, any>;
}

interface SectionMetadata {
  code: string;
  title: string;
  description: string;
  order: number;
}

async function loadCourseMetadata(coursePath: string): Promise<CourseMetadata> {
  const metadataPath = path.join(coursePath, 'course-metadata.json');
  const content = await fs.readFile(metadataPath, 'utf-8');
  return JSON.parse(content);
}

async function loadSectionMetadata(sectionPath: string): Promise<SectionMetadata> {
  const metadataPath = path.join(sectionPath, 'section-metadata.json');
  try {
    const content = await fs.readFile(metadataPath, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    // If no section metadata, create basic info from folder name
    const sectionName = path.basename(sectionPath);
    const [orderStr, ...titleParts] = sectionName.split('-');
    return {
      code: sectionName,
      title: titleParts.join(' ').replace(/\b\w/g, l => l.toUpperCase()),
      description: `Section ${orderStr}: ${titleParts.join(' ')}`,
      order: parseInt(orderStr) || 1
    };
  }
}

async function migrateCourse(coursePath: string) {
  const courseCode = path.basename(coursePath);
  console.log(`\n📚 Migrating course: ${courseCode}`);
  
  // Load course metadata
  const courseMetadata = await loadCourseMetadata(coursePath);
  
  // Find existing course or skip if not found
  const existingCourse = await prisma.course.findUnique({
    where: { code: courseCode }
  });
  
  if (!existingCourse) {
    console.log(`⚠️  Course ${courseCode} not found in database, skipping...`);
    return;
  }
  
  console.log(`✅ Found course: ${existingCourse.name}`);
  
  // Process sections
  const sectionsPath = path.join(coursePath, 'sections');
  try {
    const sectionDirs = await fs.readdir(sectionsPath);
    
    for (const sectionDir of sectionDirs) {
      const sectionPath = path.join(sectionsPath, sectionDir);
      const stat = await fs.stat(sectionPath);
      
      if (stat.isDirectory()) {
        console.log(`  📖 Processing section: ${sectionDir}`);
        
        // Find existing section
        const existingSection = await prisma.section.findFirst({
          where: {
            courseId: existingCourse.id,
            code: sectionDir
          }
        });
        
        if (!existingSection) {
          console.log(`    ⚠️  Section ${sectionDir} not found, skipping...`);
          continue;
        }
        
        // Process chapter files in the section
        try {
          const chapterFiles = await fs.readdir(sectionPath);
          
          for (const chapterFile of chapterFiles) {
            if (chapterFile.endsWith('.json') && chapterFile !== 'section-metadata.json') {
              const chapterPath = path.join(sectionPath, chapterFile);
              const chapterCode = path.basename(chapterFile, '.json');
              
              console.log(`    📝 Processing chapter: ${chapterCode}`);
              
              // Load chapter data from JSON file
              const chapterContent = await fs.readFile(chapterPath, 'utf-8');
              const chapterData = JSON.parse(chapterContent);
              
              // Extract chapter metadata
              const chapterMeta = chapterData.chapterMetadata || {};
              
              // Create or find chapter
              let chapter;
              try {
                chapter = await prisma.chapter.findFirst({
                  where: {
                    sectionId: existingSection.id,
                    code: chapterCode
                  }
                });
                
                if (!chapter) {
                  chapter = await prisma.chapter.create({
                    data: {
                      sectionId: existingSection.id,
                      code: chapterCode,
                      title: chapterMeta.title || chapterData.title || chapterCode,
                      description: chapterMeta.description || chapterData.description || `Chapter: ${chapterCode}`,
                      order: chapterMeta.order || parseInt(chapterCode.split('-')[0]) || 1,
                      difficulty: chapterMeta.difficulty || chapterData.difficulty || 'A1',
                      metadata: chapterMeta
                    }
                  });
                  console.log(`      ✅ Created chapter: ${chapter.title}`);
                } else {
                  chapter = await prisma.chapter.update({
                    where: { id: chapter.id },
                    data: {
                      title: chapterMeta.title || chapterData.title || chapterCode,
                      description: chapterMeta.description || chapterData.description || `Chapter: ${chapterCode}`,
                      order: chapterMeta.order || parseInt(chapterCode.split('-')[0]) || 1,
                      difficulty: chapterMeta.difficulty || chapterData.difficulty || 'A1',
                      metadata: chapterMeta
                    }
                  });
                  console.log(`      ✅ Updated chapter: ${chapter.title}`);
                }
              } catch (error) {
                console.error(`      ❌ Error with chapter ${chapterCode}:`, error instanceof Error ? error.message : String(error));
                continue;
              }
              
              // Process lessons from the chapter data
              if (chapterData.lessons && Array.isArray(chapterData.lessons)) {
                for (const lessonData of chapterData.lessons) {
                  const lessonCode = lessonData.id || lessonData.code || lessonData.title?.toLowerCase().replace(/\s+/g, '-');
                  console.log(`        🎯 Processing lesson: ${lessonCode}`);
                  
                  try {
                    const existingLesson = await prisma.lesson.findFirst({
                      where: {
                        chapterId: chapter.id,
                        code: lessonCode
                      }
                    });
                    
                    const lessonCreateData = {
                      chapterId: chapter.id,
                      code: lessonCode,
                      title: lessonData.title,
                      description: lessonData.description || '',
                      icon: lessonData.icon || 'BookOpen',
                      xpReward: lessonData.xpReward || lessonData.xp_reward || 15,
                      gemReward: lessonData.gemReward || lessonData.gem_reward || 1,
                      difficulty: lessonData.difficulty || 'A1',
                      order: lessonData.order || 0,
                      vocabulary: lessonData.vocabulary || [],
                      reviewVocabulary: lessonData.reviewVocabulary || lessonData.review_vocabulary || [],
                      exercises: lessonData.exercises || [],
                      metadata: lessonData
                    };
                    
                    if (!existingLesson) {
                      await prisma.lesson.create({
                        data: lessonCreateData
                      });
                      console.log(`          ✅ Created lesson: ${lessonData.title}`);
                    } else {
                      await prisma.lesson.update({
                        where: { id: existingLesson.id },
                        data: {
                          title: lessonCreateData.title,
                          description: lessonCreateData.description,
                          icon: lessonCreateData.icon,
                          xpReward: lessonCreateData.xpReward,
                          gemReward: lessonCreateData.gemReward,
                          difficulty: lessonCreateData.difficulty,
                          order: lessonCreateData.order,
                          vocabulary: lessonCreateData.vocabulary,
                          reviewVocabulary: lessonCreateData.reviewVocabulary,
                          exercises: lessonCreateData.exercises,
                          metadata: lessonCreateData.metadata
                        }
                      });
                      console.log(`          ✅ Updated lesson: ${lessonData.title}`);
                    }
                  } catch (error) {
                    console.error(`          ❌ Error with lesson ${lessonCode}:`, error instanceof Error ? error.message : String(error));
                  }
                }
              }
            }
          }
        } catch (error) {
          console.warn(`    ⚠️  Error processing chapters for section: ${sectionDir}`, error instanceof Error ? error.message : String(error));
        }
      }
    }
  } catch (error) {
    console.warn(`  ⚠️  No sections directory found for course: ${courseCode}`);
  }
}

async function main() {
  console.log('🚀 Starting Prisma-based course data migration...');
  
  try {
    // Test connection
    await prisma.$connect();
    console.log('✅ Connected to database via direct connection');
  } catch (error) {
    console.error('❌ Failed to connect to database:', error);
    process.exit(1);
  }
  
  const coursesPath = path.resolve('../../courses');
  console.log(`📁 Looking for courses in: ${coursesPath}`);
  
  try {
    const courseDirs = await fs.readdir(coursesPath);
    
    for (const courseDir of courseDirs) {
      const coursePath = path.join(coursesPath, courseDir);
      const stat = await fs.stat(coursePath);
      
      if (stat.isDirectory() && !courseDir.startsWith('.') && !courseDir.includes('.md')) {
        await migrateCourse(coursePath);
      }
    }
    
    console.log('\n🎉 Migration completed successfully!');
    
    // Show summary
    const courseCount = await prisma.course.count();
    const sectionCount = await prisma.section.count();
    const chapterCount = await prisma.chapter.count();
    const lessonCount = await prisma.lesson.count();
    
    console.log('\n📊 Migration Summary:');
    console.log(`   Courses:  ${courseCount}`);
    console.log(`   Sections: ${sectionCount}`);
    console.log(`   Chapters: ${chapterCount}`);
    console.log(`   Lessons:  ${lessonCount}`);
    
  } catch (error) {
    console.error('❌ Migration failed:', error instanceof Error ? error.message : String(error));
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
