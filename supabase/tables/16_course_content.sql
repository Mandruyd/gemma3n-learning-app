-- Create courses table
CREATE TABLE IF NOT EXISTS courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    metadata JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Create sections table
CREATE TABLE IF NOT EXISTS sections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    code TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    metadata JSONB DEFAULT '{}',
    UNIQUE(course_id, code)
);

-- Create chapters table
CREATE TABLE IF NOT EXISTS chapters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    section_id UUID NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
    code TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    difficulty TEXT NOT NULL,
    metadata JSONB DEFAULT '{}',
    UNIQUE(section_id, code)
);

-- Create lessons table
CREATE TABLE IF NOT EXISTS lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    code TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    icon TEXT DEFAULT 'BookOpen',
    xp_reward INTEGER DEFAULT 15,
    gem_reward INTEGER DEFAULT 1,
    difficulty TEXT DEFAULT 'A1',
    "order" INTEGER DEFAULT 0,
    vocabulary TEXT[] DEFAULT '{}',
    review_vocabulary TEXT[] DEFAULT '{}',
    exercises JSONB DEFAULT '[]',
    cultural_notes TEXT[] DEFAULT '{}',
    metadata JSONB DEFAULT '{}',
    UNIQUE(chapter_id, code)
);

-- Create indexes
CREATE INDEX idx_sections_course_id ON sections(course_id);
CREATE INDEX idx_chapters_section_id ON chapters(section_id);
CREATE INDEX idx_lessons_code ON lessons(code);
CREATE INDEX idx_lessons_chapter_id ON lessons(chapter_id);

-- Enable RLS
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;

-- Create policies (read-only for all authenticated users)
CREATE POLICY "Courses are viewable by all authenticated users" ON courses
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Sections are viewable by all authenticated users" ON sections
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Chapters are viewable by all authenticated users" ON chapters
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Lessons are viewable by all authenticated users" ON lessons
    FOR SELECT USING (auth.role() = 'authenticated');

-- Create admin policies for insert/update/delete
CREATE POLICY "Only admins can modify courses" ON courses
    FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "Only admins can modify sections" ON sections
    FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "Only admins can modify chapters" ON chapters
    FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "Only admins can modify lessons" ON lessons
    FOR ALL USING (auth.jwt() ->> 'role' = 'admin');
