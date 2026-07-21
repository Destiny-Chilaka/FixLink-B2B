import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Database File Path
const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "db.json");

// Helper to Load & Save DB
function readDatabase() {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      return {
        users: [],
        requests: [],
        quotes: [],
        contracts: [],
        chatMessages: [],
        reviews: []
      };
    }
    const content = fs.readFileSync(DB_FILE, "utf8");
    return JSON.parse(content);
  } catch (err) {
    console.error("Error reading DB file, returning empty state", err);
    return {
      users: [],
      requests: [],
      quotes: [],
      contracts: [],
      chatMessages: [],
      reviews: []
    };
  }
}

function writeDatabase(data: any) {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error("Error writing DB file", err);
  }
}

// Ensure database file initialized at startup
readDatabase();

// Standard service categories lookup
const CATEGORIES = [
  "Cleaning",
  "HVAC",
  "Electrical",
  "Plumbing",
  "Generator Maintenance",
  "Security",
  "Landscaping",
  "Pest Control"
];

// ----------------- API ENDPOINTS -----------------

// Categories lookup
app.get("/api/categories", (req, res) => {
  res.json(CATEGORIES);
});

// Full database access (for debugging or dashboard state hydration)
app.get("/api/db", (req, res) => {
  const db = readDatabase();
  res.json(db);
});

// --- AUTHENTICATION ---
app.post("/api/auth/signup", (req, res) => {
  const {
    email,
    password,
    role,
    companyName,
    industry,
    city,
    state,
    lga,
    cacNumber,
    cacDocumentName,
    yearsInBusiness,
    serviceCategories,
    coverageCities,
    coverageStates,
    coverageLgas,
    description
  } = req.body;

  if (!email || !password || !role || !companyName) {
    return res.status(400).json({ error: "Missing required registration parameters." });
  }

  const db = readDatabase();
  const existingUser = db.users.find((u: any) => u.email.toLowerCase() === email.toLowerCase());
  if (existingUser) {
    return res.status(400).json({ error: "Email is already registered on FixLink." });
  }

  const userId = `u-${Date.now()}`;
  const newUser: any = {
    id: userId,
    email: email.toLowerCase(),
    password, // Plain-text for preview purposes
    role,
    companyName
  };

  if (role === "company") {
    newUser.industry = industry || "Other";
    newUser.city = city || "Lagos";
    newUser.state = state || "Lagos";
    newUser.lga = lga || "Ikeja";
  } else if (role === "provider") {
    newUser.cacNumber = cacNumber || "";
    newUser.cacDocumentName = cacDocumentName || "cac_certificate_upload.pdf";
    newUser.yearsInBusiness = Number(yearsInBusiness) || 1;
    newUser.serviceCategories = serviceCategories || [];
    newUser.coverageCities = coverageCities || [];
    newUser.coverageStates = coverageStates || [];
    newUser.coverageLgas = coverageLgas || [];
    newUser.verified = false; // Admin must approve CAC number
    newUser.description = description || "";
    newUser.portfolio = [];
    newUser.rating = 0;
    newUser.reviewCount = 0;
  }

  db.users.push(newUser);
  writeDatabase(db);

  // Return user without password
  const { password: _, ...userWithoutPassword } = newUser;
  res.status(201).json({ user: userWithoutPassword, token: userId });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const db = readDatabase();
  const user = db.users.find(
    (u: any) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
  );

  if (!user) {
    return res.status(401).json({ error: "Invalid credentials. Please verify your email and password." });
  }

  const { password: _, ...userWithoutPassword } = user;
  res.json({ user: userWithoutPassword, token: user.id });
});

app.get("/api/auth/me", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    return res.status(401).json({ error: "Unauthorized access token." });
  }

  const db = readDatabase();
  const user = db.users.find((u: any) => u.id === token);
  if (!user) {
    return res.status(401).json({ error: "Session expired or invalid token." });
  }

  const { password: _, ...userWithoutPassword } = user;
  res.json({ user: userWithoutPassword });
});

// --- REQUESTS ---
app.post("/api/requests", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  const db = readDatabase();
  const user = db.users.find((u: any) => u.id === token);
  if (!user || user.role !== "company") {
    return res.status(403).json({ error: "Only companies can post maintenance requests." });
  }

  const {
    title,
    description,
    serviceCategory,
    propertyType,
    propertySize,
    frequency,
    budgetRange,
    city,
    state,
    lga,
    preferredStartDate,
    quoteDeadline
  } = req.body;

  if (!title || !description || !serviceCategory || !budgetRange || !city || !state || !lga) {
    return res.status(400).json({ error: "Please populate all required request details, including city, state, and LGA/district." });
  }

  const newRequest = {
    id: `r-${Date.now()}`,
    companyId: user.id,
    companyName: user.companyName,
    title,
    description,
    serviceCategory,
    propertyType: propertyType || "office",
    propertySize: Number(propertySize) || 0,
    frequency: frequency || "one-off",
    budgetRange,
    city,
    state,
    lga,
    preferredStartDate: preferredStartDate || new Date().toISOString().split("T")[0],
    quoteDeadline: quoteDeadline || new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0],
    status: "open" // open, quoting, awarded, completed
  };

  db.requests.push(newRequest);
  writeDatabase(db);

  res.status(201).json(newRequest);
});

// Fetch all requests
app.get("/api/requests", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  const db = readDatabase();

  const user = token ? db.users.find((u: any) => u.id === token) : null;

  if (!user) {
    // If not authenticated, return all open requests for landing/browsing
    return res.json(db.requests.filter((r: any) => r.status === "open" || r.status === "quoting"));
  }

  if (user.role === "company") {
    // Filter to requests posted by this company
    const companyRequests = db.requests.filter((r: any) => r.companyId === user.id);
    res.json(companyRequests);
  } else if (user.role === "provider") {
    // Return open/quoting requests that providers can bid on,
    // plus any requests where this provider has already quoted or won!
    const providerQuotes = db.quotes.filter((q: any) => q.providerId === user.id);
    const quotedRequestIds = providerQuotes.map((q: any) => q.requestId);

    const matchRequests = db.requests.filter((r: any) => {
      // Show open/quoting requests
      const isOpen = r.status === "open" || r.status === "quoting";
      // Or show if they have quoted on it, or won it
      const hasQuotedOrWon = quotedRequestIds.includes(r.id);
      return isOpen || hasQuotedOrWon;
    });

    res.json(matchRequests);
  } else if (user.role === "admin") {
    // Admin gets all requests
    res.json(db.requests);
  }
});

// Get request detail, including quotes (with permissions)
app.get("/api/requests/:id", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  const { id } = req.params;

  const db = readDatabase();
  const request = db.requests.find((r: any) => r.id === id);
  if (!request) {
    return res.status(404).json({ error: "Maintenance request not found." });
  }

  const user = token ? db.users.find((u: any) => u.id === token) : null;

  let requestQuotes = [];
  if (user) {
    if (user.role === "company" && request.companyId === user.id) {
      // Company can see all quotes for their request
      requestQuotes = db.quotes.filter((q: any) => q.requestId === id);
    } else if (user.role === "provider") {
      // Provider can only see their own quote for this request
      requestQuotes = db.quotes.filter((q: any) => q.requestId === id && q.providerId === user.id);
    } else if (user.role === "admin") {
      // Admin sees all quotes
      requestQuotes = db.quotes.filter((q: any) => q.requestId === id);
    }
  }

  res.json({ request, quotes: requestQuotes });
});

// --- QUOTES ---
app.post("/api/quotes", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  const db = readDatabase();
  const user = db.users.find((u: any) => u.id === token);
  if (!user || user.role !== "provider") {
    return res.status(403).json({ error: "Only verified providers can submit maintenance quotes." });
  }

  // Enforce CAC verification before quoting (warning, let them quote but warn or enforce depending on requirement)
  // Let's allow but flag, or require. Let's enforce verification as requested: "unverified providers can't quote" or "prominent trust signals"
  // Let's enforce it to be realistic, or give a friendly bypass if they aren't verified yet but show a verification pending message.
  // We'll allow all providers to quote but show verification warning badge. Let's require verification to be strict and realistic.
  if (!user.verified) {
    return res.status(403).json({ error: "Your CAC business verification is currently pending admin approval. You cannot submit quotes yet." });
  }

  const { requestId, price, priceType, message, proposedStartDate, requiresInspection } = req.body;

  if (!requestId || !price || !priceType || !message) {
    return res.status(400).json({ error: "Missing required quote configuration parameters." });
  }

  // Ensure request is still open/quoting
  const request = db.requests.find((r: any) => r.id === requestId);
  if (!request) {
    return res.status(404).json({ error: "Maintenance request not found." });
  }
  if (request.status !== "open" && request.status !== "quoting") {
    return res.status(400).json({ error: "This request is no longer accepting new quotes." });
  }

  // Enforce one quote per provider per request (uniqueness)
  const existingQuote = db.quotes.find(
    (q: any) => q.requestId === requestId && q.providerId === user.id
  );
  if (existingQuote) {
    return res.status(400).json({ error: "You have already submitted a quote for this maintenance request." });
  }

  // Calculate provider's average rating
  const providerReviews = db.reviews.filter((rev: any) => rev.providerId === user.id);
  const avgRating = providerReviews.length > 0
    ? Number((providerReviews.reduce((sum: number, r: any) => sum + r.rating, 0) / providerReviews.length).toFixed(1))
    : 0;

  const newQuote = {
    id: `q-${Date.now()}`,
    requestId,
    providerId: user.id,
    providerName: user.companyName,
    providerRating: avgRating,
    providerReviewCount: providerReviews.length,
    price: Number(price),
    priceType, // fixed, monthly, per-visit
    message,
    proposedStartDate: proposedStartDate || new Date().toISOString().split("T")[0],
    status: "pending", // pending, accepted, rejected
    requiresInspection: !!requiresInspection
  };

  db.quotes.push(newQuote);

  // Update request status to "quoting" if it was "open"
  if (request.status === "open") {
    request.status = "quoting";
  }

  writeDatabase(db);
  res.status(201).json(newQuote);
});

// Accept a quote
app.post("/api/quotes/:id/accept", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  const db = readDatabase();
  const user = db.users.find((u: any) => u.id === token);
  if (!user || user.role !== "company") {
    return res.status(403).json({ error: "Only the company who posted can accept quotes." });
  }

  const { id } = req.params;
  const quote = db.quotes.find((q: any) => q.id === id);
  if (!quote) {
    return res.status(404).json({ error: "Quote not found." });
  }

  const request = db.requests.find((r: any) => r.id === quote.requestId);
  if (!request) {
    return res.status(404).json({ error: "Associated maintenance request not found." });
  }

  if (request.companyId !== user.id) {
    return res.status(403).json({ error: "Unauthorized access to this quote's request." });
  }

  if (request.status === "awarded" || request.status === "completed") {
    return res.status(400).json({ error: "This request has already been awarded or completed." });
  }

  // Accept this quote, auto-reject other quotes for this request
  quote.status = "accepted";
  db.quotes.forEach((q: any) => {
    if (q.requestId === quote.requestId && q.id !== quote.id) {
      q.status = "rejected";
    }
  });

  // Update Request status to awarded
  request.status = "awarded";

  // Create contract record
  const newContract = {
    id: `c-${Date.now()}`,
    requestId: request.id,
    quoteId: quote.id,
    companyId: user.id,
    companyName: user.companyName,
    providerId: quote.providerId,
    providerName: quote.providerName,
    price: quote.price,
    priceType: quote.priceType,
    status: "active", // active, completed
    createdAt: new Date().toISOString()
  };

  db.contracts.push(newContract);

  // Send an automated chat system message to seed the thread
  const systemMsg = {
    id: `m-sys-${Date.now()}`,
    requestId: request.id,
    senderId: "system",
    senderName: "FixLink Automation",
    text: `Contract awarded to ${quote.providerName}! Price: ₦${quote.price.toLocaleString()} (${quote.priceType}). You can now coordinate service delivery and offline payments here.`,
    timestamp: new Date().toISOString()
  };
  db.chatMessages.push(systemMsg);

  writeDatabase(db);
  res.json({ quote, request, contract: newContract });
});

// --- CONTRACTS & COMPLETION / REVIEWS ---
app.get("/api/contracts", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  const db = readDatabase();
  const user = db.users.find((u: any) => u.id === token);
  if (!user) return res.status(401).json({ error: "Session invalid." });

  if (user.role === "company") {
    res.json(db.contracts.filter((c: any) => c.companyId === user.id));
  } else if (user.role === "provider") {
    res.json(db.contracts.filter((c: any) => c.providerId === user.id));
  } else if (user.role === "admin") {
    res.json(db.contracts);
  }
});

// Complete contract and write a review
app.post("/api/contracts/:id/complete", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  const db = readDatabase();
  const user = db.users.find((u: any) => u.id === token);
  if (!user || user.role !== "company") {
    return res.status(403).json({ error: "Only companies can mark contracts as completed." });
  }

  const { id } = req.params;
  const { rating, comment } = req.body;

  if (!rating) {
    return res.status(400).json({ error: "Please select a star rating (1-5) to complete." });
  }

  const contract = db.contracts.find((c: any) => c.id === id);
  if (!contract) {
    return res.status(404).json({ error: "Contract not found." });
  }

  if (contract.companyId !== user.id) {
    return res.status(403).json({ error: "Unauthorized access to this contract." });
  }

  // Update contract status
  contract.status = "completed";

  // Update associated request status
  const request = db.requests.find((r: any) => r.id === contract.requestId);
  if (request) {
    request.status = "completed";
  }

  // Create a provider review
  const newReview = {
    id: `rev-${Date.now()}`,
    providerId: contract.providerId,
    companyId: user.id,
    companyName: user.companyName,
    rating: Number(rating),
    comment: comment || "",
    createdAt: new Date().toISOString()
  };

  db.reviews.push(newReview);

  // Recalculate and cache provider statistics
  const provider = db.users.find((u: any) => u.id === contract.providerId);
  if (provider) {
    const providerReviews = db.reviews.filter((rev: any) => rev.providerId === provider.id);
    const totalRating = providerReviews.reduce((sum: number, r: any) => sum + r.rating, 0);
    provider.rating = Number((totalRating / providerReviews.length).toFixed(1));
    provider.reviewCount = providerReviews.length;
  }

  writeDatabase(db);
  res.json({ contract, review: newReview, request });
});

// --- MESSAGES ---
app.get("/api/messages/:requestId", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  const { requestId } = req.params;
  const db = readDatabase();

  const user = db.users.find((u: any) => u.id === token);
  if (!user) return res.status(401).json({ error: "Session expired." });

  const request = db.requests.find((r: any) => r.id === requestId);
  if (!request) return res.status(404).json({ error: "Request not found." });

  // Safety check: only allow Company or Provider of this request or Admin to see messages
  const associatedQuotes = db.quotes.filter((q: any) => q.requestId === requestId);
  const isQuotedProvider = associatedQuotes.some((q: any) => q.providerId === user.id);

  if (
    user.role !== "admin" &&
    request.companyId !== user.id &&
    !isQuotedProvider
  ) {
    return res.status(403).json({ error: "Unauthorized message access." });
  }

  const thread = db.chatMessages.filter((m: any) => m.requestId === requestId);
  res.json(thread);
});

app.post("/api/messages/:requestId", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  const { requestId } = req.params;
  const { text } = req.body;

  if (!text || !text.trim()) {
    return res.status(400).json({ error: "Message text cannot be blank." });
  }

  const db = readDatabase();
  const user = db.users.find((u: any) => u.id === token);
  if (!user) return res.status(401).json({ error: "Session invalid." });

  const request = db.requests.find((r: any) => r.id === requestId);
  if (!request) return res.status(404).json({ error: "Request not found." });

  const newMessage = {
    id: `m-${Date.now()}`,
    requestId,
    senderId: user.id,
    senderName: user.companyName,
    text,
    timestamp: new Date().toISOString()
  };

  db.chatMessages.push(newMessage);
  writeDatabase(db);

  res.status(201).json(newMessage);
});

// --- PROVIDER DETAILS & PROFILES ---
app.get("/api/providers/:id", (req, res) => {
  const { id } = req.params;
  const db = readDatabase();

  const provider = db.users.find((u: any) => u.id === id && u.role === "provider");
  if (!provider) {
    return res.status(404).json({ error: "Provider not found." });
  }

  const reviews = db.reviews.filter((r: any) => r.providerId === id);
  const { password: _, ...cleanProvider } = provider;

  res.json({ provider: cleanProvider, reviews });
});

// Update provider profile
app.put("/api/providers/:id", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  const { id } = req.params;

  if (token !== id) {
    return res.status(403).json({ error: "Unauthorized to update this profile." });
  }

  const db = readDatabase();
  const provider = db.users.find((u: any) => u.id === id && u.role === "provider");
  if (!provider) {
    return res.status(404).json({ error: "Provider not found." });
  }

  const { description, portfolio, serviceCategories, coverageCities, coverageStates } = req.body;

  if (description !== undefined) provider.description = description;
  if (portfolio !== undefined) provider.portfolio = portfolio;
  if (serviceCategories !== undefined) provider.serviceCategories = serviceCategories;
  if (coverageCities !== undefined) provider.coverageCities = coverageCities;
  if (coverageStates !== undefined) provider.coverageStates = coverageStates;

  writeDatabase(db);
  const { password: _, ...cleanProvider } = provider;
  res.json(cleanProvider);
});

// --- ADMIN VERIFICATION FLOW ---
app.get("/api/admin/providers", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  const db = readDatabase();
  const user = db.users.find((u: any) => u.id === token);
  if (!user || user.role !== "admin") {
    return res.status(403).json({ error: "Access denied. Admin role required." });
  }

  const providers = db.users.filter((u: any) => u.role === "provider");
  const cleanProviders = providers.map(({ password: _, ...rest }: any) => rest);
  res.json(cleanProviders);
});

app.post("/api/admin/providers/:id/verify", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  const db = readDatabase();
  const user = db.users.find((u: any) => u.id === token);
  if (!user || user.role !== "admin") {
    return res.status(403).json({ error: "Access denied. Admin role required." });
  }

  const { id } = req.params;
  const { action } = req.body; // approve, reject

  const provider = db.users.find((u: any) => u.id === id && u.role === "provider");
  if (!provider) {
    return res.status(404).json({ error: "Provider not found." });
  }

  provider.verified = action === "approve";
  writeDatabase(db);

  const { password: _, ...cleanProvider } = provider;
  res.json({ success: true, provider: cleanProvider });
});

// --- WORKSPACE WEB IDE ENDPOINTS ---

// Helper to check if a path is safe (no directory traversal)
function isSafePath(filePath: string): boolean {
  const resolved = path.resolve(process.cwd(), filePath);
  return resolved.startsWith(process.cwd()) &&
         !resolved.includes("node_modules") &&
         !resolved.includes(".git") &&
         !resolved.includes("dist");
}

// Recursively get files
function getFilesRecursively(dir: string, baseDir: string = dir): any[] {
  let results: any[] = [];
  if (!fs.existsSync(dir)) return results;
  const list = fs.readdirSync(dir);
  list.forEach((file) => {
    const fullPath = path.join(dir, file);
    const relPath = path.relative(baseDir, fullPath);
    
    // Ignore heavy or hidden folders
    if (file === "node_modules" || file === "dist" || file === ".git" || file === "data" || file.startsWith(".")) {
      return;
    }
    
    const stat = fs.statSync(fullPath);
    if (stat && stat.isDirectory()) {
      results.push({
        name: file,
        path: relPath,
        type: "directory",
        children: getFilesRecursively(fullPath, baseDir)
      });
    } else {
      results.push({
        name: file,
        path: relPath,
        type: "file",
        size: stat.size
      });
    }
  });
  
  // Sort directories first, then files
  return results.sort((a, b) => {
    if (a.type === b.type) return a.name.localeCompare(b.name);
    return a.type === "directory" ? -1 : 1;
  });
}

// List all files in the workspace
app.get("/api/workspace/files", (req, res) => {
  try {
    const files = getFilesRecursively(process.cwd());
    res.json(files);
  } catch (err: any) {
    res.status(500).json({ error: "Failed to list files: " + err.message });
  }
});

// Read file contents
app.get("/api/workspace/read", (req, res) => {
  const relPath = req.query.path as string;
  if (!relPath) {
    return res.status(400).json({ error: "Path query parameter is required." });
  }
  
  if (!isSafePath(relPath)) {
    return res.status(403).json({ error: "Access denied. Invalid path." });
  }
  
  try {
    const fullPath = path.resolve(process.cwd(), relPath);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: "File not found." });
    }
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      return res.status(400).json({ error: "Path is a directory." });
    }
    const content = fs.readFileSync(fullPath, "utf8");
    res.json({ content, path: relPath });
  } catch (err: any) {
    res.status(500).json({ error: "Failed to read file: " + err.message });
  }
});

// Write file contents
app.post("/api/workspace/write", (req, res) => {
  const { path: relPath, content } = req.body;
  if (!relPath) {
    return res.status(400).json({ error: "Path parameter is required." });
  }
  
  if (!isSafePath(relPath)) {
    return res.status(403).json({ error: "Access denied. Invalid path." });
  }
  
  try {
    const fullPath = path.resolve(process.cwd(), relPath);
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(fullPath, content || "", "utf8");
    res.json({ success: true, path: relPath });
  } catch (err: any) {
    res.status(500).json({ error: "Failed to write file: " + err.message });
  }
});

// Download file directly
app.get("/api/workspace/download", (req, res) => {
  const relPath = req.query.path as string;
  if (!relPath) {
    return res.status(400).send("Path query parameter is required.");
  }
  
  if (!isSafePath(relPath)) {
    return res.status(403).send("Access denied.");
  }
  
  try {
    const fullPath = path.resolve(process.cwd(), relPath);
    if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
      return res.status(404).send("File not found.");
    }
    res.download(fullPath);
  } catch (err: any) {
    res.status(500).send("Failed to download file: " + err.message);
  }
});

// --- VITE DEVELOPMENT MIDDLEWARE OR PRODUCTION SERVING ---
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite dev middleware mounted.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Production static build serving from: " + distPath);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT} in ${process.env.NODE_ENV || "development"} mode.`);
  });
}

startServer();
