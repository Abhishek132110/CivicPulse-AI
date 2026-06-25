import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { db, Issue, Comment, Verification, Vote, Prediction, Notification } from "./src/server/db.ts";
import { analyzeAndCategorizeIssue, runPredictiveAnalytics, CIVIC_CATEGORIES } from "./src/server/ai.ts";

const app = express();
const PORT = 3000;

// Increase JSON limit for image uploads
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// List of connected SSE clients for real-time broadcasts
let sseClients: any[] = [];

// Helper to broadcast real-time events to all listeners
function broadcastSSE(event: string, data: any) {
  sseClients.forEach((client) => {
    client.write(`event: ${event}\n`);
    client.write(`data: ${JSON.stringify(data)}\n\n`);
  });
}

// REST API Endpoints

// 1. Authentication Endpoints
app.post("/api/auth/login", (req, res) => {
  const { email, name } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  // Auto register or login user
  let user = db.getUserByEmail(email);
  if (!user) {
    // If it's a gov email, auto-assign authority role, otherwise citizen
    let role: 'citizen' | 'authority' | 'admin' = 'citizen';
    if (email.endsWith('.gov')) {
      role = email.startsWith('admin') ? 'admin' : 'authority';
    }
    user = db.createUser(email, name || email.split('@')[0], role);
  }

  res.json({ success: true, user });
});

app.get("/api/auth/me", (req, res) => {
  const email = req.headers.authorization?.replace("Bearer ", "") || "";
  const user = db.getUserByEmail(email);
  if (!user) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  res.json({ user });
});

// 2. Issue Endpoints
app.get("/api/issues", (req, res) => {
  const { category, status, severity, departmentId, citizenId, search, sortBy, order } = req.query;
  let issues = [...db.getIssues()];

  // Filter
  if (category) {
    issues = issues.filter(i => i.category === category);
  }
  if (status) {
    issues = issues.filter(i => i.status === status);
  }
  if (severity) {
    issues = issues.filter(i => i.severity === severity);
  }
  if (departmentId) {
    issues = issues.filter(i => i.assignedDepartmentId === departmentId || i.suggestedDepartmentId === departmentId);
  }
  if (citizenId) {
    issues = issues.filter(i => i.citizenId === citizenId);
  }
  if (search) {
    const q = (search as string).toLowerCase();
    issues = issues.filter(i => i.title.toLowerCase().includes(q) || i.description.toLowerCase().includes(q) || i.address.toLowerCase().includes(q));
  }

  // Join counts (upvotes & verifications)
  const votes = db.getVotes();
  const verifications = db.getVerifications();

  const joinedIssues = issues.map(issue => {
    const issueVotes = votes.filter(v => v.issueId === issue.id);
    const upvotes = issueVotes.filter(v => v.voteType === 'up').length;
    const downvotes = issueVotes.filter(v => v.voteType === 'down').length;

    const issueVers = verifications.filter(v => v.issueId === issue.id);
    const verifiedCount = issueVers.filter(v => v.isVerify).length;
    const rejectedCount = issueVers.filter(v => !v.isVerify).length;

    // Trust/Confidence Score
    const totalVers = verifiedCount + rejectedCount;
    const communityTrust = totalVers > 0 ? Math.round((verifiedCount / totalVers) * 100) : 100;

    return {
      ...issue,
      upvotes,
      downvotes,
      verifiedCount,
      rejectedCount,
      communityTrust
    };
  });

  // Sorting
  const sortField = (sortBy as string) || 'createdAt';
  const sortOrder = (order as string) || 'desc';

  joinedIssues.sort((a: any, b: any) => {
    let valA = a[sortField];
    let valB = b[sortField];

    if (sortField === 'votes') {
      valA = a.upvotes - a.downvotes;
      valB = b.upvotes - b.downvotes;
    }

    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  res.json({ issues: joinedIssues });
});

app.get("/api/issues/categories", (req, res) => {
  res.json({ categories: CIVIC_CATEGORIES });
});

app.get("/api/issues/departments", (req, res) => {
  res.json({ departments: db.getDepartments() });
});

app.get("/api/issues/:id", (req, res) => {
  const { id } = req.params;
  const issue = db.getIssueById(id);
  if (!issue) {
    return res.status(404).json({ error: "Issue not found" });
  }

  // Join detailed relations
  const comments = db.getComments().filter(c => c.issueId === id);
  const verifications = db.getVerifications().filter(v => v.issueId === id);
  const votes = db.getVotes().filter(v => v.issueId === id);
  const activityLogs = db.getActivityLogs().filter(l => l.issueId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const upvotes = votes.filter(v => v.voteType === 'up').length;
  const downvotes = votes.filter(v => v.voteType === 'down').length;
  const verifiedCount = verifications.filter(v => v.isVerify).length;
  const rejectedCount = verifications.filter(v => !v.isVerify).length;

  res.json({
    issue: {
      ...issue,
      upvotes,
      downvotes,
      verifiedCount,
      rejectedCount,
      comments,
      verifications,
      votes,
      activityLogs
    }
  });
});

app.post("/api/issues", async (req, res) => {
  const { title, description, latitude, longitude, address, imageBase64, videoBase64, email } = req.body;
  if (!title || !description || !latitude || !longitude || !email) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const user = db.getUserByEmail(email);
  if (!user) {
    return res.status(401).json({ error: "Unauthorized user session" });
  }

  try {
    // 1. Run Server-Side Gemini AI classification & estimated metrics
    const aiResult = await analyzeAndCategorizeIssue(title, description, imageBase64);

    // 2. Create issue with database manager
    const newIssue = db.createIssue({
      title,
      description,
      category: aiResult.category,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      address: address || "San Francisco, CA",
      imageUrl: imageBase64,
      videoUrl: videoBase64,
      status: "Open",
      severity: aiResult.severity,
      priority: aiResult.priority,
      confidenceScore: aiResult.confidenceScore,
      suggestedDepartmentId: aiResult.suggestedDepartmentId,
      citizenId: user.id,
      citizenName: user.name
    });

    // Write the AI's technical explanations into the initial log detail
    db.createActivityLog(newIssue.id, 'system', 'AI Engine', 'ANALYZE', aiResult.analysisExplanation);

    // Broadcast SSE live marker update
    broadcastSSE("issue_created", { issue: newIssue, explanation: aiResult.analysisExplanation });

    res.json({ success: true, issue: newIssue, aiAnalysis: aiResult });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to submit and analyze issue" });
  }
});

app.patch("/api/issues/:id/status", (req, res) => {
  const { id } = req.params;
  const { status, assignedDepartmentId, email } = req.body;
  
  if (!email) {
    return res.status(400).json({ error: "User verification email is required" });
  }

  const user = db.getUserByEmail(email);
  if (!user || (user.role !== 'authority' && user.role !== 'admin')) {
    return res.status(403).json({ error: "Only Authorities or Administrators can update issue status/assignments" });
  }

  const updatedIssue = db.updateIssue(id, { status, assignedDepartmentId }, user.id, user.name);
  if (!updatedIssue) {
    return res.status(404).json({ error: "Issue not found" });
  }

  broadcastSSE("issue_updated", { issue: updatedIssue });
  res.json({ success: true, issue: updatedIssue });
});

app.post("/api/issues/:id/comments", (req, res) => {
  const { id } = req.params;
  const { content, email, imageUrl } = req.body;

  if (!content || !email) {
    return res.status(400).json({ error: "Comment content and email are required" });
  }

  const user = db.getUserByEmail(email);
  if (!user) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const newComment = db.addComment(id, user.id, user.name, content, imageUrl);
  broadcastSSE("comment_added", { issueId: id, comment: newComment });

  res.json({ success: true, comment: newComment });
});

app.post("/api/issues/:id/verify", (req, res) => {
  const { id } = req.params;
  const { isVerify, email, evidenceUrl } = req.body;

  if (isVerify === undefined || !email) {
    return res.status(400).json({ error: "Verification status and email are required" });
  }

  const user = db.getUserByEmail(email);
  if (!user) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const newVerification = db.verifyIssue(id, user.id, user.name, isVerify, evidenceUrl);
  broadcastSSE("verification_added", { issueId: id, verification: newVerification });

  res.json({ success: true, verification: newVerification });
});

app.post("/api/issues/:id/vote", (req, res) => {
  const { id } = req.params;
  const { voteType, email } = req.body;

  if (!voteType || !email) {
    return res.status(400).json({ error: "Vote type (up/down) and email are required" });
  }

  const user = db.getUserByEmail(email);
  if (!user) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const newVote = db.voteIssue(id, user.id, voteType);
  broadcastSSE("vote_added", { issueId: id, vote: newVote });

  res.json({ success: true, vote: newVote });
});

// 3. Analytics Dashboard Endpoint
app.get("/api/analytics", (req, res) => {
  const issues = db.getIssues();
  const total = issues.length;
  const resolved = issues.filter(i => i.status === 'Resolved').length;
  const inProgress = issues.filter(i => i.status === 'In Progress').length;
  const pending = issues.filter(i => i.status === 'Open' || i.status === 'Verified' || i.status === 'Assigned').length;

  // Average Resolution Time Calculation (simulation combined with real dates if resolved)
  const resolvedIssues = issues.filter(i => i.status === 'Resolved');
  let totalHours = 0;
  resolvedIssues.forEach(i => {
    const start = new Date(i.createdAt).getTime();
    const end = new Date(i.updatedAt).getTime();
    totalHours += Math.max(2, (end - start) / (1000 * 60 * 60)); // Min 2 hours
  });
  const avgResolutionHours = resolvedIssues.length > 0 ? parseFloat((totalHours / resolvedIssues.length).toFixed(1)) : 14.5;

  // Severity Distribution
  const severityDist = {
    Low: issues.filter(i => i.severity === 'Low').length,
    Medium: issues.filter(i => i.severity === 'Medium').length,
    High: issues.filter(i => i.severity === 'High').length,
    Critical: issues.filter(i => i.severity === 'Critical').length,
  };

  // Category Distribution
  const categoryDist: Record<string, number> = {};
  issues.forEach(i => {
    categoryDist[i.category] = (categoryDist[i.category] || 0) + 1;
  });

  // Department Load and Resolution rate
  const departments = db.getDepartments();
  const deptPerformance = departments.map(dept => {
    const deptIssues = issues.filter(i => i.assignedDepartmentId === dept.id || i.suggestedDepartmentId === dept.id);
    const deptResolved = deptIssues.filter(i => i.status === 'Resolved').length;
    const load = deptIssues.length;
    const efficiency = load > 0 ? Math.round((deptResolved / load) * 100) : 100;
    
    return {
      id: dept.id,
      name: dept.name,
      load,
      resolved: deptResolved,
      efficiency,
      color: dept.color
    };
  });

  res.json({
    total,
    resolved,
    inProgress,
    pending,
    avgResolutionHours,
    severityDistribution: severityDist,
    categoryDistribution: Object.entries(categoryDist).map(([name, count]) => ({ name, count })),
    departmentPerformance: deptPerformance
  });
});

// 4. Predictive Hotspots
app.get("/api/predictions", (req, res) => {
  res.json({ predictions: db.getPredictions() });
});

app.post("/api/predictions/run", async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email required" });
  }

  const user = db.getUserByEmail(email);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: "Only administrators can run predictive AI sweeps" });
  }

  try {
    const rawPredictions = await runPredictiveAnalytics(db.getIssues());
    
    // Clear and reload new predictions
    const predictionsList = db.getPredictions();
    predictionsList.length = 0; // empty array in memory

    rawPredictions.forEach((p, index) => {
      predictionsList.push({
        id: `pred-new-${index}-${Math.random().toString(36).substr(2, 5)}`,
        ...p,
        createdAt: new Date().toISOString()
      });
    });

    db.createActivityLog('system', user.id, user.name, 'PREDICTIVE_SWEEP', 'Admin triggered custom Gemini predictive hotspot analysis sweep.');
    broadcastSSE("predictions_updated", { predictions: predictionsList });

    res.json({ success: true, predictions: predictionsList });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to complete predictive sweep" });
  }
});

// 5. Gamification / Leaderboard
app.get("/api/gamification/leaderboard", (req, res) => {
  const sortedUsers = [...db.getUsers()].sort((a, b) => b.points - a.points);
  res.json({ leaderboard: sortedUsers });
});

// 6. Notifications
app.get("/api/notifications", (req, res) => {
  const email = req.headers.authorization?.replace("Bearer ", "") || "";
  const user = db.getUserByEmail(email);
  if (!user) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const notifications = db.getNotifications().filter(n => n.userId === user.id);
  res.json({ notifications });
});

app.post("/api/notifications/read", (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  const user = db.getUserByEmail(email);
  if (!user) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  db.markNotificationsAsRead(user.id);
  res.json({ success: true });
});

// 7. SSE Active Connection Stream for real-time reactive updates
app.get("/api/realtime/stream", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  sseClients.push(res);

  // Send first connection confirmation heartbeat
  res.write(`event: connected\n`);
  res.write(`data: ${JSON.stringify({ message: "CivicPulse AI real-time event stream active." })}\n\n`);

  req.on("close", () => {
    sseClients = sseClients.filter(client => client !== res);
  });
});

// Serve static assets and Vite SPA fallbacks
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[CivicPulse AI] Full-Stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
