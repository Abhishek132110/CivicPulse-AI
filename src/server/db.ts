import fs from 'fs';
import path from 'path';

// Define TS Interfaces for the relational database schema
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'citizen' | 'authority' | 'admin';
  points: number;
  badges: string[]; // JSON array of string badge names
  createdAt: string;
}

export interface Department {
  id: string;
  name: string;
  description: string;
  manager: string;
  color: string;
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: string;
  latitude: number;
  longitude: number;
  address: string;
  imageUrl?: string; // base64 or placeholder
  videoUrl?: string; // base64 or placeholder
  status: 'Open' | 'Verified' | 'Assigned' | 'In Progress' | 'Resolved' | 'Rejected';
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  priority: 'Low' | 'Medium' | 'High' | 'Immediate';
  confidenceScore: number; // AI confidence (0-1)
  suggestedDepartmentId: string;
  assignedDepartmentId?: string;
  citizenId: string;
  citizenName: string;
  createdAt: string;
  updatedAt: string;
  riskScore: number; // priority calculation output (0-100)
}

export interface Comment {
  id: string;
  issueId: string;
  userId: string;
  userName: string;
  userRole?: string;
  content: string;
  imageUrl?: string;
  isOfficial: boolean;
  createdAt: string;
}

export interface Verification {
  id: string;
  issueId: string;
  userId: string;
  userName: string;
  isVerify: boolean; // true = agree/verify, false = reject
  evidenceUrl?: string;
  createdAt: string;
}

export interface Vote {
  id: string;
  issueId: string;
  userId: string;
  voteType: 'up' | 'down';
  createdAt: string;
}

export interface Prediction {
  id: string;
  category: string;
  latitude: number;
  longitude: number;
  locationName: string;
  riskScore: number; // 0-100
  density: number; // reports/sq km
  trend: 'increasing' | 'stable' | 'decreasing';
  details: string;
  seasonalFactors: string;
  weatherCorrelation: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  issueId?: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  issueId: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  createdAt: string;
}

// Database schema container
interface DatabaseSchema {
  users: User[];
  departments: Department[];
  issues: Issue[];
  comments: Comment[];
  verifications: Verification[];
  votes: Vote[];
  predictions: Prediction[];
  notifications: Notification[];
  activityLogs: ActivityLog[];
}

const DB_FILE = path.join(process.cwd(), 'data', 'db.json');

// Initial Departments
const DEPARTMENTS: Department[] = [
  { id: 'dept-1', name: 'Public Works & Roads', description: 'Handles potholes, road damage, and sinkholes.', manager: 'Sarah Jenkins', color: '#3b82f6' },
  { id: 'dept-2', name: 'Street Lighting & Grid', description: 'Maintains city streetlights and electrical wiring.', manager: 'Marcus Chen', color: '#eab308' },
  { id: 'dept-3', name: 'Water & Sanitation Services', description: 'Responsible for water leaks, bursting mains, and blocked sewage.', manager: 'Elena Rodriguez', color: '#06b6d4' },
  { id: 'dept-4', name: 'Waste Management & Environment', description: 'Handles garbage pileups, recycling, and illegal dumping.', manager: 'David Atten', color: '#10b981' },
  { id: 'dept-5', name: 'Parks, Recreation & Trees', description: 'Handles fallen trees, public park maintenance, and overgrowth.', manager: 'Laura Croft', color: '#22c55e' },
  { id: 'dept-6', name: 'Civil Engineering & Safety', description: 'Focuses on structural damage, electrical hazards, and public safety.', manager: 'Robert Stark', color: '#ef4444' }
];

// Initial Users
const SEED_USERS: User[] = [
  { id: 'user-admin', email: 'admin@civicpulse.gov', name: 'Admin Coordinator', role: 'admin', points: 1200, badges: ['Eagle Eye', 'City Guardian', 'Veteran Reporter'], createdAt: '2026-01-10T12:00:00Z' },
  { id: 'user-auth-1', email: 'officer.jenkins@civicpulse.gov', name: 'Officer Jenkins (Public Works)', role: 'authority', points: 850, badges: ['First Responder', 'Resolution Expert'], createdAt: '2026-02-15T12:00:00Z' },
  { id: 'user-auth-2', email: 'officer.chen@civicpulse.gov', name: 'Officer Chen (Lighting)', role: 'authority', points: 640, badges: ['First Responder'], createdAt: '2026-02-20T12:00:00Z' },
  { id: 'user-cit-1', email: 'citizen.jane@gmail.com', name: 'Jane Doe', role: 'citizen', points: 450, badges: ['Eagle Eye', 'Active Citizen'], createdAt: '2026-03-01T10:00:00Z' },
  { id: 'user-cit-2', email: 'citizen.john@gmail.com', name: 'John Smith', role: 'citizen', points: 150, badges: ['Active Citizen'], createdAt: '2026-04-05T14:30:00Z' },
  { id: 'user-cit-3', email: 'c.abhishek2005@gmail.com', name: 'Abhishek Kumar', role: 'admin', points: 2500, badges: ['Master Verifier', 'Community Pillar', 'City Guardian', 'Eagle Eye'], createdAt: '2026-05-01T09:00:00Z' }
];

// Seed Issues
const SEED_ISSUES: Issue[] = [
  {
    id: 'issue-1',
    title: 'Severe Pothole on Maple Avenue',
    description: 'A huge, deep pothole has formed in the middle of Maple Avenue, right outside the community library. Several cars have hit it and incurred tire damage. It is hazardous for cyclists, especially at night.',
    category: 'Pothole',
    latitude: 37.7749,
    longitude: -122.4194,
    address: '150 Maple Ave, San Francisco, CA',
    status: 'In Progress',
    severity: 'High',
    priority: 'High',
    confidenceScore: 0.95,
    suggestedDepartmentId: 'dept-1',
    assignedDepartmentId: 'dept-1',
    citizenId: 'user-cit-1',
    citizenName: 'Jane Doe',
    createdAt: '2026-06-20T08:30:00Z',
    updatedAt: '2026-06-22T10:00:00Z',
    riskScore: 78
  },
  {
    id: 'issue-2',
    title: 'Broken Streetlight near School Crossing',
    description: 'The streetlamp at the corner of 5th and Pine is completely dark. This is a designated school crossing zone, and the area is extremely dark after 6 PM, posing a safety risk to children.',
    category: 'Streetlight Failure',
    latitude: 37.7833,
    longitude: -122.4167,
    address: 'Corner of 5th & Pine St, San Francisco, CA',
    status: 'Assigned',
    severity: 'Medium',
    priority: 'High',
    confidenceScore: 0.88,
    suggestedDepartmentId: 'dept-2',
    assignedDepartmentId: 'dept-2',
    citizenId: 'user-cit-2',
    citizenName: 'John Smith',
    createdAt: '2026-06-22T21:15:00Z',
    updatedAt: '2026-06-23T09:00:00Z',
    riskScore: 65
  },
  {
    id: 'issue-3',
    title: 'Water Main Pipe Leaking and Flooding Sidewalk',
    description: 'Water is gushing from beneath the concrete sidewalk on 12th Street. It has flooded about 30 meters of the walking path, forcing pedestrians to walk on the busy street. Water is running clean but is being wasted rapidly.',
    category: 'Water Leakage',
    latitude: 37.7699,
    longitude: -122.4468,
    address: '420 12th St, San Francisco, CA',
    status: 'Open',
    severity: 'High',
    priority: 'Immediate',
    confidenceScore: 0.92,
    suggestedDepartmentId: 'dept-3',
    citizenId: 'user-cit-3',
    citizenName: 'Abhishek Kumar',
    createdAt: '2026-06-24T06:00:00Z',
    updatedAt: '2026-06-24T06:00:00Z',
    riskScore: 88
  },
  {
    id: 'issue-4',
    title: 'Illegal Dumping of Construction Waste',
    description: 'A large pile of concrete rubble, metal rebar, and drywall has been dumped on the edge of the public park. This poses an injury risk to children playing nearby and ruins the natural environment.',
    category: 'Illegal Dumping',
    latitude: 37.7550,
    longitude: -122.4350,
    address: 'Precita Park Border, San Francisco, CA',
    status: 'Verified',
    severity: 'Medium',
    priority: 'Medium',
    confidenceScore: 0.82,
    suggestedDepartmentId: 'dept-4',
    citizenId: 'user-cit-1',
    citizenName: 'Jane Doe',
    createdAt: '2026-06-21T13:45:00Z',
    updatedAt: '2026-06-23T14:30:00Z',
    riskScore: 54
  },
  {
    id: 'issue-5',
    title: 'Dangerous Tree Branch Hanging Over Electrical Lines',
    description: 'A huge branch of an old oak tree has split during the windstorm and is now resting directly on the overhead power lines on Castro Street. A heavy breeze could snap it fully, causing an outage and immediate fire hazard.',
    category: 'Electric Hazard',
    latitude: 37.7609,
    longitude: -122.4350,
    address: '520 Castro St, San Francisco, CA',
    status: 'In Progress',
    severity: 'Critical',
    priority: 'Immediate',
    confidenceScore: 0.97,
    suggestedDepartmentId: 'dept-6',
    assignedDepartmentId: 'dept-6',
    citizenId: 'user-cit-3',
    citizenName: 'Abhishek Kumar',
    createdAt: '2026-06-23T11:20:00Z',
    updatedAt: '2026-06-23T12:00:00Z',
    riskScore: 96
  },
  {
    id: 'issue-6',
    title: 'Garbage Bin Overflowing in Commercial District',
    description: 'The public trash receptacles near the plaza have not been emptied in three days. Garbage is spilling all over the walkway, creating a terrible smell and attracting rodents.',
    category: 'Garbage Overflow',
    latitude: 37.7885,
    longitude: -122.4018,
    address: 'Union Square East, San Francisco, CA',
    status: 'Resolved',
    severity: 'Low',
    priority: 'Low',
    confidenceScore: 0.91,
    suggestedDepartmentId: 'dept-4',
    assignedDepartmentId: 'dept-4',
    citizenId: 'user-cit-2',
    citizenName: 'John Smith',
    createdAt: '2026-06-18T09:00:00Z',
    updatedAt: '2026-06-19T17:00:00Z',
    riskScore: 30
  }
];

// Seed Comments
const SEED_COMMENTS: Comment[] = [
  {
    id: 'comment-1',
    issueId: 'issue-1',
    userId: 'user-auth-1',
    userName: 'Officer Jenkins',
    userRole: 'authority',
    content: 'We have dispatched a contractor to fill this pothole. Work is scheduled to start on Thursday morning.',
    isOfficial: true,
    createdAt: '2026-06-22T10:00:00Z'
  },
  {
    id: 'comment-2',
    issueId: 'issue-1',
    userId: 'user-cit-3',
    userName: 'Abhishek Kumar',
    content: 'I almost hit this yesterday. Thank you for the quick assignment! Placing a temporary reflective cone there tonight.',
    isOfficial: false,
    createdAt: '2026-06-22T15:30:00Z'
  },
  {
    id: 'comment-3',
    issueId: 'issue-3',
    userId: 'user-cit-2',
    userName: 'John Smith',
    content: 'Still flooding as of this morning. Be careful walking around here, the sidewalk is very slippery!',
    isOfficial: false,
    createdAt: '2026-06-24T08:15:00Z'
  },
  {
    id: 'comment-4',
    issueId: 'issue-5',
    userId: 'user-auth-2',
    userName: 'Officer Chen',
    userRole: 'authority',
    content: 'Alerted PG&E and the Forestry division. We are blocking the westbound lane of Castro Street for crane operations.',
    isOfficial: true,
    createdAt: '2026-06-23T12:00:00Z'
  }
];

// Seed Verifications
const SEED_VERIFICATIONS: Verification[] = [
  { id: 'ver-1', issueId: 'issue-1', userId: 'user-cit-2', userName: 'John Smith', isVerify: true, createdAt: '2026-06-21T09:00:00Z' },
  { id: 'ver-2', issueId: 'issue-1', userId: 'user-cit-3', userName: 'Abhishek Kumar', isVerify: true, createdAt: '2026-06-21T10:30:00Z' },
  { id: 'ver-3', issueId: 'issue-2', userId: 'user-cit-1', userName: 'Jane Doe', isVerify: true, createdAt: '2026-06-23T07:45:00Z' },
  { id: 'ver-4', issueId: 'issue-3', userId: 'user-cit-1', userName: 'Jane Doe', isVerify: true, createdAt: '2026-06-24T07:30:00Z' },
  { id: 'ver-5', issueId: 'issue-4', userId: 'user-cit-3', userName: 'Abhishek Kumar', isVerify: true, createdAt: '2026-06-22T11:00:00Z' }
];

// Seed Votes
const SEED_VOTES: Vote[] = [
  { id: 'vote-1', issueId: 'issue-1', userId: 'user-cit-2', voteType: 'up', createdAt: '2026-06-21T09:01:00Z' },
  { id: 'vote-2', issueId: 'issue-1', userId: 'user-cit-3', voteType: 'up', createdAt: '2026-06-21T10:31:00Z' },
  { id: 'vote-3', issueId: 'issue-2', userId: 'user-cit-1', voteType: 'up', createdAt: '2026-06-23T07:46:00Z' },
  { id: 'vote-4', issueId: 'issue-3', userId: 'user-cit-1', voteType: 'up', createdAt: '2026-06-24T07:31:00Z' },
  { id: 'vote-5', issueId: 'issue-3', userId: 'user-cit-2', voteType: 'up', createdAt: '2026-06-24T08:00:00Z' },
  { id: 'vote-6', issueId: 'issue-4', userId: 'user-cit-3', voteType: 'up', createdAt: '2026-06-22T11:01:00Z' },
  { id: 'vote-7', issueId: 'issue-5', userId: 'user-cit-1', voteType: 'up', createdAt: '2026-06-23T11:45:00Z' }
];

// Seed Predictive AI Data
const SEED_PREDICTIONS: Prediction[] = [
  {
    id: 'pred-1',
    category: 'Pothole',
    latitude: 37.7794,
    longitude: -122.4110,
    locationName: 'SOMA / Market District',
    riskScore: 84,
    density: 4.8,
    trend: 'increasing',
    details: 'Aging asphalt and high bus traffic volume indicate imminent street degradation. Weather forecasts predict light rain, which accelerates asphalt breakdown.',
    seasonalFactors: 'Heavy transit loads combined with seasonal temperature oscillations.',
    weatherCorrelation: 'Rainwater penetration in micro-fissures leads to rapid base-course erosion.',
    createdAt: '2026-06-24T00:00:00Z'
  },
  {
    id: 'pred-2',
    category: 'Garbage Overflow',
    latitude: 37.7850,
    longitude: -122.4300,
    locationName: 'Lower Pacific Heights / Fillmore Plaza',
    riskScore: 76,
    density: 3.2,
    trend: 'increasing',
    details: 'Upcoming summer street festival and high pedestrian footprints historical pattern points to overloaded trash receptacles.',
    seasonalFactors: 'Increased tourist activity and community markets during weekend hours.',
    weatherCorrelation: 'Warm days correlate directly with a 25% increase in plastic bottle and food waste disposal.',
    createdAt: '2026-06-24T00:00:00Z'
  },
  {
    id: 'pred-3',
    category: 'Water Leakage',
    latitude: 37.7500,
    longitude: -122.4400,
    locationName: 'Noe Valley North',
    riskScore: 68,
    density: 2.5,
    trend: 'stable',
    details: 'High average pipe pressure and cast-iron mains exceeding 75 years of active duty. Micro-vibrations from light rail construction could trigger joints slipping.',
    seasonalFactors: 'Thermal expansion of ancient clay and iron conduits during heat shifts.',
    weatherCorrelation: 'Extended dry spells followed by sudden humidity shifts expand subsoil clay, stressing aging joints.',
    createdAt: '2026-06-24T00:00:00Z'
  },
  {
    id: 'pred-4',
    category: 'Tree Fall',
    latitude: 37.7680,
    longitude: -122.4820,
    locationName: 'Golden Gate Park East Entrance',
    riskScore: 59,
    density: 1.9,
    trend: 'stable',
    details: 'High concentration of mature Eucalyptus trees. Soil saturation from spring rains followed by high dry winds can compromise roots.',
    seasonalFactors: 'Late-summer dry winds (Santa Ana influence) resting on heavily laden branch canopies.',
    weatherCorrelation: 'High wind gusts exceeding 45mph are high-probability triggers.',
    createdAt: '2026-06-24T00:00:00Z'
  }
];

// Seed Notifications
const SEED_NOTIFICATIONS: Notification[] = [
  { id: 'not-1', userId: 'user-cit-3', title: 'Issue Resolved!', message: 'The Garbage Bin Overflowing in Commercial District has been marked as Resolved by public teams.', read: false, issueId: 'issue-6', createdAt: '2026-06-19T17:00:00Z' },
  { id: 'not-2', userId: 'user-cit-3', title: 'Issue Updated', message: 'Castro Street dangerous tree branch has progress updates from Forestry division.', read: false, issueId: 'issue-5', createdAt: '2026-06-23T12:00:00Z' },
  { id: 'not-3', userId: 'user-cit-1', title: 'Pothole In Progress', message: 'Maple Avenue pothole is now marked In Progress.', read: true, issueId: 'issue-1', createdAt: '2026-06-22T10:00:00Z' }
];

// Seed Activity Logs
const SEED_ACTIVITY_LOGS: ActivityLog[] = [
  { id: 'log-1', issueId: 'issue-1', userId: 'user-auth-1', userName: 'Officer Jenkins', action: 'ASSIGNED', details: 'Assigned issue to Public Works & Roads team.', createdAt: '2026-06-22T09:30:00Z' },
  { id: 'log-2', issueId: 'issue-1', userId: 'user-auth-1', userName: 'Officer Jenkins', action: 'STATUS_CHANGE', details: 'Status updated from Assigned to In Progress.', createdAt: '2026-06-22T10:00:00Z' },
  { id: 'log-3', issueId: 'issue-6', userId: 'user-auth-1', userName: 'Officer Jenkins', action: 'STATUS_CHANGE', details: 'Status updated from In Progress to Resolved.', createdAt: '2026-06-19T17:00:00Z' },
  { id: 'log-4', issueId: 'issue-3', userId: 'system', userName: 'AI Engine', action: 'CREATE', details: 'Report auto-categorized: Water Leakage. Suggested department: Water & Sanitation Services.', createdAt: '2026-06-24T06:00:00Z' }
];

export class RelationalDatabase {
  private data: DatabaseSchema;

  constructor() {
    this.data = {
      users: [],
      departments: [],
      issues: [],
      comments: [],
      verifications: [],
      votes: [],
      predictions: [],
      notifications: [],
      activityLogs: []
    };
    this.init();
  }

  private init() {
    // Ensure parent data directory exists
    const dir = path.dirname(DB_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Load from file if exists, otherwise write seeds
    if (fs.existsSync(DB_FILE)) {
      try {
        const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(fileContent);
        // Fallback checks
        if (!this.data.users || this.data.users.length === 0) {
          this.loadSeeds();
        }
      } catch (err) {
        console.error('Error reading DB file, re-initializing seeds', err);
        this.loadSeeds();
      }
    } else {
      this.loadSeeds();
    }
  }

  private loadSeeds() {
    this.data = {
      users: SEED_USERS,
      departments: DEPARTMENTS,
      issues: SEED_ISSUES,
      comments: SEED_COMMENTS,
      verifications: SEED_VERIFICATIONS,
      votes: SEED_VOTES,
      predictions: SEED_PREDICTIONS,
      notifications: SEED_NOTIFICATIONS,
      activityLogs: SEED_ACTIVITY_LOGS
    };
    this.save();
  }

  private save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to save relational database file:', err);
    }
  }

  // Helper getters
  getUsers() { return this.data.users; }
  getDepartments() { return this.data.departments; }
  getIssues() { return this.data.issues; }
  getComments() { return this.data.comments; }
  getVerifications() { return this.data.verifications; }
  getVotes() { return this.data.votes; }
  getPredictions() { return this.data.predictions; }
  getNotifications() { return this.data.notifications; }
  getActivityLogs() { return this.data.activityLogs; }

  // User auth methods
  getUserByEmail(email: string) {
    return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  getUserById(id: string) {
    return this.data.users.find(u => u.id === id);
  }

  createUser(email: string, name: string, role: 'citizen' | 'authority' | 'admin' = 'citizen') {
    const existing = this.getUserByEmail(email);
    if (existing) return existing;

    const newUser: User = {
      id: 'user-' + Math.random().toString(36).substr(2, 9),
      email,
      name,
      role,
      points: 50, // Starting bonus points
      badges: ['Active Citizen'],
      createdAt: new Date().toISOString()
    };

    this.data.users.push(newUser);
    this.save();
    return newUser;
  }

  updateUserPoints(userId: string, pointsToAdd: number) {
    const user = this.getUserById(userId);
    if (user) {
      user.points += pointsToAdd;
      
      // Badges gamification check
      const badgesSet = new Set(user.badges);
      if (user.points >= 150 && !badgesSet.has('Eagle Eye')) {
        user.badges.push('Eagle Eye');
        this.createNotification(userId, 'New Badge Unlocked!', 'Congratulations! You unlocked the "Eagle Eye" badge for civic contributions.', undefined);
      }
      if (user.points >= 400 && !badgesSet.has('Master Verifier')) {
        user.badges.push('Master Verifier');
        this.createNotification(userId, 'New Badge Unlocked!', 'Congratulations! You unlocked the "Master Verifier" badge.', undefined);
      }
      if (user.points >= 800 && !badgesSet.has('Community Pillar')) {
        user.badges.push('Community Pillar');
        this.createNotification(userId, 'New Badge Unlocked!', 'Congratulations! You unlocked the "Community Pillar" badge.', undefined);
      }
      if (user.points >= 1500 && !badgesSet.has('City Guardian')) {
        user.badges.push('City Guardian');
        this.createNotification(userId, 'New Badge Unlocked!', 'Congratulations! You unlocked the ultimate "City Guardian" badge!', undefined);
      }
      
      this.save();
    }
  }

  // Issue CRUD and query parsing
  createIssue(issue: Omit<Issue, 'id' | 'createdAt' | 'updatedAt' | 'riskScore'>) {
    const id = 'issue-' + Math.random().toString(36).substr(2, 9);
    
    // Priority calculation: Base severity score (Low: 10, Medium: 30, High: 60, Critical: 90)
    let baseScore = 20;
    if (issue.severity === 'Low') baseScore = 15;
    else if (issue.severity === 'Medium') baseScore = 40;
    else if (issue.severity === 'High') baseScore = 70;
    else if (issue.severity === 'Critical') baseScore = 95;

    // Nearby critical indicators randomly simulated or based on keywords (School, Hospital, Traffic, Recurrence)
    let multiplier = 1.0;
    const desc = (issue.description + ' ' + issue.title).toLowerCase();
    if (desc.includes('school') || desc.includes('kindergarten') || desc.includes('children')) multiplier += 0.15;
    if (desc.includes('hospital') || desc.includes('clinic') || desc.includes('medical') || desc.includes('emergency')) multiplier += 0.20;
    if (desc.includes('traffic') || desc.includes('highway') || desc.includes('intersection') || desc.includes('busy')) multiplier += 0.15;
    
    const riskScore = Math.min(100, Math.round(baseScore * multiplier));

    const newIssue: Issue = {
      ...issue,
      id,
      riskScore,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.data.issues.push(newIssue);
    
    // Create first activity log
    this.createActivityLog(id, issue.citizenId, issue.citizenName, 'CREATE', `Issue reported and auto-assigned suggested department.`);
    
    // Reward points for reporting
    this.updateUserPoints(issue.citizenId, 40);

    this.save();
    return newIssue;
  }

  getIssueById(id: string) {
    return this.data.issues.find(i => i.id === id);
  }

  updateIssue(id: string, updates: Partial<Issue>, actorUserId?: string, actorUserName?: string) {
    const index = this.data.issues.findIndex(i => i.id === id);
    if (index === -1) return null;

    const original = this.data.issues[index];
    const updated = {
      ...original,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    // Recalculate priority/risk if severity changes
    if (updates.severity && updates.severity !== original.severity) {
      let baseScore = 20;
      if (updated.severity === 'Low') baseScore = 15;
      else if (updated.severity === 'Medium') baseScore = 40;
      else if (updated.severity === 'High') baseScore = 70;
      else if (updated.severity === 'Critical') baseScore = 95;
      
      const desc = (updated.description + ' ' + updated.title).toLowerCase();
      let m = 1.0;
      if (desc.includes('school') || desc.includes('children')) m += 0.15;
      if (desc.includes('hospital') || desc.includes('emergency')) m += 0.20;
      if (desc.includes('traffic') || desc.includes('highway')) m += 0.15;
      updated.riskScore = Math.min(100, Math.round(baseScore * m));
    }

    this.data.issues[index] = updated;

    // Log status or assigned department transitions
    if (updates.status && updates.status !== original.status && actorUserId && actorUserName) {
      this.createActivityLog(id, actorUserId, actorUserName, 'STATUS_CHANGE', `Status updated from ${original.status} to ${updates.status}.`);
      
      // Notify reporting citizen
      this.createNotification(
        original.citizenId, 
        `Issue Status: ${updates.status}`, 
        `Your reported issue "${original.title}" is now "${updates.status}".`,
        id
      );

      // Bonus points for citizen if status becomes resolved
      if (updates.status === 'Resolved') {
        this.updateUserPoints(original.citizenId, 100); // 100 bonus points!
      }
    }

    if (updates.assignedDepartmentId && updates.assignedDepartmentId !== original.assignedDepartmentId && actorUserId && actorUserName) {
      const deptName = this.data.departments.find(d => d.id === updates.assignedDepartmentId)?.name || 'Unknown Department';
      this.createActivityLog(id, actorUserId, actorUserName, 'ASSIGN', `Assigned issue to ${deptName}.`);
    }

    this.save();
    return updated;
  }

  // Comments
  addComment(issueId: string, userId: string, userName: string, content: string, imageUrl?: string) {
    const user = this.getUserById(userId);
    const userRole = user ? user.role : 'citizen';
    const isOfficial = userRole === 'authority' || userRole === 'admin';

    const newComment: Comment = {
      id: 'comment-' + Math.random().toString(36).substr(2, 9),
      issueId,
      userId,
      userName,
      userRole,
      content,
      imageUrl,
      isOfficial,
      createdAt: new Date().toISOString()
    };

    this.data.comments.push(newComment);

    // Notify issue owner of new comments (except if it's themselves)
    const issue = this.getIssueById(issueId);
    if (issue && issue.citizenId !== userId) {
      this.createNotification(
        issue.citizenId,
        'New Comment on Issue',
        `${userName} left a comment on your report: "${content.substring(0, 40)}${content.length > 40 ? '...' : ''}"`,
        issueId
      );
    }

    // Award points to commentators
    this.updateUserPoints(userId, 10);

    this.save();
    return newComment;
  }

  // Verification & Trust Score Engine
  verifyIssue(issueId: string, userId: string, userName: string, isVerify: boolean, evidenceUrl?: string) {
    // Remove existing verification by this user for this issue if exists
    this.data.verifications = this.data.verifications.filter(v => !(v.issueId === issueId && v.userId === userId));

    const newVerification: Verification = {
      id: 'ver-' + Math.random().toString(36).substr(2, 9),
      issueId,
      userId,
      userName,
      isVerify,
      evidenceUrl,
      createdAt: new Date().toISOString()
    };

    this.data.verifications.push(newVerification);

    // Dynamic community status update: if verification exceeds specific thresholds
    const issue = this.getIssueById(issueId);
    if (issue) {
      const allVers = this.data.verifications.filter(v => v.issueId === issueId);
      const yesVotes = allVers.filter(v => v.isVerify).length;
      const noVotes = allVers.filter(v => !v.isVerify).length;
      
      // Auto upgrade status to 'Verified' if Open and yesVotes >= 3
      if (issue.status === 'Open' && yesVotes >= 2) {
        issue.status = 'Verified';
        issue.updatedAt = new Date().toISOString();
        this.createActivityLog(issueId, 'system', 'AI Engine', 'STATUS_CHANGE', 'Issue auto-upgraded to Verified status due to community consensus.');
        this.createNotification(issue.citizenId, 'Issue Verified!', `Your report "${issue.title}" has been verified by the community.`, issueId);
      }

      // Also adjust priority dynamically based on community confirmation
      const supportRatio = yesVotes / (yesVotes + noVotes || 1);
      const bonusPriority = Math.round(yesVotes * 5); // Add score for confirmations
      const originalRisk = issue.riskScore;
      issue.riskScore = Math.min(100, originalRisk + bonusPriority);
    }

    // Citizen rewards for verification actions
    this.updateUserPoints(userId, 20);

    this.save();
    return newVerification;
  }

  // Votes
  voteIssue(issueId: string, userId: string, voteType: 'up' | 'down') {
    // Remove existing vote for this user/issue
    this.data.votes = this.data.votes.filter(v => !(v.issueId === issueId && v.userId === userId));

    const newVote: Vote = {
      id: 'vote-' + Math.random().toString(36).substr(2, 9),
      issueId,
      userId,
      voteType,
      createdAt: new Date().toISOString()
    };

    this.data.votes.push(newVote);
    this.save();
    return newVote;
  }

  // Notifications
  createNotification(userId: string, title: string, message: string, issueId?: string) {
    const newNotification: Notification = {
      id: 'not-' + Math.random().toString(36).substr(2, 9),
      userId,
      title,
      message,
      read: false,
      issueId,
      createdAt: new Date().toISOString()
    };
    this.data.notifications.unshift(newNotification); // Prepend to show newest first
    this.save();
    return newNotification;
  }

  markNotificationsAsRead(userId: string) {
    this.data.notifications.forEach(n => {
      if (n.userId === userId) n.read = true;
    });
    this.save();
    return true;
  }

  // Activity Logs
  createActivityLog(issueId: string, userId: string, userName: string, action: string, details: string) {
    const newLog: ActivityLog = {
      id: 'log-' + Math.random().toString(36).substr(2, 9),
      issueId,
      userId,
      userName,
      action,
      details,
      createdAt: new Date().toISOString()
    };
    this.data.activityLogs.push(newLog);
    this.save();
    return newLog;
  }
}

export const db = new RelationalDatabase();
