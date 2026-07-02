export type UserRole = 'student' | 'faculty' | 'club_lead' | 'admin';

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  major: string;
  avatar: string;
  points: number;
  joinedAt: string;
}

export interface Post {
  id: number;
  title: string;
  content: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  authorMajor: string;
  authorAvatar: string;
  campus: string;
  category: 'academic' | 'social' | 'housing' | 'career' | 'qa' | 'announcement';
  upvotes: number;
  downvotes: number;
  views: number;
  commentCount: number;
  status: 'approved' | 'pending_review' | 'flagged_ai' | 'hidden';
  createdAt: string;
  myVote: 'up' | 'down' | null;
}

export interface Comment {
  id: number;
  postId: number;
  content: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  authorMajor: string;
  authorAvatar: string;
  upvotes: number;
  createdAt: string;
}

export interface Event {
  id: number;
  title: string;
  description: string;
  location: string;
  dateTime: string;
  category: string;
  organizerId: string;
  organizerName: string;
  organizerMajor: string;
  capacity: number;
  imageUrl?: string;
  attendeeCount: number;
  myRsvpStatus: 'attending' | 'maybe' | null;
  createdAt: string;
}

export interface Group {
  id: number;
  name: string;
  description: string;
  category: string;
  bannerColor: string;
  icon: string;
  creatorId: string;
  creatorName: string;
  memberCount: number;
  isMember: number; // 1 or 0
  createdAt: string;
}

export interface Poll {
  id: number;
  question: string;
  options: string[];
  creatorId: string;
  creatorName: string;
  creatorAvatar: string;
  category: string;
  createdAt: string;
  expiresAt: string;
  totalVotes: number;
  myVoteIndex: number | null;
  voteDistribution: number[];
}

export interface AcademicResource {
  id: number;
  title: string;
  description: string;
  subjectCode: string;
  sharedById: string;
  sharedByName: string;
  sharedByMajor: string;
  downloadUrl: string;
  downloadCount: number;
  rating: number;
  status: 'approved' | 'flagged_ai' | 'hidden';
  createdAt: string;
}

export interface Report {
  id: number;
  reporterId: string;
  reporterName: string;
  targetType: 'post' | 'comment' | 'resource';
  targetId: number;
  reason: string;
  status: 'pending' | 'resolved' | 'dismissed';
  createdAt: string;
  targetItem?: {
    id: number;
    title?: string;
    content?: string;
    category?: string;
    authorName: string;
    status?: string;
    postTitle?: string;
    subjectCode?: string;
    description?: string;
  };
}

export interface AdminStats {
  totalUsers: number;
  totalPosts: number;
  pendingReports: number;
  totalResources: number;
  activeEvents: number;
  categoryDistribution: { category: string; count: number }[];
}
