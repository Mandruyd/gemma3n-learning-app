# Course Data Repository

This directory contains the source data for language courses. While the application now uses a database to store course content, these JSON files serve as:

1. **Reference Data** - The original course structure and content
2. **Backup** - A version-controlled backup of course materials
3. **Migration Source** - Source data for database migrations
4. **Development** - Easy editing and reviewing of course content

## Structure

```
courses/
├── it/                     # Italian course
│   ├── course-metadata.json
│   └── sections/
│       ├── 01-fundamentals/
│       ├── 02-daily-life/
│       ├── 03-communication/
│       ├── 04-advanced/
│       └── 05-interactive/
└── es/                     # Spanish course (future)
    └── sections/
```

## File Format

Each course follows this structure:

### Course Metadata
`{language}/course-metadata.json` contains:
- Course title and description
- Language code
- Section overview

### Section Structure
Each section folder contains:
- `section-metadata.json` - Section info
- Consolidated chapter files with lessons

### Chapter Files
Each chapter JSON file contains:
- Chapter metadata
- All lessons for that chapter
- Exercises, vocabulary, and cultural notes

## Migration to Database

To migrate course data to the database:

```bash
cd apps/web
DATABASE_URL="your-database-url" \
DIRECT_URL="your-direct-url" \
node scripts/migrate-lessons-to-db.js
```

## Adding New Courses

1. Create a new language folder (e.g., `fr/` for French)
2. Add `course-metadata.json`
3. Create section folders following the naming pattern
4. Add section metadata and chapter files
5. Run the migration script

## Important Notes

- These files are NOT served to the client
- The database is the source of truth for the application
- Always update the database after modifying these files
- Use proper JSON formatting and validation
