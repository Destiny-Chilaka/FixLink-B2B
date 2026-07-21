export type UserRole = "company" | "provider" | "admin";

export interface PortfolioItem {
  photoUrl: string;
  caption: string;
}

export interface User {
  id: string;
  email: string;
  role: UserRole;
  companyName: string;
  // Company-specific
  industry?: string;
  city?: string;
  state?: string;
  lga?: string; // Local Government Area / District
  // Provider-specific
  cacNumber?: string;
  cacDocumentName?: string; // Uploaded certificate file name
  yearsInBusiness?: number;
  serviceCategories?: string[];
  coverageCities?: string[];
  coverageStates?: string[];
  coverageLgas?: string[]; // Coverage Local Government Areas / Districts
  verified?: boolean;
  description?: string;
  portfolio?: PortfolioItem[];
  rating?: number;
  reviewCount?: number;
}

export type PropertyType = "office" | "warehouse" | "retail" | "estate";
export type RequestFrequency = "one-off" | "weekly" | "monthly" | "ongoing";
export type RequestStatus = "open" | "quoting" | "awarded" | "completed";

export interface MaintenanceRequest {
  id: string;
  companyId: string;
  companyName: string;
  title: string;
  description: string;
  serviceCategory: string;
  propertyType: PropertyType;
  propertySize: number; // in sqm
  frequency: RequestFrequency;
  budgetRange: string;
  city: string;
  state: string;
  lga: string; // Drilled down Local Government Area
  preferredStartDate: string;
  quoteDeadline: string;
  status: RequestStatus;
}

export type QuotePriceType = "fixed" | "monthly" | "per-visit";
export type QuoteStatus = "pending" | "accepted" | "rejected";

export interface Quote {
  id: string;
  requestId: string;
  providerId: string;
  providerName: string;
  providerRating: number;
  providerReviewCount: number;
  price: number;
  priceType: QuotePriceType;
  message: string;
  proposedStartDate: string;
  status: QuoteStatus;
  requiresInspection: boolean; // Flag if quote requires physical site inspection first
}

export interface Contract {
  id: string;
  requestId: string;
  quoteId: string;
  companyId: string;
  companyName: string;
  providerId: string;
  providerName: string;
  price: number;
  priceType: QuotePriceType;
  status: "active" | "completed";
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  requestId: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
}

export interface Review {
  id: string;
  providerId: string;
  companyId: string;
  companyName: string;
  rating: number;
  comment: string;
  createdAt: string;
}
