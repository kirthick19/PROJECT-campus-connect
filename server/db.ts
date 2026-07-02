import { createClient } from '@libsql/client';

// Local dev: falls back to a local SQLite file (file:campus_connect.db) so
// `npm run dev` works with zero setup.
// Production (Vercel): set TURSO_DATABASE_URL + TURSO_AUTH_TOKEN so writes
// actually persist (Vercel's filesystem is read-only / ephemeral, so a
// plain local .db file would silently reset on every deploy/cold start).
const url = process.env.TURSO_DATABASE_URL || 'file:campus_connect.db';
const authToken = process.env.TURSO_AUTH_TOKEN;

export const db = createClient(
  authToken ? { url, authToken } : { url }
);

let initPromise: Promise<void> | null = null;
export function ensureDb(): Promise<void> {
  if (!initPromise) initPromise = initializeDatabase();
  return initPromise;
}

// Helper to run a write query
export async function dbRun(sql: string, params: any[] = []): Promise<any> {
  const res = await db.execute({ sql, args: params });
  return { lastID: Number(res.lastInsertRowid ?? 0), changes: res.rowsAffected };
}

// Helper to get all records
export async function dbAll(sql: string, params: any[] = []): Promise<any[]> {
  const res = await db.execute({ sql, args: params });
  return res.rows as any[];
}

// Helper to get a single record
export async function dbGet(sql: string, params: any[] = []): Promise<any> {
  const res = await db.execute({ sql, args: params });
  return res.rows[0] as any;
}

async function initializeDatabase() {
  // 1. USERS
  await db.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL,
        email TEXT NOT NULL,
        role TEXT CHECK(role IN ('student', 'faculty', 'club_lead', 'admin')) DEFAULT 'student',
        major TEXT,
        avatar TEXT,
        points INTEGER DEFAULT 10,
        joinedAt TEXT NOT NULL
      )
    `);

    // 2. POSTS (Feed)
  await db.execute(`
      CREATE TABLE IF NOT EXISTS posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        authorId TEXT NOT NULL,
        campus TEXT NOT NULL,
        category TEXT CHECK(category IN ('academic', 'social', 'housing', 'career', 'qa', 'announcement')) DEFAULT 'social',
        upvotes INTEGER DEFAULT 0,
        downvotes INTEGER DEFAULT 0,
        views INTEGER DEFAULT 0,
        status TEXT CHECK(status IN ('approved', 'pending_review', 'flagged_ai', 'hidden')) DEFAULT 'approved',
        createdAt TEXT NOT NULL,
        FOREIGN KEY (authorId) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // 3. POST VOTES
  await db.execute(`
      CREATE TABLE IF NOT EXISTS post_votes (
        userId TEXT,
        postId INTEGER,
        voteType TEXT CHECK(voteType IN ('up', 'down')),
        PRIMARY KEY (userId, postId),
        FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (postId) REFERENCES posts(id) ON DELETE CASCADE
      )
    `);

    // 4. COMMENTS
  await db.execute(`
      CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        postId INTEGER NOT NULL,
        content TEXT NOT NULL,
        authorId TEXT NOT NULL,
        upvotes INTEGER DEFAULT 0,
        createdAt TEXT NOT NULL,
        FOREIGN KEY (postId) REFERENCES posts(id) ON DELETE CASCADE,
        FOREIGN KEY (authorId) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // 5. EVENTS
  await db.execute(`
      CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        location TEXT NOT NULL,
        dateTime TEXT NOT NULL,
        category TEXT NOT NULL,
        organizerId TEXT NOT NULL,
        capacity INTEGER NOT NULL,
        imageUrl TEXT,
        createdAt TEXT NOT NULL,
        FOREIGN KEY (organizerId) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // 6. EVENT RSVPs
  await db.execute(`
      CREATE TABLE IF NOT EXISTS event_rsvps (
        eventId INTEGER,
        userId TEXT,
        status TEXT CHECK(status IN ('attending', 'maybe')),
        PRIMARY KEY (eventId, userId),
        FOREIGN KEY (eventId) REFERENCES events(id) ON DELETE CASCADE,
        FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // 7. GROUPS (Clubs/Hubs)
  await db.execute(`
      CREATE TABLE IF NOT EXISTS groups (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        description TEXT NOT NULL,
        category TEXT NOT NULL,
        bannerColor TEXT DEFAULT 'blue',
        icon TEXT DEFAULT 'Users',
        creatorId TEXT NOT NULL,
        memberCount INTEGER DEFAULT 1,
        createdAt TEXT NOT NULL
      )
    `);

    // 8. GROUP MEMBERS
  await db.execute(`
      CREATE TABLE IF NOT EXISTS group_members (
        groupId INTEGER,
        userId TEXT,
        PRIMARY KEY (groupId, userId),
        FOREIGN KEY (groupId) REFERENCES groups(id) ON DELETE CASCADE,
        FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // 9. POLLS
  await db.execute(`
      CREATE TABLE IF NOT EXISTS polls (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        question TEXT NOT NULL,
        options TEXT NOT NULL, -- JSON array of strings
        creatorId TEXT NOT NULL,
        category TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        expiresAt TEXT NOT NULL,
        FOREIGN KEY (creatorId) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // 10. POLL VOTES
  await db.execute(`
      CREATE TABLE IF NOT EXISTS poll_votes (
        pollId INTEGER,
        userId TEXT,
        optionIndex INTEGER NOT NULL,
        PRIMARY KEY (pollId, userId),
        FOREIGN KEY (pollId) REFERENCES polls(id) ON DELETE CASCADE,
        FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // 11. RESOURCES (Academic Sharing)
  await db.execute(`
      CREATE TABLE IF NOT EXISTS resources (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        subjectCode TEXT NOT NULL,
        sharedById TEXT NOT NULL,
        downloadUrl TEXT NOT NULL,
        downloadCount INTEGER DEFAULT 0,
        rating REAL DEFAULT 0.0,
        status TEXT CHECK(status IN ('approved', 'flagged_ai', 'hidden')) DEFAULT 'approved',
        createdAt TEXT NOT NULL,
        FOREIGN KEY (sharedById) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // 12. REPORTS (Moderation Panel)
  await db.execute(`
      CREATE TABLE IF NOT EXISTS reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        reporterId TEXT NOT NULL,
        targetType TEXT CHECK(targetType IN ('post', 'comment', 'resource')) NOT NULL,
        targetId INTEGER NOT NULL,
        reason TEXT NOT NULL,
        status TEXT CHECK(status IN ('pending', 'resolved', 'dismissed')) DEFAULT 'pending',
        createdAt TEXT NOT NULL,
        FOREIGN KEY (reporterId) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

  // Seed data if empty
  const row = await dbGet("SELECT COUNT(*) as count FROM users");
  if (row && Number(row.count) === 0) {
    console.log("Seeding initial database...");
    await seedDatabase();
  }
}

async function seedDatabase() {
  const now = new Date().toISOString();
  
  // Seed Users
  const users = [
    { id: 'user_admin', username: 'Alex Mercer', email: 'alex.admin@college.edu', role: 'admin', major: 'Computer Science', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80', points: 120, joinedAt: now },
    { id: 'user_prof', username: 'Dr. Jane Foster', email: 'jane.foster@college.edu', role: 'faculty', major: 'Physics', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80', points: 350, joinedAt: now },
    { id: 'user_club_lead', username: 'Marcus Vance', email: 'marcus.v@college.edu', role: 'club_lead', major: 'Business Administration', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80', points: 75, joinedAt: now },
    { id: 'user_student1', username: 'Sarah Jenkins', email: 'sarah.j@college.edu', role: 'student', major: 'Software Engineering', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&q=80', points: 45, joinedAt: now },
    { id: 'user_student2', username: 'Devon Carter', email: 'devon.c@college.edu', role: 'student', major: 'Data Science', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80', points: 25, joinedAt: now },
    { id: 'user_student3', username: 'Emily Watson', email: 'emily.w@college.edu', role: 'student', major: 'Mechanical Engineering', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80', points: 30, joinedAt: now },
  ];

  for (const u of users) {
    await dbRun(
      `INSERT INTO users (id, username, email, role, major, avatar, points, joinedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [u.id, u.username, u.email, u.role, u.major, u.avatar, u.points, u.joinedAt]
    );
  }

  // Seed Groups
  const groups = [
    { name: 'ACM Student Chapter', description: 'Computing Professionals & Hackers Hub. Organizer of annual campus hackathons.', category: 'Academic', bannerColor: 'indigo', icon: 'Code', creatorId: 'user_admin' },
    { name: 'University Outdoors', description: 'Weekend hiking, kayaking trips and environmental volunteering.', category: 'Social', bannerColor: 'emerald', icon: 'Compass', creatorId: 'user_club_lead' },
    { name: 'Chess Club', description: 'Weekly casual meetups, lightning tournaments, and chess training.', category: 'Sports', bannerColor: 'amber', icon: 'Crown', creatorId: 'user_student2' },
    { name: 'AI Research Group', description: 'For students interested in Machine Learning, Deep Learning, and LLM engineering.', category: 'Academic', bannerColor: 'violet', icon: 'Cpu', creatorId: 'user_prof' },
  ];

  for (const g of groups) {
    const res = await dbRun(
      `INSERT INTO groups (name, description, category, bannerColor, icon, creatorId, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [g.name, g.description, g.category, g.bannerColor, g.icon, g.creatorId, now]
    );
    // Join creator
    await dbRun(`INSERT OR IGNORE INTO group_members (groupId, userId) VALUES (?, ?)`, [res.lastID, g.creatorId]);
    // Join other students
    await dbRun(`INSERT OR IGNORE INTO group_members (groupId, userId) VALUES (?, ?)`, [res.lastID, 'user_student1']);
    await dbRun(`INSERT OR IGNORE INTO group_members (groupId, userId) VALUES (?, ?)`, [res.lastID, 'user_student2']);
  }

  // Seed Posts
  const posts = [
    {
      title: 'Looking for a study group for CS101 final exam!',
      content: 'Hey everyone! Is anyone down to form a study group for CS101 Introduction to Python? The final is in 2 weeks and I am struggling with recursive functions and binary search algorithms. Let\'s meet in the library third floor study room.',
      authorId: 'user_student1',
      campus: 'Main Campus',
      category: 'academic',
      upvotes: 18,
      downvotes: 1,
      views: 124,
      createdAt: new Date(Date.now() - 36 * 3600 * 1000).toISOString() // 36 hours ago
    },
    {
      title: 'Career Fair: Top Tech Companies Hiring Interns next Tuesday!',
      content: 'Reminder that the Annual Tech Career Fair is happening next Tuesday, July 7th at the Alumni Hall. Over 40 companies are attending, including Google, Meta, and Stripe. Dress business casual and bring 10 copies of your resume!',
      authorId: 'user_club_lead',
      campus: 'Main Campus',
      category: 'career',
      upvotes: 42,
      downvotes: 0,
      views: 310,
      createdAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString() // 12 hours ago
    },
    {
      title: 'Warning: Watch out for phishing emails claiming to reset student password!',
      content: 'There is an ongoing phishing campaign targeting student emails. The email claims to come from "University Helpdesk" prompting you to verify your login within 24 hours. Do not click on the link! The real portal URL is always college.edu/portal.',
      authorId: 'user_admin',
      campus: 'Global',
      category: 'announcement',
      upvotes: 55,
      downvotes: 2,
      views: 450,
      createdAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString() // 4 hours ago
    },
    {
      title: 'Best places to grab coffee around the engineering block?',
      content: 'I need a serious caffeine boost between my 9 AM lectures. The campus cafeteria coffee tastes like warm mud. What are some good local coffee shops nearby that have decent study spots and fast Wi-Fi?',
      authorId: 'user_student2',
      campus: 'North Campus',
      category: 'social',
      upvotes: 8,
      downvotes: 0,
      views: 65,
      createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString() // 2 days ago
    },
    {
      title: 'Subletting my studio apartment for the Fall semester',
      content: 'I am doing an internship out of state and need someone to sublet my fully furnished studio apartment from August to December. It is located just 5 minutes walk from North Campus. Rent is $900/month, utilities and gym access included. DM if interested!',
      authorId: 'user_student3',
      campus: 'North Campus',
      category: 'housing',
      upvotes: 12,
      downvotes: 1,
      views: 110,
      createdAt: new Date(Date.now() - 18 * 3600 * 1000).toISOString() // 18 hours ago
    },
    {
      title: 'Professors are lazy and they just copy questions from ChatGPT!',
      content: 'This university is a scam. Dr. Foster just gives us exams completely made by ChatGPT and does not even know how to solve them himself. Total waste of tuition fees!',
      authorId: 'user_student3',
      campus: 'Main Campus',
      category: 'social',
      upvotes: 3,
      downvotes: 5,
      views: 78,
      createdAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString() // 6 hours ago
    }
  ];

  for (const p of posts) {
    const res = await dbRun(
      `INSERT INTO posts (title, content, authorId, campus, category, upvotes, downvotes, views, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [p.title, p.content, p.authorId, p.campus, p.category, p.upvotes, p.downvotes, p.views, p.createdAt]
    );
    
    // Seed Comments for some posts
    if (p.title.includes('CS101 final exam')) {
      await dbRun(
        `INSERT INTO comments (postId, content, authorId, upvotes, createdAt) VALUES (?, ?, ?, ?, ?)`,
        [res.lastID, 'I would love to join! I am struggling with recursive sorting as well. Let\'s meet tomorrow at 4 PM?', 'user_student2', 4, new Date(Date.now() - 30 * 3600 * 1000).toISOString()]
      );
      await dbRun(
        `INSERT INTO comments (postId, content, authorId, upvotes, createdAt) VALUES (?, ?, ?, ?, ?)`,
        [res.lastID, 'Count me in too! I can help explain binary search trees, I feel pretty confident on that part.', 'user_student3', 6, new Date(Date.now() - 28 * 3600 * 1000).toISOString()]
      );
    }
    if (p.title.includes('coffee around')) {
      await dbRun(
        `INSERT INTO comments (postId, content, authorId, upvotes, createdAt) VALUES (?, ?, ?, ?, ?)`,
        [res.lastID, 'Try "The Daily Grind" on Oak St. It is just behind the chemistry lab. Great espresso and lots of power outlets!', 'user_student1', 9, new Date(Date.now() - 40 * 3600 * 1000).toISOString()]
      );
    }
    
    // If it is the "scam" post, add a report so admins can see it in their moderation panel
    if (p.title.includes('Professors are lazy')) {
      await dbRun(
        `INSERT INTO reports (reporterId, targetType, targetId, reason, status, createdAt) VALUES (?, ?, ?, ?, ?, ?)`,
        ['user_student1', 'post', res.lastID, 'This post violates community respect guidelines and targets Dr. Foster directly.', 'pending', new Date(Date.now() - 5 * 3600 * 1000).toISOString()]
      );
    }
  }

  // Seed Events
  const events = [
    {
      title: 'ACM Annual Hackathon: Campus Hack 2026',
      description: 'Join us for 24 hours of coding, building, and innovation! Teams of up to 4 will build solutions for real campus problems. Free meals, cool custom stickers, swag bags, and over $3,000 in prizes!',
      location: 'Engineering Building Lobby',
      dateTime: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString(), // 5 days from now
      category: 'academic',
      organizerId: 'user_admin',
      capacity: 150,
      imageUrl: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=400&q=80'
    },
    {
      title: 'Physics Lab Open House & stargazing session',
      description: 'Come tour the advanced astrophysics laboratory, look through our high-power telescopes, and see real research demonstrations. Hot cocoa and donuts provided!',
      location: 'Science Observatory, Roof Deck',
      dateTime: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString(), // 2 days from now
      category: 'social',
      organizerId: 'user_prof',
      capacity: 80,
      imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=400&q=80'
    },
    {
      title: 'Outdoors Club: Mount Mitchell Hiking Day Trip',
      description: 'A 5-mile moderate level loop hike through scenic pine forests. Transportation in campus vans is included. Meet at Student Union parking lot at 7:30 AM. Pack sturdy shoes and plenty of water!',
      location: 'Mount Mitchell State Park',
      dateTime: new Date(Date.now() + 8 * 24 * 3600 * 1000).toISOString(), // 8 days from now
      category: 'sports',
      organizerId: 'user_club_lead',
      capacity: 20,
      imageUrl: 'https://images.unsplash.com/photo-1501555088652-021faa106b9b?auto=format&fit=crop&w=400&q=80'
    }
  ];

  for (const e of events) {
    const res = await dbRun(
      `INSERT INTO events (title, description, location, dateTime, category, organizerId, capacity, imageUrl, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [e.title, e.description, e.location, e.dateTime, e.category, e.organizerId, e.capacity, e.imageUrl, now]
    );

    // Seed some RSVPs
    await dbRun(`INSERT INTO event_rsvps (eventId, userId, status) VALUES (?, ?, ?)`, [res.lastID, 'user_student1', 'attending']);
    await dbRun(`INSERT INTO event_rsvps (eventId, userId, status) VALUES (?, ?, ?)`, [res.lastID, 'user_student2', 'attending']);
    await dbRun(`INSERT INTO event_rsvps (eventId, userId, status) VALUES (?, ?, ?)`, [res.lastID, 'user_student3', 'maybe']);
  }

  // Seed Polls
  const polls = [
    {
      question: 'Should the student library stay open 24/7 during final exam week?',
      options: JSON.stringify(['Yes, absolutely needed!', 'No, 2 AM is fine', 'I study at home anyway']),
      creatorId: 'user_admin',
      category: 'Campus Policies',
      createdAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
      expiresAt: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString()
    },
    {
      question: 'Which programming language should be taught in CS101?',
      options: JSON.stringify(['Python (super readable)', 'Java (industry standard)', 'C++ (close to hardware)', 'JavaScript (web power)']),
      creatorId: 'user_prof',
      category: 'Academics',
      createdAt: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString(),
      expiresAt: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString()
    }
  ];

  for (const p of polls) {
    const res = await dbRun(
      `INSERT INTO polls (question, options, creatorId, category, createdAt, expiresAt) VALUES (?, ?, ?, ?, ?, ?)`,
      [p.question, p.options, p.creatorId, p.category, p.createdAt, p.expiresAt]
    );

    // Seed some votes
    await dbRun(`INSERT INTO poll_votes (pollId, userId, optionIndex) VALUES (?, ?, ?)`, [res.lastID, 'user_student1', 0]);
    await dbRun(`INSERT INTO poll_votes (pollId, userId, optionIndex) VALUES (?, ?, ?)`, [res.lastID, 'user_student2', 0]);
    await dbRun(`INSERT INTO poll_votes (pollId, userId, optionIndex) VALUES (?, ?, ?)`, [res.lastID, 'user_student3', 1]);
    await dbRun(`INSERT INTO poll_votes (pollId, userId, optionIndex) VALUES (?, ?, ?)`, [res.lastID, 'user_prof', 1]);
  }

  // Seed Resources (notes, exams, guides)
  const resources = [
    {
      title: 'Python Recursive Functions & Big-O Reference Cheat Sheet',
      description: 'A 2-page concise PDF guide outlining common recursion patterns (factorial, fibonacci, merge sort) and an easy-to-use visual Big-O notation complexity chart. Perfect for CS101 study.',
      subjectCode: 'CS101',
      sharedById: 'user_student1',
      downloadUrl: '#',
      downloadCount: 45,
      rating: 4.8
    },
    {
      title: 'Physics II - Electromagnetism Lab Equations Summary',
      description: 'Consolidated formulas for Gauss Law, Amperes Law, Maxwell equations and magnetic induction. Includes quick diagrams explaining right-hand-rules.',
      subjectCode: 'PHY102',
      sharedById: 'user_prof',
      downloadUrl: '#',
      downloadCount: 78,
      rating: 5.0
    },
    {
      title: 'Calculus III Integrals Cheat Sheet',
      description: 'Double and triple integrals, polar, cylindrical, spherical coordinate conversion cheatsheet. Highly comprehensive.',
      subjectCode: 'MATH201',
      sharedById: 'user_student2',
      downloadUrl: '#',
      downloadCount: 12,
      rating: 4.2
    }
  ];

  for (const r of resources) {
    await dbRun(
      `INSERT INTO resources (title, description, subjectCode, sharedById, downloadUrl, downloadCount, rating, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [r.title, r.description, r.subjectCode, r.sharedById, r.downloadUrl, r.downloadCount, r.rating, now]
    );
  }

  console.log("Database seeded successfully with professional college campus dataset!");
}
