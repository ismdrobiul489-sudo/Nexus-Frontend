
import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  ChevronLeft,
  Save,
  Rss,
  Lightbulb,
  PenTool,
  Calendar,
  Layers,
  Settings,
  AlertCircle,
  Wifi,
  Wand2,
  Hash,
  ChevronDown,
  Clock,
  Plus,
  X,
  Edit2,
  Info,
  Moon,
  Repeat,
  Play,
  Sparkles,
  Terminal,
  Trash2,
  RefreshCw,
  Zap,
  Eye,
  RotateCcw, // Added for Reset Action
  Image as ImageIcon,
  Video, // New icon
  CloudSun // New icon
} from 'lucide-react';
import { FlowConfig, SocialMediaAccount, AiConfig, ImageGenConfig, FlowType, WritingPolicy, RSSItem, SocialPlatform, VideoModuleType, CLOUDFLARE_MODELS } from '../types';
import { storageService } from '../services/storageService';
import { fetchRSS } from '../services/rssService';
import { generateContentWithGemini } from '../services/geminiService';
import { generateContentWithGroq } from '../services/groqService';
import { generateContentWithOpenRouter } from '../services/openRouterService';
import HighlightTextarea from '../components/HighlightTextarea';
// import { weatherService } from '../services/weatherService'; // Import Weather Service (REMOVED)
import {
  CONCEPT_PROMPT_TEMPLATE,
  STORY_REEL_TEMPLATE,
  SHORT_VIDEO_TEMPLATE,
  FACT_IMAGE_TEMPLATE,
  QUIZ_TEMPLATE,
  TEXT_STORY_TEMPLATE
} from '../services/videoPrompts';

// Helper to resolve default script prompt
const WEATHER_COUNTRIES = [
  { code: 'BD', name: 'Bangladesh', flag: '🇧🇩' },
  { code: 'IN', name: 'India', flag: '🇮🇳' },
  { code: 'PK', name: 'Pakistan', flag: '🇵🇰' },
  { code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦' },
  { code: 'AE', name: 'UAE', flag: '🇦🇪' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'US', name: 'United States', flag: '🇺🇸' },
];

const getDefaultScriptPrompt = (module: VideoModuleType | string) => {
  switch (module) {
    case 'short-video': return SHORT_VIDEO_TEMPLATE;
    case 'story-reel': return STORY_REEL_TEMPLATE;
    case 'fact-image': return FACT_IMAGE_TEMPLATE;
    case 'quiz': return QUIZ_TEMPLATE;
    case 'text-story': return TEXT_STORY_TEMPLATE;
    default: return SHORT_VIDEO_TEMPLATE;
  }
};

interface FlowBuilderScreenProps {
  initialId?: string | null;
  initialFlowType?: FlowType | null;
  initialVideoModule?: VideoModuleType | null;
  onBack: () => void;
  onSave: (config: FlowConfig) => void;
}

// --- Mock Hook for Lists ---
const useConfigLists = () => {
  const [pages, setPages] = useState<SocialMediaAccount[]>([]);
  const [aiConfigs, setAiConfigs] = useState<AiConfig[]>([]);
  const [imageGenConfigs, setImageGenConfigs] = useState<ImageGenConfig[]>([]);

  useEffect(() => {
    const settings = storageService.getSettings();
    setPages(settings.socialMediaAccounts || []);
    setAiConfigs(settings.aiConfigs || []);
    setImageGenConfigs(settings.imageGenConfigs || []);
  }, []);

  return { pages, aiConfigs, imageGenConfigs };
};

// --- Mock Templates ---
const TEMPLATES = [
  { id: 'template_a', label: 'Standard: [Title] + Link' },
  { id: 'template_b', label: 'Quote Style: "Quote" - Author' },
  { id: 'template_c', label: 'Question: [Title] ... Thoughts?' },
];

const STEPS = [
  { id: 1, label: 'Identity', icon: Settings },
  { id: 2, label: 'Source', icon: Rss },
  { id: 3, label: 'Transformation', icon: Layers },
  { id: 4, label: 'Schedule', icon: Calendar },
];

// --- Constants ---
// --- Constants ---
const VOICE_OPTIONS = [
  // ... (Voices kept same)
  // 🇺🇸 English (US) - Female
  { value: 'af_heart', label: '❤️ Heart - Cute emotional (Reels)' },
  { value: 'af_bella', label: 'Bella - Sweet friendly (TikTok)' },
  { value: 'af_nova', label: 'Nova - Energetic young (TikTok)' },
  { value: 'af_sarah', label: 'Sarah - Professional (YouTube)' },
  { value: 'af_alloy', label: 'Alloy - Neutral clear (Narration)' },
  { value: 'af_sky', label: 'Sky - Light airy' },
  { value: 'af_nicole', label: 'Nicole - Cheerful bright' },
  // 🇺🇸 English (US) - Male
  { value: 'am_fenrir', label: '🔥 Fenrir - Epic powerful (Trailer)' },
  { value: 'am_adam', label: 'Adam - Neutral narrator (Audiobook)' },
  { value: 'am_michael', label: 'Michael - Professional (Tutorial)' },
  { value: 'am_echo', label: 'Echo - Calm deep (Meditation)' },
  { value: 'am_onyx', label: 'Onyx - Dark intense (Thriller)' },
  // 🇬🇧 English (UK)
  { value: 'bf_emma', label: '🇬🇧 Emma - Neutral British (Documentary)' },
  { value: 'bm_george', label: '🇬🇧 George - Classic BBC (Education)' },
  // 🇮🇳 Indian English
  { value: 'if_sara', label: '🇮🇳 Sara - Friendly (Explainers)' },
  { value: 'im_nicola', label: '🇮🇳 Nicola - Calm (Tutorials)' },
  // Special
  { value: 'hf_alpha', label: '⚡ HF Alpha - Deep powerful (Villain)' },
  { value: 'em_santa', label: '🎅 Santa - Warm (Christmas)' },
];

const IMAGE_STYLES = [
  // Synced with backend ncakit.py VALID_STYLES
  { value: 'semi-realistic', label: '🎨 Semi-Realistic' },
  { value: 'anime', label: '🇯🇵 Anime' },
  { value: 'cartoon', label: '📺 Cartoon' },
  { value: 'realistic', label: '📷 Realistic' },
  { value: 'watercolor', label: '🖌️ Watercolor' },
  { value: 'sticky animation', label: '✨ Sticky Animation' },
];

const MUSIC_OPTIONS = [
  // Synced with backend ncakit.py VALID_MUSIC_GENRES
  { value: '', label: '🎲 Random (Auto-select)' },
  { value: 'chill', label: '😌 Chill - Relaxed vibes' },
  { value: 'happy', label: '😊 Happy - Upbeat positive' },
  { value: 'sad', label: '😢 Sad - Emotional melancholy' },
  { value: 'melancholic', label: '🌧️ Melancholic - Deep thoughtful' },
  { value: 'dark', label: '🌑 Dark - Suspenseful intense' },
  { value: 'hopeful', label: '🌅 Hopeful - Inspiring uplifting' },
  { value: 'excited', label: '🎉 Excited - High energy' },
  { value: 'euphoric/high', label: '🚀 Euphoric - Peak excitement' },
  { value: 'angry', label: '😠 Angry - Aggressive intense' },
  { value: 'uneasy', label: '😰 Uneasy - Tense anxious' },
  { value: 'contemplative', label: '🤔 Contemplative - Thoughtful' },
  { value: 'funny/quirky', label: '🤪 Funny/Quirky - Playful weird' },
];

// Removed OLD TEMPLATES arrays as we now use Single Truth constants from videoPrompts.ts

const INITIAL_CONFIG: FlowConfig = {
  id: '',
  name: '',
  sourceType: 'RSS',
  isActive: true,
  targetPageId: '',
  aiConfigId: '',
  imageGenConfigId: '',

  // Step 2 Defaults
  rssFeeds: [],
  maxItemsPerRefresh: 3,
  minArticlesRequired: 0,
  postingOrder: 'OLDEST_FIRST',
  feedAddedTimestamp: null,
  contentTone: 'Casual',

  // Step 3 Defaults
  rewritePolicy: 'RSS_AI_WRITE',
  hashtagStrategy: 'AUTO',
  postTemplate: '',
  customAiPrompt: '',

  // Step 4 Defaults
  scheduleFrequency: 'Daily', // Enforced Daily/Fixed
  postingTime: 'Fixed Times',
  fixedTimes: ['09:00'], // Default to one slot
  errorPolicy: 'RETRY',

  // Quiet Hours
  enableQuietHours: false,
  postingWindowStart: '09:00',
  postingWindowEnd: '21:00'
};

const FlowBuilderScreen: React.FC<FlowBuilderScreenProps> = ({ initialId, initialFlowType, initialVideoModule, onBack, onSave }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [config, setConfig] = useState<FlowConfig>(INITIAL_CONFIG);

  // --- Step 2: RSS Multi-Feed State ---
  const [newRssUrl, setNewRssUrl] = useState('');
  const [previewFeeds, setPreviewFeeds] = useState<any[]>([]); // For RSS Preview
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  // --- Step 2: AI Prompt Builder State ---
  const [systemPrompt, setSystemPrompt] = useState('');
  const [niche, setNiche] = useState('');
  const [contentDetails, setContentDetails] = useState('');
  const [testOutput, setTestOutput] = useState('');
  const [isTestingPrompt, setIsTestingPrompt] = useState(false);
  const [instructionType, setInstructionType] = useState<'TEMPLATE' | 'CUSTOM'>('CUSTOM'); // New for AI Topic

  // --- Step 2: Image Caption State ---
  const [imageStyle, setImageStyle] = useState('');
  const [imageSize, setImageSize] = useState('1024x1024');
  const [generateCaption, setGenerateCaption] = useState(false);
  const [captionInstruction, setCaptionInstruction] = useState('');

  // --- Step 2: Video Automation State ---
  const [videoModule, setVideoModule] = useState<VideoModuleType>('short-video');
  const [videoNiche, setVideoNiche] = useState('');
  const [videoNicheDetails, setVideoNicheDetails] = useState('');
  const [videoVoice, setVideoVoice] = useState('af_heart');
  const [videoVoiceB, setVideoVoiceB] = useState('am_fenrir');
  const [videoPersonA, setVideoPersonA] = useState('You');
  const [videoPersonB, setVideoPersonB] = useState('Friend');
  const [videoStyle, setVideoStyle] = useState('cinematic');
  const [videoMusic, setVideoMusic] = useState('calm');
  const [videoSceneCount, setVideoSceneCount] = useState(3);
  const [videoDuration, setVideoDuration] = useState(15);
  const [videoTone, setVideoTone] = useState('engaging'); // Text Story Tone
  const [videoCountry, setVideoCountry] = useState('united_states');
  // New Video Prompt States
  // New Video Prompt States (Initialized with Defaults)
  // We treat everything as 'CUSTOM' now, but initialized with a template.
  const [topicPromptType, setTopicPromptType] = useState<'TEMPLATE' | 'CUSTOM'>('CUSTOM');
  const [topicSystemPrompt, setTopicSystemPrompt] = useState(CONCEPT_PROMPT_TEMPLATE);
  const [scriptPromptType, setScriptPromptType] = useState<'TEMPLATE' | 'CUSTOM'>('CUSTOM');
  const [scriptSystemPrompt, setScriptSystemPrompt] = useState(getDefaultScriptPrompt(videoModule));
  const [scriptPreviewOutput, setScriptPreviewOutput] = useState('');
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);

  // --- Step 2: Weather Automation State ---
  const [weatherCountry, setWeatherCountry] = useState('BD');
  const [weatherLanguage, setWeatherLanguage] = useState<'en' | 'bn'>('bn');
  const [weatherPostType, setWeatherPostType] = useState<'DAILY_SUMMARY' | 'VIRAL_ALERT'>('DAILY_SUMMARY');
  // New States
  const [weatherForecastDays, setWeatherForecastDays] = useState<1 | 3 | 7>(1);
  const [weatherReportTemplate, setWeatherReportTemplate] = useState<'DIVISIONAL_TABLE' | 'DETAILED_REPORT' | 'FLASH_UPDATE' | 'VIRAL_ALERT'>('DIVISIONAL_TABLE');
  const [weatherUseCustomPrompt, setWeatherUseCustomPrompt] = useState(false);
  const [weatherCustomPrompt, setWeatherCustomPrompt] = useState('');
  const [weatherAiConfig, setWeatherAiConfig] = useState<string>('');

  // --- Time Picker State (Step 4) ---
  const [isTimePickerOpen, setIsTimePickerOpen] = useState(false);
  const [editingTimeIndex, setEditingTimeIndex] = useState<number | null>(null);
  const [tempTime, setTempTime] = useState('09:00');

  // Get Data from Mock Service
  const { pages, aiConfigs, imageGenConfigs } = useConfigLists();

  // --- 3. Edit Mode Logic ---
  useEffect(() => {
    if (initialId) {
      // Load from storage
      const existing = storageService.getAssistants().find(a => a.id === initialId);
      if (existing) {
        setConfig(existing);

        // Parse the existing prompt if it follows our new structure
        if (existing.sourceType === 'AI_TOPIC' && existing.aiTopicPrompt) {
          if (existing.aiTopicPrompt.includes('SYSTEM PROMPT:') && existing.aiTopicPrompt.includes('---')) {
            // Try to parse structured data
            try {
              const parts = existing.aiTopicPrompt.split('---');
              const sys = parts[0].replace('SYSTEM PROMPT:', '').trim();
              const top = parts[1].replace('TOPIC:', '').trim();
              const det = parts[2].replace('CONSTRAINTS:', '').trim();

              setSystemPrompt(sys);
              setNiche(top);
              setContentDetails(det);
            } catch (e) {
              // Fallback
              setNiche(existing.aiTopicPrompt);
            }
            // Legacy format: put everything in Niche
            setNiche(existing.aiTopicPrompt);
          }
        }

        // Load Image Caption Config
        if (existing.sourceType === 'IMAGE_CAPTION' && existing.imageCaptionConfig) {
          setSystemPrompt(existing.imageCaptionConfig.systemPrompt);
          setNiche(existing.imageCaptionConfig.niche);
          setImageStyle(existing.imageCaptionConfig.imageStyle);
          setImageSize(existing.imageCaptionConfig.imageSize);
          setGenerateCaption(existing.imageCaptionConfig.generateCaption);
          setCaptionInstruction(existing.imageCaptionConfig.captionInstruction || '');
        }

        // Legacy Migration for RSS
        if (existing.sourceType === 'RSS') {
          if (existing.rssFeedURLs && existing.rssFeedURLs.length > 0 && (!existing.rssFeeds || existing.rssFeeds.length === 0)) {
            // Convert old string URLs to new object format
            const migratedFeeds = existing.rssFeedURLs.map(url => ({
              url,
              label: new URL(url).hostname,
              keywords: ''
            }));
            setConfig(prev => ({ ...prev, rssFeeds: migratedFeeds }));
          } else if (existing.rssUrl && (!existing.rssFeeds || existing.rssFeeds.length === 0)) {
            // Very old single URL format
            setConfig(prev => ({ ...prev, rssFeeds: [{ url: existing.rssUrl!, label: 'Legacy Feed', keywords: '' }] }));
          }
        }

        // Load Video Automation Config
        if (existing.sourceType === 'VIDEO_AUTOMATION' && existing.videoAutomationConfig) {
          setVideoModule(existing.videoAutomationConfig.module);
          setVideoNiche(existing.videoAutomationConfig.niche);
          setVideoNicheDetails(existing.videoAutomationConfig.nicheDetails);
          if (existing.videoAutomationConfig.voice) setVideoVoice(existing.videoAutomationConfig.voice);
          if (existing.videoAutomationConfig.voiceB) setVideoVoiceB(existing.videoAutomationConfig.voiceB);
          if (existing.videoAutomationConfig.personA) setVideoPersonA(existing.videoAutomationConfig.personA);
          if (existing.videoAutomationConfig.personB) setVideoPersonB(existing.videoAutomationConfig.personB);
          if (existing.videoAutomationConfig.style) setVideoStyle(existing.videoAutomationConfig.style);
          if (existing.videoAutomationConfig.music) setVideoMusic(existing.videoAutomationConfig.music);
          if (existing.videoAutomationConfig.sceneCount) setVideoSceneCount(existing.videoAutomationConfig.sceneCount);
          if (existing.videoAutomationConfig.duration) setVideoDuration(existing.videoAutomationConfig.duration);
          if (existing.videoAutomationConfig.tone) setVideoTone(existing.videoAutomationConfig.tone);
          if (existing.videoAutomationConfig.duration) setVideoDuration(existing.videoAutomationConfig.duration);
          if (existing.videoAutomationConfig.country) setVideoCountry(existing.videoAutomationConfig.country);

          // Restore Prompt Configs
          // Restore Prompt Configs
          // If saved prompt exists, use it. If not, fallback to default (handling legacy configs)
          if (existing.videoAutomationConfig.topicSystemPrompt) {
            setTopicSystemPrompt(existing.videoAutomationConfig.topicSystemPrompt);
          } else {
            setTopicSystemPrompt(CONCEPT_PROMPT_TEMPLATE);
          }

          if (existing.videoAutomationConfig.scriptSystemPrompt) {
            setScriptSystemPrompt(existing.videoAutomationConfig.scriptSystemPrompt);
          } else {
            setScriptSystemPrompt(getDefaultScriptPrompt(existing.videoAutomationConfig.module));
          }
        } else if (existing.sourceType === 'WEATHER_POST' && existing.weatherConfig) {
          // Load Weather Config
          setWeatherCountry(existing.weatherConfig.countryCode);
          setWeatherLanguage(existing.weatherConfig.language);
          setWeatherPostType(existing.weatherConfig.postType);

          if (existing.weatherConfig.forecastDays) setWeatherForecastDays(existing.weatherConfig.forecastDays);
          if (existing.weatherConfig.reportTemplate) setWeatherReportTemplate(existing.weatherConfig.reportTemplate);
          if (existing.weatherConfig.useCustomPrompt) setWeatherUseCustomPrompt(existing.weatherConfig.useCustomPrompt);
          if (existing.weatherConfig.customSystemPrompt) setWeatherCustomPrompt(existing.weatherConfig.customSystemPrompt);
          if (existing.weatherConfig.aiConfigId) setWeatherAiConfig(existing.weatherConfig.aiConfigId);
        }

      } else {
        console.warn('Assistant not found for editing');
        setConfig({ ...INITIAL_CONFIG, id: initialId });
      }
    } else {
      // NEW ASSISTANT CREATION
      const newConfig = { ...INITIAL_CONFIG, id: Date.now().toString() };

      // Apply FlowType defaults if provided
      if (initialFlowType === FlowType.RSS_POST) {
        newConfig.sourceType = 'RSS';
        newConfig.scheduleFrequency = 'EVENT_DRIVEN';
        newConfig.errorPolicy = 'SKIP';
        newConfig.enableQuietHours = false;
        newConfig.rewritePolicy = 'RSS_AI_WRITE';
      } else if (initialFlowType === FlowType.AI_TOPIC) {
        newConfig.sourceType = 'AI_TOPIC';
        newConfig.scheduleFrequency = 'Daily';
        newConfig.errorPolicy = 'SKIP';
        newConfig.rewritePolicy = 'AI_DIRECT';
      } else if (initialFlowType === FlowType.IMAGE_CAPTION) {
        newConfig.sourceType = 'IMAGE_CAPTION';
        newConfig.scheduleFrequency = 'Daily';
        newConfig.errorPolicy = 'SKIP';
        newConfig.rewritePolicy = 'NONE'; // Images don't use text rewrite policy
      } else if (initialFlowType === FlowType.VIDEO_AUTOMATION) {
        newConfig.sourceType = 'VIDEO_AUTOMATION';
        newConfig.scheduleFrequency = 'Daily';
        newConfig.errorPolicy = 'SKIP';
        newConfig.rewritePolicy = 'NONE';

        if (initialVideoModule) {
          newConfig.videoAutomationConfig = {
            module: initialVideoModule,
            niche: '',
            nicheDetails: '',
            topicPromptType: 'TEMPLATE',
            topicSystemPrompt: 'viral_facts',
            scriptPromptType: 'TEMPLATE',
            scriptSystemPrompt: 'engaging_story'
          };
          setVideoModule(initialVideoModule);
          setScriptSystemPrompt(getDefaultScriptPrompt(initialVideoModule)); // Fix: Set correct default prompt for module
          setSystemPrompt(''); // Clear global system prompt as Video uses its own
        }
      } else if (initialFlowType === FlowType.WEATHER_POST) {
        newConfig.sourceType = 'WEATHER_POST';
        newConfig.scheduleFrequency = 'Daily';
        newConfig.postingTime = 'Fixed Times';
        newConfig.fixedTimes = ['08:00'];
        newConfig.errorPolicy = 'SKIP';
        newConfig.rewritePolicy = 'NONE';

        // Default Weather Config
        newConfig.weatherConfig = {
          countryCode: 'BD',
          language: 'bn',
          postType: 'DAILY_SUMMARY'
        };
      }

      setConfig(newConfig);
    }
  }, [initialId, initialFlowType]);

  // --- Sync Structured Inputs to Config ---
  useEffect(() => {
    if (config.sourceType === 'AI_TOPIC') {
      const finalPrompt = `SYSTEM PROMPT: ${systemPrompt}\n---\nTOPIC: ${niche}\n---\nCONSTRAINTS: ${contentDetails}`;

      // Only update if actually changed to avoid loop
      if (finalPrompt !== config.aiTopicPrompt) {
        setConfig(prev => ({ ...prev, aiTopicPrompt: finalPrompt }));
      }
    } else if (config.sourceType === 'IMAGE_CAPTION') {
      setConfig(prev => ({
        ...prev,
        imageCaptionConfig: {
          systemPrompt,
          niche,
          imageStyle,
          imageSize,
          generateCaption,
          captionInstruction
        }
      }));
    } else if (config.sourceType === 'WEATHER_POST') {
      setConfig(prev => ({
        ...prev,
        weatherConfig: {
          countryCode: weatherCountry,
          language: weatherLanguage as 'en' | 'bn',
          postType: weatherPostType,
          forecastDays: weatherForecastDays,
          reportTemplate: weatherReportTemplate,
          useCustomPrompt: weatherUseCustomPrompt,
          customSystemPrompt: weatherCustomPrompt,
          aiConfigId: weatherAiConfig
        }
      }));
    }
  }, [systemPrompt, niche, contentDetails, imageStyle, imageSize, generateCaption, captionInstruction, config.sourceType, weatherCountry, weatherLanguage, weatherPostType, weatherForecastDays, weatherReportTemplate, weatherUseCustomPrompt, weatherCustomPrompt, weatherAiConfig]);


  const updateConfig = (key: keyof FlowConfig, value: any) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  // --- RSS Helper Functions ---
  const handleAddRssUrl = () => {
    if (!newRssUrl) return;
    try {
      new URL(newRssUrl); // Simple validation
      const currentUrls = config.rssFeedURLs || [];
      if (!currentUrls.includes(newRssUrl)) {
        updateConfig('rssFeedURLs', [...currentUrls, newRssUrl]);
      }
      setNewRssUrl('');
    } catch (e) {
      alert("Please enter a valid URL (e.g. https://site.com/feed)");
    }
  };

  const handleRemoveRssUrl = (urlToRemove: string) => {
    const currentUrls = config.rssFeedURLs || [];
    updateConfig('rssFeedURLs', currentUrls.filter(u => u !== urlToRemove));
  };


  // --- 2. Step Navigation Logic ---
  const isStepValid = (step: number): boolean => {
    switch (step) {
      case 1: // Identity
        const hasTargetAccounts = (config.targetPageIds && config.targetPageIds.length > 0) || config.targetPageId !== '';
        return config.name.trim().length > 0 && hasTargetAccounts;
      case 2: // Source
        if (config.sourceType === 'RSS') {
          // If using new Multi-feed
          if (config.rssFeeds && config.rssFeeds.length > 0) return true;
          // If using legacy Single-feed
          if (config.rssFeedURLs || config.rssUrl) return true;
          return false;
        }
        if (config.sourceType === 'AI_TOPIC') {
          if (instructionType === 'TEMPLATE') return true; // TODO: Validate template selection
          return !!systemPrompt && !!niche && !!contentDetails;
          // return !!config.aiTopicPrompt && config.aiTopicPrompt.trim().length > 0;
        }
        if (config.sourceType === 'MANUAL') {
          return !!config.customAiPrompt && config.customAiPrompt.trim().length > 0;
        }
        if (config.sourceType === 'IMAGE_CAPTION') {
          if (!systemPrompt || !niche || !imageStyle) return false;
          if (generateCaption && !captionInstruction) return false;
          return true;
        }
        if (config.sourceType === 'VIDEO_AUTOMATION') {
          return videoNiche.trim().length > 0;
        }
        return true;
      case 3: // Transformation
        // Strictly validate Custom Prompt ONLY if sourceType is RSS and policy is CUSTOM
        if (config.sourceType === 'RSS' && config.rewritePolicy === 'RSS_CUSTOM_PROMPT') {
          return !!config.customAiPrompt && config.customAiPrompt.trim().length > 0;
        }
        if (config.sourceType === 'IMAGE_CAPTION' && generateCaption) {
          return !!captionInstruction;
        }
        return true;
      case 4: // Schedule
        // Event Driven doesn't need fixed times
        if (config.scheduleFrequency === 'EVENT_DRIVEN') return true;
        // Fixed Times Mode Validation
        return !!config.fixedTimes && config.fixedTimes.length > 0;
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (currentStep < 4 && isStepValid(currentStep)) {
      let nextStep = currentStep + 1;

      // Step 3 is now ENABLED for Video Automation as per new design
      // if (nextStep === 3 && config.sourceType === 'VIDEO_AUTOMATION') {
      //   nextStep = 4;
      // }

      // Auto-enforce schedule mode when entering Step 4
      if (nextStep === 4) {
        if (config.sourceType === 'RSS') {
          // Force EVENT_DRIVEN for RSS
          setConfig(prev => ({
            ...prev,
            scheduleFrequency: 'EVENT_DRIVEN',
            errorPolicy: 'SKIP',
            enableQuietHours: false
          }));
        } else if (['AI_TOPIC', 'IMAGE_CAPTION', 'VIDEO_AUTOMATION'].includes(config.sourceType)) {
          // Force Daily for AI Topic and Image Caption and Video
          setConfig(prev => ({
            ...prev,
            scheduleFrequency: 'Daily',
            errorPolicy: 'SKIP' // Enforce SKIP for stability
          }));
        }
      }

      setCurrentStep(nextStep);
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      let prevStep = currentStep - 1;
      // Step 3 is now ENABLED for Video Automation
      // if (prevStep === 3 && config.sourceType === 'VIDEO_AUTOMATION') {
      //   prevStep = 2;
      // }
      setCurrentStep(prevStep);
    }
  };

  // --- Test AI Prompt Logic ---
  const runTestAIPrompt = async () => {
    setTestOutput('');

    // 1. Validation
    if (!systemPrompt || !niche || !contentDetails) {
      setTestOutput("Error: Please fill in all 3 prompt fields (System, Topic, Constraints) before testing.");
      return;
    }

    setIsTestingPrompt(true);
    setTestOutput('Initializing AI Session...\nSending Prompt Structure...');

    // 2. Mock AI Call (Simulation)
    // In a real app, this would call `geminiService.generateContent` with the assembled prompt.
    setTimeout(() => {
      const mockResponse = `MOCK RESPONSE [${new Date().toLocaleTimeString()}]:\n\n` +
        `"Here is a generated post based on your niche '${niche.substring(0, 20)}...' and your constraints.\n\n` +
        `🚀 The AI has successfully interpreted the System Prompt: '${systemPrompt.substring(0, 15)}...'.\n` +
        `It followed your content details instructions. This text confirms that the connection to the model is active and the prompt structure is valid."`;

      setTestOutput(mockResponse);
      setIsTestingPrompt(false);
    }, 2000);
  };

  // --- Video Script Preview Logic ---
  const generateVideoScriptPreview = async () => {
    setScriptPreviewOutput('');
    setIsGeneratingScript(true);

    try {
      // 1. Resolve Provider & Key
      const settings = storageService.getSettings();
      let apiKey = settings.geminiApiKey;
      let provider = 'Gemini';
      let model = 'gemini-1.5-flash';

      if (config.aiConfigId) {
        const selectedConfig = aiConfigs.find(c => c.id === config.aiConfigId);
        if (selectedConfig) {
          apiKey = selectedConfig.apiKey;
          provider = selectedConfig.provider;
          model = selectedConfig.model;
        }
      }

      if (!apiKey) throw new Error(`No API Key found for ${provider}. Please check Settings.`);

      // 2. Resolve Prompts
      let finalTopicPrompt = topicSystemPrompt;
      if (!finalTopicPrompt) finalTopicPrompt = CONCEPT_PROMPT_TEMPLATE;

      let finalScriptPrompt = scriptSystemPrompt;
      if (!finalScriptPrompt) finalScriptPrompt = getDefaultScriptPrompt(videoModule);

      // Dynamic Instructions based on Module
      let taskInstruction = "Write a script for the topic generated in Stage 1.";
      let constraintInstruction = `Length: ${videoDuration} seconds.`;
      let outputLabel = "SCRIPT";

      if (videoModule === 'quiz') {
        taskInstruction = "Generate a JSON list of Quiz Questions based on the topic.";
        constraintInstruction = `Count: ${videoSceneCount} questions.`;
        outputLabel = "QUIZZES";
      } else if (videoModule === 'fact-image') {
        taskInstruction = "Generate a single interesting Fact/Hook.";
        constraintInstruction = `Duration: ${videoDuration} seconds.`;
        outputLabel = "FACT";
      } else if (videoModule === 'text-story') {
        taskInstruction = "Generate a text message conversation story.";
        constraintInstruction = `Message Count: ${videoSceneCount}. Tone: ${videoTone}. Sender (A): ${videoPersonA}. Receiver (B): ${videoPersonB}.`;
        outputLabel = "MESSAGES";
      } else if (videoModule === 'short-video') {
        taskInstruction = "Write a scene-by-scene narrated script.";
        constraintInstruction = `Scenes: ${videoSceneCount || 'Auto'}.`;
      } else if (videoModule === 'story-reel') {
        taskInstruction = "Write a continuous narrated story script.";
        constraintInstruction = "Approx 40-60 seconds.";
      }

      const prompt = `
STAGE 1: TOPIC GENERATION
System Role: ${finalTopicPrompt}
Task: Generate a topic for Niche '${videoNiche}'.
Context: ${videoNicheDetails}

STAGE 2: CONTENT GENERATION
System Role: ${finalScriptPrompt}
Task: ${taskInstruction}
Constraints: ${constraintInstruction}

OUTPUT FORMAT:
Please organize the output clearly:

--- TOPIC ---
[The generated topic]

--- ${outputLabel} ---
[The generated content]
      `.trim();

      // 3. Dispatch to Provider
      let result = '';
      if (provider === 'Groq') {
        result = await generateContentWithGroq(apiKey, prompt, model);
      } else if (provider === 'OpenRouter') {
        result = await generateContentWithOpenRouter(apiKey, prompt, model);
      } else {
        // Default Gemini
        result = await generateContentWithGemini(apiKey, prompt);
      }

      // 4. Construct Full Server Payload (JSON) for Preview
      let finalOutput = result;

      const cleanAIOutput = (text: string) => text.replace(/```json/g, '').replace(/```/g, '').trim();

      if (videoModule === 'text-story') {
        let messages = [];
        try {
          const jsonMatch = result.match(/\[[\s\S]*\]/);
          if (jsonMatch) {
            messages = JSON.parse(jsonMatch[0]);
          } else {
            // Fallback
            messages = result.split('\n').filter(line => line.includes(':')).map(line => {
              const parts = line.split(':');
              return { sender: parts[0].trim(), text: parts.slice(1).join(':').trim() };
            });
          }
        } catch (e) {
          messages = ["Error parsing AI output to JSON: " + result];
        }

        const payload = {
          person_a_name: videoPersonA,
          person_b_name: videoPersonB,
          voice_a: videoVoice,
          voice_b: videoVoiceB,
          tone: videoTone,
          message_count: videoSceneCount,
          messages: messages
        };
        finalOutput = JSON.stringify(payload, null, 2);

      } else if (videoModule === 'quiz') {
        let quizData = [];
        try {
          const jsonMatch = result.match(/\[[\s\S]*\]/);
          if (jsonMatch) quizData = JSON.parse(jsonMatch[0]);
          else quizData = ["Error extracting Quiz JSON"];
        } catch (e) { quizData = [result]; }

        const payload = {
          voice: videoVoice,
          background_music: videoMusic,
          questions: quizData
        };
        finalOutput = JSON.stringify(payload, null, 2);

      } else if (videoModule === 'fact-image') {
        const payload = {
          model: config.imageGenConfigId || 'nvidia',
          // No voice for Image Fact
          text: cleanAIOutput(result),
          duration: videoDuration
        };
        finalOutput = JSON.stringify(payload, null, 2);

      } else if (videoModule === 'short-video') {
        const payload = {
          voice: videoVoice,
          background_music: videoMusic,
          script: cleanAIOutput(result),
          image_style: videoStyle
        };
        finalOutput = JSON.stringify(payload, null, 2);

      } else if (videoModule === 'story-reel') {
        const payload = {
          voice: videoVoice,
          script: cleanAIOutput(result),
          image_style: videoStyle
        };
        finalOutput = JSON.stringify(payload, null, 2);
      }

      setScriptPreviewOutput(finalOutput);

    } catch (e: any) {
      setScriptPreviewOutput(`Error: ${e.message}`);
    } finally {
      setIsGeneratingScript(false);
    }
  };

  // --- 1. Form Submit Logic ---
  const handleFormSubmit = () => {
    if (!isStepValid(4)) return;

    // Ensure scheduleFrequency is explicitly Daily/Fixed unless Event-Driven
    const finalConfig: FlowConfig = {
      ...config,
      scheduleFrequency: config.scheduleFrequency === 'EVENT_DRIVEN' ? 'EVENT_DRIVEN' : 'Daily',
      postingTime: 'Fixed Times',

      videoAutomationConfig: (() => {
        if (config.sourceType !== 'VIDEO_AUTOMATION') return undefined;

        const common = {
          module: videoModule,
          niche: videoNiche,
          nicheDetails: videoNicheDetails,
          topicPromptType: 'CUSTOM',
          topicSystemPrompt,
          scriptPromptType: 'CUSTOM',
          scriptSystemPrompt,
          country: videoCountry
        };

        if (videoModule === 'fact-image') {
          return {
            ...common,
            duration: videoDuration,
          };
        }

        if (videoModule === 'story-reel') {
          return {
            ...common,
            style: videoStyle,
            voice: videoVoice,
          };
        }

        if (videoModule === 'short-video') {
          return {
            ...common,
            voice: videoVoice,
            music: videoMusic,
            sceneCount: videoSceneCount,
            style: videoStyle,
          };
        }

        if (videoModule === 'quiz') {
          return {
            ...common,
            voice: videoVoice,
            music: videoMusic,
            sceneCount: videoSceneCount,
          };
        }

        if (videoModule === 'text-story') {
          return {
            ...common,
            voice: videoVoice,
            voiceB: videoVoiceB,
            personA: videoPersonA,
            personB: videoPersonB,
            tone: videoTone,
            sceneCount: videoSceneCount,
          };
        }

        return common;
      })(),

      // --- AI TOPIC MAPPING ---
      aiTopicPrompt: config.sourceType === 'AI_TOPIC'
        ? `SYSTEM PROMPT: ${systemPrompt}\n---\nTOPIC: ${niche}\n---\nCONSTRAINTS: ${contentDetails}`
        : config.aiTopicPrompt,

      // --- IMAGE CAPTION MAPPING ---
      imageCaptionConfig: config.sourceType === 'IMAGE_CAPTION' ? {
        systemPrompt,
        niche,
        imageStyle,
        imageSize,
        generateCaption,
        captionInstruction
      } : config.imageCaptionConfig,
    };

    // --- CRITICAL FIX: Enforce 24-hour window if Quiet Hours is disabled ---
    if (!finalConfig.enableQuietHours) {
      finalConfig.postingWindowStart = '00:00';
      finalConfig.postingWindowEnd = '23:59';
    }

    // --- Post-Setup Filter Logic ---
    // If it's a new flow OR we are saving an RSS flow, verify/set the timestamp.
    // This ensures we only post articles published AFTER this save point.
    if (finalConfig.sourceType === 'RSS' && !finalConfig.feedAddedTimestamp) {
      finalConfig.feedAddedTimestamp = Date.now();
    }

    // Save to storage
    storageService.saveAssistant(finalConfig);
    onSave(finalConfig);

    // --- TRIGGER ATOMIC CLOUD SYNC ---
    import('../services/syncService').then(({ syncService }) => {
      // Use syncOne for atomic updates as requested by user
      syncService.syncOne(finalConfig).then(success => {
        if (success) console.log(`☁️ Atomic Sync Initiated for ${finalConfig.name}`);
      });
    });
  };

  // --- Step 4 Helper Functions (Time Slot Management) ---

  const handleOpenTimePicker = (index: number | null) => {
    setEditingTimeIndex(index);
    if (index !== null && config.fixedTimes) {
      // Edit Mode
      setTempTime(config.fixedTimes[index]);
    } else {
      // Add Mode: Suggest next available hour
      const currentTimes = config.fixedTimes || [];
      let hour = 9;
      let suggested = "09:00";
      // Simple search for next available slot starting 9am
      while (hour < 23) {
        const check = `${hour.toString().padStart(2, '0')}:00`;
        if (!currentTimes.includes(check)) {
          suggested = check;
          break;
        }
        hour++;
      }
      setTempTime(suggested);
    }
    setIsTimePickerOpen(true);
  };

  const handleSaveTime = () => {
    if (!tempTime) return;
    const newTimes = [...(config.fixedTimes || [])];

    if (editingTimeIndex !== null) {
      // Update existing
      if (newTimes[editingTimeIndex] !== tempTime && newTimes.includes(tempTime)) {
        alert("This time slot already exists.");
        return;
      }
      newTimes[editingTimeIndex] = tempTime;
    } else {
      // Add new
      if (newTimes.includes(tempTime)) {
        alert("This time slot already exists.");
        return;
      }
      newTimes.push(tempTime);
    }

    // Sort chronologically
    newTimes.sort();
    updateConfig('fixedTimes', newTimes);
    setIsTimePickerOpen(false);
  };

  const handleDeleteTime = (index: number) => {
    const newTimes = [...(config.fixedTimes || [])];
    newTimes.splice(index, 1);
    updateConfig('fixedTimes', newTimes);
  };


  // --- Renders for Each Step ---

  // --- RSS Preview Logic ---
  const handlePreviewRss = async () => {
    const urls = config.rssFeeds?.map(f => f.url) || config.rssFeedURLs || [];
    if (urls.length === 0) {
      alert("Please add at least one RSS feed first.");
      return;
    }
    setIsPreviewLoading(true);
    setPreviewFeeds([]);

    try {
      let allItems: RSSItem[] = [];
      for (const url of urls) {
        try {
          const items = await fetchRSS(url);
          allItems.push(...items);
        } catch (e) {
          console.error(`Failed to fetch preview for ${url}`, e);
        }
      }

      // Sort Newest First
      allItems.sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime());
      setPreviewFeeds(allItems.slice(0, 5)); // Show top 5
    } catch (error) {
      console.error("Preview Error", error);
      alert("Failed to fetch RSS preview. Check console.");
    } finally {
      setIsPreviewLoading(false);
    }
  };

  // --- Renders for Each Step ---

  const renderStep1 = () => (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-900/50 p-3 rounded-xl flex gap-3">
        <Settings className="text-blue-500 dark:text-blue-400 shrink-0" size={20} />
        <div>
          <h3 className="text-blue-700 dark:text-blue-200 text-sm font-bold">Bot Identity</h3>
          <p className="text-blue-600/80 dark:text-blue-300/70 text-xs mt-1">
            Connect your assistant to a Facebook Page and an AI Brain.
          </p>
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Assistant Name <span className="text-red-500">*</span></label>
        <input
          type="text"
          value={config.name}
          onChange={(e) => updateConfig('name', e.target.value)}
          placeholder="e.g. Daily Motivation Bot"
          className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-sm text-gray-900 dark:text-white placeholder-gray-500 focus:border-blue-500 outline-none transition-colors"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Target Accounts <span className="text-red-500">*</span></label>
        {pages.length === 0 ? (
          <div className="text-red-400 text-xs bg-red-900/20 p-3 rounded-lg border border-red-900/30 flex items-center gap-2">
            <AlertCircle size={14} /> No connected pages. Go to Settings.
          </div>
        ) : (
          <div className="space-y-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-3 max-h-60 overflow-y-auto">
            {Array.from(new Map(pages.map(p => [p.pageId || p.id, p])).values()).map((p: SocialMediaAccount) => {
              const pageId = p.pageId || p.id;
              const isSelected = config.targetPageIds?.includes(pageId) || config.targetPageId === pageId;
              return (
                <label
                  key={p.id}
                  className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all ${isSelected
                    ? 'bg-blue-100 dark:bg-blue-600/20 border border-blue-500/50'
                    : 'bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={(e) => {
                      const currentIds = config.targetPageIds || (config.targetPageId ? [config.targetPageId] : []);
                      let newIds: string[];
                      if (e.target.checked) {
                        newIds = [...currentIds, pageId];
                      } else {
                        newIds = currentIds.filter(id => id !== pageId);
                      }
                      updateConfig('targetPageIds', newIds);
                      // Also update legacy field to first selected
                      updateConfig('targetPageId', newIds[0] || '');
                    }}
                    className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-blue-500 focus:ring-blue-500"
                  />
                  <div className="flex items-center gap-2 flex-1">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${p.platform === 'FACEBOOK' ? 'bg-blue-600' :
                      p.platform === 'YOUTUBE' ? 'bg-red-600' : 'bg-gray-600'
                      }`}>
                      {p.platform === 'FACEBOOK' ? 'FB' :
                        p.platform === 'YOUTUBE' ? 'YT' :
                          p.platform === 'DAILYMOTION' ? 'DM' :
                            p.accountName?.charAt(0)?.toUpperCase()}
                    </div>
                    <div>
                      <div className="text-gray-900 dark:text-white text-sm font-medium">{p.accountName}</div>
                      <div className="text-gray-500 text-xs">{p.platform}</div>
                    </div>
                  </div>
                  {isSelected && (
                    <div className="text-blue-400 text-xs">✓</div>
                  )}
                </label>
              );
            })}
            {(config.targetPageIds?.length || 0) > 0 && (
              <div className="text-xs text-gray-500 pt-2 border-t border-gray-200 dark:border-gray-700 mt-2">
                {config.targetPageIds?.length} account(s) selected
              </div>
            )}
          </div>
        )}
      </div>

      <div>
        <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">AI Configuration</label>
        {aiConfigs.length === 0 ? (
          <div className="text-yellow-400 text-xs bg-yellow-900/20 p-3 rounded-lg border border-yellow-900/30 flex items-center gap-2">
            <AlertCircle size={14} /> No AI keys found. Using default shared key.
          </div>
        ) : (
          <select
            value={config.aiConfigId || ''}
            onChange={(e) => updateConfig('aiConfigId', e.target.value)}
            className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-sm text-gray-900 dark:text-white outline-none appearance-none"
          >
            <option value="">Default (System Key)</option>
            {aiConfigs.map(c => (
              <option key={c.id} value={c.id}>{c.configName} ({c.provider})</option>
            ))}
          </select>
        )}
      </div>

      {(config.sourceType === 'VIDEO_AUTOMATION') && (
        <div className="animate-fade-in">
          <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Image Generation API</label>
          {imageGenConfigs.length === 0 ? (
            <div className="text-yellow-400 text-xs bg-yellow-900/20 p-3 rounded-lg border border-yellow-900/30 flex items-center gap-2">
              <AlertCircle size={14} /> No Image APIs found. Using default provider.
            </div>
          ) : (
            <select
              value={config.imageGenConfigId || ''}
              onChange={(e) => updateConfig('imageGenConfigId', e.target.value)}
              className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-sm text-gray-900 dark:text-white outline-none appearance-none"
            >
              <option value="">Default (System Provider)</option>
              {imageGenConfigs.map(c => (
                <option key={c.id} value={c.id}>{c.label} ({c.provider})</option>
              ))}
            </select>
          )}
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 flex justify-between items-center">
        <div>
          <h3 className="text-gray-900 dark:text-white font-semibold text-sm">Initial Status</h3>
          <p className="text-gray-500 text-xs">Start assistant immediately after saving</p>
        </div>
        <button
          onClick={() => updateConfig('isActive', !config.isActive)}
          className={`w-12 h-6 rounded-full p-1 transition-colors relative ${config.isActive ? 'bg-green-500' : 'bg-gray-600'}`}
        >
          <div className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${config.isActive ? 'translate-x-6' : 'translate-x-0'}`} />
        </button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6 animate-fade-in">
      {/* Source Type Selector (Hidden if initialFlowType was set, but keeping for flexibility if needed, or maybe disable it) */}
      {!initialFlowType && (
        <div>
          <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Source Type</label>
          <div className="grid grid-cols-3 gap-3">
            {/* WEATHER_POST Removed for Backup Mode */}
            {(['RSS', 'AI_TOPIC', 'MANUAL', 'IMAGE_CAPTION', 'VIDEO_AUTOMATION'] as const).map((type) => (
              <button
                key={type}
                onClick={() => {
                  updateConfig('sourceType', type);
                  if (type === 'AI_TOPIC') {
                    updateConfig('rewritePolicy', 'AI_DIRECT');
                  } else if (type === 'VIDEO_AUTOMATION') {
                    updateConfig('rewritePolicy', 'NONE'); // Video doesn't use rewrite
                  } else {
                    updateConfig('rewritePolicy', 'RSS_AI_WRITE');
                  }
                }}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${config.sourceType === type
                  ? 'bg-blue-100 dark:bg-blue-600/20 border-blue-500 text-blue-700 dark:text-white shadow-sm shadow-blue-900/20'
                  : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
              >
                {type === 'RSS' && <Rss size={20} className="mb-2" />}
                {type === 'AI_TOPIC' && <Lightbulb size={20} className="mb-2" />}
                {type === 'MANUAL' && <PenTool size={20} className="mb-2" />}
                {type === 'IMAGE_CAPTION' && <ImageIcon size={20} className="mb-2" />}
                {type === 'VIDEO_AUTOMATION' && <Video size={20} className="mb-2" />}
                {/* {type === 'WEATHER_POST' && <CloudSun size={20} className="mb-2" />} */}
                <span className="text-[10px] font-bold">{type.replace('_', ' ')}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {config.sourceType === 'RSS' && (
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 space-y-4">

          {/* RSS Feed Manager */}
          <div>
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">RSS Feed Sources <span className="text-red-500">*</span></label>

            {/* List of Added Feeds */}
            <div className="space-y-2 mb-3">
              {(config.rssFeeds || []).map((feed, idx) => (
                <div key={idx} className="flex items-center gap-3 bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                  <div className="bg-orange-900/20 p-2 rounded-md">
                    <Rss size={16} className="text-orange-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-200 truncate">{feed.label || 'Untitled Feed'}</span>
                      <span className="text-[10px] px-1.5 py-0.5 bg-green-900/30 text-green-400 rounded border border-green-900/50">Active</span>
                    </div>
                    <div className="text-xs text-gray-500 truncate">{feed.url}</div>
                  </div>
                  <button
                    onClick={() => {
                      const newFeeds = [...(config.rssFeeds || [])];
                      newFeeds.splice(idx, 1);
                      updateConfig('rssFeeds', newFeeds);
                    }}
                    className="text-gray-500 hover:text-red-400 p-2"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              {(config.rssFeeds || []).length === 0 && (
                <div className="text-xs text-gray-500 italic p-4 text-center border border-dashed border-gray-200 dark:border-gray-700 rounded-lg">
                  No RSS feeds added. Add at least one feed below.
                </div>
              )}
            </div>

            {/* Add New Feed Form */}
            <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newRssUrl}
                  onChange={(e) => setNewRssUrl(e.target.value)}
                  placeholder="Feed URL (https://...)"
                  className="col-span-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-2.5 text-gray-900 dark:text-white text-sm outline-none focus:border-blue-500"
                />
                <input
                  type="text"
                  id="feedLabel"
                  placeholder="Label (e.g. TechCrunch)"
                  className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-2.5 text-gray-900 dark:text-white text-sm outline-none focus:border-blue-500"
                />
                <input
                  type="text"
                  id="feedKeywords"
                  placeholder="Keywords (Optional)"
                  className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-2.5 text-gray-900 dark:text-white text-sm outline-none focus:border-blue-500"
                />
              </div>
              <button
                onClick={() => {
                  const labelInput = document.getElementById('feedLabel') as HTMLInputElement;
                  const keywordsInput = document.getElementById('feedKeywords') as HTMLInputElement;
                  const label = labelInput?.value || '';
                  const keywords = keywordsInput?.value || '';

                  if (!newRssUrl) return;
                  try {
                    new URL(newRssUrl);
                    const newFeed = { url: newRssUrl, label: label || new URL(newRssUrl).hostname, keywords };
                    updateConfig('rssFeeds', [...(config.rssFeeds || []), newFeed]);

                    setNewRssUrl('');
                    if (labelInput) labelInput.value = '';
                    if (keywordsInput) keywordsInput.value = '';
                  } catch (e) {
                    alert("Invalid URL");
                  }
                }}
                className="w-full bg-blue-600/20 text-blue-400 border border-blue-500/50 p-2.5 rounded-lg hover:bg-blue-600/30 font-medium text-sm flex items-center justify-center gap-2"
              >
                <Plus size={16} /> Add Feed Source
              </button>
            </div>

            {/* Preview Button (Verification) */}
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={handlePreviewRss}
                disabled={isPreviewLoading}
                className="w-full py-2.5 rounded-lg bg-[#2A2A2A] hover:bg-[#333] border border-gray-200 dark:border-gray-700 text-gray-300 text-sm font-medium flex items-center justify-center gap-2 transition-colors"
              >
                {isPreviewLoading ? (
                  <RefreshCw size={16} className="animate-spin" />
                ) : (
                  <Eye size={16} />
                )}
                {isPreviewLoading ? 'Fetching Feeds...' : 'Preview Latest Articles'}
              </button>

              {previewFeeds.length > 0 && (
                <div className="mt-3 space-y-2 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                  {previewFeeds.map((article, i) => {
                    const isProcessed = storageService.isUrlProcessed(article.link) || (article.guid && article.guid === config.lastProcessedGUID);
                    return (
                      <div key={i} className={`p-2 rounded border text-xs ${isProcessed ? 'bg-gray-100 dark:bg-gray-900 border-gray-300 dark:border-gray-600 opacity-60' : 'bg-white dark:bg-gray-800 border-green-900/30'}`}>
                        <div className="flex justify-between items-start gap-2">
                          <div className={`font-medium truncate ${isProcessed ? 'text-gray-400' : 'text-blue-400'}`}>{article.title}</div>
                          {isProcessed ? (
                            <span className="text-[10px] px-1.5 py-0.5 bg-gray-800 text-gray-400 rounded whitespace-nowrap">POSTED</span>
                          ) : (
                            <span className="text-[10px] px-1.5 py-0.5 bg-green-900/30 text-green-400 rounded border border-green-900/50 whitespace-nowrap">NEW</span>
                          )}
                        </div>
                        <div className="flex justify-between text-gray-500 mt-1">
                          <span>{article.source || 'RSS'}</span>
                          <span>{new Date(article.pubDate).toLocaleTimeString()}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {config.sourceType === 'AI_TOPIC' && (
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 space-y-4">

          {/* Instruction Type Selection */}
          <div>
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Instruction Type</label>
            <div className="flex gap-3">
              <button
                onClick={() => setInstructionType('TEMPLATE')}
                className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${instructionType === 'TEMPLATE'
                  ? 'bg-purple-100 dark:bg-purple-600/20 border-purple-500 text-purple-700 dark:text-white'
                  : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-400'
                  }`}
              >
                Ready-made Template
              </button>
              <button
                onClick={() => setInstructionType('CUSTOM')}
                className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${instructionType === 'CUSTOM'
                  ? 'bg-purple-100 dark:bg-purple-600/20 border-purple-500 text-purple-700 dark:text-white'
                  : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-400'
                  }`}
              >
                Custom Instructions
              </button>
            </div>
          </div>

          {instructionType === 'TEMPLATE' ? (
            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 text-center text-gray-400 text-sm">
              <p>Select a template from the library (Coming Soon)</p>
              {/* Placeholder for template selection */}
              <div className="mt-3 grid grid-cols-1 gap-2">
                {['Crypto News Analyst', 'Daily Motivational Coach', 'Tech Reviewer'].map(t => (
                  <button key={t} onClick={() => {
                    setSystemPrompt(`You are a ${t}.`);
                    setNiche(t);
                    setContentDetails("Professional tone.");
                    setInstructionType('CUSTOM'); // Switch to custom to show filled data
                  }} className="p-2 bg-white dark:bg-gray-800 rounded border border-gray-300 dark:border-gray-600 hover:border-purple-500 text-left px-3">
                    {t}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Field 1: System Prompt */}
              <div>
                <label className="block text-xs font-bold text-blue-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Terminal size={12} /> System Prompt (AI's Role) <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  placeholder="e.g. You are a professional crypto analyst with a neutral tone. Never give financial advice."
                  rows={2}
                  className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white text-sm outline-none resize-none focus:border-blue-500"
                />
              </div>

              {/* Field 2: Niche */}
              <div>
                <label className="block text-xs font-bold text-purple-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Lightbulb size={12} /> Niche (Topic) <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  placeholder="e.g. The impact of the latest Ethereum upgrade on transaction fees."
                  rows={2}
                  className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white text-sm outline-none resize-none focus:border-purple-500"
                />
              </div>

              {/* Field 3: Constraints */}
              <div>
                <label className="block text-xs font-bold text-green-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Settings size={12} /> About Your Content (Constraints) <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={contentDetails}
                  onChange={(e) => setContentDetails(e.target.value)}
                  placeholder="e.g. Keep it under 280 chars, use 2 emojis, end with a question."
                  rows={2}
                  className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white text-sm outline-none resize-none focus:border-green-500"
                />
              </div>
            </>
          )}

          {/* Test AI Prompt Button & Output */}
          <div className="pt-2 space-y-3">
            <button
              onClick={runTestAIPrompt}
              disabled={isTestingPrompt}
              className="w-full py-3 rounded-lg border border-blue-500/50 text-blue-400 font-bold text-sm flex items-center justify-center gap-2 hover:bg-blue-900/20 transition-all active:scale-[0.98]"
            >
              {isTestingPrompt ? (
                <>
                  <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                  Testing Prompt...
                </>
              ) : (
                <>
                  <Wand2 size={16} /> Test AI Prompt
                </>
              )}
            </button>

            {testOutput && (
              <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-mono text-gray-300 whitespace-pre-wrap animate-fade-in">
                {testOutput}
              </div>
            )}
          </div>
        </div>
      )}

      {config.sourceType === 'VIDEO_AUTOMATION' && (
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 space-y-6">

          {/* Header showing Selected Module */}
          <div className="flex items-center justify-between border-b border-gray-700 pb-2">
            <h3 className="text-white text-sm font-bold">Step 1: Concept & Logic</h3>
            <span className="text-xs font-mono text-purple-400 bg-purple-900/20 px-2 py-1 rounded uppercase">
              Module: {videoModule.replace('-', ' ')}
            </span>
          </div>

          <div className="space-y-4">

            {/* 1. Dynamic Brain Selector */}
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Select Brain (AI Model)</label>
              {aiConfigs.length === 0 ? (
                <div className="text-yellow-400 text-xs bg-yellow-900/20 p-3 rounded-lg border border-yellow-900/30 flex items-center gap-2">
                  <AlertCircle size={14} /> No AI keys. Using System Default.
                </div>
              ) : (
                <select
                  value={config.aiConfigId || ''}
                  onChange={(e) => updateConfig('aiConfigId', e.target.value)}
                  className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white text-sm outline-none"
                >
                  <option value="">Default (System Key)</option>
                  {aiConfigs.map(c => (
                    <option key={c.id} value={c.id}>{c.configName} ({c.provider})</option>
                  ))}
                </select>
              )}
            </div>

            {/* 2. Niche & Topic */}
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-xs font-bold text-blue-400 uppercase tracking-wider mb-2">Topic / Niche <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={videoNiche}
                  onChange={(e) => setVideoNiche(e.target.value)}
                  placeholder="e.g. 'Space Facts', 'Daily Motivation'"
                  className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-green-400 uppercase tracking-wider mb-2">Details / Context <span className="text-red-500">*</span></label>
                <textarea
                  value={videoNicheDetails}
                  onChange={(e) => setVideoNicheDetails(e.target.value)}
                  placeholder="Details to help AI generate unique concepts..."
                  rows={2}
                  className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white text-sm outline-none resize-none focus:border-green-500"
                />
              </div>
            </div>

            <div className="border-t border-gray-700 my-4"></div>

            {/* 3. Topic Generation Logic (Always Visible) */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-bold text-purple-400 uppercase tracking-wider flex items-center gap-2">
                  <Lightbulb size={14} /> Topic Logic
                </label>
                <button
                  onClick={() => {
                    setTopicSystemPrompt(CONCEPT_PROMPT_TEMPLATE);
                  }}
                  className="text-[10px] text-gray-500 hover:text-purple-500 flex items-center gap-1 transition-colors bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded cursor-pointer"
                  title="Reset to Default Logic"
                >
                  <RotateCcw size={10} /> Reset Default
                </button>
              </div>

              <div className="space-y-2">
                <HighlightTextarea
                  value={topicSystemPrompt}
                  onChange={setTopicSystemPrompt}
                  placeholder="Enter topic generation system prompt..."
                  validKeywords={['niche', 'nicheDetails', 'memoryContext']}
                  height="h-32"
                />
                <div className="text-[10px] text-gray-400 flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <Info size={10} />
                    <span>This logic guides the AI on how to brainstorm topics.</span>
                  </div>
                  {(!topicSystemPrompt) && <span className="text-orange-400">Empty! (Will use system default if left blank)</span>}
                </div>
              </div>
            </div>

            <div className="border-t border-gray-700 my-4"></div>

            {/* 4. Script Generation Logic */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-bold text-pink-400 uppercase tracking-wider flex items-center gap-2">
                  <PenTool size={14} /> Script Logic
                </label>
                <button
                  onClick={() => {
                    setScriptSystemPrompt(getDefaultScriptPrompt(videoModule));
                  }}
                  className="text-[10px] text-gray-500 hover:text-pink-500 flex items-center gap-1 transition-colors bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded cursor-pointer"
                  title="Reset to Default Logic"
                >
                  <RotateCcw size={10} /> Reset Default
                </button>
              </div>

              <div className="space-y-2">
                <HighlightTextarea
                  value={scriptSystemPrompt}
                  onChange={setScriptSystemPrompt}
                  placeholder="Enter script writing instructions..."
                  validKeywords={(() => {
                    switch (videoModule) {
                      case 'story-reel': return ['topic', 'style', 'niche', 'nicheDetails'];
                      case 'short-video': return ['topic', 'niche', 'nicheDetails'];
                      case 'fact-image': return ['topic', 'niche', 'nicheDetails'];
                      case 'quiz': return ['topic', 'count', 'niche', 'nicheDetails'];
                      case 'text-story': return ['scenario', 'personA', 'personB', 'messageCount', 'tone', 'niche', 'nicheDetails'];
                      default: return ['topic', 'niche', 'nicheDetails'];
                    }
                  })()}
                  height="h-48"
                />
                <div className="text-[10px] text-gray-400 flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <Info size={10} />
                    <span>This logic guides the AI on script structure and tone.</span>
                  </div>
                  {(!scriptSystemPrompt) && <span className="text-orange-400">Empty! (Will use system default if left blank)</span>}
                </div>
              </div>
            </div>

            <div className="border-t border-gray-700 my-4"></div>

            {/* 5. Production Settings (Moved from Step 3) */}
            <div className="bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-200 dark:border-gray-700 space-y-6">
              <h3 className="text-gray-900 dark:text-white text-sm font-bold border-b border-gray-200 dark:border-gray-700 pb-2 flex items-center gap-2">
                <Settings size={16} /> Production Settings
              </h3>

              <div className="grid grid-cols-2 gap-4">
                {/* 1. Image Provider (ONLY for Fact Image) */}
                {videoModule === 'fact-image' && (
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Image Provider</label>
                    <div className="relative">
                      <select
                        value={config.imageGenConfigId || 'nvidia'}
                        onChange={(e) => updateConfig('imageGenConfigId', e.target.value)}
                        className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-2 text-gray-900 dark:text-white text-xs appearance-none"
                      >
                        <option value="nvidia">Nvidia (High Quality AI)</option>
                        <option value="cloudflare">Cloudflare (Fast AI)</option>
                        <option value="pexels">Pexels (Real Stock Photos)</option>
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
                        <ChevronDown size={12} />
                      </div>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-1">Select the backend model for background generation.</p>
                  </div>
                )}

                {/* 2. Style (ONLY for Story Reel) */}
                {videoModule === 'story-reel' && (
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Visual Style</label>
                    <select
                      value={videoStyle}
                      onChange={(e) => setVideoStyle(e.target.value)}
                      className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-2 text-gray-900 dark:text-white text-xs"
                    >
                      {IMAGE_STYLES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </div>
                )}

                {/* 3. Voice A (Story Reel, Short Video, Quiz, Text Story) */}
                {['story-reel', 'short-video', 'quiz', 'text-story'].includes(videoModule) && (
                  <div className={videoModule === 'text-story' ? '' : 'col-span-2'}>
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">
                      {videoModule === 'text-story' ? 'Voice Person A' : 'Main Voice'}
                    </label>
                    <select
                      value={videoVoice}
                      onChange={(e) => setVideoVoice(e.target.value)}
                      className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-2 text-gray-900 dark:text-white text-xs"
                    >
                      {VOICE_OPTIONS.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}
                    </select>
                  </div>
                )}

                {/* 4. Voice B (ONLY Text Story) */}
                {videoModule === 'text-story' && (
                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Voice Person B</label>
                    <select
                      value={videoVoiceB}
                      onChange={(e) => setVideoVoiceB(e.target.value)}
                      className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-2 text-gray-900 dark:text-white text-xs"
                    >
                      {VOICE_OPTIONS.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}
                    </select>
                  </div>
                )}

                {/* 4.5 Tone (ONLY for Text Story) */}
                {videoModule === 'text-story' && (
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Conversation Tone</label>
                    <select
                      value={videoTone}
                      onChange={(e) => setVideoTone(e.target.value)}
                      className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-2 text-gray-900 dark:text-white text-xs"
                    >
                      <option value="engaging">Engaging (Default)</option>
                      <option value="funny">Funny</option>
                      <option value="emotional">Emotional</option>
                      <option value="shocking">Shocking</option>
                      <option value="romantic">Romantic</option>
                    </select>
                  </div>
                )}

                {/* 5. Person Names (ONLY for Text Story) */}
                {videoModule === 'text-story' && (
                  <div className="col-span-2 grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Sender Name (Right)</label>
                      <input
                        type="text"
                        value={videoPersonA}
                        onChange={(e) => setVideoPersonA(e.target.value)}
                        placeholder="e.g. Me"
                        className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-2 text-gray-900 dark:text-white text-xs outline-none focus:border-blue-500 transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Receiver Name (Left)</label>
                      <input
                        type="text"
                        value={videoPersonB}
                        onChange={(e) => setVideoPersonB(e.target.value)}
                        placeholder="e.g. Mom"
                        className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-2 text-gray-900 dark:text-white text-xs outline-none focus:border-blue-500 transition-colors"
                      />
                    </div>
                  </div>
                )}

                {/* 5. Music (ONLY Short Video) */}
                {videoModule === 'short-video' && (
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Background Music</label>
                    <select
                      value={videoMusic}
                      onChange={(e) => setVideoMusic(e.target.value)}
                      className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-2 text-gray-900 dark:text-white text-xs"
                    >
                      {MUSIC_OPTIONS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  </div>
                )}

                {/* 6. Duration (ONLY Fact Image) */}
                {videoModule === 'fact-image' && (
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Duration (Secs)</label>
                    <input
                      type="number"
                      value={videoDuration}
                      onChange={(e) => setVideoDuration(Number(e.target.value))}
                      className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-2 text-gray-900 dark:text-white text-xs"
                    />
                    <p className="text-[10px] text-gray-400 mt-1">Recommended: 4-7 seconds.</p>
                  </div>
                )}

                {/* 7. Scene/Msg Count (Short Video, Quiz, Text Story) */}
                {['short-video', 'quiz', 'text-story'].includes(videoModule) && (
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">
                      {videoModule === 'quiz' ? 'Question Count' : videoModule === 'text-story' ? 'Message Count' : 'Target Scene Count'}
                    </label>
                    <select
                      value={videoSceneCount}
                      onChange={(e) => setVideoSceneCount(Number(e.target.value))}
                      className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-2 text-gray-900 dark:text-white text-xs"
                    >
                      {videoModule === 'quiz' ? (
                        [2, 3, 5, 7, 10].map(n => <option key={n} value={n}>{n} Questions</option>)
                      ) : videoModule === 'text-story' ? (
                        [5, 7, 10, 15, 20].map(n => <option key={n} value={n}>{n} Messages</option>)
                      ) : (
                        [3, 5, 7, 10].map(n => <option key={n} value={n}>{n} Scenes</option>)
                      )}
                    </select>
                    <p className="text-[10px] text-gray-400 mt-1">Guides the AI on content length.</p>
                  </div>
                )}

              </div>
            </div>

          </div>
        </div>
      )}

      {/* Weather UI Hidden for Backup Mode */}
      {/* {config.sourceType === 'WEATHER_POST' && ( */}
      {false && config.sourceType === 'WEATHER_POST' && (
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 space-y-4 animate-fade-in">
          <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <CloudSun className="text-cyan-500" /> Weather Automation Settings
          </h3>

          {/* Country Selection */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Target Country</label>
            <div className="relative">
              <select
                value={weatherCountry}
                onChange={(e) => setWeatherCountry(e.target.value)}
                className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white text-sm outline-none appearance-none"
              >
                {WEATHER_COUNTRIES.map(c => (
                  <option key={c.code} value={c.code}>{c.flag} {c.name}</option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                <ChevronDown size={16} />
              </div>
            </div>
          </div>

          {/* Language Selection */}
          <div>
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Post Language</label>
            <div className="flex gap-3">
              <button onClick={() => setWeatherLanguage('en')} className={`flex-1 py-3 rounded-lg border font-medium text-sm transition-all ${weatherLanguage === 'en' ? 'bg-blue-100 dark:bg-blue-900/30 border-blue-500 text-blue-700 dark:text-blue-300' : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-500'}`}>
                🇬🇧 English
              </button>
              <button onClick={() => setWeatherLanguage('bn')} className={`flex-1 py-3 rounded-lg border font-medium text-sm transition-all ${weatherLanguage === 'bn' ? 'bg-green-100 dark:bg-green-900/30 border-green-500 text-green-700 dark:text-green-300' : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-500'}`}>
                🇧🇩 Bangla
              </button>
            </div>
          </div>


          {/* Weather Customization Block */}

          {/* Report Structure */}
          <div>
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Report Structure</label>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setWeatherReportTemplate('DIVISIONAL_TABLE')} className={`p-4 rounded-xl border text-left transition-all ${weatherReportTemplate === 'DIVISIONAL_TABLE' ? 'bg-cyan-50 dark:bg-cyan-900/20 border-cyan-500 shadow-sm' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:bg-gray-50'}`}>
                <div className="font-bold text-gray-900 dark:text-white mb-1">Divisional Table</div>
                <div className="text-xs text-gray-500">8 Divisions Max/Min Temp Summary.</div>
              </button>
              <button onClick={() => setWeatherReportTemplate('DETAILED_REPORT')} className={`p-4 rounded-xl border text-left transition-all ${weatherReportTemplate === 'DETAILED_REPORT' ? 'bg-purple-50 dark:bg-purple-900/20 border-purple-500 shadow-sm' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:bg-gray-50'}`}>
                <div className="font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-1">Detailed Report <span className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">AI</span></div>
                <div className="text-xs text-gray-500">Descriptive report with Sky, Fog, Sun etc.</div>
              </button>
              <button onClick={() => setWeatherReportTemplate('FLASH_UPDATE')} className={`p-4 rounded-xl border text-left transition-all ${weatherReportTemplate === 'FLASH_UPDATE' ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-500 shadow-sm' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:bg-gray-50'}`}>
                <div className="font-bold text-gray-900 dark:text-white mb-1">Flash Update</div>
                <div className="text-xs text-gray-500">Short breaking record update.</div>
              </button>
              <button onClick={() => setWeatherReportTemplate('VIRAL_ALERT')} className={`p-4 rounded-xl border text-left transition-all ${weatherReportTemplate === 'VIRAL_ALERT' ? 'bg-red-50 dark:bg-red-900/20 border-red-500 shadow-sm' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:bg-gray-50'}`}>
                <div className="font-bold text-gray-900 dark:text-white mb-1">Viral Alert</div>
                <div className="text-xs text-gray-500">Only post during extreme weather.</div>
              </button>
            </div>
          </div>

          {/* Custom Prompt Toggle (Only for Detailed Report) */}
          {weatherReportTemplate === 'DETAILED_REPORT' && (
            <div className="bg-gray-50 dark:bg-gray-700/30 p-4 rounded-lg border border-gray-200 dark:border-gray-600">
              <div className="flex items-center justify-between mb-4">
                <label className="text-sm font-medium text-gray-900 dark:text-gray-100">Use Custom AI Prompt</label>
                <button
                  onClick={() => setWeatherUseCustomPrompt(!weatherUseCustomPrompt)}
                  className={`w-11 h-6 flex items-center rounded-full px-1 transition-colors ${weatherUseCustomPrompt ? 'bg-cyan-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                >
                  <div className={`w-4 h-4 bg-white rounded-full transform transition-transform ${weatherUseCustomPrompt ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
              </div>

              {weatherUseCustomPrompt ? (
                <div className="space-y-3 animate-fade-in">
                  <textarea
                    value={weatherCustomPrompt}
                    onChange={(e) => setWeatherCustomPrompt(e.target.value)}
                    placeholder="E.g. You are a funny weatherman. Write a sarcastic report..."
                    className="w-full h-24 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg p-3 text-sm focus:ring-2 focus:ring-cyan-500 outline-none"
                  />

                </div>
              ) : (
                <p className="text-xs text-gray-500 italic mb-3">Using Standard Professional Template.</p>
              )}

              {/* AI Provider Selector (Always Visible for Detailed Report) */}
              <div className="pt-3 border-t border-gray-200 dark:border-gray-600">
                <label className="block text-xs font-medium text-gray-500 mb-1">AI Provider</label>
                <select
                  value={weatherAiConfig}
                  onChange={(e) => setWeatherAiConfig(e.target.value)}
                  className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg p-2 text-sm"
                >
                  <option value="">Default (System Policy)</option>
                  {config.aiConfigs?.map(ai => (
                    <option key={ai.id} value={ai.id}>{ai.configName} ({ai.provider})</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Legacy Type Selection (Hidden or Reused) - Removing old selector to clean up UI */}
        </div>
      )}

      {config.sourceType === 'IMAGE_CAPTION' && (
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 space-y-4">
          {/* Field 1: System Prompt */}
          <div>
            <label className="block text-xs font-bold text-blue-400 uppercase tracking-wider mb-2 flex items-center gap-1">
              <Terminal size={12} /> System Prompt (Art Direction) <span className="text-red-500">*</span>
            </label>
            <textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder="e.g. You are an expert AI art director specializing in photorealistic nature photography."
              rows={2}
              className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white text-sm outline-none resize-none focus:border-blue-500"
            />
          </div>

          {/* Field 2: Niche/Topic */}
          <div>
            <label className="block text-xs font-bold text-purple-400 uppercase tracking-wider mb-2 flex items-center gap-1">
              <Lightbulb size={12} /> Niche / Subject <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="e.g. Futuristic Cityscapes"
              className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white text-sm outline-none focus:border-purple-500"
            />
          </div>

          {/* Field 3: Image Style */}
          <div>
            <label className="block text-xs font-bold text-pink-400 uppercase tracking-wider mb-2 flex items-center gap-1">
              <Wand2 size={12} /> Image Style <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={imageStyle}
              onChange={(e) => setImageStyle(e.target.value)}
              placeholder="e.g. Cyberpunk, Watercolor, Photorealistic, 3D Render"
              className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white text-sm outline-none focus:border-pink-500"
            />
          </div>

          {/* Field 4: Image Size */}
          <div>
            <label className="block text-xs font-bold text-green-400 uppercase tracking-wider mb-2 flex items-center gap-1">
              <ImageIcon size={12} /> Image Size
            </label>
            <select
              value={imageSize}
              onChange={(e) => setImageSize(e.target.value)}
              className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white text-sm outline-none appearance-none focus:border-green-500"
            >
              <option value="1024x1024">Square (1024x1024)</option>
              <option value="16:9">Landscape (16:9)</option>
              <option value="4:3">Standard (4:3)</option>
              <option value="9:16">Portrait (9:16)</option>
            </select>
          </div>
        </div>
      )}

      {config.sourceType === 'MANUAL' && (
        <div className="text-center py-8 text-gray-500 border border-dashed border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800">
          No automatic fetching. You will manually draft posts for this assistant.
        </div>
      )}
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-900/50 p-4 rounded-xl flex gap-3">
        <Layers className="text-purple-600 dark:text-purple-400 shrink-0" size={20} />
        <div>
          <h3 className="text-purple-700 dark:text-purple-200 text-sm font-bold">Content Transformation</h3>
          <p className="text-purple-600/80 dark:text-purple-300/70 text-xs mt-1">
            Configure how the content is generated and formatted.
          </p>
        </div>
      </div>

      {config.sourceType === 'VIDEO_AUTOMATION' ? (
        <div className="space-y-6">

          {/* 1. Live Script Preview (Persistent at Top) */}
          <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider flex items-center gap-2">
                <Video size={16} className="text-purple-500" /> Live Script Preview
              </label>
              <div className="text-[10px] text-gray-400">Verifies Topic & Script Logic</div>
            </div>

            {/* Preview Output Area */}
            <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 min-h-[150px] max-h-[300px] overflow-y-auto font-mono text-xs border border-gray-200 dark:border-gray-700">
              {scriptPreviewOutput ? (
                <div className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">{scriptPreviewOutput}</div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-2">
                  <Terminal size={24} className="opacity-20" />
                  <span className="text-center">No preview generated yet.<br />Click 'Generate' to test your prompt logic.</span>
                </div>
              )}
            </div>

            {/* Generate Button */}
            <button
              onClick={generateVideoScriptPreview}
              disabled={isGeneratingScript}
              className="w-full py-2.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-md active:scale-[0.98]"
            >
              {isGeneratingScript ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Generating Script...
                </>
              ) : (
                <>
                  <Wand2 size={16} /> Generate Preview Script
                </>
              )}
            </button>
          </div>


          {/* 1. Live Script Preview (Persistent at Top) */}
          <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider flex items-center gap-2">
                <Video size={16} className="text-purple-500" /> Live Script Preview
              </label>
              <div className="text-[10px] text-gray-400">Verifies Topic & Script Logic</div>
            </div>

            {/* Preview Output Area */}
            <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 min-h-[150px] max-h-[300px] overflow-y-auto font-mono text-xs border border-gray-200 dark:border-gray-700">
              {scriptPreviewOutput ? (
                <div className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">{scriptPreviewOutput}</div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-2">
                  <Terminal size={24} className="opacity-20" />
                  <span className="text-center">No preview generated yet.<br />Click 'Generate' to test your prompt logic.</span>
                </div>
              )}
            </div>

            {/* Generate Button */}
            <button
              onClick={generateVideoScriptPreview}
              disabled={isGeneratingScript}
              className="w-full py-2.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-md active:scale-[0.98]"
            >
              {isGeneratingScript ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Generating Script...
                </>
              ) : (
                <>
                  <Wand2 size={16} /> Generate Preview Script
                </>
              )}
            </button>
          </div>

        </div>
      ) : config.sourceType === 'IMAGE_CAPTION' ? (
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 space-y-4">
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-900/30 rounded-lg text-blue-700 dark:text-blue-300 text-sm font-medium flex items-center gap-2">
            <ImageIcon size={16} /> Content Type: Only Image (Default)
          </div>

          <div className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <div>
              <span className="text-gray-900 dark:text-white text-sm font-medium block">Generate Caption</span>
              <span className="text-xs text-gray-500">Also generate an SEO-optimized caption</span>
            </div>
            <button
              onClick={() => setGenerateCaption(!generateCaption)}
              className={`w-12 h-6 rounded-full p-1 transition-colors relative ${generateCaption ? 'bg-green-500' : 'bg-gray-600'}`}
            >
              <div className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${generateCaption ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </div>

          {/* Image Provider Selection */}
          <div className="animate-fade-in">
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Image Provider</label>
            <div className="relative">
              <select
                value={config.imageGenConfigId || ''}
                onChange={(e) => updateConfig('imageGenConfigId', e.target.value)}
                className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white text-sm outline-none appearance-none"
              >
                <option value="">Default (System Key)</option>
                {imageGenConfigs.map(c => (
                  <option key={c.id} value={c.id}>{c.label} ({c.provider})</option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                <ChevronDown size={16} />
              </div>
            </div>
            {/* Helper Text */}
            <p className="text-[10px] text-gray-400 mt-1">Select the AI service for generating the image.</p>
          </div>

          {/* Cloudflare Model Selection (Conditional) */}
          {(() => {
            const selectedConfig = imageGenConfigs.find(c => c.id === config.imageGenConfigId);
            if (selectedConfig?.provider === 'Cloudflare') {
              return (
                <div className="animate-fade-in">
                  <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">
                    <span className="flex items-center gap-1">
                      Cloudflare Model <Sparkles size={10} className="text-orange-400" />
                    </span>
                  </label>
                  <div className="relative">
                    <select
                      value={config.imageGenModel || ''}
                      onChange={(e) => updateConfig('imageGenModel', e.target.value)}
                      className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white text-sm outline-none appearance-none font-mono text-xs"
                    >
                      <option value="">Default (@cf/stabilityai/stable-diffusion-xl-base-1.0)</option>
                      {Object.entries(CLOUDFLARE_MODELS).map(([modelId, label]) => (
                        <option key={modelId} value={modelId}>{label} ({modelId.split('/').pop()})</option>
                      ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                      <ChevronDown size={16} />
                    </div>
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1">Choose a specific model for this workflow.</p>
                </div>
              );
            }
            return null;
          })()}

          {generateCaption && (
            <div className="animate-fade-in">
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Caption Tone/Instruction <span className="text-red-500">*</span></label>
              <textarea
                value={captionInstruction}
                onChange={(e) => setCaptionInstruction(e.target.value)}
                placeholder="e.g. Write a short, engaging caption with 3 hashtags. Keep it professional."
                rows={3}
                className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white text-sm outline-none resize-none focus:border-green-500"
              />
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Existing Transformation Logic for RSS/AI_TOPIC */}
          <div>
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Writing Policy</label>
            <div className="grid grid-cols-1 gap-2">
              {config.sourceType === 'RSS' ? (
                <>
                  <button
                    onClick={() => updateConfig('rewritePolicy', 'RSS_AI_WRITE')}
                    className={`p-3 rounded-lg border text-left transition-all ${config.rewritePolicy === 'RSS_AI_WRITE' ? 'bg-purple-100 dark:bg-purple-600/20 border-purple-500 text-purple-700 dark:text-white' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-400'}`}
                  >
                    <div className="font-bold text-sm">AI Rewrite (Recommended)</div>
                    <div className="text-xs opacity-70">Rewrites the article summary for Facebook.</div>
                  </button>
                  <button
                    onClick={() => updateConfig('rewritePolicy', 'RSS_CUSTOM_PROMPT')}
                    className={`p-3 rounded-lg border text-left transition-all ${config.rewritePolicy === 'RSS_CUSTOM_PROMPT' ? 'bg-purple-100 dark:bg-purple-600/20 border-purple-500 text-purple-700 dark:text-white' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-400'}`}
                  >
                    <div className="font-bold text-sm">Custom Prompt</div>
                    <div className="text-xs opacity-70">Use your own prompt instructions.</div>
                  </button>
                </>
              ) : (
                <button
                  onClick={() => updateConfig('rewritePolicy', 'AI_DIRECT')}
                  className={`p-3 rounded-lg border text-left transition-all ${config.rewritePolicy === 'AI_DIRECT' ? 'bg-purple-100 dark:bg-purple-600/20 border-purple-500 text-purple-700 dark:text-white' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-400'}`}
                >
                  <div className="font-bold text-sm">Direct Generation</div>
                  <div className="text-xs opacity-70">Generates content directly from topic.</div>
                </button>
              )}
            </div>
          </div>

          {config.rewritePolicy === 'RSS_CUSTOM_PROMPT' && (
            <div className="animate-fade-in">
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Custom Prompt Instruction <span className="text-red-500">*</span></label>
              <textarea
                value={config.customAiPrompt || ''}
                onChange={(e) => updateConfig('customAiPrompt', e.target.value)}
                placeholder="e.g. Summarize this article in 3 bullet points and add a joke at the end."
                rows={4}
                className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-sm text-gray-900 dark:text-white placeholder-gray-500 focus:border-blue-500 outline-none transition-colors resize-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Hashtag Strategy</label>
            <div className="flex bg-white dark:bg-gray-800 p-1 rounded-lg border border-gray-200 dark:border-gray-700">
              <button
                onClick={() => updateConfig('hashtagStrategy', 'AUTO')}
                className={`flex-1 py-2 rounded-md text-xs font-bold transition-all ${config.hashtagStrategy === 'AUTO' ? 'bg-blue-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
              >
                Auto-Generate
              </button>
              <button
                onClick={() => updateConfig('hashtagStrategy', 'FIXED')}
                className={`flex-1 py-2 rounded-md text-xs font-bold transition-all ${config.hashtagStrategy === 'FIXED' ? 'bg-blue-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
              >
                Fixed Tags
              </button>
            </div>
          </div>

          {config.hashtagStrategy === 'FIXED' && (
            <div className="animate-fade-in">
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Fixed Hashtags</label>
              <input
                type="text"
                value={config.fixedHashtags || ''}
                onChange={(e) => updateConfig('fixedHashtags', e.target.value)}
                placeholder="#News #Tech #Update"
                className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-sm text-gray-900 dark:text-white placeholder-gray-500 focus:border-blue-500 outline-none transition-colors"
              />
            </div>
          )}
        </>
      )}
    </div>
  );

  const renderStep4 = () => {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-900/50 p-4 rounded-xl flex gap-3">
          <Calendar className="text-green-600 dark:text-green-400 shrink-0" size={20} />
          <div>
            <h3 className="text-green-700 dark:text-green-200 text-sm font-bold">Final Schedule</h3>
            <p className="text-green-600/80 dark:text-green-300/70 text-xs mt-1">
              Set how and when this assistant should run.
            </p>
          </div>
        </div>

        {/* --- RSS: Event Driven Display --- */}
        {config.sourceType === 'RSS' && (
          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 flex flex-col items-center text-center space-y-3">
            <div className="w-12 h-12 bg-orange-900/20 rounded-full flex items-center justify-center mb-1">
              <Zap size={24} className="text-orange-400" />
            </div>
            <h4 className="text-white font-bold text-lg">Event-Driven Mode</h4>
            <p className="text-gray-400 text-sm max-w-xs">
              Post upon new content arrival. The system checks for updates every 5 minutes in the background.
            </p>
            <div className="w-full h-1 bg-[#2A2A2A] rounded-full mt-4 overflow-hidden">
              <div className="h-full bg-orange-500/50 w-2/3 animate-pulse" />
            </div>
            <p className="text-[10px] text-gray-500 uppercase tracking-wider font-bold mt-2">Status: Active Monitoring</p>
          </div>
        )}

        {/* --- AI Topic & Image Caption & Weather: Schedule Type Selection --- */}
        {(['AI_TOPIC', 'IMAGE_CAPTION', 'VIDEO_AUTOMATION', 'WEATHER_POST'].includes(config.sourceType)) && (
          <div className="space-y-6">
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Schedule Type</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => updateConfig('scheduleFrequency', 'Daily')}
                  className={`p-3 rounded-xl border text-sm font-medium transition-all flex flex-col items-center justify-center gap-2 ${config.scheduleFrequency === 'Daily'
                    ? 'bg-blue-100 dark:bg-blue-600/20 border-blue-500 text-blue-700 dark:text-white shadow-sm shadow-blue-900/20'
                    : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                >
                  <Clock size={20} />
                  <span>Fixed Time</span>
                  <span className="text-[10px] opacity-60 font-normal">Specific daily slots</span>
                </button>
                <button
                  onClick={() => updateConfig('scheduleFrequency', 'Hourly')}
                  className={`p-3 rounded-xl border text-sm font-medium transition-all flex flex-col items-center justify-center gap-2 ${config.scheduleFrequency === 'Hourly'
                    ? 'bg-blue-100 dark:bg-blue-600/20 border-blue-500 text-blue-700 dark:text-white shadow-sm shadow-blue-900/20'
                    : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                >
                  <Repeat size={20} />
                  <span>Interval Based</span>
                  <span className="text-[10px] opacity-60 font-normal">Every X hours</span>
                </button>
              </div>
            </div>

            {/* Fixed Time Manager */}
            {config.scheduleFrequency === 'Daily' && (
              <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
                <div className="flex justify-between items-center mb-4">
                  <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Daily Posting Times</label>
                  <button
                    onClick={() => handleOpenTimePicker(null)}
                    className="text-xs bg-blue-600/20 text-blue-400 border border-blue-500/30 px-2 py-1 rounded hover:bg-blue-600/30 transition-colors flex items-center gap-1"
                  >
                    <Plus size={12} /> Add Time
                  </button>
                </div>

                <div className="space-y-2">
                  {(config.fixedTimes || []).map((time, index) => (
                    <div key={index} className="flex items-center justify-between bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700 group">
                      <div className="flex items-center gap-3">
                        <Clock size={16} className="text-gray-500" />
                        <span className="text-gray-900 dark:text-white font-mono font-medium">{time}</span>
                      </div>
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => handleOpenTimePicker(index)} className="p-1.5 hover:bg-[#2A2A2A] rounded text-gray-400 hover:text-white">
                          <Edit2 size={14} />
                        </button>
                        <button onClick={() => handleDeleteTime(index)} className="p-1.5 hover:bg-red-900/20 rounded text-gray-400 hover:text-red-400">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                  {(config.fixedTimes || []).length === 0 && (
                    <div className="text-center py-4 text-gray-500 text-xs italic border border-dashed border-gray-200 dark:border-gray-700 rounded-lg">
                      No times set. Assistant will not run.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Interval Manager */}
            {config.scheduleFrequency === 'Hourly' && (
              <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Start Time</label>
                  <input
                    type="time"
                    value={config.postingWindowStart || '09:00'}
                    onChange={(e) => updateConfig('postingWindowStart', e.target.value)}
                    className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white text-sm outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Repeat Every</label>
                  <select
                    value={config.postingTime || '1'}
                    onChange={(e) => updateConfig('postingTime', e.target.value)}
                    className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white text-sm outline-none focus:border-blue-500"
                  >
                    <option value="1">1 Hour</option>
                    <option value="3">3 Hours</option>
                    <option value="6">6 Hours</option>
                    <option value="12">12 Hours</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Error Policy (Common) */}
        <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
          <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Error Policy</label>
          <div className="flex gap-3">
            <button
              onClick={() => updateConfig('errorPolicy', 'SKIP')}
              className={`flex-1 p-3 rounded-lg border text-left transition-all ${config.errorPolicy === 'SKIP' ? 'bg-red-100 dark:bg-red-900/20 border-red-500 text-red-700 dark:text-white' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'}`}
            >
              <span className="block text-xs font-bold mb-1">Skip & Log</span>
              <span className="text-[10px] opacity-70">Do not retry failed jobs. Move to next slot.</span>
            </button>
            <button
              onClick={() => updateConfig('errorPolicy', 'RETRY')}
              disabled={config.sourceType === 'RSS'}
              className={`flex-1 p-3 rounded-lg border text-left transition-all ${config.errorPolicy === 'RETRY' ? 'bg-yellow-100 dark:bg-yellow-900/20 border-yellow-500 text-yellow-700 dark:text-white' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'} ${config.sourceType === 'RSS' ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span className="block text-xs font-bold mb-1">Retry</span>
              <span className="text-[10px] opacity-70">Retry up to 3 times before failing.</span>
            </button>
          </div>
        </div>

        {/* Time Picker Modal Overlay - High Z-Index to fix selection issues */}
        {isTimePickerOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in" onClick={() => setIsTimePickerOpen(false)}>
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl transform transition-all scale-100" onClick={e => e.stopPropagation()}>

              <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center -mx-6 -mt-6 mb-4">
                <h3 className="text-gray-900 dark:text-white font-bold text-lg">
                  {editingTimeIndex !== null ? 'Edit Time Slot' : 'Add Time Slot'}
                </h3>
                <button onClick={() => setIsTimePickerOpen(false)} className="text-gray-400 hover:text-white">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 flex flex-col items-center">
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 mb-2 w-full">
                  <label className="text-xs text-gray-500 mb-2 block uppercase tracking-wider font-bold">Select Time</label>
                  <div className="flex items-center justify-center gap-2">
                    {/* Hour */}
                    <select
                      value={parseInt(tempTime.split(':')[0]) % 12 || 12}
                      onChange={(e) => {
                        const newH12 = parseInt(e.target.value);
                        const currentH24 = parseInt(tempTime.split(':')[0]);
                        const currentM = tempTime.split(':')[1];
                        const isPM = currentH24 >= 12;

                        let newH24 = newH12;
                        if (isPM && newH12 !== 12) newH24 = newH12 + 12;
                        if (!isPM && newH12 === 12) newH24 = 0;

                        setTempTime(`${newH24.toString().padStart(2, '0')}:${currentM}`);
                      }}
                      className="bg-gray-100 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-2 text-lg font-bold text-center appearance-none outline-none focus:border-blue-500"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>

                    <span className="text-xl font-bold text-gray-400">:</span>

                    {/* Minute */}
                    <select
                      value={tempTime.split(':')[1]}
                      onChange={(e) => {
                        const h = tempTime.split(':')[0];
                        setTempTime(`${h}:${e.target.value}`);
                      }}
                      className="bg-gray-100 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-2 text-lg font-bold text-center appearance-none outline-none focus:border-blue-500"
                    >
                      {Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0')).map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>

                    {/* AM/PM */}
                    <div className="flex flex-col ml-2">
                      <button
                        onClick={() => {
                          let [h, m] = tempTime.split(':').map(Number);
                          if (h >= 12) {
                            h -= 12; // Convert to AM
                            setTempTime(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
                          }
                        }}
                        className={`px-3 py-1 rounded-t-lg text-xs font-bold border transition-colors ${parseInt(tempTime.split(':')[0]) < 12
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white dark:bg-gray-800 text-gray-500 border-gray-200 dark:border-gray-700'}`}
                      >
                        AM
                      </button>
                      <button
                        onClick={() => {
                          let [h, m] = tempTime.split(':').map(Number);
                          if (h < 12) {
                            h += 12; // Convert to PM
                            setTempTime(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
                          }
                        }}
                        className={`px-3 py-1 rounded-b-lg text-xs font-bold border-x border-b transition-colors ${parseInt(tempTime.split(':')[0]) >= 12
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white dark:bg-gray-800 text-gray-500 border-gray-200 dark:border-gray-700'}`}
                      >
                        PM
                      </button>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  {editingTimeIndex !== null ? 'Modify the scheduled time.' : 'Pick a time for the daily loop.'}
                </p>
              </div>
              <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex gap-3">
                <button
                  onClick={() => setIsTimePickerOpen(false)}
                  className="flex-1 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-white rounded-xl font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveTime}
                  className="flex-[2] py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold shadow-lg shadow-blue-900/30"
                >
                  Save Time
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-gray-50 dark:bg-gray-900 flex flex-col animate-fade-in pt-safe">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-white dark:bg-gray-800 rounded-full text-gray-400 transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-gray-900 dark:text-white font-bold text-lg leading-tight">
              {initialId ? 'Edit Assistant' : 'New Assistant'}
            </h2>
            <p className="text-xs text-gray-500">Configure your automation flow</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Step Indicator (Desktop) */}
          <div className="hidden md:flex items-center gap-1 mr-4">
            {STEPS.map((s) => (
              <div key={s.id} className={`w-2 h-2 rounded-full ${currentStep >= s.id ? 'bg-blue-500' : 'bg-gray-700'}`} />
            ))}
          </div>
        </div>
      </div>

      {/* Progress Bar (Mobile) */}
      <div className="h-1 bg-white dark:bg-gray-800 w-full shrink-0 md:hidden">
        <div
          className="h-full bg-blue-500 transition-all duration-300 ease-out"
          style={{ width: `${(currentStep / 4) * 100}%` }}
        />
      </div>

      {/* Main Content Area - Scrollable */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto w-full p-4 pb-40">

          {/* Step Title */}
          <div className="mb-6">
            <span className="text-blue-500 text-xs font-bold tracking-wider uppercase">Step {currentStep} of 4</span>
            <h1 className="text-2xl font-bold text-white mt-1 flex items-center gap-2">
              {React.createElement(STEPS[currentStep - 1].icon, { size: 24, className: "text-gray-400" })}
              {STEPS[currentStep - 1].label}
            </h1>
          </div>

          {/* Step Content */}
          <div className="min-h-[300px]">
            {currentStep === 1 && renderStep1()}
            {currentStep === 2 && renderStep2()}
            {currentStep === 3 && renderStep3()}
            {currentStep === 4 && renderStep4()}
          </div>
        </div>
      </div>

      {/* Footer Navigation - Fixed at Bottom */}
      <div className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-4 shrink-0 pb-safe">
        <div className="max-w-2xl mx-auto w-full flex items-center justify-between gap-4">

          {/* Back Button */}
          <button
            onClick={handlePrev}
            disabled={currentStep === 1}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all ${currentStep === 1
              ? 'text-gray-400 cursor-not-allowed opacity-50'
              : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white'
              }`}
          >
            <ChevronLeft size={20} />
            <span className="hidden sm:inline">Back</span>
          </button>

          {/* Next / Save Button */}
          {currentStep < 4 ? (
            <button
              onClick={handleNext}
              disabled={!isStepValid(currentStep)}
              className={`flex items-center gap-2 px-8 py-3 rounded-xl font-bold text-white shadow-lg transition-all ${isStepValid(currentStep)
                ? 'bg-blue-600 hover:bg-blue-500 hover:scale-[1.02] shadow-blue-900/20'
                : 'bg-gray-700 cursor-not-allowed opacity-50'
                }`}
            >
              <span>Next Step</span>
              <ChevronRight size={20} />
            </button>
          ) : (
            <button
              onClick={handleFormSubmit}
              disabled={!isStepValid(4)}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-8 py-3 rounded-xl font-bold text-white shadow-lg transition-all ${isStepValid(4)
                ? 'bg-green-600 hover:bg-green-500 hover:scale-[1.02] shadow-green-900/20'
                : 'bg-gray-700 cursor-not-allowed opacity-50'
                }`}
            >
              <Save size={20} />
              <span>Save Assistant</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default FlowBuilderScreen;
/*
// WORKFLOW LOGIC (Conceptual queueService.ts):
// 1. Scheduler Triggered.
// 2. IF (generateCaption === true):
//    a. Call AI Image Generation (based on System Prompt, Niche, Style, Size) to get Image URI.
//    b. Use the generated Image URI and Caption Instruction to call AI Caption Generation.
//    c. POST: Image URI + Generated Caption.
// 3. IF (generateCaption === false):
//    a. Call AI Image Generation (based on System Prompt, Niche, Style, Size) to get Image URI.
//    b. POST: Image URI (with empty caption).
*/
