export interface User {
  id: string;
  email: string;
  name: string;
  role: 'citizen' | 'authority' | 'admin';
  points: number;
  badges: string[];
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
  imageUrl?: string;
  videoUrl?: string;
  status: 'Open' | 'Verified' | 'Assigned' | 'In Progress' | 'Resolved' | 'Rejected';
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  priority: 'Low' | 'Medium' | 'High' | 'Immediate';
  confidenceScore: number;
  suggestedDepartmentId: string;
  assignedDepartmentId?: string;
  citizenId: string;
  citizenName: string;
  createdAt: string;
  updatedAt: string;
  riskScore: number;
  
  // Joined stats
  upvotes: number;
  downvotes: number;
  verifiedCount: number;
  rejectedCount: number;
  communityTrust: number;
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
  isVerify: boolean;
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
  riskScore: number;
  density: number;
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

export interface AnalyticsData {
  total: number;
  resolved: number;
  inProgress: number;
  pending: number;
  avgResolutionHours: number;
  severityDistribution: {
    Low: number;
    Medium: number;
    High: number;
    Critical: number;
  };
  categoryDistribution: { name: string; count: number }[];
  departmentPerformance: {
    id: string;
    name: string;
    load: number;
    resolved: number;
    efficiency: number;
    color: string;
  }[];
}
