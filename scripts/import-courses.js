#!/usr/bin/env node

/**
 * Course Content Importer
 * Imports course data from the courses/ directory into the database
 */

const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { PrismaClient } = require('../src/generated/prisma');

const prisma = new PrismaClient();

async function importCourseData() {
  console.log('🚀 Starting course import...');
  
  const coursesDir = path.join(__dirname, '..', 'courses');
  const courseLanguages = fs.readdirSync(coursesDir).filter(item => 
    fs.statSync(path.join(coursesDir, item)).isDirectory() && 
    !item.startsWith('.')
  );

  for (const langCode of courseLanguages) {
    console.log(`\n📚 Processing ${langCode} course...`);
    
    const courseDir = path.join(coursesDir, langCode);
    const metadataPath = path.join(courseDir, 'course-metadata.json');
    
    if (!fs.existsSync(metadataPath)) {
      console.log(`⚠️  No metadata found for ${langCode}, skipping`);
      continue;
    }

    try {
      const courseMetadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
      
      // Create or update course
      const course = await prisma.course.upsert({
        where: { code: langCode },
        update: {
          name: courseMetadata.title,
          description: courseMetadata.description,
          metadata: {
            estimatedHours: courseMetadata.estimatedHours,
            difficulty: courseMetadata.difficulty,
            version: courseMetadata.version,
            lastUpdated: courseMetadata.lastUpdated,
          },
        },
        create: {
          code: langCode,
          name: courseMetadata.title,
          description: courseMetadata.description,
          metadata: {
            estimatedHours: courseMetadata.estimatedHours,
            difficulty: courseMetadata.difficulty,
            version: courseMetadata.version,
            lastUpdated: courseMetadata.lastUpdated,
          },
          isActive: true,
        },
      });

      console.log(`✅ Course created: ${course.name}`);

      // Process sections
      const sectionsDir = path.join(courseDir, 'sections');
      if (fs.existsSync(sectionsDir)) {
        const sectionDirs = fs.readdirSync(sectionsDir).filter(item => 
          fs.statSync(path.join(sectionsDir, item)).isDirectory()
        );

        for (const sectionDir of sectionDirs) {
          const sectionPath = path.join(sectionsDir, sectionDir);
          const sectionMetadataPath = path.join(sectionPath, 'section-metadata.json');
          
          let sectionMetadata = null;
          if (fs.existsSync(sectionMetadataPath)) {
            sectionMetadata = JSON.parse(fs.readFileSync(sectionMetadataPath, 'utf8'));
          } else {
            // Find section metadata from course-metadata.json
            sectionMetadata = courseMetadata.sections.find(s => s.id === sectionDir);
            if (!sectionMetadata) {
              console.log(`  ⚠️  No metadata found for section ${sectionDir}, skipping`);
              continue;
            }
          }
            
            // Create section
            const section = await prisma.section.upsert({
              where: { 
                courseId_code: {
                  courseId: course.id,
                  code: sectionDir
                }
              },
              update: {
                title: sectionMetadata.title,
                description: sectionMetadata.description,
                order: sectionMetadata.order,
                metadata: {
                  difficulty: sectionMetadata.difficulty,
                  estimatedHours: sectionMetadata.estimatedHours,
                  prerequisites: sectionMetadata.prerequisites || [],
                  learningObjectives: sectionMetadata.learningObjectives || [],
                  tooltipSentences: sectionMetadata.tooltipSentences || [],
                },
              },
              create: {
                code: sectionDir,
                title: sectionMetadata.title,
                description: sectionMetadata.description,
                order: sectionMetadata.order,
                courseId: course.id,
                metadata: {
                  difficulty: sectionMetadata.difficulty,
                  estimatedHours: sectionMetadata.estimatedHours,
                  prerequisites: sectionMetadata.prerequisites || [],
                  learningObjectives: sectionMetadata.learningObjectives || [],
                  tooltipSentences: sectionMetadata.tooltipSentences || [],
                },
              },
            });

            console.log(`  📖 Section: ${section.title}`);

            // Process lessons in this section
            const lessonFiles = fs.readdirSync(sectionPath).filter(file => 
              file.endsWith('.json') && file !== 'section-metadata.json'
            );

            for (const lessonFile of lessonFiles) {
              const lessonPath = path.join(sectionPath, lessonFile);
              const lessonData = JSON.parse(fs.readFileSync(lessonPath, 'utf8'));
              
              // Find lesson metadata from course-metadata.json or section-metadata.json
              let lessonMetadata = null;
              
              // Extract the base name to match with lesson metadata
              const fileBaseName = lessonFile.replace(/^\d+-/, '').replace('.json', '');
              
              // Try multiple matching strategies
              const sectionLessons = courseMetadata.sections.find(s => s.id === sectionDir)?.lessons || [];
              
              // Strategy 1: Direct ID match
              lessonMetadata = sectionLessons.find(l => l.id === fileBaseName);
              
              // Strategy 2: Partial match with file basename
              if (!lessonMetadata) {
                lessonMetadata = sectionLessons.find(l => 
                  l.id.includes(fileBaseName) || 
                  fileBaseName.includes(l.id.split('-')[0]) ||
                  l.id.split('-').some(part => fileBaseName.includes(part))
                );
              }
              
              // Strategy 3: Match by position (file number with lesson order)
              if (!lessonMetadata) {
                const fileNumber = parseInt(lessonFile.match(/^(\d+)/)?.[1] || '0');
                lessonMetadata = sectionLessons.find(l => l.order === fileNumber);
              }
              
              // Strategy 4: If still no match, use a fallback based on filename
              if (!lessonMetadata) {
                lessonMetadata = {
                  id: fileBaseName,
                  title: fileBaseName.split('-').map(word => 
                    word.charAt(0).toUpperCase() + word.slice(1)
                  ).join(' '),
                  description: `Learn about ${fileBaseName.replace('-', ' ')}`,
                  order: parseInt(lessonFile.match(/^(\d+)/)?.[1] || '1'),
                  difficulty: 'beginner',
                  estimatedMinutes: 30,
                  xpReward: 15
                };
              }

              // If not found in course metadata, try section metadata (for Romanian-style structure)
              if (!lessonMetadata && sectionMetadata) {
                // Check if this file contains chapter metadata (Romanian style)
                if (lessonData.chapterMetadata) {
                  lessonMetadata = {
                    id: lessonData.chapterMetadata.id,
                    title: lessonData.chapterMetadata.title,
                    description: lessonData.chapterMetadata.description,
                    order: lessonData.chapterMetadata.order || 1,
                    difficulty: lessonData.chapterMetadata.difficulty || 'beginner',
                    estimatedMinutes: lessonData.chapterMetadata.estimatedTime || (lessonData.chapterMetadata.estimatedHours * 60) || 30,
                    xpReward: 15
                  };
                } else {
                  // Try to match with chapter in section metadata
                  const matchingChapter = sectionMetadata.chapters?.find(c => {
                    const chapterNum = lessonFile.match(/^(\d+)/)?.[1];
                    return c.id.includes(chapterNum) || c.id.includes(fileBaseName);
                  });

                  if (matchingChapter) {
                    lessonMetadata = {
                      id: matchingChapter.lessons?.[0] || fileBaseName,
                      title: matchingChapter.title,
                      description: matchingChapter.description,
                      order: matchingChapter.order || 1,
                      difficulty: matchingChapter.difficulty || 'beginner',
                      estimatedMinutes: matchingChapter.estimatedTime || 30,
                      xpReward: 15
                    };
                  }
                }
              }

              if (lessonMetadata) {
                // Create a chapter for each lesson (since your structure might be flat)
                const chapterCode = lessonFile.replace('.json', '');
                const chapter = await prisma.chapter.upsert({
                  where: {
                    sectionId_code: {
                      sectionId: section.id,
                      code: chapterCode
                    }
                  },
                  update: {
                    title: lessonMetadata.title,
                    description: lessonMetadata.description,
                    order: lessonMetadata.order,
                    difficulty: lessonMetadata.difficulty,
                  },
                  create: {
                    code: chapterCode,
                    title: lessonMetadata.title,
                    description: lessonMetadata.description,
                    order: lessonMetadata.order,
                    difficulty: lessonMetadata.difficulty,
                    sectionId: section.id,
                  },
                });

                const lesson = await prisma.lesson.upsert({
                  where: { 
                    chapterId_code: {
                      chapterId: chapter.id,
                      code: lessonMetadata.id
                    }
                  },
                  update: {
                    title: lessonMetadata.title,
                    description: lessonMetadata.description,
                    exercises: lessonData,
                    difficulty: lessonMetadata.difficulty,
                    xpReward: lessonMetadata.xpReward || 15,
                    order: lessonMetadata.order,
                    metadata: {
                      estimatedMinutes: lessonMetadata.estimatedMinutes,
                      originalContent: lessonData,
                    },
                  },
                  create: {
                    code: lessonMetadata.id,
                    title: lessonMetadata.title,
                    description: lessonMetadata.description,
                    exercises: lessonData,
                    difficulty: lessonMetadata.difficulty,
                    xpReward: lessonMetadata.xpReward || 15,
                    order: lessonMetadata.order,
                    chapterId: chapter.id,
                    metadata: {
                      estimatedMinutes: lessonMetadata.estimatedMinutes,
                      originalContent: lessonData,
                    },
                  },
                });

                console.log(`    📝 Lesson: ${lesson.title} (${lessonFile})`);
              } else {
                console.log(`    ⚠️  No metadata found for lesson file: ${lessonFile}`);
              }
            }
        }
      }

    } catch (error) {
      console.error(`❌ Error processing ${langCode}:`, error.message);
    }
  }

  console.log('\n🎉 Course import completed!');
}

async function main() {
  try {
    await importCourseData();
  } catch (error) {
    console.error('❌ Import failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main();
}

module.exports = { importCourseData };
