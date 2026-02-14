
export interface RSSFeed {
  id: string;
  name: string;
  url: string;
  lastFetchedAt?: string;
  autoFetch: boolean; // New in V3
}

export interface RSSFeedConfig {
  url: string;
  label: string;
  keywords: string;
}

export interface RSSItem {
  title: string;
  link: string;
  pubDate: string;
  description: string;
  author?: string;
  image?: string;
  guid?: string; // Unique Identifier
}

export type PostStatus = 'draft' | 'queued' | 'processing' | 'published' | 'failed';

export interface GeneratedPost {
  id: string;
  originalSource: string;
  content: string;
  imageUri?: string; // New: Support for photo posts
  generatedAt: string;
  status: PostStatus;
  attempts: number;
  lastAttemptAt?: string;
  publishedAt?: string; // Success timestamp
  error?: string;
  flowId?: string; // Link to the Assistant that created this
}

// --- V3 New Types ---

export enum FlowType {
  RSS_POST = 'RSS_POST',
  AI_TOPIC = 'AI_TOPIC',
  IMAGE_CAPTION = 'IMAGE_CAPTION',
  VIDEO_AUTOMATION = 'VIDEO_AUTOMATION',
  WEATHER_POST = 'WEATHER_POST', // New Flow
}

export enum WritingPolicy {
  SUMMARY = 'SUMMARY',
  REWRITE_FB = 'REWRITE_FB',
  CUSTOM = 'CUSTOM',
}

export type JobType = 'RSS_FETCH' | 'AI_GENERATE' | 'FB_PUBLISH' | 'FLOW_EXECUTION' | 'VIDEO_CHECK_STATUS' | 'DAILYMOTION_UPLOAD';
export type JobStatus = 'pending' | 'processing' | 'success' | 'failed' | 'cancelled' | 'delayed' | 'skipped';

export interface Job {
  id: string;
  type: JobType;
  payload: any; // JSON string or object
  status: JobStatus;
  scheduledAt: string;
  createdAt: string;
  attempts: number;
  error?: string;
  logId?: string; // Link to execution log
  executionLogs?: string[]; // Detailed step-by-step logs
}

export type AiProvider = 'Gemini' | 'OpenAI' | 'Claude' | 'OpenRouter' | 'Groq';

export interface AiConfig {
  id: string;
  configName: string; // Renamed from 'name' to match requirements
  provider: AiProvider;
  model: string;
  apiKey: string;
  baseUrl?: string; // New: Support for custom endpoints (Groq/OpenRouter)
}

export interface FBPageConfig {
  id: string;
  label: string;
  pageId: string;
  accessToken: string;
}

export enum SocialPlatform {
  FACEBOOK = 'FACEBOOK',
  X = 'X',
  INSTAGRAM = 'INSTAGRAM',
  YOUTUBE = 'YOUTUBE',
  DAILYMOTION = 'DAILYMOTION',
  TIKTOK = 'TIKTOK',
}

export interface SocialMediaAccount {
  id: string;
  platform: SocialPlatform;
  accountName: string;
  handle: string;
  accessToken: string;
  pageId?: string;
  profilePictureUrl?: string;
  // YouTube / OAuth2 Specific
  clientId?: string;
  clientSecret?: string;
  refreshToken?: string;
  tokenExpiryDate?: number; // Milliseconds timestamp when token expires
  // X (Twitter) OAuth 1.0a Specific
  xApiKey?: string;
  xApiSecret?: string;
  xAccessToken?: string;
  xAccessTokenSecret?: string;
  // Dailymotion (Password Grant)
  dmUsername?: string;
  dmPassword?: string;
}

export type ImageProvider = 'Cloudflare' | 'OpenRouter' | 'Leonardo.Ai' | 'HuggingFace' | 'Flux' | 'DallE3' | 'ComfyUI' | 'Nvidia';

export interface ImageGenConfig {
  id: string;
  label: string;
  provider: ImageProvider;
  workerUrl?: string; // Optional, mainly for Cloudflare/ComfyUI
  apiKey: string;
  model?: string; // Support for Flux model/HuggingFace repo/Nvidia model
}

export const CLOUDFLARE_MODELS = {
  "@cf/stabilityai/stable-diffusion-xl-base-1.0": "Classic SDXL",
  "@cf/bytedance/stable-diffusion-xl-lightning": "Fast SDXL",
  "@cf/lykon/dreamshaper-8-lcm": "Anime/Art Style",
  "@cf/black-forest-labs/flux-1-schnell": "Flux Schnell (Ultra Fast)"
};

export interface ImageCaptionConfig {
  // Source Details (AI Topic-like inputs for image generation prompt)
  systemPrompt: string;      // Similar to AI Topic System Prompt
  niche: string;             // Similar to AI Topic Niche
  imageStyle: string;        // New: Text input for the desired image style (e.g., 'Watercolor', 'Cyberpunk')
  imageSize: string;         // New: Dropdown/Picker for image dimensions (e.g., '1024x1024', '16:9')

  // Template Option (The core post configuration)
  generateCaption: boolean;  // New: Checkbox/Toggle for "Generate caption along with image"
  captionInstruction?: string; // Optional: Instruction for caption generation if 'generateCaption' is true
}

// --- Video Automation Types (New) ---

export interface IdeaHistoryItem {
  id: string;
  flowId: string;
  concept: string;
  timestamp: string;
}

export type VideoModuleType = 'story-reel' | 'short-video' | 'fact-image' | 'quiz' | 'text-story';

export interface VideoAutomationConfig {
  module: VideoModuleType;

  // Stage 1 Config (Topic & Logic)
  niche: string;
  nicheDetails: string; // Context for uniqueness logic

  // Prompt Configuration
  topicPromptType: 'TEMPLATE' | 'CUSTOM';
  topicSystemPrompt: string; // The selected template ID or custom text
  scriptPromptType: 'TEMPLATE' | 'CUSTOM';
  scriptSystemPrompt: string; // The selected template ID or custom text

  // Stage 2 Config (Style preferences - Moved to Step 3 in UI)
  voice?: string;          // Main voice
  voiceB?: string;         // Secondary voice (Text Story)
  style?: string;          // Image Style (Story/Fact)
  music?: string;          // Short Video Music tag
  sceneCount?: number;     // Short Video / Quiz count
  duration?: number;       // Fact Image duration
  country?: string;        // Trends
  personA?: string;        // Text Story: Sender A Name (e.g. "Me")
  personB?: string;        // Text Story: Sender B Name (e.g. "Mom")
  tone?: string;           // Text Story: Tone (funny, emotional, shock, romantic)

  aiConfigId?: string;     // Specific AI Model
}

export interface WeatherAutomationConfig {
  countryCode: string;
  language: string; // 'en' | 'bn'
  postType: 'DAILY_SUMMARY' | 'VIRAL_ALERT'; // Legacy (keeping for backward compat)

  // New Customization Fields
  forecastDays?: 1 | 3 | 7;
  reportTemplate?: 'DIVISIONAL_TABLE' | 'DETAILED_REPORT' | 'FLASH_UPDATE' | 'VIRAL_ALERT';
  useCustomPrompt?: boolean;
  customSystemPrompt?: string;
  aiConfigId?: string; // Optional specific AI for this flow
}

export interface FlowConfig {
  id: string;
  name: string;
  sourceType: 'RSS' | 'AI_TOPIC' | 'MANUAL' | 'IMAGE_CAPTION' | 'VIDEO_AUTOMATION' | 'WEATHER_POST';
  isActive: boolean;

  // Step 1: Identity & Credentials
  targetPageId: string; // Legacy: single account (backward compat)
  targetPageIds?: string[]; // NEW: multi-account support
  aiConfigId?: string; // New field for specific AI config
  imageGenConfigId?: string; // New field for specific Image Gen config
  imageGenModel?: string; // New field: Override model (e.g. specific Cloudflare model)

  // RSS Specific
  // RSS Specific
  rssFeeds: RSSFeedConfig[]; // V3 Multiple Feeds
  maxItemsPerRefresh: number; // Global fetch limit
  minArticlesRequired: number; // Content Threshold (NEW)
  postingOrder: 'RANDOM' | 'NEWEST_FIRST' | 'OLDEST_FIRST'; // Posting Priority (NEW)
  feedAddedTimestamp: number | null; // Post-Setup Filter Timestamp (NEW)
  lastProcessedAt?: number; // Timestamp of the last successfully posted item (Watermark)
  lastProcessedGUID?: string; // GUID of the last successfully posted item (Precision Watermark)

  // Legacy (Keep for compatibility if needed, or remove if fully migrating)
  rssUrl?: string;
  rssFeedURLs?: string[];
  fetchInterval?: '1' | '3' | '6' | '12' | '24';
  keywordFilter?: string;

  // AI Topic Specific
  aiTopicPrompt?: string;
  dailyLimit?: string;
  contentTone?: 'Funny' | 'Formal' | 'Casual' | 'Professional';

  // Image Caption Specific
  imageCaptionConfig?: ImageCaptionConfig;

  // Video Automation Specific (New)
  videoAutomationConfig?: VideoAutomationConfig;

  // Weather Automation Specific (New)
  weatherConfig?: WeatherAutomationConfig;

  // Step 3: Transformation
  // Updated with new AI_TOPIC options
  rewritePolicy: 'NONE' | 'RSS_AI_WRITE' | 'RSS_WEBREWRITE' | 'RSS_CUSTOM_PROMPT' | 'SUMMARIZE' | 'FULL_REWRITE' | 'AI_DIRECT' | 'AI_REFINE' | 'AI_POLISH';
  customAiPrompt?: string; // New field for custom prompt text
  postTemplate?: string;
  hashtagStrategy: 'AUTO' | 'FIXED';
  fixedHashtags?: string;

  // Step 4: Schedule
  scheduleFrequency: 'Daily' | 'Weekly' | 'Hourly' | 'EVENT_DRIVEN';
  postingTime: string; // Used for single time or interval description
  fixedTimes?: string[]; // New: For multiple daily fixed slots (AI_TOPIC)
  errorPolicy: 'RETRY' | 'SKIP';

  // Quiet Hours Override
  enableQuietHours?: boolean;
  postingWindowStart?: string;
  postingWindowEnd?: string;

  // Fallback
  fallbackAction?: 'MOVE_TO_REVIEW' | 'NOTIFY_SKIP';
}

export interface LogEntry {
  id: string;
  timestamp: string;
  flowName: string;
  modelUsed: string;
  status: 'SUCCESS' | 'SKIPPED' | 'FAILED' | 'DELAYED';
  reason: string;
  platform: 'Facebook' | 'Gemini' | 'Scheduler';
}

export interface AppSettings {
  // Legacy support (keeps app working until full migration)
  geminiApiKey: string;

  // New Multi-Model Config
  aiConfigs: AiConfig[];
  imageGenConfigs: ImageGenConfig[];

  // Facebook
  fbAppId?: string; // Facebook App ID for Resumable Upload API
  fbPageId: string; // Active/Default Page ID
  fbAccessToken: string; // Active/Default Token
  // fbPages: FBPageConfig[]; // Deprecated
  socialMediaAccounts: SocialMediaAccount[]; // New Unified List

  enableBackgroundWorker: boolean;
  maxPostsPerDay: number;
  retryIntervalMinutes: number;

  // Theme
  theme: 'light' | 'dark' | 'system';

  // Automation V3
  enableAutomation: boolean;
  enableNotifications?: boolean; // New: Notification Toggle
  postingWindowStart: string; // Format "HH:mm" (e.g., "09:00")
  postingWindowEnd: string;   // Format "HH:mm" (e.g., "17:00")
  autoGenerateFromRSS: boolean;
  autoPublish: boolean;       // If true, AI gen posts go straight to publish queue
  autoTopics: string[];       // List of topics for AI to auto-generate

  // Global Timezone
  timeZone: string;

  // NCAKit Video API
  ncaApiUrl: string;
  // FastAPI Backend URL
  backendUrl: string;
  dedicatedServerMode?: boolean;
  voiceAlerts?: boolean;
  appSecretKey?: string; // Shared secret for Backend Auth (X-App-Secret)

  // HuggingFace Cloud Storage
  hfToken?: string;
  hfRepo?: string;

}

export const DEFAULT_SETTINGS: AppSettings = {
  geminiApiKey: '',
  aiConfigs: [],
  imageGenConfigs: [],
  fbAppId: '',
  fbPageId: '',
  fbAccessToken: '',
  socialMediaAccounts: [],
  enableBackgroundWorker: false,
  maxPostsPerDay: 5,
  retryIntervalMinutes: 10,

  theme: 'system',

  enableAutomation: false,
  enableNotifications: false, // Default off
  postingWindowStart: '09:00',
  postingWindowEnd: '18:00',
  autoGenerateFromRSS: false,
  autoPublish: false,
  autoTopics: [],

  timeZone: 'Asia/Dhaka', // Default per requirements

  ncaApiUrl: '',
  backendUrl: 'http://localhost:8000', // Default backend URL
  dedicatedServerMode: false,
  voiceAlerts: false,
  hfToken: '',
  hfRepo: '',
};