import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Building2,
  Shield,
  Wrench,
  CheckCircle,
  Clock,
  FileText,
  Send,
  Star,
  AlertCircle,
  Plus,
  Search,
  Filter,
  MapPin,
  DollarSign,
  Calendar,
  LogOut,
  LogIn,
  ChevronRight,
  User as UserIcon,
  Settings,
  ArrowRight,
  Menu,
  X,
  Users,
  MessageSquare,
  Briefcase,
  Award,
  Check,
  Eye,
  HelpCircle,
  AlertTriangle,
  ExternalLink,
  ThumbsUp,
  UploadCloud,
  FileCheck
} from "lucide-react";
import {
  User,
  MaintenanceRequest,
  Quote,
  Contract,
  ChatMessage,
  Review,
  PropertyType,
  RequestFrequency,
  QuotePriceType
} from "./types";
import WorkspaceIDE from "./components/WorkspaceIDE";

export const NIGERIAN_LOCATIONS: Record<string, string[]> = {
  "Lagos": ["Ikeja", "Lekki Phase 1", "Victoria Island", "Ikoyi", "Surulere", "Apapa", "Yaba", "Alimosho", "Maryland", "Oshodi"],
  "Abuja FCT": ["Garki", "Wuse", "Maitama", "Asokoro", "Gwarinpa"],
  "Rivers": ["Port Harcourt City", "Obio-Akpor", "Eleme"],
  "Oyo": ["Ibadan North", "Ibadan South", "Ibadan Southwest"]
};

export default function App() {
  // Authentication State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [signupRole, setSignupRole] = useState<"company" | "provider">("company");
  const [globalLoading, setGlobalLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"app" | "ide">("app");

  // Form States - Auth
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [industry, setIndustry] = useState("");
  const [city, setCity] = useState("Lagos");
  const [state, setState] = useState("Lagos");
  const [lga, setLga] = useState("Ikeja");
  const [cacNumber, setCacNumber] = useState("");
  const [cacDocumentName, setCacDocumentName] = useState("uploaded_cac_status_certificate.pdf");
  const [isDraggingCac, setIsDraggingCac] = useState(false);
  const [yearsInBusiness, setYearsInBusiness] = useState("3");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedLgas, setSelectedLgas] = useState<string[]>(["Ikeja", "Lekki Phase 1"]);
  const [providerDescription, setProviderDescription] = useState("");
  const [authError, setAuthError] = useState("");

  // Core App Data
  const [requests, setRequests] = useState<MaintenanceRequest[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [allProviders, setAllProviders] = useState<User[]>([]); // For admin/landing
  const [selectedRequest, setSelectedRequest] = useState<MaintenanceRequest | null>(null);
  const [selectedQuotes, setSelectedQuotes] = useState<Quote[]>([]);
  const [activeRequestMessages, setActiveRequestMessages] = useState<ChatMessage[]>([]);

  // Filtering & UI State
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [cityFilter, setCityFilter] = useState("All");
  const [lgaFilter, setLgaFilter] = useState("All");
  const [requestSearchQuery, setRequestSearchQuery] = useState("");
  const [quoteSortBy, setQuoteSortBy] = useState<"price" | "rating">("price");

  // Interaction Modals / Sub-flows
  const [showPostRequestModal, setShowPostRequestModal] = useState(false);
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");

  // Post Request Form State
  const [newRequestTitle, setNewRequestTitle] = useState("");
  const [newRequestDesc, setNewRequestDesc] = useState("");
  const [newRequestCategory, setNewRequestCategory] = useState("");
  const [newRequestPropType, setNewRequestPropType] = useState<PropertyType>("office");
  const [newRequestPropSize, setNewRequestPropSize] = useState("");
  const [newRequestFreq, setNewRequestFreq] = useState<RequestFrequency>("one-off");
  const [newRequestBudget, setNewRequestBudget] = useState("");
  const [newRequestCity, setNewRequestCity] = useState("Lagos");
  const [newRequestState, setNewRequestState] = useState("Lagos");
  const [newRequestLga, setNewRequestLga] = useState("Ikeja");
  const [newRequestStartDate, setNewRequestStartDate] = useState("");
  const [newRequestDeadline, setNewRequestDeadline] = useState("");

  // Submit Quote Form State
  const [quotePrice, setQuotePrice] = useState("");
  const [quotePriceType, setQuotePriceType] = useState<QuotePriceType>("fixed");
  const [quoteMessage, setQuoteMessage] = useState("");
  const [quoteStartDate, setQuoteStartDate] = useState("");
  const [quoteRequiresInspection, setQuoteRequiresInspection] = useState(false);

  // Chat State
  const [newMessageText, setNewMessageText] = useState("");
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Review State
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewingContract, setReviewingContract] = useState<Contract | null>(null);

  // Provider Profile Editor State
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileDesc, setProfileDesc] = useState("");
  const [profileCategories, setProfileCategories] = useState<string[]>([]);
  const [profileCities, setProfileCities] = useState<string[]>([]);
  const [profileStates, setProfileStates] = useState<string[]>([]);
  const [profileLgas, setProfileLgas] = useState<string[]>([]);
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [portfolioCaption, setPortfolioCaption] = useState("");

  // Load Session on Startup
  useEffect(() => {
    async function initSession() {
      const token = localStorage.getItem("fixlink_token");
      try {
        // Fetch Categories
        const catRes = await fetch("/api/categories");
        if (catRes.ok) {
          const catData = await catRes.json();
          setCategories(catData);
          if (catData.length > 0) {
            setNewRequestCategory(catData[0]);
          }
        }

        if (token) {
          const userRes = await fetch("/api/auth/me", {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (userRes.ok) {
            const userData = await userRes.json();
            setCurrentUser(userData.user);
            
            // Seed Profile Editor States
            if (userData.user.role === "provider") {
              setProfileDesc(userData.user.description || "");
              setProfileCategories(userData.user.serviceCategories || []);
              setProfileCities(userData.user.coverageCities || []);
              setProfileStates(userData.user.coverageStates || []);
              setProfileLgas(userData.user.coverageLgas || []);
            }
          } else {
            localStorage.removeItem("fixlink_token");
          }
        }
      } catch (e) {
        console.error("Failed to load initial session", e);
      } finally {
        setGlobalLoading(false);
      }
    }
    initSession();
  }, []);

  // Fetch contextual dashboard data when user changes
  useEffect(() => {
    if (currentUser) {
      fetchDashboardData();
    } else {
      // Fetch public requests for landing view
      fetch("/api/requests")
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => setRequests(data))
        .catch((err) => console.error("Error fetching requests", err));
    }
  }, [currentUser]);

  // Periodic polling for chat thread if a request details pane is open
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (selectedRequest) {
      fetchRequestDetails(selectedRequest.id);
      interval = setInterval(() => {
        fetchChatMessages(selectedRequest.id);
      }, 4000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [selectedRequest]);

  // Scroll to bottom of chat
  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [activeRequestMessages]);

  const fetchDashboardData = async () => {
    const token = localStorage.getItem("fixlink_token");
    if (!token) return;

    try {
      // 1. Fetch Requests
      const reqRes = await fetch("/api/requests", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (reqRes.ok) {
        const reqData = await reqRes.json();
        setRequests(reqData);
      }

      // 2. Fetch Contracts
      const conRes = await fetch("/api/contracts", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (conRes.ok) {
        const conData = await conRes.json();
        setContracts(conData);
      }

      // 3. Fetch Admin Providers list if Admin
      if (currentUser?.role === "admin") {
        const provRes = await fetch("/api/admin/providers", {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (provRes.ok) {
          const provData = await provRes.json();
          setAllProviders(provData);
        }
      }
    } catch (err) {
      console.error("Error refreshing dashboard data", err);
    }
  };

  const fetchRequestDetails = async (requestId: string) => {
    const token = localStorage.getItem("fixlink_token");
    if (!token) return;

    try {
      const res = await fetch(`/api/requests/${requestId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSelectedQuotes(data.quotes || []);
      }
      fetchChatMessages(requestId);
    } catch (e) {
      console.error("Error fetching request details", e);
    }
  };

  const fetchChatMessages = async (requestId: string) => {
    const token = localStorage.getItem("fixlink_token");
    if (!token) return;

    try {
      const res = await fetch(`/api/messages/${requestId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setActiveRequestMessages(data);
      }
    } catch (e) {
      console.error("Error fetching messages", e);
    }
  };

  // --- ACTIONS ---

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();

      if (!res.ok) {
        setAuthError(data.error || "Authentication failed.");
      } else {
        localStorage.setItem("fixlink_token", data.token);
        setCurrentUser(data.user);
        setShowAuthModal(false);
        // Clear forms
        setEmail("");
        setPassword("");
      }
    } catch (err) {
      setAuthError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");

    if (!companyName.trim()) {
      setAuthError("Please provide your company name.");
      return;
    }

    if (signupRole === "provider") {
      if (!cacNumber.trim()) {
        setAuthError("Your CAC registration number is required to verify your provider profile.");
        return;
      }
      if (selectedCategories.length === 0) {
        setAuthError("Please select at least one facility maintenance category.");
        return;
      }
    }

    setSubmitting(true);

    const payload = {
      email,
      password,
      role: signupRole,
      companyName,
      city,
      state,
      lga: signupRole === "company" ? lga : undefined,
      // Provider specific
      cacNumber,
      cacDocumentName: signupRole === "provider" ? cacDocumentName : undefined,
      yearsInBusiness: Number(yearsInBusiness),
      serviceCategories: selectedCategories,
      coverageCities: [city],
      coverageStates: [state],
      coverageLgas: selectedLgas,
      description: providerDescription
    };

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok) {
        setAuthError(data.error || "Sign up failed.");
      } else {
        localStorage.setItem("fixlink_token", data.token);
        setCurrentUser(data.user);
        setShowAuthModal(false);
        // Reset forms
        setEmail("");
        setPassword("");
        setCompanyName("");
        setCacNumber("");
        setSelectedCategories([]);
        setProviderDescription("");
      }
    } catch (err) {
      setAuthError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("fixlink_token");
    setCurrentUser(null);
    setSelectedRequest(null);
    setSelectedQuotes([]);
    setActiveRequestMessages([]);
  };

  const handlePostRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError("");

    if (!newRequestTitle.trim() || !newRequestDesc.trim() || !newRequestBudget.trim() || !newRequestCity.trim() || !newRequestState.trim() || !newRequestLga.trim()) {
      setApiError("Please fill out all required fields.");
      return;
    }

    setSubmitting(true);
    const token = localStorage.getItem("fixlink_token");

    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: newRequestTitle,
          description: newRequestDesc,
          serviceCategory: newRequestCategory || categories[0],
          propertyType: newRequestPropType,
          propertySize: Number(newRequestPropSize) || 0,
          frequency: newRequestFreq,
          budgetRange: newRequestBudget,
          city: newRequestCity,
          state: newRequestState,
          lga: newRequestLga,
          preferredStartDate: newRequestStartDate,
          quoteDeadline: newRequestDeadline
        })
      });

      if (res.ok) {
        const data = await res.json();
        setRequests((prev) => [data, ...prev]);
        setShowPostRequestModal(false);
        // Reset form
        setNewRequestTitle("");
        setNewRequestDesc("");
        setNewRequestPropSize("");
        setNewRequestBudget("");
        setNewRequestCity("Lagos");
        setNewRequestState("Lagos");
        setNewRequestLga("Ikeja");
        setNewRequestStartDate("");
        setNewRequestDeadline("");
      } else {
        const errData = await res.json();
        setApiError(errData.error || "Failed to post maintenance request.");
      }
    } catch (err) {
      setApiError("A network error occurred.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError("");

    if (!selectedRequest) return;
    if (!quotePrice || !quoteMessage) {
      setApiError("Please specify price and details.");
      return;
    }

    setSubmitting(true);
    const token = localStorage.getItem("fixlink_token");

    try {
      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          requestId: selectedRequest.id,
          price: Number(quotePrice.replace(/[^0-9]/g, "")),
          priceType: quotePriceType,
          message: quoteMessage,
          proposedStartDate: quoteStartDate,
          requiresInspection: quoteRequiresInspection
        })
      });

      const data = await res.json();
      if (res.ok) {
        setSelectedQuotes((prev) => [data, ...prev]);
        setShowQuoteModal(false);
        // Reset quote form
        setQuotePrice("");
        setQuoteMessage("");
        setQuoteStartDate("");
        setQuoteRequiresInspection(false);
        fetchDashboardData();
      } else {
        setApiError(data.error || "Failed to submit quote.");
      }
    } catch (err) {
      setApiError("Network failure.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptQuote = async (quoteId: string) => {
    if (!confirm("Are you sure you want to award this contract? All other quotes for this request will be automatically rejected.")) {
      return;
    }

    const token = localStorage.getItem("fixlink_token");
    try {
      const res = await fetch(`/api/quotes/${quoteId}/accept`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        fetchDashboardData();
        if (selectedRequest) {
          fetchRequestDetails(selectedRequest.id);
          // Update selectedRequest locally
          setSelectedRequest((prev) => prev ? { ...prev, status: "awarded" } : null);
        }
      } else {
        const err = await res.json();
        alert(err.error || "Failed to accept quote");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessageText.trim() || !selectedRequest) return;

    const token = localStorage.getItem("fixlink_token");
    try {
      const res = await fetch(`/api/messages/${selectedRequest.id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ text: newMessageText })
      });

      if (res.ok) {
        const newMsg = await res.json();
        setActiveRequestMessages((prev) => [...prev, newMsg]);
        setNewMessageText("");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleVerifyProvider = async (providerId: string, action: "approve" | "reject") => {
    const token = localStorage.getItem("fixlink_token");
    try {
      const res = await fetch(`/api/admin/providers/${providerId}/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ action })
      });

      if (res.ok) {
        fetchDashboardData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCompleteContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingContract) return;

    setSubmitting(true);
    const token = localStorage.getItem("fixlink_token");

    try {
      const res = await fetch(`/api/contracts/${reviewingContract.id}/complete`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          rating: reviewRating,
          comment: reviewComment
        })
      });

      if (res.ok) {
        setShowReviewModal(false);
        setReviewComment("");
        setReviewRating(5);
        setReviewingContract(null);
        fetchDashboardData();
        if (selectedRequest) {
          setSelectedRequest((prev) => prev ? { ...prev, status: "completed" } : null);
        }
      } else {
        const err = await res.json();
        alert(err.error || "Failed to submit review and complete contract");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateProviderProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    setSubmitting(true);
    const token = localStorage.getItem("fixlink_token");

    try {
      const res = await fetch(`/api/providers/${currentUser.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          description: profileDesc,
          serviceCategories: profileCategories,
          coverageCities: profileCities,
          coverageStates: profileStates
        })
      });

      if (res.ok) {
        const updatedUser = await res.json();
        setCurrentUser(updatedUser);
        setEditingProfile(false);
      } else {
        alert("Failed to update profile values");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddPortfolioItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !portfolioUrl || !portfolioCaption) return;

    setSubmitting(true);
    const token = localStorage.getItem("fixlink_token");

    const currentPortfolio = currentUser.portfolio || [];
    const newPortfolio = [...currentPortfolio, { photoUrl: portfolioUrl, caption: portfolioCaption }];

    try {
      const res = await fetch(`/api/providers/${currentUser.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          portfolio: newPortfolio
        })
      });

      if (res.ok) {
        const updatedUser = await res.json();
        setCurrentUser(updatedUser);
        setPortfolioUrl("");
        setPortfolioCaption("");
      } else {
        alert("Failed to update portfolio");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  // --- FILTERING LOGIC ---
  const filteredRequests = requests.filter((req) => {
    const matchesCategory = categoryFilter === "All" || req.serviceCategory === categoryFilter;
    const matchesCity = cityFilter === "All" || req.city.toLowerCase() === cityFilter.toLowerCase();
    const matchesLga = lgaFilter === "All" || (req.lga && req.lga.toLowerCase() === lgaFilter.toLowerCase());
    const matchesSearch =
      req.title.toLowerCase().includes(requestSearchQuery.toLowerCase()) ||
      req.description.toLowerCase().includes(requestSearchQuery.toLowerCase()) ||
      req.companyName.toLowerCase().includes(requestSearchQuery.toLowerCase());
    return matchesCategory && matchesCity && matchesLga && matchesSearch;
  });

  // Sort quotes
  const sortedQuotes = [...selectedQuotes].sort((a, b) => {
    if (quoteSortBy === "price") {
      return a.price - b.price;
    } else {
      return b.providerRating - a.providerRating;
    }
  });

  if (globalLoading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-[#1C1917] flex flex-col justify-center items-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-12 h-12 border-4 border-[#C2410C] border-t-transparent rounded-full"
        />
        <p className="mt-4 font-display font-medium text-stone-600">Syncing FixLink workspace...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1917] font-sans flex flex-col selection:bg-[#FFECE2] selection:text-[#C2410C]">
      
      {/* GLOBAL HEADER */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E7E5E4] px-4 sm:px-8 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setSelectedRequest(null)}>
          <div className="w-9 h-9 bg-[#C2410C] rounded-lg flex items-center justify-center text-white font-display font-bold text-lg">
            F
          </div>
          <span className="font-display font-bold text-lg tracking-tight text-stone-900">
            Fix<span className="text-[#C2410C]">Link</span>
          </span>
          <span className="hidden sm:inline-block px-2 py-0.5 text-[9px] uppercase font-mono tracking-wider bg-stone-100 text-stone-600 rounded">
            Nigeria B2B
          </span>
        </div>

        <nav className="flex items-center gap-4">
          <button
            onClick={() => setViewMode(viewMode === "app" ? "ide" : "app")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              viewMode === "ide"
                ? "bg-stone-900 text-white shadow-sm"
                : "bg-amber-100 hover:bg-amber-200 text-amber-800 border border-amber-200"
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>{viewMode === "ide" ? "App View" : "Project IDE Workspace"}</span>
          </button>

          {currentUser ? (
            <div className="flex items-center gap-2 sm:gap-4">
              <div className="hidden md:flex flex-col text-right">
                <span className="text-xs font-semibold text-stone-900 leading-none">{currentUser.companyName}</span>
                <span className="text-[10px] text-[#C2410C] font-semibold uppercase tracking-wider mt-0.5">
                  {currentUser.role === "company" ? "🏢 Private Client" : currentUser.role === "provider" ? "🛠️ Maintenance Partner" : "👑 Platform Admin"}
                </span>
              </div>
              <div className="h-8 w-px bg-stone-200 hidden md:block" />
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-stone-200 hover:border-red-200 text-stone-600 hover:text-red-600 rounded-lg text-xs font-medium transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setAuthMode("login");
                  setShowAuthModal(true);
                }}
                className="px-4 py-2 text-stone-600 hover:text-stone-900 font-medium text-xs sm:text-sm transition cursor-pointer"
              >
                Sign In
              </button>
              <button
                onClick={() => {
                  setAuthMode("signup");
                  setShowAuthModal(true);
                }}
                className="px-4 py-2 bg-[#C2410C] hover:bg-[#9A3412] text-white rounded-lg font-medium text-xs sm:text-sm shadow-sm transition cursor-pointer"
              >
                Create Account
              </button>
            </div>
          )}
        </nav>
      </header>

      {/* MAIN VIEW CONTENT CONTAINER */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-8">
        {viewMode === "ide" ? (
          <WorkspaceIDE onClose={() => setViewMode("app")} />
        ) : !currentUser ? (
          /* ========================================================================= */
          /* LANDING PAGE - UNAUTHENTICATED VIEW                                        */
          /* ========================================================================= */
          <div className="space-y-16 py-4">
            {/* HERO PANEL */}
            <div className="grid lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFECE2] text-[#C2410C] text-xs font-semibold">
                  <Shield className="w-3.5 h-3.5" /> Direct Outsourcing for Nigerian Corporates
                </div>
                <h1 className="text-4xl sm:text-5xl font-display font-bold tracking-tight text-stone-900 leading-tight">
                  Commercial Facility <br/>
                  Maintenance, <span className="text-[#C2410C] underline decoration-stone-300">Simplified</span>
                </h1>
                <p className="text-base sm:text-lg text-stone-600 max-w-xl">
                  Connect office parks, tech hubs, and commercial centers to vetted, high-performing facility maintenance providers in Nigeria. Post requests, compare competitive bids, and manage active service agreements securely.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => {
                      setSignupRole("company");
                      setAuthMode("signup");
                      setShowAuthModal(true);
                    }}
                    className="px-6 py-3 bg-[#C2410C] hover:bg-[#9A3412] text-white font-medium text-sm rounded-lg shadow-sm transition flex items-center gap-2 cursor-pointer"
                  >
                    Post Maintenance Request <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      setSignupRole("provider");
                      setAuthMode("signup");
                      setShowAuthModal(true);
                    }}
                    className="px-6 py-3 bg-white border border-stone-200 hover:bg-stone-50 text-stone-800 font-medium text-sm rounded-lg transition cursor-pointer"
                  >
                    Register as Maintenance Partner
                  </button>
                </div>

                {/* TRUST BADGES TICKER */}
                <div className="pt-6 border-t border-stone-200 flex flex-wrap gap-8 items-center text-stone-500 text-xs font-mono uppercase tracking-wider">
                  <div>
                    <span className="font-display font-bold text-stone-900 text-sm block">120+</span>
                    Buildings Connected
                  </div>
                  <div className="w-px h-8 bg-stone-200 hidden sm:block" />
                  <div>
                    <span className="font-display font-bold text-stone-900 text-sm block">₦5.8M+</span>
                    Contracts Awarded
                  </div>
                  <div className="w-px h-8 bg-stone-200 hidden sm:block" />
                  <div>
                    <span className="font-display font-bold text-stone-900 text-sm block">100% Verified</span>
                    CAC Business Checks
                  </div>
                </div>
              </div>

              {/* HERO CARD GRAPHIC */}
              <div className="lg:col-span-5 relative">
                <div className="absolute inset-0 bg-radial-gradient from-orange-100 to-transparent -z-10 blur-xl" />
                <div className="bg-white border border-[#E7E5E4] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
                  <div className="flex justify-between items-center border-b border-stone-100 pb-4">
                    <span className="text-xs font-bold uppercase text-[#C2410C] tracking-wide">Featured Active Bids</span>
                    <span className="px-2 py-0.5 text-[9px] bg-green-100 text-green-800 rounded-md font-bold animate-pulse">● Recieving quotes</span>
                  </div>
                  
                  {/* Mock Request Card */}
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <h4 className="font-display font-bold text-stone-900 text-sm">Industrial HVAC Restructuring & Compressor Replacement</h4>
                      <p className="text-stone-500 text-xs line-clamp-2">
                        Looking for a qualified HVAC firm to reconstruct the roof condenser airflow and replace 2 burned out compressors in a multi-tenant facility at Lekki Phase I.
                      </p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 text-xs font-mono text-stone-600 bg-stone-50 p-3 rounded-xl border border-stone-200">
                      <div>
                        <span className="text-[10px] text-stone-400 block uppercase">Budget Scope</span>
                        <span className="font-semibold text-stone-800">₦450,000 - ₦700,000</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-stone-400 block uppercase">Deadline</span>
                        <span className="font-semibold text-stone-800">July 15, 2026</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] font-semibold text-stone-400 block uppercase">Vetted Bids Submitted</span>
                      <div className="flex items-center gap-2 bg-stone-50 p-2.5 rounded-lg border border-dashed border-stone-200">
                        <div className="w-5 h-5 bg-[#C2410C]/15 text-[#C2410C] rounded flex items-center justify-center font-bold text-xs">P1</div>
                        <div className="flex-1 min-w-0">
                          <span className="text-xs font-semibold text-stone-800 truncate block">Niger-Delta Generator & Power Specialist</span>
                          <span className="text-[9px] text-stone-500 flex items-center gap-1 leading-none mt-0.5">
                            <Star className="w-3 h-3 fill-amber-400 stroke-amber-400" /> 4.9 (12 reviews) • <Shield className="w-2.5 h-2.5 text-blue-600 fill-blue-600" /> CAC Verified
                          </span>
                        </div>
                        <span className="text-xs font-mono font-bold text-stone-800">₦520K</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* TWO-SIDED VALUE PROPOSITIONS */}
            <div className="grid md:grid-cols-2 gap-8 pt-8">
              {/* For Companies */}
              <div className="bg-white border border-[#E7E5E4] rounded-2xl p-8 space-y-6">
                <div className="w-12 h-12 bg-[#FFECE2] text-[#C2410C] rounded-xl flex items-center justify-center">
                  <Building2 className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-display font-bold text-stone-900">For Private Corporate Clients</h3>
                <p className="text-stone-600 text-sm leading-relaxed">
                  Post once, receive competitive transparent quotes, and outsource maintenance smoothly. Take control of your facilities, standardise service delivery fees, and gain direct chat access to vetted contractors.
                </p>
                <ul className="space-y-2 text-stone-700 text-sm">
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" />
                    <span>Post requests with custom specs, blueprints & frequency parameters.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" />
                    <span>Browse and compare quotes sorted by budget or real rating histories.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" />
                    <span>Single-click contract awards with automated reject for other bidders.</span>
                  </li>
                </ul>
                <button
                  onClick={() => {
                    setSignupRole("company");
                    setAuthMode("signup");
                    setShowAuthModal(true);
                  }}
                  className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white font-medium text-xs rounded-lg transition flex items-center gap-1 cursor-pointer"
                >
                  Create Company Account <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* For Providers */}
              <div className="bg-white border border-[#E7E5E4] rounded-2xl p-8 space-y-6">
                <div className="w-12 h-12 bg-[#FFECE2] text-[#C2410C] rounded-xl flex items-center justify-center">
                  <Wrench className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-display font-bold text-stone-900">For Facility Management Partners</h3>
                <p className="text-stone-600 text-sm leading-relaxed">
                  Expand your commercial pipeline. Find corporate accounts seeking ongoing cleaning, complex HVAC operations, power generation servicing, security patrols, and landscaping in Nigeria.
                </p>
                <ul className="space-y-2 text-stone-700 text-sm">
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" />
                    <span>Submit structured bids directly to corporate Facility Managers.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" />
                    <span>Display your verified CAC business credentials & average rating.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" />
                    <span>Upload photos and captions of previous work to your public portfolio.</span>
                  </li>
                </ul>
                <button
                  onClick={() => {
                    setSignupRole("provider");
                    setAuthMode("signup");
                    setShowAuthModal(true);
                  }}
                  className="px-4 py-2 bg-[#C2410C] hover:bg-[#9A3412] text-white font-medium text-xs rounded-lg transition flex items-center gap-1 cursor-pointer"
                >
                  Register as Service Provider <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* OPEN REQUESTS SAMPLER SECTION */}
            <div className="space-y-6 border-t border-stone-200 pt-12">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-display font-bold text-stone-900">Currently Open Maintenance Opportunities</h2>
                  <p className="text-stone-500 text-xs">Vetted commercial contracts currently receiving quotes on FixLink.</p>
                </div>
                <button
                  onClick={() => {
                    setAuthMode("login");
                    setShowAuthModal(true);
                  }}
                  className="text-[#C2410C] hover:underline text-sm font-semibold flex items-center gap-1 cursor-pointer"
                >
                  Sign in to Bid <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {requests.map((req) => (
                  <div key={req.id} className="bg-white border border-[#E7E5E4] rounded-2xl p-5 space-y-4 shadow-2xs hover:shadow-xs transition">
                    <div className="flex justify-between items-start gap-2">
                      <span className="px-2.5 py-0.5 bg-stone-100 text-stone-700 rounded-full font-mono font-bold text-[9px] uppercase tracking-wider">
                        {req.serviceCategory}
                      </span>
                      <span className="text-[10px] text-stone-400 font-mono font-bold uppercase">{req.city}, {req.state}</span>
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-display font-bold text-stone-900 text-sm line-clamp-1">{req.title}</h4>
                      <p className="text-stone-500 text-xs line-clamp-3">{req.description}</p>
                    </div>
                    <div className="border-t border-dashed border-stone-100 pt-3 flex justify-between items-center text-xs font-semibold">
                      <span className="text-[#C2410C] font-mono">{req.budgetRange}</span>
                      <span className="text-stone-500 flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {req.frequency}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : currentUser.role === "company" ? (
          /* ========================================================================= */
          /* COMPANY (CLIENT) DASHBOARD VIEW                                           */
          /* ========================================================================= */
          <div className="space-y-8">
            {/* Header / Stats Panel */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white border border-[#E7E5E4] p-6 rounded-2xl shadow-2xs">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Workspace Dashboard</span>
                <h1 className="text-2xl font-display font-bold text-stone-900">Welcome back, {currentUser.companyName}</h1>
                <p className="text-xs text-stone-500">Industry: {currentUser.industry} • Location: {currentUser.city}, {currentUser.state}</p>
              </div>
              <button
                onClick={() => setShowPostRequestModal(true)}
                className="px-4 py-2 bg-[#C2410C] hover:bg-[#9A3412] text-white rounded-lg font-medium text-xs sm:text-sm shadow-sm transition flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Post a Request
              </button>
            </div>

            {/* Layout Grid */}
            <div className="grid lg:grid-cols-12 gap-8 items-start">
              
              {/* Left Column: Posted Requests Listing */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-white border border-[#E7E5E4] p-4 rounded-2xl shadow-2xs space-y-4">
                  <h3 className="font-display font-bold text-stone-900 text-sm">Your Maintenance Directory</h3>
                  
                  {/* Search and Filters */}
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 w-4 h-4 text-stone-400" />
                    <input
                      type="text"
                      placeholder="Search requests..."
                      value={requestSearchQuery}
                      onChange={(e) => setRequestSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-stone-50 text-stone-900 border border-stone-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
                    />
                  </div>

                  {/* Listings */}
                  <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                    {filteredRequests.length === 0 ? (
                      <div className="p-8 text-center text-stone-400 text-xs bg-stone-50 border border-dashed border-stone-200 rounded-xl">
                        No posted requests. Create one to receive bids.
                      </div>
                    ) : (
                      filteredRequests.map((req) => (
                        <button
                          key={req.id}
                          onClick={() => {
                            setSelectedRequest(req);
                            fetchRequestDetails(req.id);
                          }}
                          className={`w-full p-4 rounded-xl border transition text-left cursor-pointer relative ${
                            selectedRequest?.id === req.id
                              ? "border-[#C2410C] bg-[#FFECE2]/30 shadow-xs"
                              : "border-stone-200 hover:bg-stone-50 bg-white"
                          }`}
                        >
                          <div className="flex justify-between items-start gap-2">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 border border-stone-200/50">
                              {req.serviceCategory}
                            </span>
                            <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md ${
                              req.status === "completed" ? "bg-green-100 text-green-800 border border-green-200" :
                              req.status === "awarded" ? "bg-amber-100 text-amber-800 border border-amber-200" :
                              req.status === "quoting" ? "bg-[#FFECE2] text-[#C2410C] border border-orange-200 animate-pulse" :
                              "bg-stone-100 text-stone-700"
                            }`}>
                              ● {req.status.toUpperCase()}
                            </span>
                          </div>

                          <h4 className="font-semibold text-xs text-stone-900 mt-2 line-clamp-1">
                            {req.title}
                          </h4>

                          <div className="flex items-center gap-1 text-[10px] text-stone-500 mt-2 font-medium">
                            <MapPin className="w-3.5 h-3.5 shrink-0 text-stone-400" />
                            <span className="truncate">{req.city}, {req.state}</span>
                            <span className="text-stone-300">•</span>
                            <span>{req.frequency}</span>
                          </div>

                          <div className="flex justify-between items-center mt-3 pt-3 border-t border-dashed border-stone-100 text-[10px]">
                            <span className="text-[#C2410C] font-mono font-bold">
                              {req.budgetRange}
                            </span>
                            <span className="text-[#C2410C] font-bold flex items-center gap-0.5 hover:underline">
                              Bids & Management <ChevronRight className="w-3 h-3" />
                            </span>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Detail & Quotes view */}
              <div className="lg:col-span-7">
                {selectedRequest ? (
                  <div className="bg-white border border-[#E7E5E4] rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xs">
                    
                    {/* Header Details */}
                    <div className="border-b border-stone-200 pb-4 space-y-2">
                      <div className="flex flex-wrap justify-between items-start gap-2">
                        <span className="text-[10px] bg-[#FFECE2] text-[#C2410C] border border-orange-200 px-2.5 py-0.5 rounded-full font-mono font-bold uppercase tracking-wider">
                          {selectedRequest.serviceCategory}
                        </span>
                        <div className="flex gap-2">
                          {selectedRequest.status === "awarded" && (
                            <button
                              onClick={() => {
                                // Find active contract
                                const contract = contracts.find((c) => c.requestId === selectedRequest.id);
                                if (contract) {
                                  setReviewingContract(contract);
                                  setShowReviewModal(true);
                                }
                              }}
                              className="px-3 py-1 bg-[#C2410C] hover:bg-[#9A3412] text-white rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" /> Mark Completed & Review
                            </button>
                          )}
                          <span className="text-xs font-bold px-3 py-1 bg-stone-100 text-stone-700 border border-stone-200 rounded-lg">
                            Status: <span className="uppercase text-[#C2410C]">{selectedRequest.status}</span>
                          </span>
                        </div>
                      </div>
                      <h2 className="text-lg font-display font-bold text-stone-900 mt-2">
                        {selectedRequest.title}
                      </h2>
                      <p className="text-xs text-stone-500">
                        Posted on behalf of <strong>{selectedRequest.companyName}</strong> • Size: <strong>{selectedRequest.propertySize} sqm</strong> ({selectedRequest.propertyType})
                      </p>
                      <div className="flex items-center gap-2 text-xs text-stone-600 pt-1">
                        <MapPin className="w-4 h-4 text-[#D97706]" />
                        <span>Address Location: {selectedRequest.city} {selectedRequest.lga ? `(${selectedRequest.lga} LGA)` : ""}, {selectedRequest.state}</span>
                      </div>
                    </div>

                    {/* Description */}
                    <div className="space-y-2">
                      <h4 className="font-semibold text-xs uppercase tracking-wider text-stone-400">Request Requirements</h4>
                      <p className="text-stone-700 text-sm whitespace-pre-wrap bg-stone-50 p-4 rounded-xl border border-stone-200">
                        {selectedRequest.description}
                      </p>
                    </div>

                    {/* Meta parameters grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono bg-stone-50 p-4 rounded-xl border border-stone-200">
                      <div>
                        <span className="text-[10px] text-stone-400 block uppercase font-sans">Budget Range</span>
                        <span className="font-bold text-stone-800">{selectedRequest.budgetRange}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-stone-400 block uppercase font-sans">Deadline</span>
                        <span className="font-bold text-stone-800">{selectedRequest.quoteDeadline}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-stone-400 block uppercase font-sans">Preferred Start</span>
                        <span className="font-bold text-stone-800">{selectedRequest.preferredStartDate}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-stone-400 block uppercase font-sans">Frequency</span>
                        <span className="font-bold text-stone-800 capitalize">{selectedRequest.frequency}</span>
                      </div>
                    </div>

                    {/* Quote and Chat Tabs */}
                    <div className="space-y-4">
                      <div className="flex border-b border-stone-200">
                        <button className="px-4 py-2 text-sm font-semibold border-b-2 border-[#C2410C] text-[#C2410C]">
                          Bids Submitted ({selectedQuotes.length})
                        </button>
                      </div>

                      {/* QUOTES RECEIVED */}
                      {selectedRequest.status === "open" || selectedRequest.status === "quoting" ? (
                        <div className="space-y-4">
                          <div className="flex justify-between items-center text-xs text-stone-500">
                            <span>Bids from verified FixLink providers</span>
                            <div className="flex items-center gap-2">
                              <span>Sort by:</span>
                              <select
                                value={quoteSortBy}
                                onChange={(e) => setQuoteSortBy(e.target.value as "price" | "rating")}
                                className="bg-stone-50 border border-stone-200 rounded p-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-[#C2410C]"
                              >
                                <option value="price">Budget (Low-High)</option>
                                <option value="rating">Trust & Rating</option>
                              </select>
                            </div>
                          </div>

                          {sortedQuotes.length === 0 ? (
                            <div className="p-8 text-center text-stone-400 text-xs bg-stone-50 border border-stone-200 rounded-xl">
                              No quotes received yet. Bids will populate automatically as providers submit them.
                            </div>
                          ) : (
                            sortedQuotes.map((q) => (
                              <div key={q.id} className="bg-white border border-stone-200 p-5 rounded-xl space-y-4 shadow-2xs">
                                <div className="flex justify-between items-start gap-4">
                                  <div>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <h4 className="font-display font-bold text-stone-900 text-sm">{q.providerName}</h4>
                                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[9px] font-bold border border-blue-200">
                                        <Shield className="w-2.5 h-2.5 fill-blue-600 text-blue-600" /> Vetted Partner
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1 text-[11px] text-stone-500 mt-1">
                                      <Star className="w-3.5 h-3.5 fill-amber-400 stroke-amber-400" />
                                      <span className="font-bold text-stone-700">{q.providerRating > 0 ? q.providerRating : "Unrated"}</span>
                                      <span>({q.providerReviewCount} reviews)</span>
                                    </div>
                                  </div>
                                  <div className="text-right space-y-1">
                                    <span className="text-lg font-mono font-bold text-[#D97706]">
                                      ₦{q.price.toLocaleString()}
                                    </span>
                                    <span className="text-[10px] text-stone-500 block uppercase font-semibold">
                                      {q.priceType} Price
                                    </span>
                                    {q.requiresInspection && (
                                      <span className="inline-block px-2 py-0.5 rounded text-[8px] font-bold bg-amber-100 text-amber-800 border border-amber-200 uppercase mt-1 animate-pulse">
                                        ⚠️ Site Inspection Required
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <p className="text-stone-700 text-xs bg-stone-50 p-3 rounded-lg border border-stone-100 italic">
                                  "{q.message}"
                                </p>

                                <div className="flex flex-wrap justify-between items-center pt-3 border-t border-stone-100 text-xs gap-2">
                                  <span className="text-stone-500 font-mono">Proposed Start: {q.proposedStartDate}</span>
                                  <button
                                    onClick={() => handleAcceptQuote(q.id)}
                                    className="px-4 py-1.5 bg-[#C2410C] hover:bg-[#9A3412] text-white font-bold rounded-lg text-xs transition shadow-2xs cursor-pointer"
                                  >
                                    Accept Bid & Award
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      ) : (
                        /* CLOSED / AWARDED CONTRACT INFO */
                        <div className="space-y-6">
                          <div className="bg-green-50 border border-green-200 text-green-900 p-4 rounded-xl flex items-start gap-3 text-xs">
                            <CheckCircle className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                            <div>
                              <strong className="block font-semibold">Contract Active!</strong>
                              This facility request has been awarded to{" "}
                              <strong>
                                {selectedQuotes.find((q) => q.status === "accepted")?.providerName || "vetted provider"}
                              </strong>
                              . Use the real-time chat below to coordinate delivery and confirm payment offline.
                            </div>
                          </div>

                          {/* Chat component */}
                          <div className="border border-stone-200 rounded-xl overflow-hidden flex flex-col bg-white shadow-2xs">
                            <div className="bg-stone-50 border-b border-stone-200 p-3 flex justify-between items-center">
                              <span className="text-xs font-bold uppercase text-stone-500 tracking-wider">Secure Team Communication</span>
                              <span className="text-[10px] text-green-600 font-bold flex items-center gap-1"><span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping" /> Connection Active</span>
                            </div>
                            <div className="p-4 h-[250px] overflow-y-auto space-y-3 bg-stone-50/50">
                              {activeRequestMessages.map((msg) => {
                                const isSelf = msg.senderId === currentUser.id;
                                const isSystem = msg.senderId === "system";
                                return (
                                  <div
                                    key={msg.id}
                                    className={`flex flex-col ${isSelf ? "items-end" : "items-start"}`}
                                  >
                                    <div
                                      className={`max-w-[85%] p-3 rounded-xl text-xs ${
                                        isSystem
                                          ? "bg-amber-50 text-amber-800 border border-amber-200 mx-auto text-center"
                                          : isSelf
                                          ? "bg-[#C2410C] text-white rounded-tr-none"
                                          : "bg-white text-stone-800 border border-stone-200 rounded-tl-none"
                                      }`}
                                    >
                                      {!isSystem && (
                                        <span className="block font-semibold text-[9px] uppercase tracking-wide opacity-80 mb-1">
                                          {msg.senderName}
                                        </span>
                                      )}
                                      <p>{msg.text}</p>
                                      <span className="block text-[8px] opacity-75 text-right mt-1.5">
                                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                              <div ref={chatBottomRef} />
                            </div>
                            <form onSubmit={handleSendMessage} className="border-t border-stone-200 p-3 flex gap-2 bg-stone-50">
                              <input
                                type="text"
                                placeholder="Write message to provider..."
                                value={newMessageText}
                                onChange={(e) => setNewMessageText(e.target.value)}
                                className="flex-1 bg-white border border-stone-200 rounded-xl px-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#C2410C]"
                              />
                              <button
                                type="submit"
                                className="p-2 bg-[#C2410C] hover:bg-[#9A3412] text-white rounded-xl transition cursor-pointer"
                              >
                                <Send className="w-4 h-4" />
                              </button>
                            </form>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="bg-white border border-[#E7E5E4] rounded-2xl p-12 text-center text-stone-400 text-xs shadow-2xs">
                    <Building2 className="w-12 h-12 text-stone-200 mx-auto mb-4" />
                    Please select a posted request from the directory panel to view submitted provider quotes, active contracts, and coordinate repairs.
                  </div>
                )}
              </div>

            </div>
          </div>
        ) : currentUser.role === "provider" ? (
          /* ========================================================================= */
          /* PROVIDER (CONTRACTOR) DASHBOARD VIEW                                      */
          /* ========================================================================= */
          <div className="space-y-8">
            {/* Header / Stats Panel */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white border border-[#E7E5E4] p-6 rounded-2xl shadow-2xs">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-[#C2410C] uppercase tracking-wider">Facility Management Portal</span>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-display font-bold text-stone-900">{currentUser.companyName}</h1>
                  {currentUser.verified ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold border border-blue-200">
                      <Shield className="w-3.5 h-3.5 fill-blue-600 text-blue-600" /> CAC Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-bold border border-amber-200 animate-pulse">
                      <AlertTriangle className="w-3.5 h-3.5" /> CAC Pending Approval
                    </span>
                  )}
                </div>
                <p className="text-xs text-stone-500">
                  Business CAC: {currentUser.cacNumber} • Rating: <strong>{currentUser.rating ? `${currentUser.rating} ★` : "Unrated"}</strong> ({currentUser.reviewCount} reviews)
                </p>
              </div>
              <button
                onClick={() => setEditingProfile(!editingProfile)}
                className="px-4 py-2 border border-stone-200 bg-white hover:bg-stone-50 text-stone-800 rounded-lg text-xs font-medium transition cursor-pointer"
              >
                {editingProfile ? "Cancel Editing" : "Manage Profile & Portfolio"}
              </button>
            </div>

            {/* Profile Editing panel */}
            {editingProfile && (
              <div className="bg-white border border-[#E7E5E4] p-6 sm:p-8 rounded-2xl shadow-2xs space-y-8">
                <h3 className="font-display font-bold text-stone-900 text-lg border-b border-stone-100 pb-3">Update Profile Credentials</h3>
                
                <div className="grid md:grid-cols-2 gap-8">
                  {/* Basic settings form */}
                  <form onSubmit={handleUpdateProviderProfile} className="space-y-4">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-stone-400">Company Bio & Coverage</h4>
                    <div className="space-y-1">
                      <label className="text-xs text-stone-500 block">Company Description</label>
                      <textarea
                        rows={3}
                        value={profileDesc}
                        onChange={(e) => setProfileDesc(e.target.value)}
                        className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#C2410C]"
                        placeholder="Explain your services, machinery owned, and certifications..."
                      />
                    </div>
                    
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-4 py-2 bg-[#C2410C] hover:bg-[#9A3412] text-white rounded-lg text-xs font-bold transition cursor-pointer"
                    >
                      {submitting ? "Saving..." : "Save Profile Details"}
                    </button>
                  </form>

                  {/* Portfolio Gallery Adder */}
                  <div className="space-y-4 border-l border-stone-100 pl-0 md:pl-8">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-stone-400">Your Work Portfolio Gallery</h4>
                    
                    {/* Publicly visible list */}
                    <div className="grid grid-cols-2 gap-3 max-h-[160px] overflow-y-auto">
                      {(currentUser.portfolio || []).map((p, idx) => (
                        <div key={idx} className="relative rounded-lg overflow-hidden border border-stone-200 bg-stone-50">
                          <img src={p.photoUrl} alt="past work" className="w-full h-16 object-cover" referrerPolicy="no-referrer" />
                          <div className="p-1 bg-white text-[9px] text-stone-600 truncate">{p.caption}</div>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleAddPortfolioItem} className="bg-stone-50 border border-stone-200 p-4 rounded-xl space-y-3">
                      <span className="text-[10px] uppercase font-bold text-stone-400">Add Portfolio Photo</span>
                      <input
                        type="url"
                        placeholder="Image URL (e.g. from Unsplash)"
                        value={portfolioUrl}
                        onChange={(e) => setPortfolioUrl(e.target.value)}
                        className="w-full bg-white border border-stone-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Short Caption (e.g. Cummins Generator overhaul)"
                        value={portfolioCaption}
                        onChange={(e) => setPortfolioCaption(e.target.value)}
                        className="w-full bg-white border border-stone-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={submitting || !portfolioUrl || !portfolioCaption}
                        className="w-full py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                      >
                        Add Portfolio Item
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}

            {/* Layout Grid */}
            <div className="grid lg:grid-cols-12 gap-8 items-start">
              
              {/* Left Column: Browsable Open Requests filtered to category/state */}
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-white border border-[#E7E5E4] p-6 rounded-2xl shadow-2xs space-y-6">
                  
                  {/* Category and location filters */}
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-stone-100 pb-4">
                    <div>
                      <h3 className="font-display font-bold text-stone-900 text-sm">Browse Facility Inquiries</h3>
                      <p className="text-[10px] text-stone-500">Find private companies looking for your services in Nigeria.</p>
                    </div>

                    <div className="flex gap-2 flex-wrap">
                      <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="bg-stone-50 border border-stone-200 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#D97706]"
                      >
                        <option value="All">All Categories</option>
                        {categories.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>

                      <select
                        value={cityFilter}
                        onChange={(e) => {
                          setCityFilter(e.target.value);
                          setLgaFilter("All");
                        }}
                        className="bg-stone-50 border border-stone-200 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#D97706]"
                      >
                        <option value="All">All States</option>
                        {Object.keys(NIGERIAN_LOCATIONS).map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>

                      <select
                        value={lgaFilter}
                        onChange={(e) => setLgaFilter(e.target.value)}
                        className="bg-stone-50 border border-stone-200 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#D97706]"
                        disabled={cityFilter === "All"}
                      >
                        <option value="All">All LGAs</option>
                        {(NIGERIAN_LOCATIONS[cityFilter] || []).map((lg) => (
                          <option key={lg} value={lg}>{lg}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Listings */}
                  <div className="space-y-4">
                    {filteredRequests.filter((req) => req.status === "open" || req.status === "quoting").length === 0 ? (
                      <div className="p-12 text-center text-stone-400 text-xs bg-stone-50 border border-dashed border-stone-200 rounded-xl">
                        No active maintenance requests found matching your categories and locations.
                      </div>
                    ) : (
                      filteredRequests
                        .filter((req) => req.status === "open" || req.status === "quoting")
                        .map((req) => (
                          <div
                            key={req.id}
                            className={`p-5 rounded-xl border bg-white space-y-4 shadow-2xs transition ${
                              selectedRequest?.id === req.id ? "border-[#C2410C]" : "border-stone-200"
                            }`}
                          >
                            <div className="flex justify-between items-start gap-4">
                              <div className="space-y-1">
                                <span className="inline-block px-2 py-0.5 bg-stone-100 text-stone-700 rounded-full font-mono text-[9px] uppercase font-bold tracking-wider">
                                  {req.serviceCategory}
                                </span>
                                <h4 className="font-display font-bold text-stone-900 text-sm">{req.title}</h4>
                                <span className="text-[10px] text-stone-500 block">
                                  Inquiry by <strong>{req.companyName}</strong> • {req.propertySize} sqm ({req.propertyType})
                                </span>
                              </div>
                              <div className="text-right">
                                <span className="text-sm font-mono font-bold text-[#C2410C] block">
                                  {req.budgetRange}
                                </span>
                                <span className="text-[9px] text-stone-400 block uppercase font-mono font-bold">
                                  Estimated Budget
                                </span>
                              </div>
                            </div>

                            <p className="text-stone-600 text-xs line-clamp-3 bg-stone-50 p-3 rounded-lg border border-stone-100">
                              {req.description}
                            </p>

                            <div className="flex flex-wrap justify-between items-center text-xs gap-3">
                              <div className="flex items-center gap-4 text-stone-500 font-mono text-[10px]">
                                <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-[#D97706]" /> {req.city} {req.lga ? `(${req.lga} LGA)` : ""}, {req.state}</span>
                                <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Start: {req.preferredStartDate}</span>
                              </div>

                              <button
                                onClick={() => {
                                  setSelectedRequest(req);
                                  fetchRequestDetails(req.id);
                                  if (!currentUser.verified) {
                                    alert("Your CAC is pending verification. You can review details but cannot submit a bid yet.");
                                  } else {
                                    setShowQuoteModal(true);
                                  }
                                }}
                                className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-lg text-xs transition cursor-pointer"
                              >
                                {currentUser.verified ? "Submit Competitive Quote" : "View Details"}
                              </button>
                            </div>
                          </div>
                        ))
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Provider's Submitted Quotes, Won contracts & Chat */}
              <div className="lg:col-span-5 space-y-6">
                
                {/* Submitted Quotes Tab */}
                <div className="bg-white border border-[#E7E5E4] p-5 rounded-2xl shadow-2xs space-y-4">
                  <h3 className="font-display font-bold text-stone-900 text-sm">Your Bids & Active Operations</h3>
                  
                  {/* Active Contracts and Conversations list */}
                  <div className="space-y-3">
                    <span className="text-[10px] uppercase font-bold text-stone-400">Active Service Agreements</span>
                    
                    {contracts.filter((c) => c.providerId === currentUser.id).length === 0 ? (
                      <p className="text-[11px] text-stone-400 italic bg-stone-50 p-3 border border-dashed border-stone-200 rounded-lg">
                        You have no active corporate maintenance contracts yet.
                      </p>
                    ) : (
                      contracts
                        .filter((c) => c.providerId === currentUser.id)
                        .map((c) => (
                          <div
                            key={c.id}
                            onClick={() => {
                              // Retrieve the related request
                              const req = requests.find((r) => r.id === c.requestId);
                              if (req) {
                                setSelectedRequest(req);
                                fetchRequestDetails(req.id);
                              }
                            }}
                            className={`p-3.5 rounded-xl border text-xs cursor-pointer transition ${
                              selectedRequest?.id === c.requestId
                                ? "border-[#C2410C] bg-[#FFECE2]/30"
                                : "border-stone-200 hover:bg-stone-50 bg-white"
                            }`}
                          >
                            <div className="flex justify-between items-start">
                              <div>
                                <strong className="text-stone-900 font-semibold">{c.companyName}</strong>
                                <span className="text-[10px] text-stone-500 block mt-0.5">Contract Value: ₦{c.price.toLocaleString()} ({c.priceType})</span>
                              </div>
                              <span className={`text-[9px] uppercase font-mono px-2 py-0.5 rounded font-bold ${
                                c.status === "active" ? "bg-green-100 text-green-800 animate-pulse" : "bg-stone-100 text-stone-600"
                              }`}>
                                {c.status}
                              </span>
                            </div>
                            <div className="text-[10px] font-bold text-[#C2410C] mt-2 flex items-center gap-0.5">
                              Open Service Workspace & Chat <ChevronRight className="w-3.5 h-3.5" />
                            </div>
                          </div>
                        ))
                    )}
                  </div>

                  {/* Pending bids list */}
                  <div className="space-y-3 pt-3 border-t border-stone-100">
                    <span className="text-[10px] uppercase font-bold text-stone-400">Open Bids Pending Review</span>
                    
                    {requests.filter((r) => r.status === "open" || r.status === "quoting").length > 0 && (
                      <div className="space-y-2">
                        {/* Prompt quote lists from db in simulated view */}
                        <span className="text-[10px] text-stone-400 italic block">
                          Check the status flags on the left cards to track feedback.
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Secure Active Chat pane for selected won request */}
                {selectedRequest && contracts.some((c) => c.requestId === selectedRequest.id && c.providerId === currentUser.id) && (
                  <div className="bg-white border border-[#E7E5E4] rounded-2xl p-5 space-y-4 shadow-2xs">
                    <div className="border-b border-stone-100 pb-2">
                      <h4 className="font-display font-bold text-stone-900 text-sm">Workspace Chat: {selectedRequest.title}</h4>
                      <p className="text-[10px] text-stone-500">Client: {selectedRequest.companyName}</p>
                    </div>

                    <div className="h-[240px] overflow-y-auto space-y-3 bg-stone-50 p-3 rounded-xl border border-stone-200">
                      {activeRequestMessages.map((msg) => {
                        const isSelf = msg.senderId === currentUser.id;
                        const isSystem = msg.senderId === "system";
                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col ${isSelf ? "items-end" : "items-start"}`}
                          >
                            <div
                              className={`max-w-[85%] p-3 rounded-xl text-xs ${
                                isSystem
                                  ? "bg-amber-50 text-amber-800 border border-amber-200 mx-auto text-center"
                                  : isSelf
                                  ? "bg-[#C2410C] text-white rounded-tr-none"
                                  : "bg-white text-stone-800 border border-stone-200 rounded-tl-none"
                              }`}
                            >
                              {!isSystem && (
                                <span className="block font-semibold text-[9px] uppercase tracking-wide opacity-80 mb-1">
                                  {msg.senderName}
                                </span>
                              )}
                              <p>{msg.text}</p>
                              <span className="block text-[8px] opacity-75 text-right mt-1.5">
                                {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                      <div ref={chatBottomRef} />
                    </div>

                    <form onSubmit={handleSendMessage} className="flex gap-2 bg-stone-50 p-2 rounded-xl border border-stone-200">
                      <input
                        type="text"
                        placeholder="Write message to client..."
                        value={newMessageText}
                        onChange={(e) => setNewMessageText(e.target.value)}
                        className="flex-1 bg-white border border-stone-100 rounded-lg px-3 py-1.5 text-xs focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="p-1.5 bg-[#C2410C] hover:bg-[#9A3412] text-white rounded-lg transition cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                )}

              </div>

            </div>
          </div>
        ) : (
          /* ========================================================================= */
          /* ADMIN PORTAL VIEW                                                         */
          /* ========================================================================= */
          <div className="space-y-8">
            <div className="bg-white border border-[#E7E5E4] p-6 rounded-2xl shadow-2xs">
              <span className="text-xs font-semibold text-[#C2410C] uppercase tracking-wider">Verification Board</span>
              <h1 className="text-2xl font-display font-bold text-stone-900">Platform Moderation & Trust Desk</h1>
              <p className="text-xs text-stone-500">Approve pending corporate CAC filings, verify facility businesses, and monitor request volumes.</p>
            </div>

            <div className="grid lg:grid-cols-12 gap-8 items-start">
              
              {/* CAC Verification Desk table */}
              <div className="lg:col-span-8 bg-white border border-[#E7E5E4] p-6 rounded-2xl shadow-2xs space-y-6">
                <div className="flex justify-between items-center border-b border-stone-100 pb-3">
                  <h3 className="font-display font-bold text-stone-900 text-sm">CAC Business Verification Queue</h3>
                  <span className="px-2 py-0.5 bg-stone-100 text-stone-700 rounded text-[10px] font-mono font-bold">
                    {allProviders.filter((p) => !p.verified).length} PENDING FILINGS
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-stone-700">
                    <thead className="text-[10px] uppercase bg-stone-50 text-stone-500 font-mono tracking-wider">
                      <tr>
                        <th className="p-3">Company Details</th>
                        <th className="p-3">CAC Reg Number</th>
                        <th className="p-3">Years Active</th>
                        <th className="p-3">Categories</th>
                        <th className="p-3 text-right">Verification Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-150">
                      {allProviders.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-6 text-center text-stone-400">
                            No service providers registered on the platform.
                          </td>
                        </tr>
                      ) : (
                        allProviders.map((prov) => (
                          <tr key={prov.id} className="hover:bg-stone-50/50">
                            <td className="p-3 font-semibold text-stone-900">
                              {prov.companyName}
                              <span className="block text-[10px] text-stone-500 font-normal">{prov.email}</span>
                            </td>
                            <td className="p-3 font-mono font-bold text-stone-800">{prov.cacNumber || "N/A"}</td>
                            <td className="p-3">{prov.yearsInBusiness} Years</td>
                            <td className="p-3">
                              <div className="flex flex-wrap gap-1 max-w-[150px]">
                                {(prov.serviceCategories || []).map((c) => (
                                  <span key={c} className="px-1 py-0.2 bg-stone-100 text-stone-600 rounded text-[8px] font-mono">
                                    {c}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="p-3 text-right">
                              {prov.verified ? (
                                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold text-[10px]">
                                  <Shield className="w-3 h-3 fill-blue-600 text-blue-600" /> Vetted/Verified
                                </span>
                              ) : (
                                <div className="flex gap-1.5 justify-end">
                                  <button
                                    onClick={() => handleVerifyProvider(prov.id, "approve")}
                                    className="px-2 py-1 bg-green-600 hover:bg-green-500 text-white font-bold rounded text-[10px] transition cursor-pointer"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    onClick={() => handleVerifyProvider(prov.id, "reject")}
                                    className="px-2 py-1 bg-red-600 hover:bg-red-500 text-white font-bold rounded text-[10px] transition cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Admin Stat Sidecar */}
              <div className="lg:col-span-4 bg-white border border-[#E7E5E4] p-5 rounded-2xl shadow-2xs space-y-6">
                <h3 className="font-display font-bold text-stone-900 text-sm">System Operations</h3>
                
                <div className="space-y-4">
                  <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 text-xs">
                    <span className="text-stone-400 block uppercase font-mono text-[9px]">Global Active Service Agreements</span>
                    <strong className="text-xl font-display text-stone-900 block mt-1">
                      {contracts.length} Contracts Registered
                    </strong>
                    <div className="mt-2 space-y-1 text-stone-600">
                      {contracts.map((c) => (
                        <div key={c.id} className="flex justify-between items-center text-[10px] bg-white p-2 rounded border border-stone-100">
                          <span className="font-semibold truncate max-w-[120px]">{c.providerName}</span>
                          <span className="font-mono text-[#C2410C]">₦{c.price.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 text-xs">
                    <span className="text-stone-400 block uppercase font-mono text-[9px]">Platform Requests Monitor</span>
                    <strong className="text-xl font-display text-stone-900 block mt-1">
                      {requests.length} Requests Logged
                    </strong>
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="bg-stone-900 text-stone-400 border-t border-stone-800 py-12 px-4 sm:px-8 mt-16 text-xs">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-[#C2410C] rounded flex items-center justify-center text-white font-display font-bold text-sm">
              F
            </div>
            <span className="font-display font-bold text-sm tracking-tight text-white">
              Fix<span className="text-[#C2410C]">Link</span>
            </span>
          </div>
          <p className="text-stone-500">© 2026 FixLink Facility Marketplace. Strictly vetted commercial operators only.</p>
          <div className="flex gap-4">
            <a href="#" className="hover:text-[#C2410C] transition">Terms of Service</a>
            <a href="#" className="hover:text-[#C2410C] transition">Privacy Policy</a>
          </div>
        </div>
      </footer>

      {/* ========================================================================= */}
      {/* DIALOGS / MODALS                                                          */}
      {/* ========================================================================= */}

      <AnimatePresence>
        {/* 1. AUTH MODAL (LOGIN / SIGNUP) */}
        {showAuthModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-center items-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-[#E7E5E4] rounded-2xl w-full max-w-lg p-6 sm:p-8 space-y-6 shadow-xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center border-b border-stone-100 pb-3">
                <h3 className="font-display font-bold text-stone-900 text-lg">
                  {authMode === "login" ? "Sign In to FixLink" : "Create FixLink Account"}
                </h3>
                <button
                  onClick={() => setShowAuthModal(false)}
                  className="p-1 hover:bg-stone-100 rounded-lg text-stone-400 hover:text-stone-700 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {authError && (
                <div className="bg-red-50 border border-red-200 text-red-900 p-3 rounded-xl flex items-center gap-2 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              {/* TABS FOR AUTH MODE */}
              <div className="flex border-b border-stone-200 text-sm">
                <button
                  onClick={() => {
                    setAuthMode("login");
                    setAuthError("");
                  }}
                  className={`flex-1 py-2 text-center font-semibold border-b-2 ${
                    authMode === "login" ? "border-[#C2410C] text-[#C2410C]" : "border-transparent text-stone-500"
                  }`}
                >
                  Sign In
                </button>
                <button
                  onClick={() => {
                    setAuthMode("signup");
                    setAuthError("");
                  }}
                  className={`flex-1 py-2 text-center font-semibold border-b-2 ${
                    authMode === "signup" ? "border-[#C2410C] text-[#C2410C]" : "border-transparent text-stone-500"
                  }`}
                >
                  Register Business
                </button>
              </div>

              {authMode === "login" ? (
                /* LOGIN FORM */
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs text-stone-500 block">Email Address</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#C2410C]"
                      placeholder="e.g. facility@company.com"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-stone-500 block">Password</label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#C2410C]"
                      placeholder="••••••••"
                    />
                  </div>

                  <div className="bg-stone-50 p-3 rounded-lg border border-stone-200 text-[10px] text-stone-500 space-y-1">
                    <span className="font-bold block uppercase">Demo Credentials</span>
                    <p>🏢 Company Client: <strong className="text-stone-800">client@client.com</strong> / password</p>
                    <p>🛠️ Service Partner: <strong className="text-stone-800">provider@provider.com</strong> / password</p>
                    <p>👑 Admin Desk: <strong className="text-stone-800">admin@admin.com</strong> / password</p>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 bg-[#C2410C] hover:bg-[#9A3412] text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                  >
                    {submitting ? "Signing In..." : "Sign In Account"}
                  </button>
                </form>
              ) : (
                /* SIGNUP FORM */
                <form onSubmit={handleSignup} className="space-y-4">
                  
                  {/* Role switch buttons */}
                  <div className="space-y-1">
                    <label className="text-xs text-stone-500 block">Select Registration Role</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setSignupRole("company")}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                          signupRole === "company"
                            ? "border-[#C2410C] bg-[#FFECE2]/30 text-[#C2410C]"
                            : "border-stone-200 bg-stone-50 text-stone-600"
                        }`}
                      >
                        Company Client
                      </button>
                      <button
                        type="button"
                        onClick={() => setSignupRole("provider")}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                          signupRole === "provider"
                            ? "border-[#C2410C] bg-[#FFECE2]/30 text-[#C2410C]"
                            : "border-stone-200 bg-stone-50 text-stone-600"
                        }`}
                      >
                        Service Provider
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1 col-span-2">
                      <label className="text-xs text-stone-500 block">Company / Business Legal Name</label>
                      <input
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#D97706]"
                        placeholder="e.g. Sterling Facilities Nigeria Ltd"
                      />
                    </div>

                    <div className="space-y-1 col-span-2 sm:col-span-1">
                      <label className="text-xs text-stone-500 block">Email Address</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#D97706]"
                        placeholder="name@business.com"
                      />
                    </div>
                    <div className="space-y-1 col-span-2 sm:col-span-1">
                      <label className="text-xs text-stone-500 block">Password</label>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#D97706]"
                        placeholder="••••••••"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs text-stone-500 block">City</label>
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#D97706]"
                        placeholder="e.g. Ikeja / Lekki"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-stone-500 block">State</label>
                      <select
                        value={state}
                        onChange={(e) => {
                          const selectedState = e.target.value;
                          setState(selectedState);
                          const lgas = NIGERIAN_LOCATIONS[selectedState] || [];
                          if (lgas.length > 0) {
                            setLga(lgas[0]);
                            setSelectedLgas([lgas[0]]);
                          }
                        }}
                        className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#D97706]"
                      >
                        {Object.keys(NIGERIAN_LOCATIONS).map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {signupRole === "company" ? (
                    /* Company Extra details */
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <label className="text-xs text-stone-500 block">Local Government Area (LGA) / District</label>
                        <select
                          value={lga}
                          onChange={(e) => setLga(e.target.value)}
                          className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#D97706]"
                        >
                          {(NIGERIAN_LOCATIONS[state] || []).map((lg) => (
                            <option key={lg} value={lg}>{lg}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs text-stone-500 block">Industry Sector</label>
                        <input
                          type="text"
                          value={industry}
                          onChange={(e) => setIndustry(e.target.value)}
                          className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#D97706]"
                          placeholder="e.g. FinTech, Healthcare, Logistics"
                        />
                      </div>
                    </div>
                  ) : (
                    /* Provider Extra details */
                    <div className="space-y-4 p-4 bg-stone-50 rounded-xl border border-stone-200">
                      <span className="text-[10px] uppercase font-bold text-stone-400 block border-b pb-1">Vetting & Credential Details</span>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1 col-span-2 sm:col-span-1">
                          <label className="text-[10px] text-stone-500 block">CAC Registration RC-Number</label>
                          <input
                            type="text"
                            required
                            value={cacNumber}
                            onChange={(e) => setCacNumber(e.target.value)}
                            className="w-full bg-white border border-stone-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#D97706]"
                            placeholder="e.g. RC-1293849"
                          />
                        </div>

                        <div className="space-y-1 col-span-2 sm:col-span-1">
                          <label className="text-[10px] text-stone-500 block">Years in Operation</label>
                          <select
                            value={yearsInBusiness}
                            onChange={(e) => setYearsInBusiness(e.target.value)}
                            className="w-full bg-white border border-stone-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#D97706]"
                          >
                            <option value="1">1 Year</option>
                            <option value="2">2 Years</option>
                            <option value="3">3 Years</option>
                            <option value="5">5+ Years</option>
                            <option value="10">10+ Years</option>
                          </select>
                        </div>
                      </div>

                      {/* File Upload Zone for CAC Status Document */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] text-stone-500 block font-medium">CAC Status Document/Certificate Upload</label>
                        <div
                          onDragOver={(e) => { e.preventDefault(); setIsDraggingCac(true); }}
                          onDragLeave={() => setIsDraggingCac(false)}
                          onDrop={(e) => {
                            e.preventDefault();
                            setIsDraggingCac(false);
                            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                              setCacDocumentName(e.dataTransfer.files[0].name);
                            }
                          }}
                          className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition ${
                            isDraggingCac
                              ? "border-[#D97706] bg-[#FEF3C7]/10"
                              : "border-stone-300 hover:border-[#D97706] bg-white"
                          }`}
                        >
                          <input
                            type="file"
                            id="cac-upload-input"
                            className="hidden"
                            accept=".pdf,image/*"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                setCacDocumentName(e.target.files[0].name);
                              }
                            }}
                          />
                          <label htmlFor="cac-upload-input" className="cursor-pointer space-y-1 block">
                            <UploadCloud className="w-8 h-8 text-stone-400 mx-auto" />
                            <div className="text-[11px] text-stone-600">
                              <span className="font-semibold text-[#D97706] hover:underline">Click to upload</span> or drag and drop
                            </div>
                            <p className="text-[9px] text-stone-400 font-mono">PDF, PNG, JPG up to 10MB</p>
                          </label>
                        </div>
                        {cacDocumentName && (
                          <div className="flex items-center gap-2 bg-emerald-50 text-emerald-800 border border-emerald-200/50 p-2 rounded-lg text-[10px]">
                            <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span className="font-semibold truncate flex-1">{cacDocumentName}</span>
                            <span className="text-[9px] text-emerald-600 bg-emerald-100/50 px-1.5 py-0.5 rounded font-mono">1.2 MB</span>
                          </div>
                        )}
                      </div>

                      {/* Multi-select Coverage LGAs */}
                      <div className="space-y-1.5 pt-1">
                        <label className="text-[10px] text-stone-500 block font-medium">LGA Coverage Districts (Operating Area in {state})</label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(NIGERIAN_LOCATIONS[state] || []).map((lg) => {
                            const isSelected = selectedLgas.includes(lg);
                            return (
                              <button
                                type="button"
                                key={lg}
                                onClick={() => {
                                  if (isSelected) {
                                    setSelectedLgas(selectedLgas.filter((l) => l !== lg));
                                  } else {
                                    setSelectedLgas([...selectedLgas, lg]);
                                  }
                                }}
                                className={`py-1 px-2 rounded text-[10px] border text-left transition ${
                                  isSelected
                                    ? "bg-[#FEF3C7] border-[#D97706] text-[#B45309] font-bold"
                                    : "bg-white border-stone-200 text-stone-600 hover:bg-stone-50"
                                }`}
                              >
                                {isSelected ? "✓ " : ""} {lg}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Multi-select Service Categories */}
                      <div className="space-y-1.5 pt-1">
                        <label className="text-[10px] text-stone-500 block font-medium">Offered Services (Lookup Category Table)</label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {categories.map((cat) => {
                            const isSelected = selectedCategories.includes(cat);
                            return (
                              <button
                                type="button"
                                key={cat}
                                onClick={() => {
                                  if (isSelected) {
                                    setSelectedCategories(selectedCategories.filter((c) => c !== cat));
                                  } else {
                                    setSelectedCategories([...selectedCategories, cat]);
                                  }
                                }}
                                className={`py-1 px-2 rounded text-[10px] border text-left transition ${
                                  isSelected
                                    ? "bg-[#FEF3C7] border-[#D97706] text-[#B45309] font-bold"
                                    : "bg-white border-stone-200 text-stone-600 hover:bg-stone-50"
                                }`}
                              >
                                {isSelected ? "✓ " : ""} {cat}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 bg-[#D97706] hover:bg-[#B45309] text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                  >
                    {submitting ? "Signing Up..." : "Submit Registration Filing"}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}

        {/* 2. POST MAINTENANCE REQUEST MODAL */}
        {showPostRequestModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-center items-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-[#E7E5E4] rounded-2xl w-full max-w-xl p-6 sm:p-8 space-y-6 shadow-xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center border-b border-stone-100 pb-3">
                <h3 className="font-display font-bold text-stone-900 text-lg">Post Facility Maintenance Request</h3>
                <button
                  onClick={() => setShowPostRequestModal(false)}
                  className="p-1 hover:bg-stone-100 rounded-lg text-stone-400 hover:text-stone-700 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {apiError && (
                <div className="bg-red-50 border border-red-200 text-red-900 p-3 rounded-xl flex items-center gap-2 text-xs">
                  <AlertCircle className="w-4 h-4" />
                  <span>{apiError}</span>
                </div>
              )}

              <form onSubmit={handlePostRequest} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs text-stone-500 block">Request Summary Title</label>
                  <input
                    type="text"
                    required
                    value={newRequestTitle}
                    onChange={(e) => setNewRequestTitle(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2 text-xs focus:outline-none"
                    placeholder="e.g. 150kVA Generator Overheating Repair"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-stone-500 block">Detailed Requirements description</label>
                  <textarea
                    required
                    rows={4}
                    value={newRequestDesc}
                    onChange={(e) => setNewRequestDesc(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-xs focus:outline-none"
                    placeholder="Explain the technical problem, desired checklist, schedule access limits, and specs..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs text-stone-500 block">Service Category</label>
                    <select
                      value={newRequestCategory}
                      onChange={(e) => setNewRequestCategory(e.target.value)}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                    >
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-stone-500 block">Property Category Type</label>
                    <select
                      value={newRequestPropType}
                      onChange={(e) => setNewRequestPropType(e.target.value as PropertyType)}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                    >
                      <option value="office">Office Building</option>
                      <option value="warehouse">Industrial Warehouse</option>
                      <option value="retail">Retail Plaza / Shop</option>
                      <option value="estate">Residential Estate</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-stone-500 block">Estimated Facility Size (SQM)</label>
                    <input
                      type="number"
                      placeholder="e.g. 1500"
                      value={newRequestPropSize}
                      onChange={(e) => setNewRequestPropSize(e.target.value)}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2 text-xs focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-stone-500 block">Frequency Type</label>
                    <select
                      value={newRequestFreq}
                      onChange={(e) => setNewRequestFreq(e.target.value as RequestFrequency)}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                    >
                      <option value="one-off">One-Off Repair Callout</option>
                      <option value="weekly">Weekly Routine Care</option>
                      <option value="monthly">Monthly Preventative Visit</option>
                      <option value="ongoing">Ongoing Contract retainer</option>
                    </select>
                  </div>

                  <div className="space-y-1 col-span-2">
                    <label className="text-xs text-stone-500 block">Corporate Budget range (₦)</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. ₦250,000 - ₦400,000"
                      value={newRequestBudget}
                      onChange={(e) => setNewRequestBudget(e.target.value)}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2 text-xs focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-stone-500 block">Inquiry State</label>
                    <select
                      value={newRequestState}
                      onChange={(e) => {
                        const s = e.target.value;
                        setNewRequestState(s);
                        const lgas = NIGERIAN_LOCATIONS[s] || [];
                        if (lgas.length > 0) {
                          setNewRequestLga(lgas[0]);
                        }
                      }}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#D97706]"
                    >
                      {Object.keys(NIGERIAN_LOCATIONS).map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-stone-500 block">Inquiry Local Government Area (LGA) / District</label>
                    <select
                      value={newRequestLga}
                      onChange={(e) => setNewRequestLga(e.target.value)}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#D97706]"
                    >
                      {(NIGERIAN_LOCATIONS[newRequestState] || []).map((lg) => (
                        <option key={lg} value={lg}>{lg}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1 col-span-2">
                    <label className="text-xs text-stone-500 block">City / Town Neighborhood</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Lekki Phase 1 / Garki Area 11"
                      value={newRequestCity}
                      onChange={(e) => setNewRequestCity(e.target.value)}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#D97706]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-stone-500 block">Preferred Target Start Date</label>
                    <input
                      type="date"
                      value={newRequestStartDate}
                      onChange={(e) => setNewRequestStartDate(e.target.value)}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2 text-xs focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-stone-500 block">Quotes submission deadline</label>
                    <input
                      type="date"
                      value={newRequestDeadline}
                      onChange={(e) => setNewRequestDeadline(e.target.value)}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2 text-xs focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 bg-[#C2410C] hover:bg-[#9A3412] text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                >
                  {submitting ? "Posting..." : "Authorize & Post Inquiry"}
                </button>
              </form>
            </motion.div>
          </div>
        )}

        {/* 3. SUBMIT COMPETITIVE QUOTE MODAL (FOR PROVIDERS) */}
        {showQuoteModal && selectedRequest && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-center items-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-[#E7E5E4] rounded-2xl w-full max-w-md p-6 sm:p-8 space-y-6 shadow-xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center border-b border-stone-100 pb-3">
                <div>
                  <h3 className="font-display font-bold text-stone-900 text-base">Submit Quote Proposal</h3>
                  <span className="text-[10px] text-stone-500 block mt-0.5">Request: {selectedRequest.title}</span>
                </div>
                <button
                  onClick={() => setShowQuoteModal(false)}
                  className="p-1 hover:bg-stone-100 rounded-lg text-stone-400 hover:text-stone-700 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {apiError && (
                <div className="bg-red-50 border border-red-200 text-red-900 p-3 rounded-xl text-xs">
                  {apiError}
                </div>
              )}

              <form onSubmit={handleSubmitQuote} className="space-y-4">
                <div className="grid grid-cols-2 gap-3 bg-stone-50 p-3 rounded-lg text-xs font-mono text-stone-600 border border-stone-200 mb-2">
                  <div>
                    <span className="text-[9px] uppercase block font-sans">Client Budget</span>
                    <strong className="text-stone-900">{selectedRequest.budgetRange}</strong>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase block font-sans">Location</span>
                    <strong className="text-stone-900">{selectedRequest.city}, {selectedRequest.state}</strong>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-stone-500 block">Proposed Price / Estimate Fee (₦)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ₦185,000"
                    value={quotePrice}
                    onChange={(e) => setQuotePrice(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5 text-xs font-mono font-bold text-[#D97706] focus:outline-none focus:ring-1 focus:ring-[#D97706]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-stone-500 block">Price Type Rate</label>
                  <select
                    value={quotePriceType}
                    onChange={(e) => setQuotePriceType(e.target.value as QuotePriceType)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#D97706]"
                  >
                    <option value="fixed">Fixed Price Project Fee</option>
                    <option value="monthly">Monthly Subscription retainer</option>
                    <option value="per-visit">Per-Visit Diagnostic / Service Rate</option>
                  </select>
                </div>

                {/* SITE INSPECTION REQUIRED CHECKBOX */}
                <div className="flex items-start gap-2.5 p-3 bg-amber-50/50 border border-[#FEF3C7] rounded-xl">
                  <input
                    type="checkbox"
                    id="quote-inspection-checkbox"
                    checked={quoteRequiresInspection}
                    onChange={(e) => setQuoteRequiresInspection(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded text-[#D97706] border-stone-300 focus:ring-[#D97706]"
                  />
                  <div className="text-xs">
                    <label htmlFor="quote-inspection-checkbox" className="font-semibold text-stone-800 cursor-pointer block">
                      Requires Physical Site Inspection First
                    </label>
                    <span className="text-[10px] text-stone-500 block mt-0.5 leading-snug">
                      Check this if you require access to the client's corporate physical facilities to conduct diagnostics before completing or executing final pricing.
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-stone-500 block">Proposing Message & Site Prep terms</label>
                  <textarea
                    required
                    rows={4}
                    value={quoteMessage}
                    onChange={(e) => setQuoteMessage(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#D97706]"
                    placeholder="Detail the tools you will deploy, materials covered, quality check promises, and schedule times..."
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-stone-500 block">Proposed Start Date</label>
                  <input
                    type="date"
                    value={quoteStartDate}
                    onChange={(e) => setQuoteStartDate(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#D97706]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 bg-[#D97706] hover:bg-[#B45309] text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                >
                  {submitting ? "Submitting Bid..." : "Submit Proposal Bid"}
                </button>
              </form>
            </motion.div>
          </div>
        )}

        {/* 4. COMPLETE & REVIEW MODAL (FOR COMPANIES ON WIN CONTRACTS) */}
        {showReviewModal && reviewingContract && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-center items-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-[#E7E5E4] rounded-2xl w-full max-w-md p-6 sm:p-8 space-y-6 shadow-xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center border-b border-stone-100 pb-3">
                <div>
                  <h3 className="font-display font-bold text-stone-900 text-base">Complete Service & Leave Review</h3>
                  <span className="text-[10px] text-stone-500 block mt-0.5">Provider: {reviewingContract.providerName}</span>
                </div>
                <button
                  onClick={() => setShowReviewModal(false)}
                  className="p-1 hover:bg-stone-100 rounded-lg text-stone-400 hover:text-stone-700 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCompleteContract} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs text-stone-500 block font-semibold uppercase">Rating Star Score (1-5)</label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setReviewRating(star)}
                        className="p-1 cursor-pointer transition transform hover:scale-110"
                      >
                        <Star
                          className={`w-8 h-8 ${
                            star <= reviewRating
                              ? "fill-amber-400 stroke-amber-400"
                              : "text-stone-200 stroke-stone-300"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-stone-500 block">Written Feedback Review</label>
                  <textarea
                    required
                    rows={4}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-xs focus:outline-none"
                    placeholder="Describe their communication, timing punctuality, technical thoroughness, and standard of completion..."
                  />
                </div>

                <div className="bg-stone-50 p-3 rounded-lg border border-stone-200 text-[10px] text-stone-500">
                  ⚠️ Pressing complete closes this service agreement. The provider rating statistics will be recalculated immediately.
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 bg-[#C2410C] hover:bg-[#9A3412] text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                >
                  {submitting ? "Completing..." : "Complete & File Feedback"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
