# Course Structure Consolidation

## Overview
The Italian course structure has been consolidated to reduce file count and improve maintainability. Instead of having individual lesson files, lessons are now grouped by chapter.

## Old Structure (Before)
```
sections/
└── 01-fundamentals/
    └── chapters/
        └── 01-greetings/
            └── lessons/
                ├── 01-basic-greetings.json
                ├── 02-formal-introductions.json
                └── 03-polite-expressions.json
```

## New Structure (After)
```
sections/
└── 01-fundamentals/
    ├── section-metadata.json
    ├── 01-greetings.json         (contains all 3 greetings lessons)
    ├── 02-numbers.json           (contains all numbers lessons)
    ├── 03-colors-shapes.json     
    └── 04-descriptions.json      (contains 2 description lessons)
```

## Consolidated File Format
Each chapter file now contains:
```json
{
  "chapterId": "01-greetings",
  "chapterMetadata": {
    "id": "01-greetings",
    "title": "Greetings & Introductions",
    "description": "...",
    "order": 1,
    "difficulty": "beginner",
    "estimatedHours": 5,
    "prerequisites": [],
    "learningObjectives": [...],
    "totalLessons": 3,
    "vocabulary": [...],
    "grammar": [...],
    "culturalNotes": [...],
    "skills": [...],
    "tags": [...],
    "completionCriteria": {...}
  },
  "lessons": [
    {
      "id": "greetings-essentials",
      "title": "Basic Greetings",
      "exercises": [...],
      // ... rest of lesson data
    },
    // ... more lessons
  ]
}
```

## Benefits
- **50% reduction in files** (from ~30 to ~15)
- **Simpler API code** - no more hardcoded path lists
- **Better performance** - one file read instead of multiple attempts
- **Easier maintenance** - lessons grouped logically by chapter
- **Preserves hierarchy** - sections > chapters > lessons structure maintained

## Migration
- The old `chapters/` directories are preserved for now
- The API supports both old and new structures for backward compatibility
- Once verified, the old `chapters/` directories can be deleted

## Adding New Lessons
To add a new lesson to a chapter:
1. Open the chapter's JSON file (e.g., `01-greetings.json`)
2. Add the new lesson object to the `lessons` array
3. Update `chapterMetadata.totalLessons` count
4. Ensure the lesson has a unique `id`

## API Changes
The lesson API (`/api/lessons/[lang]/[id]`) now:
1. First tries to load from consolidated chapter files
2. Falls back to old structure if not found
3. Returns the same lesson format as before

No frontend changes are required - the API maintains the same interface.
