import { sqliteTable, integer, real, text, index } from "drizzle-orm/sqlite-core";

// ─── Users ────────────────────────────────────────────────────────────────────
export const users = sqliteTable("users", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  openId: text("openId").notNull().unique(),
  name: text("name"),
  email: text("email"),
  passwordHash: text("passwordHash"),
  loginMethod: text("loginMethod"),
  role: text("role", { enum: ["user", "admin"] }).default("user").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  lastSignedIn: integer("lastSignedIn", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── News Agencies ────────────────────────────────────────────────────────────
export const newsAgencies = sqliteTable("news_agencies", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  nameAr: text("nameAr"),
  country: text("country").notNull(),
  region: text("region").notNull().default("MENA"),
  website: text("website"),
  rssFeeds: text("rssFeeds", { mode: "json" }).$type<string[]>(),
  apiEndpoint: text("apiEndpoint"),
  language: text("language").default("en"),
  languages: text("languages", { mode: "json" }).$type<string[]>(),
  type: text("type", { enum: ["state", "independent", "international", "digital", "broadcast", "wire"] }).default("independent"),
  bias: text("bias", { enum: ["left", "center-left", "center", "center-right", "right", "state"] }).default("center"),
  reliability: integer("reliability").default(70),
  monthlyVisitors: integer("monthlyVisitors", { mode: "number" }),
  founded: integer("founded"),
  logoUrl: text("logoUrl"),
  description: text("description"),
  categories: text("categories", { mode: "json" }).$type<string[]>(),
  isActive: integer("isActive", { mode: "boolean" }).default(true),
  lastCrawled: integer("lastCrawled", { mode: "timestamp" }),
  crawlFrequency: integer("crawlFrequency").default(30), // minutes
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_region").on(t.region),
  index("idx_country").on(t.country),
]);

export type NewsAgency = typeof newsAgencies.$inferSelect;
export type InsertNewsAgency = typeof newsAgencies.$inferInsert;

// ─── Facilities ───────────────────────────────────────────────────────────────
export const facilities = sqliteTable("facilities", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  nameAr: text("nameAr"),
  nameAlias: text("nameAlias"),
  type: text("type").notNull(),
  country: text("country").notNull(),
  region: text("region").default("MENA"),
  city: text("city"),
  address: text("address"),
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
  description: text("description"),
  operator: text("operator"),
  owner: text("owner"),
  capacity: text("capacity"),
  area: text("area"),
  personnel: text("personnel"),
  operationalSince: text("operationalSince"),
  estimatedValue: text("estimatedValue"),
  status: text("status").default("active"),
  threatLevel: text("threatLevel").default("low"),
  importance: integer("importance").default(5),
  tags: text("tags", { mode: "json" }).$type<string[]>(),
  metadata: text("metadata", { mode: "json" }).$type<Record<string, unknown>>(),
  externalIds: text("externalIds", { mode: "json" }).$type<Record<string, string>>(),
  primarySourceUrl: text("primarySourceUrl"),
  primarySourceName: text("primarySourceName"),
  primarySourceType: text("primarySourceType").default("manual_entry"),
  verificationStatus: text("verificationStatus").default("unverified"),
  verifiedAt: integer("verifiedAt", { mode: "timestamp" }),
  verifiedBy: text("verifiedBy"),
  verificationNotes: text("verificationNotes"),
  approvalStatus: text("approvalStatus").default("approved"),
  submittedBy: text("submittedBy"),
  approvedBy: text("approvedBy"),
  approvedAt: integer("approvedAt", { mode: "timestamp" }),
  rejectionReason: text("rejectionReason"),
  notes: text("notes"),
  auditLog: text("auditLog"),
  lastIncident: integer("lastIncident", { mode: "timestamp" }),
  newsCount: integer("newsCount").default(0),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_type").on(t.type),
  index("idx_country_fac").on(t.country),
  index("idx_region_fac").on(t.region),
  index("idx_fac_approval").on(t.approvalStatus),
  index("idx_fac_verification").on(t.verificationStatus),
]);

export type Facility = typeof facilities.$inferSelect;
export type InsertFacility = typeof facilities.$inferInsert;

// ─── Facility Sources ─────────────────────────────────────────────────────────
export const facilitySources = sqliteTable("facility_sources", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  facilityId: integer("facilityId").notNull(),
  sourceUrl: text("sourceUrl").notNull(),
  sourceName: text("sourceName").notNull(),
  sourceType: text("sourceType").default("other"),
  confirmsFields: text("confirmsFields"),
  accessedAt: integer("accessedAt", { mode: "timestamp" }).$defaultFn(() => new Date()),
  publicationDate: text("publicationDate"),
  authorOrg: text("authorOrg"),
  reliability: integer("reliability").default(70),
  notes: text("notes"),
  addedBy: text("addedBy"),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_fac_src_facility").on(t.facilityId),
  index("idx_fac_src_type").on(t.sourceType),
]);

export type FacilitySource = typeof facilitySources.$inferSelect;
export type InsertFacilitySource = typeof facilitySources.$inferInsert;

// ─── Facility Candidates ──────────────────────────────────────────────────────
export const facilityCandidates = sqliteTable("facility_candidates", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  nameAr: text("nameAr"),
  nameAlias: text("nameAlias"),
  type: text("type").notNull(),
  country: text("country").notNull(),
  region: text("region").default("MENA"),
  city: text("city"),
  address: text("address"),
  latitude: real("latitude"),
  longitude: real("longitude"),
  description: text("description"),
  operator: text("operator"),
  owner: text("owner"),
  capacity: text("capacity"),
  area: text("area"),
  personnel: text("personnel"),
  operationalSince: text("operationalSince"),
  estimatedValue: text("estimatedValue"),
  status: text("status").default("active"),
  threatLevel: text("threatLevel").default("low"),
  importance: integer("importance").default(5),
  tags: text("tags", { mode: "json" }).$type<string[]>(),
  externalIds: text("externalIds", { mode: "json" }).$type<Record<string, string>>(),
  sourceUrl: text("sourceUrl"),
  sourceName: text("sourceName"),
  sourceType: text("sourceType").default("manual_entry"),
  discoveryMethod: text("discoveryMethod").default("manual_entry"),
  discoveryQuery: text("discoveryQuery"),
  rawData: text("rawData"),
  confidenceScore: real("confidenceScore").default(0.5),
  groundingStatus: text("groundingStatus").default("unverified"),
  groundingNotes: text("groundingNotes"),
  reviewStatus: text("reviewStatus").default("pending"),
  submittedBy: text("submittedBy"),
  reviewedBy: text("reviewedBy"),
  reviewedAt: integer("reviewedAt", { mode: "timestamp" }),
  reviewNotes: text("reviewNotes"),
  approvedFacilityId: integer("approvedFacilityId"),
  reenrichmentTriggered: integer("reenrichmentTriggered", { mode: "boolean" }).default(false),
  reenrichmentJobId: integer("reenrichmentJobId"),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_cand_review").on(t.reviewStatus),
  index("idx_cand_country").on(t.country),
  index("idx_cand_type").on(t.type),
  index("idx_cand_method").on(t.discoveryMethod),
]);

export type FacilityCandidate = typeof facilityCandidates.$inferSelect;
export type InsertFacilityCandidate = typeof facilityCandidates.$inferInsert;

// ─── Facility Enrichment Jobs ─────────────────────────────────────────────────
export const facilityEnrichmentJobs = sqliteTable("facility_enrichment_jobs", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  facilityId: integer("facilityId").notNull(),
  facilityName: text("facilityName").notNull(),
  status: text("status", { enum: ["pending", "running", "completed", "failed"] }).default("pending"),
  articlesScanned: integer("articlesScanned").default(0),
  linksCreated: integer("linksCreated").default(0),
  errorMessage: text("errorMessage"),
  startedAt: integer("startedAt", { mode: "timestamp" }),
  completedAt: integer("completedAt", { mode: "timestamp" }),
  triggeredBy: text("triggeredBy"),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_enrich_facility").on(t.facilityId),
  index("idx_enrich_status").on(t.status),
]);

export type FacilityEnrichmentJob = typeof facilityEnrichmentJobs.$inferSelect;
export type InsertFacilityEnrichmentJob = typeof facilityEnrichmentJobs.$inferInsert;

// ─── Articles ─────────────────────────────────────────────────────────────────
export const articles = sqliteTable("articles", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  titleAr: text("titleAr"),
  content: text("content"),
  summary: text("summary"),
  url: text("url").notNull().unique(),
  imageUrl: text("imageUrl"),
  agencyId: integer("agencyId").notNull(),
  author: text("author"),
  publishedAt: integer("publishedAt", { mode: "timestamp" }).notNull(),
  crawledAt: integer("crawledAt", { mode: "timestamp" }).$defaultFn(() => new Date()),
  language: text("language").default("en"),
  country: text("country"),
  region: text("region").default("MENA"),
  categories: text("categories", { mode: "json" }).$type<string[]>(),
  topics: text("topics", { mode: "json" }).$type<string[]>(),
  sentiment: text("sentiment").default("neutral"),
  sentimentScore: real("sentimentScore").default(0),
  importance: integer("importance").default(5),
  isBreaking: integer("isBreaking", { mode: "boolean" }).default(false),
  isTrending: integer("isTrending", { mode: "boolean" }).default(false),
  viewCount: integer("viewCount").default(0),
  shareCount: integer("shareCount").default(0),
  replicatedFrom: integer("replicatedFrom"),
  replicationCount: integer("replicationCount").default(0),
  keywords: text("keywords", { mode: "json" }).$type<string[]>(),
  entitiesJson: text("entitiesJson"),
  storageKey: text("storageKey"),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_agency").on(t.agencyId),
  index("idx_published").on(t.publishedAt),
  index("idx_region_art").on(t.region),
  index("idx_breaking").on(t.isBreaking),
]);

export type Article = typeof articles.$inferSelect;
export type InsertArticle = typeof articles.$inferInsert;

// ─── Article-Facility Links ───────────────────────────────────────────────────
export const articleFacilityLinks = sqliteTable("article_facility_links", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  articleId: integer("articleId").notNull(),
  facilityId: integer("facilityId").notNull(),
  mentionType: text("mentionType").default("general"),
  confidence: real("confidence").default(0.8),
  excerpt: text("excerpt"),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_article_link").on(t.articleId),
  index("idx_facility_link").on(t.facilityId),
]);

export type ArticleFacilityLink = typeof articleFacilityLinks.$inferSelect;

// ─── Crawl Jobs ───────────────────────────────────────────────────────────────
export const crawlJobs = sqliteTable("crawl_jobs", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  agencyId: integer("agencyId").notNull(),
  status: text("status", { enum: ["pending", "running", "completed", "failed"] }).default("pending"),
  startedAt: integer("startedAt", { mode: "timestamp" }),
  completedAt: integer("completedAt", { mode: "timestamp" }),
  articlesFound: integer("articlesFound").default(0),
  articlesNew: integer("articlesNew").default(0),
  errorMessage: text("errorMessage"),
  region: text("region").default("MENA"),
  topics: text("topics", { mode: "json" }).$type<string[]>(),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_agency_job").on(t.agencyId),
  index("idx_status_job").on(t.status),
]);

export type CrawlJob = typeof crawlJobs.$inferSelect;

// ─── User Watchlists ──────────────────────────────────────────────────────────
export const watchlists = sqliteTable("watchlists", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  userId: integer("userId"),
  sessionId: text("sessionId"),
  name: text("name").notNull(),
  regions: text("regions", { mode: "json" }).$type<string[]>(),
  topics: text("topics", { mode: "json" }).$type<string[]>(),
  facilityTypes: text("facilityTypes", { mode: "json" }).$type<string[]>(),
  keywords: text("keywords", { mode: "json" }).$type<string[]>(),
  isActive: integer("isActive", { mode: "boolean" }).default(true),
  notifyOnCritical: integer("notifyOnCritical", { mode: "boolean" }).default(true),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
});

export type Watchlist = typeof watchlists.$inferSelect;

// ─── Notifications ────────────────────────────────────────────────────────────
export const notifications = sqliteTable("notifications", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  articleId: integer("articleId"),
  facilityId: integer("facilityId"),
  type: text("type").notNull(),
  title: text("title").notNull(),
  message: text("message"),
  severity: text("severity").default("info"),
  region: text("region").default("MENA"),
  latitude: real("latitude"),
  longitude: real("longitude"),
  isRead: integer("isRead", { mode: "boolean" }).default(false),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_notif_type").on(t.type),
  index("idx_notif_read").on(t.isRead),
]);

export type Notification = typeof notifications.$inferSelect;

// ─── Saved Investigations ─────────────────────────────────────────────────────
export const investigations = sqliteTable("investigations", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  note: text("note"),
  query: text("query"),
  region: text("region").default("MENA"),
  graphFilter: text("graphFilter", { mode: "json" }).$type<string[]>(),
  nodeCount: integer("nodeCount").default(0),
  edgeCount: integer("edgeCount").default(0),
  topEntities: text("topEntities", { mode: "json" }).$type<{ name: string; type: string; count: number }[]>(),
  topTopics: text("topTopics", { mode: "json" }).$type<{ topic: string; count: number }[]>(),
  topCountries: text("topCountries", { mode: "json" }).$type<{ country: string; count: number }[]>(),
  snapshotJson: text("snapshotJson"),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_inv_created").on(t.createdAt),
]);
export type Investigation = typeof investigations.$inferSelect;
export type InsertInvestigation = typeof investigations.$inferInsert;

// ─── Verified Articles ────────────────────────────────────────────────────────
export const verifiedArticles = sqliteTable("verified_articles", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  articleId: integer("articleId").notNull().unique(),
  verifiedAt: integer("verifiedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  verifiedBy: text("verifiedBy").default("analyst"),
  notes: text("notes"),
  layersData: text("layersData"),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_verified_article").on(t.articleId),
  index("idx_verified_at").on(t.verifiedAt),
]);
export type VerifiedArticle = typeof verifiedArticles.$inferSelect;
export type InsertVerifiedArticle = typeof verifiedArticles.$inferInsert;

// ─── Crawl Missions ───────────────────────────────────────────────────────────
export const crawlMissions = sqliteTable("crawl_missions", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  codename: text("codename"),
  description: text("description"),
  targetAgencyIds: text("targetAgencyIds", { mode: "json" }).$type<number[]>().default([]),
  targetCountries: text("targetCountries", { mode: "json" }).$type<string[]>().default([]),
  targetRegions: text("targetRegions", { mode: "json" }).$type<string[]>().default([]),
  targetTypes: text("targetTypes", { mode: "json" }).$type<string[]>().default([]),
  targetTopics: text("targetTopics", { mode: "json" }).$type<string[]>().default([]),
  cronExpression: text("cronExpression").notNull(),
  intervalMinutes: integer("intervalMinutes"),
  isRecurring: integer("isRecurring", { mode: "boolean" }).default(true),
  priority: text("priority").default("normal"),
  classification: text("classification").default("UNCLASSIFIED"),
  isActive: integer("isActive", { mode: "boolean" }).default(true),
  isRunning: integer("isRunning", { mode: "boolean" }).default(false),
  lastRunAt: integer("lastRunAt", { mode: "timestamp" }),
  nextRunAt: integer("nextRunAt", { mode: "timestamp" }),
  lastRunJobIds: text("lastRunJobIds", { mode: "json" }).$type<number[]>().default([]),
  totalRuns: integer("totalRuns").default(0),
  totalArticlesCollected: integer("totalArticlesCollected").default(0),
  minArticlesPerRun: integer("minArticlesPerRun").default(0),
  createdBy: text("createdBy"),
  createdByCredId: integer("createdByCredId"),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_mission_active").on(t.isActive),
  index("idx_mission_priority").on(t.priority),
]);
export type CrawlMission = typeof crawlMissions.$inferSelect;
export type InsertCrawlMission = typeof crawlMissions.$inferInsert;

// ─── Mission Execution Log ────────────────────────────────────────────────────
export const missionRuns = sqliteTable("mission_runs", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  missionId: integer("missionId").notNull(),
  startedAt: integer("startedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  completedAt: integer("completedAt", { mode: "timestamp" }),
  status: text("status").default("running"),
  agenciesCrawled: integer("agenciesCrawled").default(0),
  articlesFound: integer("articlesFound").default(0),
  articlesNew: integer("articlesNew").default(0),
  errorMessage: text("errorMessage"),
  jobIds: text("jobIds", { mode: "json" }).$type<number[]>().default([]),
  triggeredBy: text("triggeredBy").default("scheduled"),
  triggeredByUser: text("triggeredByUser"),
}, (t) => [
  index("idx_run_mission").on(t.missionId),
  index("idx_run_started").on(t.startedAt),
]);
export type MissionRun = typeof missionRuns.$inferSelect;

// ─── Pipeline Stage Webhooks ──────────────────────────────────────────────────
export const pipelineWebhooks = sqliteTable("pipeline_webhooks", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  stage: text("stage").notNull(),
  url: text("url").notNull(),
  secret: text("secret"),
  threshold: integer("threshold").default(1).notNull(),
  windowSeconds: integer("windowSeconds").default(60).notNull(),
  payloadTemplate: text("payloadTemplate"),
  isEnabled: integer("isEnabled", { mode: "boolean" }).default(true).notNull(),
  lastFiredAt: integer("lastFiredAt", { mode: "timestamp" }),
  totalFired: integer("totalFired").default(0).notNull(),
  lastError: text("lastError"),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_webhook_stage").on(t.stage),
  index("idx_webhook_enabled").on(t.isEnabled),
]);
export type PipelineWebhook = typeof pipelineWebhooks.$inferSelect;
export type InsertPipelineWebhook = typeof pipelineWebhooks.$inferInsert;

// ─── Country Intelligence Data ────────────────────────────────────────────────
export const countryIntelData = sqliteTable("country_intel_data", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  country: text("country").notNull().unique(),
  isoA3: text("isoA3"),
  region: text("region"),
  capital: text("capital"),
  governmentType: text("governmentType"),
  headOfState: text("headOfState"),
  population: integer("population", { mode: "number" }),
  gdpUsd: integer("gdpUsd", { mode: "number" }),
  gdpPerCapita: integer("gdpPerCapita"),
  militaryBudgetUsd: integer("militaryBudgetUsd", { mode: "number" }),
  armedForcesSize: integer("armedForcesSize"),
  threatLevel: text("threatLevel").default("MODERATE"),
  nuclearStatus: text("nuclearStatus").default("none"),
  sanctionsStatus: text("sanctionsStatus"),
  unMemberStatus: text("unMemberStatus").default("Member"),
  keyLeaders: text("keyLeaders", { mode: "json" }).$type<Array<{ role: string; name: string; since?: string }>>(),
  alliances: text("alliances", { mode: "json" }).$type<string[]>(),
  activeConflicts: text("activeConflicts", { mode: "json" }).$type<Array<{ name: string; since: string; type: string; status: string }>>(),
  humanRightsIndex: real("humanRightsIndex"),
  pressFreedomIndex: integer("pressFreedomIndex"),
  corruptionIndex: integer("corruptionIndex"),
  internetFreedom: text("internetFreedom"),
  keyIntelNotes: text("keyIntelNotes"),
  sources: text("sources", { mode: "json" }).$type<Array<{ name: string; url: string; date?: string }>>(),
  lastUpdated: integer("lastUpdated", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_country_intel_country").on(t.country),
  index("idx_country_intel_region").on(t.region),
  index("idx_country_intel_threat").on(t.threatLevel),
]);

export type CountryIntelData = typeof countryIntelData.$inferSelect;
export type InsertCountryIntelData = typeof countryIntelData.$inferInsert;

// ─── SATELLITES ────────────────────────────────────────────────────────────────
export const satellites = sqliteTable("satellites", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  noradId: integer("noradId").notNull().unique(),
  name: text("name").notNull(),
  intlDesignator: text("intlDesignator"),
  tle1: text("tle1").notNull(),
  tle2: text("tle2").notNull(),
  epoch: integer("epoch", { mode: "timestamp" }),
  objectType: text("objectType").default("PAYLOAD"),
  category: text("category"),
  country: text("country"),
  launchDate: text("launchDate"),
  launchSite: text("launchSite"),
  missionDescription: text("missionDescription"),
  operator: text("operator"),
  altitude: real("altitude"),
  inclination: real("inclination"),
  period: real("period"),
  apogee: real("apogee"),
  perigee: real("perigee"),
  eccentricity: real("eccentricity"),
  rcs: text("rcs"),
  decayed: integer("decayed", { mode: "boolean" }).default(false),
  lastUpdated: integer("lastUpdated", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_satellites_norad").on(t.noradId),
  index("idx_satellites_category").on(t.category),
  index("idx_satellites_country").on(t.country),
]);

export type Satellite = typeof satellites.$inferSelect;
export type InsertSatellite = typeof satellites.$inferInsert;

// ─── SURVEILLANCE MISSIONS ────────────────────────────────────────────────────
export const surveillanceMissions = sqliteTable("surveillance_missions", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  codename: text("codename"),
  description: text("description"),
  status: text("status").default("planning").notNull(),
  priority: text("priority").default("medium").notNull(),
  classification: text("classification").default("unclassified").notNull(),
  aoiLat: real("aoiLat"),
  aoiLon: real("aoiLon"),
  aoiRadiusKm: real("aoiRadiusKm"),
  aoiName: text("aoiName"),
  assignedSatellites: text("assignedSatellites", { mode: "json" }).$type<number[]>().default([]),
  startDate: integer("startDate", { mode: "timestamp" }),
  endDate: integer("endDate", { mode: "timestamp" }),
  objectives: text("objectives"),
  notes: text("notes"),
  tags: text("tags", { mode: "json" }).$type<string[]>(),
  createdBy: integer("createdBy"),
  passCount: integer("passCount").default(0),
  lastPassAt: integer("lastPassAt", { mode: "timestamp" }),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_missions_status").on(t.status),
  index("idx_missions_priority").on(t.priority),
  index("idx_missions_created_by").on(t.createdBy),
]);

export type SurveillanceMission = typeof surveillanceMissions.$inferSelect;
export type InsertSurveillanceMission = typeof surveillanceMissions.$inferInsert;

// ─── SIGINT Cameras ──────────────────────────────────────────────────────────
export const sigintCameras = sqliteTable("sigint_cameras", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  externalId: text("externalId").notNull(),
  name: text("name").notNull(),
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
  country: text("country").notNull(),
  countryCode: text("countryCode").notNull(),
  city: text("city"),
  source: text("source").notNull(),
  sourceApi: text("sourceApi").notNull(),
  feedUrl: text("feedUrl").notNull(),
  feedType: text("feedType").default("image"),
  direction: text("direction"),
  road: text("road"),
  isActive: integer("isActive", { mode: "boolean" }).default(true),
  lastVerified: integer("lastVerified", { mode: "timestamp" }),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_cam_country").on(t.countryCode),
  index("idx_cam_source").on(t.source),
  index("idx_cam_active").on(t.isActive),
]);

export type SigintCamera = typeof sigintCameras.$inferSelect;
export type InsertSigintCamera = typeof sigintCameras.$inferInsert;

// ─── Activity Log ────────────────────────────────────────────────────────────
export const activityLog = sqliteTable("activity_log", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  userId: integer("userId"),
  userEmail: text("userEmail"),
  userRole: text("userRole"),
  action: text("action").notNull(),
  target: text("target"),
  details: text("details"),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_activity_user").on(t.userId),
  index("idx_activity_action").on(t.action),
  index("idx_activity_created").on(t.createdAt),
]);

export type ActivityLog = typeof activityLog.$inferSelect;
export type InsertActivityLog = typeof activityLog.$inferInsert;

// ─── Platform Settings ───────────────────────────────────────────────────────
export const platformSettings = sqliteTable("platform_settings", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  description: text("description"),
  updatedBy: integer("updatedBy"),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
});

export type PlatformSetting = typeof platformSettings.$inferSelect;

// ─── Admin Registration Requests ─────────────────────────────────────────────
export const adminRegistrationRequests = sqliteTable("admin_registration_requests", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  email: text("email").notNull(),
  name: text("name"),
  passwordHash: text("passwordHash").notNull(),
  status: text("status").notNull().default("pending"),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  usedKey: text("usedKey"),
  notes: text("notes"),
  requestedAt: integer("requestedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  reviewedAt: integer("reviewedAt", { mode: "timestamp" }),
  reviewedBy: integer("reviewedBy"),
}, (t) => [
  index("idx_admin_req_status").on(t.status),
  index("idx_admin_req_email").on(t.email),
]);

export type AdminRegistrationRequest = typeof adminRegistrationRequests.$inferSelect;
export type InsertAdminRegistrationRequest = typeof adminRegistrationRequests.$inferInsert;

// ─── LLM Quotas ──────────────────────────────────────────────────────────────
export const llmQuotas = sqliteTable("llm_quotas", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull(),
  dailyLimit: integer("dailyLimit").default(50).notNull(),
  monthlyLimit: integer("monthlyLimit").default(1000).notNull(),
  usedToday: integer("usedToday").default(0).notNull(),
  usedThisMonth: integer("usedThisMonth").default(0).notNull(),
  lastDailyReset: integer("lastDailyReset", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  lastMonthlyReset: integer("lastMonthlyReset", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (table) => [
  index("llm_quotas_userId_idx").on(table.userId),
]);

export type LlmQuota = typeof llmQuotas.$inferSelect;
export type InsertLlmQuota = typeof llmQuotas.$inferInsert;

// ─── Super Admin Credentials ──────────────────────────────────────────────────
export const superAdminCredentials = sqliteTable("super_admin_credentials", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  passwordHash: text("passwordHash").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  lastLoginAt: integer("lastLoginAt", { mode: "timestamp" }),
  failedAttempts: integer("failedAttempts").default(0).notNull(),
  lockedUntil: integer("lockedUntil", { mode: "timestamp" }),
});

export type SuperAdminCredential = typeof superAdminCredentials.$inferSelect;
export type InsertSuperAdminCredential = typeof superAdminCredentials.$inferInsert;

// ─── Key History ──────────────────────────────────────────────────────────────
export const keyHistory = sqliteTable("key_history", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  keyValue: text("keyValue").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  expiresAt: integer("expiresAt", { mode: "timestamp" }),
  createdBy: text("createdBy"),
  isActive: integer("isActive", { mode: "boolean" }).default(true).notNull(),
  registrationCount: integer("registrationCount").default(0).notNull(),
  label: text("label"),
}, (t) => [
  index("idx_key_history_active").on(t.isActive),
]);

export type KeyHistoryRecord = typeof keyHistory.$inferSelect;
export type InsertKeyHistoryRecord = typeof keyHistory.$inferInsert;

// ─── User Sessions ────────────────────────────────────────────────────────────
export const userSessions = sqliteTable("user_sessions", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull(),
  sessionDurationMinutes: integer("sessionDurationMinutes").default(180).notNull(),
  lastActivity: integer("lastActivity", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  expiresAt: integer("expiresAt", { mode: "timestamp" }).notNull(),
  isActive: integer("isActive", { mode: "boolean" }).default(true).notNull(),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_user_sessions_userId").on(t.userId),
  index("idx_user_sessions_active").on(t.isActive),
]);

export type UserSession = typeof userSessions.$inferSelect;
export type InsertUserSession = typeof userSessions.$inferInsert;

// ─── Site Content ─────────────────────────────────────────────────────────────
export const siteContent = sqliteTable("site_content", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  type: text("type", { enum: ["text", "url", "boolean", "json"] }).default("text").notNull(),
  section: text("section").notNull(),
  label: text("label"),
  description: text("description"),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedBy: text("updatedBy"),
}, (t) => [
  index("idx_site_content_section").on(t.section),
  index("idx_site_content_key").on(t.key),
]);

export type SiteContent = typeof siteContent.$inferSelect;
export type InsertSiteContent = typeof siteContent.$inferInsert;

// ─── Regions ──────────────────────────────────────────────────────────────────
export const regions = sqliteTable("regions", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  label: text("label").notNull(),
  shortLabel: text("shortLabel"),
  description: text("description"),
  centerLat: real("centerLat").notNull(),
  centerLon: real("centerLon").notNull(),
  defaultZoom: integer("defaultZoom").default(4),
  glCode: text("glCode"),
  hlCode: text("hlCode"),
  ceid: text("ceid"),
  threatLevel: text("threatLevel").default("MODERATE"),
  color: text("color"),
  sortOrder: integer("sortOrder").default(99),
  isActive: integer("isActive", { mode: "boolean" }).default(true),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
});

export type Region = typeof regions.$inferSelect;
export type InsertRegion = typeof regions.$inferInsert;

// ─── Countries ────────────────────────────────────────────────────────────────
export const countries = sqliteTable("countries", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  iso2: text("iso2").notNull().unique(),
  iso3: text("iso3").notNull().unique(),
  region: text("region").notNull(),
  subRegion: text("subRegion"),
  capital: text("capital"),
  lat: real("lat"),
  lon: real("lon"),
  flagEmoji: text("flagEmoji"),
  isActive: integer("isActive", { mode: "boolean" }).default(true),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_countries_region").on(t.region),
  index("idx_countries_iso2").on(t.iso2),
]);

export type Country = typeof countries.$inferSelect;
export type InsertCountry = typeof countries.$inferInsert;

// ─── Topics ───────────────────────────────────────────────────────────────────
export const topics = sqliteTable("topics", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  label: text("label").notNull(),
  description: text("description"),
  color: text("color"),
  icon: text("icon"),
  sortOrder: integer("sortOrder").default(99),
  isActive: integer("isActive", { mode: "boolean" }).default(true),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
});

export type Topic = typeof topics.$inferSelect;
export type InsertTopic = typeof topics.$inferInsert;

// ─── Google News Topics ───────────────────────────────────────────────────────
export const googleNewsTopics = sqliteTable("google_news_topics", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  region: text("region").notNull(),
  label: text("label").notNull(),
  query: text("query").notNull(),
  category: text("category"),
  sortOrder: integer("sortOrder").default(99),
  isActive: integer("isActive", { mode: "boolean" }).default(true),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_gnt_region").on(t.region),
]);

export type GoogleNewsTopic = typeof googleNewsTopics.$inferSelect;
export type InsertGoogleNewsTopic = typeof googleNewsTopics.$inferInsert;

// ─── Region Hotspots ─────────────────────────────────────────────────────────
export const regionHotspots = sqliteTable("region_hotspots", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  region: text("region").notNull(),
  name: text("name"),
  lat: real("lat").notNull(),
  lon: real("lon").notNull(),
  intensity: real("intensity").default(0.8),
  threatLevel: text("threatLevel").default("HIGH"),
  description: text("description"),
  isActive: integer("isActive", { mode: "boolean" }).default(true),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_hotspots_region").on(t.region),
]);

export type RegionHotspot = typeof regionHotspots.$inferSelect;
export type InsertRegionHotspot = typeof regionHotspots.$inferInsert;

// ─── Threat Levels ────────────────────────────────────────────────────────────
export const threatLevels = sqliteTable("threat_levels", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  label: text("label").notNull(),
  description: text("description"),
  color: text("color").notNull(),
  hexInt: text("hexInt"),
  bgClass: text("bgClass"),
  textClass: text("textClass"),
  borderClass: text("borderClass"),
  sortOrder: integer("sortOrder").default(99),
  isActive: integer("isActive", { mode: "boolean" }).default(true),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
});

export type ThreatLevel = typeof threatLevels.$inferSelect;
export type InsertThreatLevel = typeof threatLevels.$inferInsert;

// ─── Population Data ──────────────────────────────────────────────────────────
export const populationData = sqliteTable("population_data", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  country: text("country").notNull(),
  iso3: text("iso3"),
  region: text("region").notNull(),
  population: integer("population", { mode: "number" }).notNull(),
  displaced: integer("displaced", { mode: "number" }).default(0),
  refugees: integer("refugees", { mode: "number" }).default(0),
  idps: integer("idps", { mode: "number" }).default(0),
  urbanPct: real("urbanPct"),
  gdpPerCapita: real("gdpPerCapita"),
  hdi: real("hdi"),
  conflictLevel: text("conflictLevel").default("low"),
  dataYear: integer("dataYear").default(2024),
  sources: text("sources", { mode: "json" }).$type<string[]>(),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_popdata_region").on(t.region),
  index("idx_popdata_country").on(t.country),
]);

export type PopulationData = typeof populationData.$inferSelect;
export type InsertPopulationData = typeof populationData.$inferInsert;

// ─── UN Sources ───────────────────────────────────────────────────────────────
export const unSources = sqliteTable("un_sources", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  url: text("url").notNull(),
  category: text("category"),
  type: text("type"),
  region: text("region").default("Global"),
  dataTypes: text("dataTypes", { mode: "json" }).$type<string[]>(),
  updateFreq: text("updateFreq"),
  verified: integer("verified", { mode: "boolean" }).default(true),
  apiAvailable: integer("apiAvailable", { mode: "boolean" }).default(false),
  apiUrl: text("apiUrl"),
  description: text("description"),
  sortOrder: integer("sortOrder").default(99),
  isActive: integer("isActive", { mode: "boolean" }).default(true),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_unsources_region").on(t.region),
  index("idx_unsources_category").on(t.category),
]);

export type UnSource = typeof unSources.$inferSelect;
export type InsertUnSource = typeof unSources.$inferInsert;

// ─── Narratives ───────────────────────────────────────────────────────────────
export const narratives = sqliteTable("narratives", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  description: text("description").notNull(),
  region: text("region").notNull(),
  category: text("category").notNull(),
  status: text("status").default("active").notNull(),
  threatLevel: text("threatLevel").default("medium").notNull(),
  originCountry: text("originCountry"),
  targetCountries: text("targetCountries", { mode: "json" }).$type<string[]>().default([]),
  linkedFacilityIds: text("linkedFacilityIds", { mode: "json" }).$type<number[]>().default([]),
  linkedAgencyIds: text("linkedAgencyIds", { mode: "json" }).$type<number[]>().default([]),
  knownAuthors: text("knownAuthors", { mode: "json" }).$type<string[]>().default([]),
  knownPublishers: text("knownPublishers", { mode: "json" }).$type<string[]>().default([]),
  firstDetected: integer("firstDetected", { mode: "timestamp" }).notNull(),
  lastSeen: integer("lastSeen", { mode: "timestamp" }).notNull(),
  articleCount: integer("articleCount").default(0),
  confidence: real("confidence").default(0.5),
  tags: text("tags", { mode: "json" }).$type<string[]>().default([]),
  analystNotes: text("analystNotes"),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_narratives_region").on(t.region),
  index("idx_narratives_status").on(t.status),
  index("idx_narratives_category").on(t.category),
]);

export type Narrative = typeof narratives.$inferSelect;
export type InsertNarrative = typeof narratives.$inferInsert;

// ─── Upgrade Click Tracking ───────────────────────────────────────────────────
export const upgradeClicks = sqliteTable("upgrade_clicks", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  portal: text("portal").notNull(),
  userAgent: text("userAgent"),
  referrer: text("referrer"),
  clickedAt: integer("clickedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
});

export type UpgradeClick = typeof upgradeClicks.$inferSelect;

// ─── Narrative Investigations ─────────────────────────────────────────────────
export const narrativeInvestigations = sqliteTable("narrative_investigations", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  narrativeId: integer("narrativeId").notNull(),
  hypothesis: text("hypothesis").notNull(),
  verdict: text("verdict").notNull(),
  confidence: real("confidence").notNull(),
  reasoning: text("reasoning"),
  supportingEvidence: text("supportingEvidence", { mode: "json" }).$type<string[]>(),
  counterEvidence: text("counterEvidence", { mode: "json" }).$type<string[]>(),
  attributes: text("attributes", { mode: "json" }).$type<Record<string, string>>(),
  analystId: text("analystId"),
  analystName: text("analystName"),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_narr_inv_narrative").on(t.narrativeId),
  index("idx_narr_inv_created").on(t.createdAt),
]);

export type NarrativeInvestigation = typeof narrativeInvestigations.$inferSelect;
export type InsertNarrativeInvestigation = typeof narrativeInvestigations.$inferInsert;

// ─── Header Prefs ─────────────────────────────────────────────────────────────
export const headerPrefs = sqliteTable("header_prefs", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  page: text("page").notNull().unique(),
  prefs: text("prefs", { mode: "json" }).notNull().$type<unknown[]>(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedBy: text("updatedBy"),
});

export type HeaderPrefsRow = typeof headerPrefs.$inferSelect;
export type InsertHeaderPrefsRow = typeof headerPrefs.$inferInsert;

// ─── Waiting List ─────────────────────────────────────────────────────────────
export const waitingList = sqliteTable("waiting_list", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  company: text("company"),
  phone: text("phone"),
  role: text("role", { enum: ["analyst", "admin"] }).default("analyst"),
  contribution: text("contribution"),
  status: text("status", { enum: ["pending", "approved", "rejected"] }).default("pending"),
  notes: text("notes"),
  createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_waiting_list_email").on(t.email),
  index("idx_waiting_list_status").on(t.status),
]);

export type WaitingList = typeof waitingList.$inferSelect;
export type InsertWaitingList = typeof waitingList.$inferInsert;

// ─── Narrative Article Links ──────────────────────────────────────────────────
export const narrativeArticleLinks = sqliteTable("narrative_article_links", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  narrativeId: integer("narrativeId").notNull(),
  articleId: integer("articleId").notNull(),
  relevanceScore: real("relevanceScore").default(0.5),
  matchedKeywords: text("matchedKeywords", { mode: "json" }).$type<string[]>(),
  matchedEntities: text("matchedEntities", { mode: "json" }).$type<string[]>(),
  supportType: text("supportType").default("SUPPORT"),
  llmReasoning: text("llmReasoning"),
  addedAt: integer("addedAt", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [
  index("idx_nal_narrative").on(t.narrativeId),
  index("idx_nal_article").on(t.articleId),
]);

export type NarrativeArticleLink = typeof narrativeArticleLinks.$inferSelect;
export type InsertNarrativeArticleLink = typeof narrativeArticleLinks.$inferInsert;
