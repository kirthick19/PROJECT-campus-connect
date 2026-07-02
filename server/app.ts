import express from 'express';
import cookieParser from 'cookie-parser';
import { dbAll, dbGet, dbRun, ensureDb } from './db.js';
import { GoogleGenAI, Type } from '@google/genai';

// Lazy initialization of Gemini client to prevent crashes if key is missing
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    try {
      aiClient = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
      console.log('Gemini AI Client initialized successfully');
    } catch (err) {
      console.error('Error initializing Gemini AI Client:', err);
    }
  }
  return aiClient;
}

export function createApp() {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());

  // Make sure tables exist / seed data is in place before handling any request.
  // (Cheap no-op after the first call since ensureDb() memoizes the promise.)
  app.use(async (_req, res, next) => {
    try {
      await ensureDb();
      next();
    } catch (err: any) {
      console.error('DB init failed:', err);
      res.status(500).json({ error: 'Database initialization failed' });
    }
  });

  // Session helper - demo role switching, backed by a cookie so it survives
  // across serverless invocations (there's no persistent process/memory on Vercel).
  // Default active user is Sarah Jenkins (a student).
  app.use((req: any, res, next) => {
    req.activeUserId = req.cookies?.activeUserId || 'user_student1';
    next();
  });

  const COOKIE_OPTS = {
    httpOnly: true,
    sameSite: 'lax' as const,
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  };
  const setSessionCookie = (res: express.Response, userId: string) => {
    res.cookie('activeUserId', userId, COOKIE_OPTS);
  };

  // ==========================================
  // API ROUTES (Go first!)
  // ==========================================

  // Get active session user info
  app.get('/api/auth/me', async (req, res) => {
    try {
      const user = await dbGet('SELECT * FROM users WHERE id = ?', [req.activeUserId]);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json(user);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Switch session user (Demo tool to view different roles: admin, faculty, student)
  app.post('/api/auth/switch', async (req, res) => {
    const { userId } = req.body;
    try {
      const user = await dbGet('SELECT * FROM users WHERE id = ?', [userId]);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      req.activeUserId = userId;
      setSessionCookie(res, userId);
      res.json({ success: true, user });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Register a new custom user
  app.post('/api/auth/register', async (req, res) => {
    const { username, email, role, major } = req.body;
    if (!username || !email || !role) {
      return res.status(400).json({ error: 'Username, email and role are required' });
    }
    try {
      const id = 'user_custom_' + Date.now();
      const avatars = [
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
        'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
        'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&q=80',
        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
        'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80'
      ];
      const avatar = avatars[Math.floor(Math.random() * avatars.length)];
      const joinedAt = new Date().toISOString();
      await dbRun(
        'INSERT INTO users (id, username, email, role, major, avatar, points, joinedAt) VALUES (?, ?, ?, ?, ?, ?, 10, ?)',
        [id, username, email, role, major || 'Undeclared', avatar, joinedAt]
      );
      const user = await dbGet('SELECT * FROM users WHERE id = ?', [id]);
      req.activeUserId = id;
      setSessionCookie(res, id);
      res.status(201).json({ success: true, user });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Google OAuth Auth Endpoint
  app.post('/api/auth/google', async (req, res) => {
    const { username, email, avatar } = req.body;
    if (!email || !username) {
      return res.status(400).json({ error: 'Email and full name are required for Google authentication.' });
    }
    try {
      // Find user with this email
      let user = await dbGet('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [email.trim()]);
      
      if (!user) {
        // Register brand new user with student role and 15 reputation starting points
        const id = 'user_google_' + Date.now();
        const joinedAt = new Date().toISOString();
        const finalAvatar = avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80';
        await dbRun(
          'INSERT INTO users (id, username, email, role, major, avatar, points, joinedAt) VALUES (?, ?, ?, "student", "Undeclared", ?, 15, ?)',
          [id, username.trim(), email.trim(), finalAvatar, joinedAt]
        );
        user = await dbGet('SELECT * FROM users WHERE id = ?', [id]);
        console.log(`Registered new Google user in SQLite: ${username} (${email})`);
      } else {
        console.log(`Logged in existing Google user: ${user.username} (${user.email})`);
      }

      req.activeUserId = user.id;
      setSessionCookie(res, user.id);
      res.json({ success: true, user });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Logout session user
  app.post('/api/auth/logout', (req: any, res) => {
    req.activeUserId = '';
    res.clearCookie('activeUserId');
    res.json({ success: true });
  });

  // Update profile
  app.put('/api/users/profile', async (req, res) => {
    const { username, email, major } = req.body;
    if (!req.activeUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    try {
      await dbRun(
        'UPDATE users SET username = ?, email = ?, major = ? WHERE id = ?',
        [username, email, major, req.activeUserId]
      );
      const user = await dbGet('SELECT * FROM users WHERE id = ?', [req.activeUserId]);
      res.json(user);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get list of all seeded users (to facilitate role switching in the frontend)
  app.get('/api/users', async (req, res) => {
    try {
      const users = await dbAll('SELECT * FROM users ORDER BY points DESC');
      res.json(users);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get Posts Feed (Supporting Recent, Top, and Hot algorithms, pagination, search, and category filters)
  app.get('/api/posts', async (req, res) => {
    const { category, campus, search, algorithm = 'recent', limit = 10, offset = 0 } = req.query;
    
    try {
      let queryParams: any[] = [];
      
      // We only show approved posts for regular feeds, but admins/faculty can see all.
      // For simplicity, we filter out hidden posts, and let flagged posts be visible only to admins or author.
      let filterSql = `WHERE p.status != 'hidden'`;
      
      if (category) {
        filterSql += ` AND p.category = ?`;
        queryParams.push(category);
      }
      
      if (campus && campus !== 'All') {
        filterSql += ` AND (p.campus = ? OR p.campus = 'Global')`;
        queryParams.push(campus);
      }
      
      if (search) {
        filterSql += ` AND (p.title LIKE ? OR p.content LIKE ?)`;
        queryParams.push(`%${search}%`, `%${search}%`);
      }

      // SQLite Custom Gravity Hotness Algorithm:
      // (upvotes - downvotes + 1) divided by hours passed since creation (plus offset to avoid division by zero)
      let orderSql = `ORDER BY p.createdAt DESC`;
      if (algorithm === 'top') {
        orderSql = `ORDER BY (p.upvotes - p.downvotes) DESC, p.createdAt DESC`;
      } else if (algorithm === 'hot') {
        orderSql = `ORDER BY (p.upvotes - p.downvotes + 2) * 100000 / (strftime('%s', 'now') - strftime('%s', p.createdAt) + 3600) DESC`;
      }

      // Relational join with users to fetch author metadata, and count of comments
      const postsSql = `
        SELECT 
          p.*, 
          u.username as authorName, 
          u.role as authorRole, 
          u.major as authorMajor, 
          u.avatar as authorAvatar,
          (SELECT COUNT(*) FROM comments WHERE postId = p.id) as commentCount,
          v.voteType as myVote
        FROM posts p
        JOIN users u ON p.authorId = u.id
        LEFT JOIN post_votes v ON p.id = v.postId AND v.userId = ?
        ${filterSql}
        ${orderSql}
        LIMIT ? OFFSET ?
      `;

      // Prepend req.activeUserId for the post_votes subquery
      const runParams = [req.activeUserId, ...queryParams, Number(limit), Number(offset)];
      const posts = await dbAll(postsSql, runParams);
      
      res.json(posts);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get a single post by ID (with author and comments count)
  app.get('/api/posts/:id', async (req, res) => {
    const { id } = req.params;
    try {
      const post = await dbGet(`
        SELECT p.*, u.username as authorName, u.major as authorMajor, u.avatar as authorAvatar, u.role as authorRole,
        (SELECT COUNT(*) FROM comments WHERE postId = p.id) as commentCount,
        v.voteType as myVote
        FROM posts p
        JOIN users u ON p.authorId = u.id
        LEFT JOIN post_votes v ON p.id = v.postId AND v.userId = ?
        WHERE p.id = ?
      `, [req.activeUserId, id]);

      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      // Increment views count asynchronously
      dbRun('UPDATE posts SET views = views + 1 WHERE id = ?', [id]).catch(err => console.error(err));

      res.json(post);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Create a Post (with server-side Gemini AI Safety Scan for automatic moderation)
  app.post('/api/posts', async (req, res) => {
    const { title, content, category, campus } = req.body;
    
    if (!title || !content || !category || !campus) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    try {
      const now = new Date().toISOString();
      let status = 'approved';
      let aiAnalysisNote = '';

      // Server-side safety auto-moderation with Gemini 3.5 Flash
      const ai = getGeminiClient();
      if (ai) {
        try {
          const aiResponse = await ai.models.generateContent({
            model: 'gemini-3.5-flash',
            contents: `Analyze the following college student forum post for guidelines compliance. 
            We do NOT allow: explicit profanity, hate speech, bullying, direct personal attacks against students/professors, or academic cheating services.
            
            Format response as a JSON with two keys:
            - "approved": boolean (false if it violates the policy)
            - "reason": string (brief description of violations or "Compliant" if approved)

            Post Title: "${title}"
            Post Content: "${content}"`,
            config: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  approved: { type: Type.BOOLEAN },
                  reason: { type: Type.STRING },
                },
                required: ['approved', 'reason']
              }
            }
          });

          const moderationResult = JSON.parse(aiResponse.text || '{}');
          if (moderationResult.approved === false) {
            status = 'flagged_ai';
            aiAnalysisNote = moderationResult.reason;
            console.log(`[AI Mod] Post flagged as inappropriate. Reason: ${aiAnalysisNote}`);
          }
        } catch (aiErr) {
          console.error('Error during Gemini content review:', aiErr);
          // Fallback to approved if AI fails to prevent blocking user actions
        }
      }

      const insertResult = await dbRun(
        `INSERT INTO posts (title, content, authorId, campus, category, upvotes, downvotes, views, status, createdAt) VALUES (?, ?, ?, ?, ?, 1, 0, 0, ?, ?)`,
        [title, content, req.activeUserId, campus, category, status, now]
      );
      const postId = insertResult.lastID;

      // Automatically add upvote by creator
      await dbRun(`INSERT INTO post_votes (userId, postId, voteType) VALUES (?, ?, 'up')`, [req.activeUserId, postId]);

      // If AI flagged it, immediately create an automated system flag report
      if (status === 'flagged_ai') {
        await dbRun(
          `INSERT INTO reports (reporterId, targetType, targetId, reason, status, createdAt) VALUES ('system_ai', 'post', ?, ?, 'pending', ?)`,
          [postId, `AI Content Guard flagged this post: ${aiAnalysisNote}`, now]
        );
      }

      // Reward user with 5 reputation points for posting constructive content (if not flagged)
      if (status === 'approved') {
        await dbRun('UPDATE users SET points = points + 5 WHERE id = ?', [req.activeUserId]);
      }

      res.status(201).json({ id: postId, status, aiAnalysisNote });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Vote on a Post (Handles upvotes and downvotes, resetting or toggling votes)
  app.post('/api/posts/:id/vote', async (req, res) => {
    const postId = Number(req.params.id);
    const { voteType } = req.body; // 'up', 'down', or null to remove vote
    
    try {
      const existingVote = await dbGet('SELECT voteType FROM post_votes WHERE userId = ? AND postId = ?', [req.activeUserId, postId]);
      
      let upvoteDelta = 0;
      let downvoteDelta = 0;

      if (existingVote) {
        if (voteType === null) {
          // Remove vote
          if (existingVote.voteType === 'up') upvoteDelta = -1;
          else downvoteDelta = -1;
          await dbRun('DELETE FROM post_votes WHERE userId = ? AND postId = ?', [req.activeUserId, postId]);
        } else if (existingVote.voteType !== voteType) {
          // Toggle vote
          if (voteType === 'up') {
            upvoteDelta = 1;
            downvoteDelta = -1;
          } else {
            upvoteDelta = -1;
            downvoteDelta = 1;
          }
          await dbRun('UPDATE post_votes SET voteType = ? WHERE userId = ? AND postId = ?', [voteType, req.activeUserId, postId]);
        }
      } else if (voteType) {
        // New vote
        if (voteType === 'up') upvoteDelta = 1;
        else downvoteDelta = 1;
        await dbRun('INSERT INTO post_votes (userId, postId, voteType) VALUES (?, ?, ?)', [req.activeUserId, postId, voteType]);
      }

      if (upvoteDelta !== 0 || downvoteDelta !== 0) {
        await dbRun('UPDATE posts SET upvotes = upvotes + ?, downvotes = downvotes + ? WHERE id = ?', [upvoteDelta, downvoteDelta, postId]);
      }

      const updatedPost = await dbGet('SELECT upvotes, downvotes FROM posts WHERE id = ?', [postId]);
      res.json({ success: true, ...updatedPost, myVote: voteType });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get Comments for a Post
  app.get('/api/posts/:id/comments', async (req, res) => {
    const postId = Number(req.params.id);
    try {
      const comments = await dbAll(`
        SELECT c.*, u.username as authorName, u.major as authorMajor, u.avatar as authorAvatar, u.role as authorRole
        FROM comments c
        JOIN users u ON c.authorId = u.id
        WHERE c.postId = ?
        ORDER BY c.createdAt ASC
      `, [postId]);
      res.json(comments);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Add Comment to a Post
  app.post('/api/posts/:id/comments', async (req, res) => {
    const postId = Number(req.params.id);
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({ error: 'Comment content cannot be empty' });
    }

    try {
      const now = new Date().toISOString();
      const result = await dbRun(
        'INSERT INTO comments (postId, content, authorId, upvotes, createdAt) VALUES (?, ?, ?, 0, ?)',
        [postId, content, req.activeUserId, now]
      );

      // Reward points for participating
      await dbRun('UPDATE users SET points = points + 2 WHERE id = ?', [req.activeUserId]);

      const comment = await dbGet(`
        SELECT c.*, u.username as authorName, u.major as authorMajor, u.avatar as authorAvatar, u.role as authorRole
        FROM comments c
        JOIN users u ON c.authorId = u.id
        WHERE c.id = ?
      `, [result.lastID]);

      res.status(201).json(comment);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Report a Post
  app.post('/api/posts/:id/report', async (req, res) => {
    const postId = Number(req.params.id);
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ error: 'Reporting reason is required' });
    }

    try {
      const now = new Date().toISOString();
      await dbRun(
        `INSERT INTO reports (reporterId, targetType, targetId, reason, status, createdAt) VALUES (?, 'post', ?, ?, 'pending', ?)`,
        [req.activeUserId, postId, reason, now]
      );
      res.json({ success: true, message: 'Post reported to moderation team.' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // EVENTS API
  // ==========================================

  // Get Events (with attendee check & counts)
  app.get('/api/events', async (req, res) => {
    try {
      const events = await dbAll(`
        SELECT 
          e.*, 
          u.username as organizerName, 
          u.major as organizerMajor,
          (SELECT COUNT(*) FROM event_rsvps WHERE eventId = e.id AND status = 'attending') as attendeeCount,
          (SELECT status FROM event_rsvps WHERE eventId = e.id AND userId = ?) as myRsvpStatus
        FROM events e
        JOIN users u ON e.organizerId = u.id
        ORDER BY e.dateTime ASC
      `, [req.activeUserId]);
      res.json(events);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Create an Event
  app.post('/api/events', async (req, res) => {
    const { title, description, location, dateTime, category, capacity, imageUrl } = req.body;

    if (!title || !description || !location || !dateTime || !category || !capacity) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    try {
      const now = new Date().toISOString();
      const result = await dbRun(
        `INSERT INTO events (title, description, location, dateTime, category, organizerId, capacity, imageUrl, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [title, description, location, dateTime, category, req.activeUserId, Number(capacity), imageUrl || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=400&q=80', now]
      );
      
      // Auto RSVP the organizer
      await dbRun(`INSERT INTO event_rsvps (eventId, userId, status) VALUES (?, ?, 'attending')`, [result.lastID, req.activeUserId]);

      res.status(201).json({ id: result.lastID });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // RSVP to Event
  app.post('/api/events/:id/rsvp', async (req, res) => {
    const eventId = Number(req.params.id);
    const { status } = req.body; // 'attending', 'maybe', or null to cancel

    try {
      if (!status) {
        await dbRun('DELETE FROM event_rsvps WHERE eventId = ? AND userId = ?', [eventId, req.activeUserId]);
      } else {
        const existing = await dbGet('SELECT status FROM event_rsvps WHERE eventId = ? AND userId = ?', [eventId, req.activeUserId]);
        if (existing) {
          await dbRun('UPDATE event_rsvps SET status = ? WHERE eventId = ? AND userId = ?', [status, eventId, req.activeUserId]);
        } else {
          await dbRun('INSERT INTO event_rsvps (eventId, userId, status) VALUES (?, ?, ?)', [eventId, req.activeUserId, status]);
        }
      }
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // INTEREST GROUPS API
  // ==========================================

  // Get Groups
  app.get('/api/groups', async (req, res) => {
    try {
      const groups = await dbAll(`
        SELECT 
          g.*,
          u.username as creatorName,
          (SELECT COUNT(*) FROM group_members WHERE groupId = g.id) as memberCount,
          (SELECT COUNT(*) FROM group_members WHERE groupId = g.id AND userId = ?) as isMember
        FROM groups g
        JOIN users u ON g.creatorId = u.id
        ORDER BY memberCount DESC
      `, [req.activeUserId]);
      res.json(groups);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Create Group
  app.post('/api/groups', async (req, res) => {
    const { name, description, category, bannerColor, icon } = req.body;

    if (!name || !description || !category) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    try {
      const now = new Date().toISOString();
      const result = await dbRun(
        `INSERT INTO groups (name, description, category, bannerColor, icon, creatorId, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [name, description, category, bannerColor || 'blue', icon || 'Users', req.activeUserId, now]
      );

      // Add creator as first member
      await dbRun('INSERT INTO group_members (groupId, userId) VALUES (?, ?)', [result.lastID, req.activeUserId]);

      res.status(201).json({ id: result.lastID });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Join/Leave Group
  app.post('/api/groups/:id/join', async (req, res) => {
    const groupId = Number(req.params.id);
    try {
      const isMember = await dbGet('SELECT 1 FROM group_members WHERE groupId = ? AND userId = ?', [groupId, req.activeUserId]);
      if (isMember) {
        await dbRun('DELETE FROM group_members WHERE groupId = ? AND userId = ?', [groupId, req.activeUserId]);
        res.json({ joined: false });
      } else {
        await dbRun('INSERT INTO group_members (groupId, userId) VALUES (?, ?)', [groupId, req.activeUserId]);
        res.json({ joined: true });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // POLLS API
  // ==========================================

  // Get Polls (with live results percentage)
  app.get('/api/polls', async (req, res) => {
    try {
      const polls = await dbAll(`
        SELECT 
          p.*, 
          u.username as creatorName,
          u.avatar as creatorAvatar,
          (SELECT COUNT(*) FROM poll_votes WHERE pollId = p.id) as totalVotes,
          (SELECT optionIndex FROM poll_votes WHERE pollId = p.id AND userId = ?) as myVoteIndex
        FROM polls p
        JOIN users u ON p.creatorId = u.id
        ORDER BY p.createdAt DESC
      `, [req.activeUserId]);

      // Calculate the specific votes per option for each poll
      const enrichedPolls = await Promise.all(polls.map(async (poll) => {
        const votes = await dbAll('SELECT optionIndex, COUNT(*) as count FROM poll_votes WHERE pollId = ? GROUP BY optionIndex', [poll.id]);
        const optionsList = JSON.parse(poll.options);
        
        const voteDistribution = optionsList.map((_: string, idx: number) => {
          const matched = votes.find(v => v.optionIndex === idx);
          return matched ? matched.count : 0;
        });

        return {
          ...poll,
          options: optionsList,
          voteDistribution
        };
      }));

      res.json(enrichedPolls);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Create Poll
  app.post('/api/polls', async (req, res) => {
    const { question, options, category, daysActive = 7 } = req.body;

    if (!question || !options || !Array.isArray(options) || options.length < 2) {
      return res.status(400).json({ error: 'Question and at least 2 options are required' });
    }

    try {
      const now = new Date();
      const expiresAt = new Date(now.getTime() + daysActive * 24 * 3600 * 1000).toISOString();
      const result = await dbRun(
        `INSERT INTO polls (question, options, creatorId, category, createdAt, expiresAt) VALUES (?, ?, ?, ?, ?, ?)`,
        [question, JSON.stringify(options), req.activeUserId, category || 'General', now.toISOString(), expiresAt]
      );
      res.status(201).json({ id: result.lastID });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Vote in Poll
  app.post('/api/polls/:id/vote', async (req, res) => {
    const pollId = Number(req.params.id);
    const { optionIndex } = req.body;

    if (optionIndex === undefined) {
      return res.status(400).json({ error: 'Option selection is required' });
    }

    try {
      // Check if expired
      const poll = await dbGet('SELECT expiresAt FROM polls WHERE id = ?', [pollId]);
      if (!poll) {
        return res.status(404).json({ error: 'Poll not found' });
      }
      if (new Date(poll.expiresAt) < new Date()) {
        return res.status(400).json({ error: 'This poll has already expired' });
      }

      const existingVote = await dbGet('SELECT optionIndex FROM poll_votes WHERE pollId = ? AND userId = ?', [pollId, req.activeUserId]);
      if (existingVote) {
        await dbRun('UPDATE poll_votes SET optionIndex = ? WHERE pollId = ? AND userId = ?', [optionIndex, pollId, req.activeUserId]);
      } else {
        await dbRun('INSERT INTO poll_votes (pollId, userId, optionIndex) VALUES (?, ?, ?)', [pollId, req.activeUserId, optionIndex]);
      }

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // ACADEMIC RESOURCES API
  // ==========================================

  // Get Resources
  app.get('/api/resources', async (req, res) => {
    const { search } = req.query;
    try {
      let filterSql = `WHERE r.status != 'hidden'`;
      let params: any[] = [];

      if (search) {
        filterSql += ` AND (r.title LIKE ? OR r.description LIKE ? OR r.subjectCode LIKE ?)`;
        params.push(`%${search}%`, `%${search}%`, `%${search}%`);
      }

      const resources = await dbAll(`
        SELECT r.*, u.username as sharedByName, u.major as sharedByMajor
        FROM resources r
        JOIN users u ON r.sharedById = u.id
        ${filterSql}
        ORDER BY r.downloadCount DESC, r.createdAt DESC
      `, params);
      res.json(resources);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Share Academic Resource
  app.post('/api/resources', async (req, res) => {
    const { title, description, subjectCode, downloadUrl } = req.body;

    if (!title || !description || !subjectCode) {
      return res.status(400).json({ error: 'Title, description and subject code are required' });
    }

    try {
      const now = new Date().toISOString();
      const result = await dbRun(
        `INSERT INTO resources (title, description, subjectCode, sharedById, downloadUrl, downloadCount, rating, status, createdAt) VALUES (?, ?, ?, ?, ?, 0, 5.0, 'approved', ?)`,
        [title, description, subjectCode.toUpperCase(), req.activeUserId, downloadUrl || '#', now]
      );

      // Reward points for academic sharing
      await dbRun('UPDATE users SET points = points + 20 WHERE id = ?', [req.activeUserId]);

      res.status(201).json({ id: result.lastID });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Ask Gemini AI to Summarize an Academic Resource & generate a comprehensive Study Outline
  app.post('/api/resources/:id/summarize', async (req, res) => {
    const resId = Number(req.params.id);
    try {
      const resource = await dbGet('SELECT * FROM resources WHERE id = ?', [resId]);
      if (!resource) {
        return res.status(404).json({ error: 'Resource not found' });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({ error: 'AI Services are currently unavailable (Missing API Key)' });
      }

      const prompt = `You are an elite academic assistant. Below is the meta-data of a student-uploaded academic resource:
      
      Title: ${resource.title}
      Course / Subject Code: ${resource.subjectCode}
      Description of resource: ${resource.description}

      Please analyze this metadata and produce a highly polished, helpful, structured markdown summary and study outline guide for students who want to study this topic.
      Include:
      1. **Quick Topic Overview**: A concise, student-friendly explanation of the subject.
      2. **Core Concepts Checklist**: 3-5 key concepts they should master.
      3. **Recommended Study Roadmap**: A step-by-step approach to studying this topic.
      4. **AI Tip**: A clever mnemonic or quick rule-of-thumb to remember things about this subject.
      
      Keep it encouraging, clean, professional, and well-structured with Markdown headers.`;

      const aiResponse = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt
      });

      res.json({
        success: true,
        summary: aiResponse.text
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Increment download count
  app.post('/api/resources/:id/download', async (req, res) => {
    const resId = Number(req.params.id);
    try {
      await dbRun('UPDATE resources SET downloadCount = downloadCount + 1 WHERE id = ?', [resId]);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // MODERATION / ADMIN PANEL API
  // ==========================================

  // Get Admin stats (Totals dashboard)
  app.get('/api/moderation/stats', async (req, res) => {
    try {
      const totalUsers = await dbGet('SELECT COUNT(*) as count FROM users');
      const totalPosts = await dbGet('SELECT COUNT(*) as count FROM posts');
      const totalReports = await dbGet('SELECT COUNT(*) as count FROM reports WHERE status = "pending"');
      const totalResources = await dbGet('SELECT COUNT(*) as count FROM resources');
      const totalEvents = await dbGet('SELECT COUNT(*) as count FROM events WHERE dateTime > datetime("now")');

      // Get a distribution of posts by category for charts
      const categoryDistribution = await dbAll('SELECT category, COUNT(*) as count FROM posts GROUP BY category');

      res.json({
        totalUsers: totalUsers.count,
        totalPosts: totalPosts.count,
        pendingReports: totalReports.count,
        totalResources: totalResources.count,
        activeEvents: totalEvents.count,
        categoryDistribution
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get all reports with details of targeted items
  app.get('/api/moderation/reports', async (req, res) => {
    try {
      const reports = await dbAll(`
        SELECT r.*, u.username as reporterName
        FROM reports r
        JOIN users u ON r.reporterId = u.id OR r.reporterId = 'system_ai'
        ORDER BY r.createdAt DESC
      `);

      // Enrich reports with detail of target items
      const enrichedReports = await Promise.all(reports.map(async (report) => {
        let targetItem: any = null;

        if (report.targetType === 'post') {
          targetItem = await dbGet(`
            SELECT p.id, p.title, p.content, p.category, u.username as authorName, p.status
            FROM posts p
            JOIN users u ON p.authorId = u.id
            WHERE p.id = ?
          `, [report.targetId]);
        } else if (report.targetType === 'comment') {
          targetItem = await dbGet(`
            SELECT c.id, c.content, u.username as authorName, p.title as postTitle
            FROM comments c
            JOIN users u ON c.authorId = u.id
            JOIN posts p ON c.postId = p.id
            WHERE c.id = ?
          `, [report.targetId]);
        } else if (report.targetType === 'resource') {
          targetItem = await dbGet(`
            SELECT r.id, r.title, r.description, r.subjectCode, u.username as authorName
            FROM resources r
            JOIN users u ON r.sharedById = u.id
            WHERE r.id = ?
          `, [report.targetId]);
        }

        return {
          ...report,
          targetItem
        };
      }));

      res.json(enrichedReports);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Resolve moderation reports
  // Actions: 'approve' (make visible, resolve report), 'hide' (mark as hidden, resolve report), 'dismiss' (no action, resolve report)
  app.post('/api/moderation/reports/:id/resolve', async (req, res) => {
    const reportId = Number(req.params.id);
    const { action } = req.body; // 'approve', 'hide', 'dismiss'

    try {
      const report = await dbGet('SELECT * FROM reports WHERE id = ?', [reportId]);
      if (!report) {
        return res.status(404).json({ error: 'Report not found' });
      }

      if (action === 'approve') {
        // Safe to display, reset post/resource to approved
        if (report.targetType === 'post') {
          await dbRun("UPDATE posts SET status = 'approved' WHERE id = ?", [report.targetId]);
        } else if (report.targetType === 'resource') {
          await dbRun("UPDATE resources SET status = 'approved' WHERE id = ?", [report.targetId]);
        }
      } else if (action === 'hide') {
        // Hide the content
        if (report.targetType === 'post') {
          await dbRun("UPDATE posts SET status = 'hidden' WHERE id = ?", [report.targetId]);
        } else if (report.targetType === 'resource') {
          await dbRun("UPDATE resources SET status = 'hidden' WHERE id = ?", [report.targetId]);
        }
      }

      // Mark report as resolved
      await dbRun("UPDATE reports SET status = 'resolved' WHERE id = ?", [reportId]);
      res.json({ success: true, message: `Report resolved as: ${action}` });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });


  return app;
}
