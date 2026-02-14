import React, { useState, useCallback, useEffect } from 'react';
import {
    Film, Video, ImageIcon, HelpCircle, MessageSquare, Upload,
    Plus, Trash2, Play, Download, ExternalLink,
    Loader2, CheckCircle, AlertCircle, Sparkles, HardDrive, Send
} from 'lucide-react';
import { storageService, STORAGE_EVENT } from '../services/storageService';
import {
    ncakitService,
    NcaJobStatus,
    NcaShortVideoScene,
    NcaQuizItem,
    NcaTextStoryMessage
} from '../services/ncakitService';
import { videoAiService } from '../services/videoAiService';
import { hfStorageService } from '../services/hfStorageService';
import { manualService } from '../services/manualService'; // Unified Manual Service
import { AiConfig, SocialMediaAccount, SocialPlatform } from '../types';

type VideoTab = 'story' | 'video' | 'fact' | 'quiz' | 'textstory' | 'upload';

// Voice options - Complete 60+ voices
const VOICE_OPTIONS = [
    // 🇺🇸 English (US) - Female
    { value: 'af_heart', label: '❤️ Heart - Cute emotional (Reels)' },
    { value: 'af_bella', label: 'Bella - Sweet friendly (TikTok)' },
    { value: 'af_nova', label: 'Nova - Energetic young (TikTok)' },
    { value: 'af_sarah', label: 'Sarah - Professional (YouTube)' },
    { value: 'af_alloy', label: 'Alloy - Neutral clear (Narration)' },
    { value: 'af_aoede', label: 'Aoede - Soft musical (Podcast)' },
    { value: 'af_jessica', label: 'Jessica - Natural conversational' },
    { value: 'af_kore', label: 'Kore - Serious calm (Documentary)' },
    { value: 'af_nicole', label: 'Nicole - Cheerful bright' },
    { value: 'af_river', label: 'River - Soft peaceful' },
    { value: 'af_sky', label: 'Sky - Light airy' },
    { value: 'af_jadzia', label: 'Jadzia - Confident adult' },
    // 🇺🇸 English (US) - Male
    { value: 'am_fenrir', label: '🔥 Fenrir - Epic powerful (Trailer)' },
    { value: 'am_adam', label: 'Adam - Neutral narrator (Audiobook)' },
    { value: 'am_michael', label: 'Michael - Professional (Tutorial)' },
    { value: 'am_echo', label: 'Echo - Calm deep (Meditation)' },
    { value: 'am_eric', label: 'Eric - Friendly (Vlog)' },
    { value: 'am_liam', label: 'Liam - Youthful (TikTok)' },
    { value: 'am_onyx', label: 'Onyx - Dark intense (Thriller)' },
    { value: 'am_puck', label: 'Puck - Playful (Gaming)' },
    { value: 'am_santa', label: 'Santa - Warm old (Kids)' },
    // 🇬🇧 English (UK) - Female
    { value: 'bf_emma', label: '🇬🇧 Emma - Neutral British (Documentary)' },
    { value: 'bf_alice', label: '🇬🇧 Alice - Elegant (Luxury)' },
    { value: 'bf_lily', label: '🇬🇧 Lily - Soft storyteller (Audiobook)' },
    // 🇬🇧 English (UK) - Male
    { value: 'bm_george', label: '🇬🇧 George - Classic BBC (Education)' },
    { value: 'bm_daniel', label: '🇬🇧 Daniel - Gentle narration' },
    { value: 'bm_fable', label: '🇬🇧 Fable - Deep storyteller' },
    { value: 'bm_lewis', label: '🇬🇧 Lewis - Calm audiobook' },
    // 🇮🇳 Indian English
    { value: 'if_sara', label: '🇮🇳 Sara - Friendly (Explainers)' },
    { value: 'im_nicola', label: '🇮🇳 Nicola - Calm (Tutorials)' },
    // 🇯🇵 Japanese
    { value: 'jf_alpha', label: '🇯🇵 Alpha - Cute anime (Reels)' },
    { value: 'jf_gongitsune', label: '🇯🇵 Gongitsune - Narrative' },
    { value: 'jf_nezumi', label: '🇯🇵 Nezumi - Kid playful' },
    { value: 'jf_tebukuro', label: '🇯🇵 Tebukuro - Soft calm (ASMR)' },
    { value: 'jm_kumo', label: '🇯🇵 Kumo - Young narrator' },
    // 🇨🇳 Chinese (Mandarin)
    { value: 'zf_xiaobei', label: '🇨🇳 Xiaobei - Soft warm' },
    { value: 'zf_xiaoni', label: '🇨🇳 Xiaoni - Cheerful' },
    { value: 'zf_xiaoxiao', label: '🇨🇳 Xiaoxiao - Calm smooth' },
    { value: 'zf_xiaoyi', label: '🇨🇳 Xiaoyi - Mature soft' },
    { value: 'zm_yunjian', label: '🇨🇳 Yunjian - Authoritative' },
    { value: 'zm_yunxi', label: '🇨🇳 Yunxi - Smooth calm' },
    { value: 'zm_yunxia', label: '🇨🇳 Yunxia - Youthful energetic' },
    { value: 'zm_yunyang', label: '🇨🇳 Yunyang - News style' },
    // Special voices
    { value: 'hf_alpha', label: '⚡ HF Alpha - Deep powerful (Villain)' },
    { value: 'hf_beta', label: '⚡ HF Beta - Aggressive (Trailer)' },
    { value: 'hm_omega', label: '⚡ HM Omega - Super deep (Monster)' },
    { value: 'hm_psi', label: '⚡ HM Psi - Radio baritone' },
    { value: 'ef_dora', label: '👵 Dora - Grandmother warm' },
    { value: 'em_alex', label: '👴 Alex - Grandfather soft' },
    { value: 'em_santa', label: '🎅 Santa - Warm (Christmas)' },
    // Professional
    { value: 'pf_dora', label: '💼 PF Dora - Corporate professional' },
    { value: 'pm_alex', label: '💼 PM Alex - Formal professional' },
    { value: 'pm_santa', label: '💼 PM Santa - Formal deep' },
];

const IMAGE_STYLES = [
    { value: 'semi-realistic', label: 'Semi-Realistic' },
    { value: 'anime', label: 'Anime' },
    { value: 'cartoon', label: 'Cartoon' },
    { value: 'realistic', label: 'Realistic' },
    { value: 'watercolor', label: 'Watercolor' },
];

const MUSIC_OPTIONS = [
    { value: '', label: 'Random' },
    { value: 'chill', label: 'Chill' },
    { value: 'happy', label: 'Happy' },
    { value: 'sad', label: 'Sad' },
    { value: 'dark', label: 'Dark' },
    { value: 'hopeful', label: 'Hopeful' },
];

const VideoCreatorScreen: React.FC = () => {
    const [activeTab, setActiveTab] = useState<VideoTab>('story');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [jobStatus, setJobStatus] = useState<NcaJobStatus | null>(null);
    const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

    // --- Settings State (Real-time updates) ---
    const [ncaApiUrl, setNcaApiUrl] = useState(() => storageService.getSettings().ncaApiUrl || '');
    const isConfigured = Boolean(ncaApiUrl);

    // Listen for settings changes from anywhere in the app
    useEffect(() => {
        const handleStorageUpdate = () => {
            const settings = storageService.getSettings();

            // 1. Refresh NCA URL
            const newUrl = settings.ncaApiUrl || '';
            console.log('[VideoCreator] Settings updated, new NCA URL:', newUrl);
            setNcaApiUrl(newUrl);

            // 2. Refresh AI Configs
            const newAiConfigs = settings.aiConfigs || [];
            console.log('[VideoCreator] Refreshing AI Configs:', newAiConfigs.length);
            setAiConfigs(newAiConfigs);

            // 3. Refresh Social Pages
            const newPages = settings.socialMediaAccounts || [];
            console.log('[VideoCreator] Refreshing Social Pages:', newPages.length);
            setUploadPages(newPages);
        };

        window.addEventListener(STORAGE_EVENT, handleStorageUpdate);
        return () => window.removeEventListener(STORAGE_EVENT, handleStorageUpdate);
    }, []);

    // --- AI Mode States (for all modules) ---
    const [aiConfigs, setAiConfigs] = useState<AiConfig[]>([]);
    const [storyMode, setStoryMode] = useState<'manual' | 'ai'>('manual');
    const [storyAiConfigId, setStoryAiConfigId] = useState('');
    const [storyAiPrompt, setStoryAiPrompt] = useState('');
    const [storyAiLoading, setStoryAiLoading] = useState(false);
    const [globalNiche, setGlobalNiche] = useState('General');
    const [globalNicheDetails, setGlobalNicheDetails] = useState('');

    const [videoMode, setVideoMode] = useState<'manual' | 'ai'>('manual');
    const [videoAiConfigId, setVideoAiConfigId] = useState('');
    const [videoAiPrompt, setVideoAiPrompt] = useState('');
    const [videoSceneCount, setVideoSceneCount] = useState(5);
    const [videoAiLoading, setVideoAiLoading] = useState(false);

    const [factMode, setFactMode] = useState<'manual' | 'ai'>('manual');
    const [factAiConfigId, setFactAiConfigId] = useState('');
    const [factAiPrompt, setFactAiPrompt] = useState('');
    const [factAiLoading, setFactAiLoading] = useState(false);

    const [quizMode, setQuizMode] = useState<'manual' | 'ai'>('manual');
    const [quizAiConfigId, setQuizAiConfigId] = useState('');
    const [quizAiPrompt, setQuizAiPrompt] = useState('');
    const [quizCount, setQuizCount] = useState(2);
    const [quizAiLoading, setQuizAiLoading] = useState(false);

    // Load AI configs from settings
    useEffect(() => {
        const settings = storageService.getSettings();
        setAiConfigs(settings.aiConfigs || []);
        // Set defaults
        if (settings.aiConfigs?.length > 0) {
            const defaultId = settings.aiConfigs[0].id;
            setStoryAiConfigId(defaultId);
            setVideoAiConfigId(defaultId);
            setFactAiConfigId(defaultId);
            setQuizAiConfigId(defaultId);
            setTsAiConfigId(defaultId);
        }
    }, []);

    // --- Story Reels State ---
    const [storyScript, setStoryScript] = useState('');
    const [storyStyle, setStoryStyle] = useState('semi-realistic');
    const [storyVoice, setStoryVoice] = useState('af_heart');

    // --- Short Video State ---
    const [scenes, setScenes] = useState<{ text: string; keywords: string }[]>([{ text: '', keywords: '' }]);
    const [videoVoice, setVideoVoice] = useState('af_heart');
    const [videoMusic, setVideoMusic] = useState('');

    // --- Fact Image State ---
    const [factModel, setFactModel] = useState<'nvidia' | 'cloudflare' | 'pexels'>('nvidia');
    const [factImagePrompt, setFactImagePrompt] = useState('');
    const [factHeading, setFactHeading] = useState('');
    const [factText, setFactText] = useState('');
    const [factDuration, setFactDuration] = useState(5);

    // --- Quiz State ---
    const [quizzes, setQuizzes] = useState<NcaQuizItem[]>([{
        hook: 'IQ TEST',
        question: '',
        options: { A: '', B: '', C: '' },
        correct: 'A',
        explain: ''
    }]);
    const [quizVoice, setQuizVoice] = useState('af_heart');

    // --- Text Story State ---
    const [tsMode, setTsMode] = useState<'manual' | 'ai'>('manual');
    const [tsAiConfigId, setTsAiConfigId] = useState('');
    const [tsAiLoading, setTsAiLoading] = useState(false);
    const [tsPersonA, setTsPersonA] = useState('You');
    const [tsPersonB, setTsPersonB] = useState('My Ex');
    const [tsAvatar, setTsAvatar] = useState('M');
    const [tsMessages, setTsMessages] = useState<NcaTextStoryMessage[]>([{ sender: 'B', text: '' }]);
    const [tsEnding, setTsEnding] = useState('');
    const [tsVoiceA, setTsVoiceA] = useState('af_heart');
    const [tsVoiceB, setTsVoiceB] = useState('am_fenrir');
    const [tsAiPrompt, setTsAiPrompt] = useState('');
    const [tsAiMsgCount, setTsAiMsgCount] = useState(7);
    const [tsAiTone, setTsAiTone] = useState<'emotional' | 'funny' | 'shocking' | 'romantic'>('emotional');

    // --- Trends State ---

    // --- Upload Video State ---
    const [uploadVideoFile, setUploadVideoFile] = useState<File | null>(null);
    const [uploadVideoTitle, setUploadVideoTitle] = useState('');
    const [uploadCaption, setUploadCaption] = useState('');
    const [uploadVideoType, setUploadVideoType] = useState<'regular' | 'reel'>('regular');
    const [uploadHfVideoUrl, setUploadHfVideoUrl] = useState<string | null>(null);
    const [uploadStreamingUrl, setUploadStreamingUrl] = useState(''); // Direct streaming URL input
    const [uploadSourceType, setUploadSourceType] = useState<'local' | 'huggingface' | 'streaming'>('local'); // Upload source selector
    const [showUploadHfPicker, setShowUploadHfPicker] = useState(false);
    const [uploadHfFiles, setUploadHfFiles] = useState<any[]>([]);
    const [uploadHfCurrentPath, setUploadHfCurrentPath] = useState('');
    const [uploadHfLoading, setUploadHfLoading] = useState(false);
    const [uploadPages, setUploadPages] = useState<SocialMediaAccount[]>([]);
    const [uploadSelectedPageId, setUploadSelectedPageId] = useState('');
    const [uploadIsPublishing, setUploadIsPublishing] = useState(false);
    const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle');
    const [uploadStatusMessage, setUploadStatusMessage] = useState('');

    // Filter pages based on upload source type (Streaming URL only supports Facebook)
    const filteredUploadPages = uploadSourceType === 'streaming'
        ? uploadPages.filter(p => p.platform === SocialPlatform.FACEBOOK || p.platform === SocialPlatform.DAILYMOTION)
        : uploadPages;

    // Load pages for upload
    useEffect(() => {
        const settings = storageService.getSettings();
        const allPages = settings.socialMediaAccounts || [];
        setUploadPages(allPages);
        if (allPages.length > 0) {
            setUploadSelectedPageId(allPages[0].pageId || allPages[0].id);
        }
    }, []);

    // HuggingFace file picker for upload
    const loadUploadHfFiles = async (path: string = '') => {
        setUploadHfLoading(true);
        try {
            const files = await hfStorageService.listFiles(path);
            setUploadHfFiles(files);
            setUploadHfCurrentPath(path);
        } catch (err) {
            console.error('Failed to load HF files:', err);
            setUploadHfFiles([]);
        }
        setUploadHfLoading(false);
    };

    const openUploadHfPicker = () => {
        if (!hfStorageService.isConfigured()) {
            alert('HuggingFace not configured. Go to Settings > NCA API.');
            return;
        }
        setShowUploadHfPicker(true);
        loadUploadHfFiles('');
    };

    const selectUploadHfVideo = (file: any) => {
        const url = hfStorageService.getFileUrl(file.path);
        setUploadHfVideoUrl(url);
        setUploadVideoFile(null);
        setUploadVideoTitle(file.name.replace(/\.[^/.]+$/, ''));
        setShowUploadHfPicker(false);
    };

    // Handle Video Upload to Facebook/Dailymotion
    const handleVideoUpload = async () => {
        console.log('[VideoUpload] Starting upload...');

        // Validate account selection
        if (!uploadSelectedPageId) {
            setUploadStatus('error');
            setUploadStatusMessage('Please select an account to post to.');
            return;
        }

        // Validate video source
        const videoSource = uploadStreamingUrl || uploadHfVideoUrl || (uploadVideoFile ? 'local' : null);
        if (!videoSource) {
            setUploadStatus('error');
            setUploadStatusMessage('Please select a video source.');
            return;
        }

        setUploadIsPublishing(true);
        setUploadStatus('idle');
        setUploadStatusMessage('');

        try {
            // Build payload for manualService.publish
            const hfUrl = uploadStreamingUrl || uploadHfVideoUrl || undefined;

            const response = await manualService.publish({
                caption: uploadCaption || uploadVideoTitle || 'Video Upload',
                accounts: [uploadSelectedPageId],
                videoType: uploadVideoType,
                videoTitle: uploadVideoTitle || 'Untitled Video',
                file: uploadVideoFile || undefined,
                hfUrl: hfUrl,
                queue_only: false // Immediate publish
            });

            console.log('[VideoUpload] Response:', response);

            if (response.status === 'success' || response.success_count > 0) {
                setUploadStatus('success');
                setUploadStatusMessage(response.message || 'Video uploaded successfully!');

                // Clear form
                setUploadVideoFile(null);
                setUploadHfVideoUrl(null);
                setUploadStreamingUrl('');
                setUploadVideoTitle('');
                setUploadCaption('');
            } else {
                setUploadStatus('error');
                const errorMsg = response.errors?.join(', ') || response.results?.[0]?.error || 'Upload failed';
                setUploadStatusMessage(errorMsg);
            }
        } catch (err: any) {
            console.error('[VideoUpload] Error:', err);
            setUploadStatus('error');
            setUploadStatusMessage(err.message || 'Failed to upload video');
        } finally {
            setUploadIsPublishing(false);
        }
    };

    // --- Poll Status ---
    const pollStatus = useCallback(async (module: string, jobId: string) => {
        const maxAttempts = 120; // Timeout limit for 'queued' or stalled states
        let attempts = 0; // Resets on 'processing' to prevent timeout
        let totalPolls = 0; // Monotonic counter for interval logic

        const poll = async () => {
            // Determine polling interval based on module and total polls
            let pollInterval = 3000;
            if (module === 'short-video') {
                // User Request: Start with 15s for first 4-5 times, then 5s
                if (totalPolls < 5) {
                    pollInterval = 15000;
                } else {
                    pollInterval = 5000;
                }
            }
            totalPolls++;

            try {
                let status: NcaJobStatus;
                switch (module) {
                    case 'story-reel':
                        status = await ncakitService.getStoryReelStatus(jobId);
                        break;
                    case 'short-video':
                        status = await ncakitService.getShortVideoStatus(jobId);
                        break;
                    case 'fact-image':
                        status = await ncakitService.getFactImageStatus(jobId);
                        break;
                    case 'quiz':
                        status = await ncakitService.getQuizReelStatus(jobId);
                        break;
                    case 'text-story':
                        status = await ncakitService.getTextStoryStatus(jobId);
                        break;
                    default:
                        return;
                }

                setJobStatus(status);

                // Reset attempts if actively processing to prevent timeout
                if (['processing', 'generating_audio', 'generating_images', 'composing_video'].includes(status.status)) {
                    attempts = 0;
                } else {
                    attempts++;
                }

                // Only timeout if we've exceeded attempts AND we're not in a "safe" processing state 
                // (though logic above handles it by resetting attempts, having this check here is cleaner)
                if (attempts > maxAttempts) {
                    setError('Video generation timeout (stuck in queue)');
                    setIsLoading(false);
                    return;
                }

                if (status.status === 'ready') {
                    setIsLoading(false);
                    const url = status.video_url || ncakitService.getDownloadUrl(module as any, jobId);
                    setDownloadUrl(url);
                } else if (status.status === 'failed') {
                    setIsLoading(false);
                    setError(status.error || 'Video generation failed');
                } else {
                    setTimeout(poll, pollInterval);
                }
            } catch (err) {
                console.error('Poll error:', err);
                attempts++; // Count error as an attempt
                if (attempts > maxAttempts) {
                    setError('Polling failed too many times');
                    setIsLoading(false);
                } else {
                    setTimeout(poll, pollInterval);
                }
            }
        };

        poll();
    }, []);

    // --- Handlers ---

    const handleStoryReelSubmit = async () => {
        if (!storyScript.trim()) return;
        setIsLoading(true);
        setError(null);
        setJobStatus(null);
        setDownloadUrl(null);

        try {
            const result = await ncakitService.createStoryReel({
                script: storyScript,
                image_style: storyStyle,
                voice: storyVoice
            });
            pollStatus('story-reel', result.job_id);
        } catch (err: any) {
            setError(err.message);
            setIsLoading(false);
        }
    };

    const handleShortVideoSubmit = async () => {
        const validScenes = scenes.filter(s => s.text.trim());
        if (validScenes.length === 0) return;

        setIsLoading(true);
        setError(null);
        setJobStatus(null);
        setDownloadUrl(null);

        try {
            const sceneData: NcaShortVideoScene[] = validScenes.map(s => ({
                text: s.text,
                searchTerms: s.keywords.split(',').map(k => k.trim()).filter(k => k)
            }));

            const result = await ncakitService.createShortVideo({
                scenes: sceneData,
                config: {
                    voice: videoVoice,
                    music: videoMusic || null,
                    musicVolume: 'medium',
                    captionPosition: 'bottom',
                    orientation: 'portrait'
                }
            });
            pollStatus('short-video', result.videoId);
        } catch (err: any) {
            setError(err.message);
            setIsLoading(false);
        }
    };

    const handleFactImageSubmit = async () => {
        if (!factImagePrompt.trim() || !factText.trim()) return;
        setIsLoading(true);
        setError(null);
        setJobStatus(null);
        setDownloadUrl(null);

        try {
            const result = await ncakitService.createFactImage({
                model: factModel,
                image_prompt: factImagePrompt,
                fact_heading: factHeading || undefined,
                heading_background: factHeading ? {
                    enabled: true,
                    color: "rgba(0, 0, 0, 0.45)",
                    padding: 22,
                    corner_radius: 28
                } : undefined,
                fact_text: factText,
                duration: factDuration
            });
            pollStatus('fact-image', result.job_id);
        } catch (err: any) {
            setError(err.message);
            setIsLoading(false);
        }
    };

    const handleQuizSubmit = async () => {
        const validQuizzes = quizzes.filter(q => q.question.trim() && q.options.A && q.options.B && q.options.C);
        if (validQuizzes.length === 0) return;

        setIsLoading(true);
        setError(null);
        setJobStatus(null);
        setDownloadUrl(null);

        try {
            const result = await ncakitService.createQuizReel({
                quizzes: validQuizzes,
                voice: quizVoice
            });
            pollStatus('quiz', result.job_id);
        } catch (err: any) {
            setError(err.message);
            setIsLoading(false);
        }
    };

    const handleTextStorySubmit = async () => {
        setIsLoading(true);
        setError(null);
        setJobStatus(null);
        setDownloadUrl(null);

        try {
            let messagesToUse = tsMessages.filter(m => m.text.trim());

            if (tsMode === 'ai' && tsAiPrompt.trim()) {
                const config = aiConfigs.find(c => c.id === tsAiConfigId);
                if (!config) throw new Error("AI Configuration not found");

                const aiResult = await videoAiService.generateTextStoryContent(
                    config,
                    tsAiPrompt,
                    tsPersonA,
                    tsPersonB,
                    tsAiMsgCount,
                    tsAiTone,
                    globalNiche,
                    globalNicheDetails
                );
                messagesToUse = aiResult.messages.map(m => ({ sender: m.sender as any, text: m.text }));
                if (aiResult.ending_text) setTsEnding(aiResult.ending_text);
            }

            if (messagesToUse.length === 0) {
                setError('No messages to generate');
                setIsLoading(false);
                return;
            }

            const result = await ncakitService.createTextStory({
                person_a_name: tsPersonA,
                person_b_name: tsPersonB,
                person_b_avatar: tsAvatar,
                messages: messagesToUse,
                ending_text: tsEnding || undefined,
                voice_a: tsVoiceA,
                voice_b: tsVoiceB
            });
            pollStatus('text-story', result.job_id);
        } catch (err: any) {
            setError(err.message);
            setIsLoading(false);
        }
    };



    // --- Scene Helpers ---
    const addScene = () => setScenes([...scenes, { text: '', keywords: '' }]);
    const removeScene = (index: number) => setScenes(scenes.filter((_, i) => i !== index));
    const updateScene = (index: number, field: 'text' | 'keywords', value: string) => {
        const updated = [...scenes];
        updated[index][field] = value;
        setScenes(updated);
    };

    // --- Quiz Helpers ---
    const addQuiz = () => setQuizzes([...quizzes, { hook: 'IQ TEST', question: '', options: { A: '', B: '', C: '' }, correct: 'A', explain: '' }]);
    const removeQuiz = () => quizzes.length > 1 && setQuizzes(quizzes.slice(0, -1));
    const updateQuiz = (index: number, field: string, value: any) => {
        const updated = [...quizzes];
        if (field.startsWith('option_')) {
            const opt = field.split('_')[1] as 'A' | 'B' | 'C';
            updated[index].options[opt] = value;
        } else {
            (updated[index] as any)[field] = value;
        }
        setQuizzes(updated);
    };

    // --- Message Helpers ---
    const addMessage = () => setTsMessages([...tsMessages, { sender: 'B', text: '' }]);
    const removeMessage = (index: number) => setTsMessages(tsMessages.filter((_, i) => i !== index));
    const updateMessage = (index: number, field: 'sender' | 'text', value: any) => {
        const updated = [...tsMessages];
        updated[index][field] = value;
        setTsMessages(updated);
    };

    // --- Not Configured Message ---
    if (!isConfigured) {
        return (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                <Video size={64} className="text-gray-300 dark:text-gray-600 mb-4" />
                <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">NCA API Not Configured</h2>
                <p className="text-gray-500 dark:text-gray-400 mb-4">
                    Please configure your NCAKit API URL in Settings to use Video features.
                </p>
            </div>
        );
    }

    // --- Tab Content ---
    const renderNicheContext = () => (
        <div className="bg-white dark:bg-[#1C1E21] p-4 rounded-xl shadow-sm border border-gray-100 dark:border-[#3b4354] mb-4">
            <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-3 flex items-center gap-2">
                <Sparkles size={16} className="text-purple-600" /> AI Context (Placeholders)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Active Niche ({"{{niche}}"})</label>
                    <input
                        type="text"
                        value={globalNiche}
                        onChange={(e) => setGlobalNiche(e.target.value)}
                        placeholder="e.g. Health & Fitness"
                        className="w-full p-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    />
                </div>
                <div>
                    <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Niche Details ({"{{nicheDetails}}"})</label>
                    <input
                        type="text"
                        value={globalNicheDetails}
                        onChange={(e) => setGlobalNicheDetails(e.target.value)}
                        placeholder="e.g. Focus on keto diet and weight loss"
                        className="w-full p-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    />
                </div>
            </div>
            <p className="text-[10px] text-gray-400 mt-2">Use these tags in your custom prompts to inject dynamic data.</p>
        </div>
    );

    const renderTabContent = () => {
        // Status Display
        const StatusDisplay = () => (
            <>
                {error && (
                    <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-red-700 dark:text-red-300">
                        <AlertCircle size={18} />
                        <span className="text-sm">{error}</span>
                    </div>
                )}
                {jobStatus && !downloadUrl && (
                    <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                        <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300 mb-2">
                            <Loader2 size={18} className="animate-spin" />
                            <span className="text-sm font-medium">{jobStatus.status}</span>
                        </div>
                        {jobStatus.progress !== undefined && (
                            <div className="w-full bg-blue-200 dark:bg-blue-800 rounded-full h-2">
                                <div className="bg-blue-600 h-2 rounded-full transition-all" style={{ width: `${jobStatus.progress}%` }} />
                            </div>
                        )}
                    </div>
                )}
                {downloadUrl && (
                    <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                        <div className="flex items-center gap-2 text-green-700 dark:text-green-300 mb-2">
                            <CheckCircle size={18} />
                            <span className="text-sm font-medium">Video Ready!</span>
                        </div>
                        <a
                            href={downloadUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-2 w-full py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium"
                        >
                            <Download size={18} />
                            Download Video
                        </a>
                    </div>
                )}
            </>
        );

        switch (activeTab) {
            case 'story':
                const handleStoryAiGenerate = async () => {
                    const config = aiConfigs.find(c => c.id === storyAiConfigId);
                    if (!config || !storyAiPrompt.trim()) {
                        setError('Please select AI provider and enter a prompt');
                        return;
                    }
                    setStoryAiLoading(true);
                    setError(null);
                    try {
                        const result = await videoAiService.generateStoryReelContent(
                            config,
                            storyAiPrompt,
                            storyStyle,
                            globalNiche,
                            globalNicheDetails
                        );
                        setStoryScript(result.script);
                        setStoryStyle(result.image_style);
                        setStoryMode('manual');
                    } catch (err: any) {
                        setError(err.message || 'AI generation failed');
                    } finally {
                        setStoryAiLoading(false);
                    }
                };

                return (
                    <div className="space-y-4">
                        {/* Mode Toggle */}
                        <div className="flex gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg w-fit">
                            <button
                                onClick={() => setStoryMode('manual')}
                                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${storyMode === 'manual' ? 'bg-white dark:bg-gray-700 text-purple-600 shadow' : 'text-gray-500'}`}
                            >
                                ✍️ Manual
                            </button>
                            <button
                                onClick={() => setStoryMode('ai')}
                                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-1.5 ${storyMode === 'ai' ? 'bg-white dark:bg-gray-700 text-purple-600 shadow' : 'text-gray-500'}`}
                            >
                                <Sparkles size={14} /> AI
                            </button>
                        </div>

                        {storyMode === 'ai' ? (
                            /* AI Mode */
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">AI Provider *</label>
                                    <select
                                        value={storyAiConfigId}
                                        onChange={(e) => setStoryAiConfigId(e.target.value)}
                                        className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                                    >
                                        <option value="">Select AI...</option>
                                        {aiConfigs.map(c => (
                                            <option key={c.id} value={c.id}>{c.configName} ({c.provider})</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Topic / Prompt *</label>
                                    <textarea
                                        value={storyAiPrompt}
                                        onChange={(e) => setStoryAiPrompt(e.target.value)}
                                        rows={3}
                                        placeholder="e.g., A motivational story about never giving up, psychological hacks for success, dark side of human nature..."
                                        className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Image Style</label>
                                        <select value={storyStyle} onChange={(e) => setStoryStyle(e.target.value)} className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
                                            {IMAGE_STYLES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Voice</label>
                                        <select value={storyVoice} onChange={(e) => setStoryVoice(e.target.value)} className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
                                            {VOICE_OPTIONS.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <button
                                    onClick={handleStoryAiGenerate}
                                    disabled={storyAiLoading || !storyAiConfigId || !storyAiPrompt.trim()}
                                    className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-gray-300 disabled:to-gray-300 text-white rounded-lg font-medium flex items-center justify-center gap-2"
                                >
                                    {storyAiLoading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                                    {storyAiLoading ? 'Generating Script...' : 'Generate with AI'}
                                </button>
                            </>
                        ) : (
                            /* Manual Mode */
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Voice Script *</label>
                                    <textarea
                                        value={storyScript}
                                        onChange={(e) => setStoryScript(e.target.value)}
                                        rows={4}
                                        placeholder="e.g., Have you ever wondered why some people seem to attract success effortlessly?"
                                        className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Image Style</label>
                                        <select value={storyStyle} onChange={(e) => setStoryStyle(e.target.value)} className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
                                            {IMAGE_STYLES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Voice</label>
                                        <select value={storyVoice} onChange={(e) => setStoryVoice(e.target.value)} className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
                                            {VOICE_OPTIONS.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <button
                                    onClick={handleStoryReelSubmit}
                                    disabled={isLoading || !storyScript.trim()}
                                    className="w-full py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 text-white rounded-lg font-medium flex items-center justify-center gap-2"
                                >
                                    {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Play size={18} />}
                                    {isLoading ? 'Generating...' : 'Generate Story Reel'}
                                </button>
                            </>
                        )}
                        <StatusDisplay />
                    </div>
                );

            case 'video':
                const handleVideoAiGenerate = async () => {
                    const config = aiConfigs.find(c => c.id === videoAiConfigId);
                    if (!config || !videoAiPrompt.trim()) {
                        setError('Please select AI provider and enter a prompt');
                        return;
                    }
                    setVideoAiLoading(true);
                    setError(null);
                    try {
                        const result = await videoAiService.generateShortVideoContent(
                            config,
                            videoAiPrompt,
                            globalNiche,
                            globalNicheDetails
                        );
                        setScenes(result.scenes.map(s => ({
                            text: s.text,
                            keywords: s.searchTerms.join(', ')
                        })));
                        setVideoMode('manual');
                    } catch (err: any) {
                        setError(err.message || 'AI generation failed');
                    } finally {
                        setVideoAiLoading(false);
                    }
                };

                return (
                    <div className="space-y-4">
                        {/* Mode Toggle */}
                        <div className="flex gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg w-fit">
                            <button
                                onClick={() => setVideoMode('manual')}
                                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${videoMode === 'manual' ? 'bg-white dark:bg-gray-700 text-purple-600 shadow' : 'text-gray-500'}`}
                            >
                                ✍️ Manual
                            </button>
                            <button
                                onClick={() => setVideoMode('ai')}
                                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-1.5 ${videoMode === 'ai' ? 'bg-white dark:bg-gray-700 text-purple-600 shadow' : 'text-gray-500'}`}
                            >
                                <Sparkles size={14} /> AI
                            </button>
                        </div>

                        {videoMode === 'ai' ? (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">AI Provider *</label>
                                    <select
                                        value={videoAiConfigId}
                                        onChange={(e) => setVideoAiConfigId(e.target.value)}
                                        className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                                    >
                                        <option value="">Select AI...</option>
                                        {aiConfigs.map(c => (
                                            <option key={c.id} value={c.id}>{c.configName} ({c.provider})</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Topic *</label>
                                    <textarea
                                        value={videoAiPrompt}
                                        onChange={(e) => setVideoAiPrompt(e.target.value)}
                                        rows={2}
                                        placeholder="e.g., 5 amazing facts about the universe, morning routine tips, travel vlog script..."
                                        className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                                    />
                                </div>
                                <div className="grid grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Scenes</label>
                                        <select value={videoSceneCount} onChange={(e) => setVideoSceneCount(Number(e.target.value))} className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800">
                                            {[3, 5, 7, 10].map(n => <option key={n} value={n}>{n} Scenes</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Voice</label>
                                        <select value={videoVoice} onChange={(e) => setVideoVoice(e.target.value)} className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800">
                                            {VOICE_OPTIONS.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Music</label>
                                        <select value={videoMusic} onChange={(e) => setVideoMusic(e.target.value)} className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800">
                                            {MUSIC_OPTIONS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <button
                                    onClick={handleVideoAiGenerate}
                                    disabled={videoAiLoading || !videoAiConfigId || !videoAiPrompt.trim()}
                                    className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-gray-300 disabled:to-gray-300 text-white rounded-lg font-medium flex items-center justify-center gap-2"
                                >
                                    {videoAiLoading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                                    {videoAiLoading ? 'Generating Scenes...' : 'Generate with AI'}
                                </button>
                            </>
                        ) : (
                            <>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Voice</label>
                                        <select value={videoVoice} onChange={(e) => setVideoVoice(e.target.value)} className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
                                            {VOICE_OPTIONS.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Music</label>
                                        <select value={videoMusic} onChange={(e) => setVideoMusic(e.target.value)} className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
                                            {MUSIC_OPTIONS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                                        </select>
                                    </div>
                                </div>
                                {scenes.map((scene, i) => (
                                    <div key={i} className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Scene {i + 1}</span>
                                            {scenes.length > 1 && (
                                                <button onClick={() => removeScene(i)} className="text-red-500 hover:text-red-700"><Trash2 size={16} /></button>
                                            )}
                                        </div>
                                        <textarea
                                            value={scene.text}
                                            onChange={(e) => updateScene(i, 'text', e.target.value)}
                                            rows={2}
                                            placeholder="Enter narration..."
                                            className="w-full p-2 mb-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                                        />
                                        <input
                                            value={scene.keywords}
                                            onChange={(e) => updateScene(i, 'keywords', e.target.value)}
                                            placeholder="Keywords (comma separated)"
                                            className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                                        />
                                    </div>
                                ))}
                                <button onClick={addScene} className="w-full py-2 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-gray-500 hover:border-purple-500 hover:text-purple-500">
                                    <Plus size={18} className="inline mr-1" /> Add Scene
                                </button>
                                <button
                                    onClick={handleShortVideoSubmit}
                                    disabled={isLoading || scenes.every(s => !s.text.trim())}
                                    className="w-full py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 text-white rounded-lg font-medium flex items-center justify-center gap-2"
                                >
                                    {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Play size={18} />}
                                    {isLoading ? 'Generating...' : 'Create Video'}
                                </button>
                            </>
                        )}
                        <StatusDisplay />
                    </div>
                );

            case 'fact':
                const handleFactAiGenerate = async () => {
                    const config = aiConfigs.find(c => c.id === factAiConfigId);
                    if (!config || !factAiPrompt.trim()) {
                        setError('Please select AI provider and enter a prompt');
                        return;
                    }
                    setFactAiLoading(true);
                    setError(null);
                    try {
                        const result = await videoAiService.generateFactImageContent(
                            config,
                            factAiPrompt,
                            globalNiche,
                            globalNicheDetails
                        );
                        setFactImagePrompt(result.image_prompt);
                        setFactHeading(result.fact_heading);
                        setFactText(result.fact_text);
                        setFactModel(result.model);
                        setFactDuration(result.duration);
                        setFactMode('manual');
                    } catch (err: any) {
                        setError(err.message || 'AI generation failed');
                    } finally {
                        setFactAiLoading(false);
                    }
                };

                return (
                    <div className="space-y-4">
                        {/* Mode Toggle */}
                        <div className="flex gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg w-fit">
                            <button
                                onClick={() => setFactMode('manual')}
                                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${factMode === 'manual' ? 'bg-white dark:bg-gray-700 text-purple-600 shadow' : 'text-gray-500'}`}
                            >
                                ✍️ Manual
                            </button>
                            <button
                                onClick={() => setFactMode('ai')}
                                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-1.5 ${factMode === 'ai' ? 'bg-white dark:bg-gray-700 text-purple-600 shadow' : 'text-gray-500'}`}
                            >
                                <Sparkles size={14} /> AI
                            </button>
                        </div>

                        {factMode === 'ai' ? (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">AI Provider *</label>
                                    <select
                                        value={factAiConfigId}
                                        onChange={(e) => setFactAiConfigId(e.target.value)}
                                        className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                                    >
                                        <option value="">Select AI...</option>
                                        {aiConfigs.map(c => (
                                            <option key={c.id} value={c.id}>{c.configName} ({c.provider})</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Topic *</label>
                                    <textarea
                                        value={factAiPrompt}
                                        onChange={(e) => setFactAiPrompt(e.target.value)}
                                        rows={2}
                                        placeholder="e.g., psychology facts, science discoveries, motivational wisdom..."
                                        className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                                    />
                                </div>
                                <button
                                    onClick={handleFactAiGenerate}
                                    disabled={factAiLoading || !factAiConfigId || !factAiPrompt.trim()}
                                    className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-gray-300 disabled:to-gray-300 text-white rounded-lg font-medium flex items-center justify-center gap-2"
                                >
                                    {factAiLoading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                                    {factAiLoading ? 'Generating...' : 'Generate Fact with AI'}
                                </button>
                            </>
                        ) : (
                            <>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Image Model</label>
                                        <select value={factModel} onChange={(e) => setFactModel(e.target.value as any)} className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
                                            <option value="nvidia">NVIDIA (AI Generated)</option>
                                            <option value="cloudflare">Cloudflare (AI Generated)</option>
                                            <option value="pexels">Pexels (Stock Photo)</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Duration</label>
                                        <select value={factDuration} onChange={(e) => setFactDuration(Number(e.target.value))} className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
                                            {[4, 5, 6, 7].map(d => <option key={d} value={d}>{d} seconds</option>)}
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Image Prompt *</label>
                                    <textarea
                                        value={factImagePrompt}
                                        onChange={(e) => setFactImagePrompt(e.target.value)}
                                        rows={2}
                                        placeholder="e.g., calm forest with soft sunlight filtering through trees"
                                        className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Fact Heading (Optional)</label>
                                    <input
                                        value={factHeading}
                                        onChange={(e) => setFactHeading(e.target.value)}
                                        placeholder="e.g., Psychological Hack"
                                        maxLength={50}
                                        className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Fact Text *</label>
                                    <textarea
                                        value={factText}
                                        onChange={(e) => setFactText(e.target.value)}
                                        rows={3}
                                        placeholder="e.g., People who daydream more tend to have higher creative intelligence."
                                        className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                                    />
                                </div>
                                <button
                                    onClick={handleFactImageSubmit}
                                    disabled={isLoading || !factImagePrompt.trim() || !factText.trim()}
                                    className="w-full py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 text-white rounded-lg font-medium flex items-center justify-center gap-2"
                                >
                                    {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Play size={18} />}
                                    {isLoading ? 'Generating...' : 'Generate Fact Video'}
                                </button>
                            </>
                        )}
                        <StatusDisplay />
                    </div>
                );

            case 'quiz':
                const handleQuizAiGenerate = async () => {
                    const config = aiConfigs.find(c => c.id === quizAiConfigId);
                    if (!config || !quizAiPrompt.trim()) {
                        setError('Please select AI provider and enter a prompt');
                        return;
                    }
                    setQuizAiLoading(true);
                    setError(null);
                    try {
                        const result = await videoAiService.generateQuizContent(
                            config,
                            quizAiPrompt,
                            quizCount,
                            globalNiche,
                            globalNicheDetails
                        );
                        setQuizzes(result.quizzes.map(q => ({
                            hook: q.hook,
                            question: q.question,
                            options: q.options,
                            correct: q.correct,
                            explain: q.explain
                        })));
                        setQuizMode('manual');
                    } catch (err: any) {
                        setError(err.message || 'AI generation failed');
                    } finally {
                        setQuizAiLoading(false);
                    }
                };

                return (
                    <div className="space-y-4">
                        {/* Mode Toggle */}
                        <div className="flex gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg w-fit">
                            <button
                                onClick={() => setQuizMode('manual')}
                                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${quizMode === 'manual' ? 'bg-white dark:bg-gray-700 text-purple-600 shadow' : 'text-gray-500'}`}
                            >
                                ✍️ Manual
                            </button>
                            <button
                                onClick={() => setQuizMode('ai')}
                                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-1.5 ${quizMode === 'ai' ? 'bg-white dark:bg-gray-700 text-purple-600 shadow' : 'text-gray-500'}`}
                            >
                                <Sparkles size={14} /> AI
                            </button>
                        </div>

                        {quizMode === 'ai' ? (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">AI Provider *</label>
                                    <select
                                        value={quizAiConfigId}
                                        onChange={(e) => setQuizAiConfigId(e.target.value)}
                                        className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                                    >
                                        <option value="">Select AI...</option>
                                        {aiConfigs.map(c => (
                                            <option key={c.id} value={c.id}>{c.configName} ({c.provider})</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Topic *</label>
                                    <textarea
                                        value={quizAiPrompt}
                                        onChange={(e) => setQuizAiPrompt(e.target.value)}
                                        rows={2}
                                        placeholder="e.g., world geography, science facts, history trivia..."
                                        className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Quiz Count</label>
                                        <select value={quizCount} onChange={(e) => setQuizCount(Number(e.target.value))} className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800">
                                            {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} Quiz{n > 1 ? 'zes' : ''}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Voice</label>
                                        <select value={quizVoice} onChange={(e) => setQuizVoice(e.target.value)} className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800">
                                            {VOICE_OPTIONS.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <button
                                    onClick={handleQuizAiGenerate}
                                    disabled={quizAiLoading || !quizAiConfigId || !quizAiPrompt.trim()}
                                    className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-gray-300 disabled:to-gray-300 text-white rounded-lg font-medium flex items-center justify-center gap-2"
                                >
                                    {quizAiLoading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                                    {quizAiLoading ? 'Generating...' : 'Generate Quiz with AI'}
                                </button>
                            </>
                        ) : (
                            <>
                                {quizzes.map((quiz, i) => (
                                    <div key={i} className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                                        <h4 className="text-purple-600 dark:text-purple-400 font-medium mb-3">Quiz {i + 1}</h4>
                                        <input
                                            value={quiz.hook}
                                            onChange={(e) => updateQuiz(i, 'hook', e.target.value)}
                                            placeholder="Hook (e.g., IQ TEST)"
                                            className="w-full p-2 mb-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-sm"
                                        />
                                        <input
                                            value={quiz.question}
                                            onChange={(e) => updateQuiz(i, 'question', e.target.value)}
                                            placeholder="Question *"
                                            className="w-full p-2 mb-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-sm"
                                        />
                                        <div className="grid grid-cols-3 gap-2 mb-2">
                                            <input value={quiz.options.A} onChange={(e) => updateQuiz(i, 'option_A', e.target.value)} placeholder="Option A *" className="p-2 border rounded-lg text-sm bg-white dark:bg-gray-900" />
                                            <input value={quiz.options.B} onChange={(e) => updateQuiz(i, 'option_B', e.target.value)} placeholder="Option B *" className="p-2 border rounded-lg text-sm bg-white dark:bg-gray-900" />
                                            <input value={quiz.options.C} onChange={(e) => updateQuiz(i, 'option_C', e.target.value)} placeholder="Option C *" className="p-2 border rounded-lg text-sm bg-white dark:bg-gray-900" />
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <select value={quiz.correct} onChange={(e) => updateQuiz(i, 'correct', e.target.value)} className="p-2 border rounded-lg text-sm bg-white dark:bg-gray-900">
                                                <option value="A">Correct: A</option>
                                                <option value="B">Correct: B</option>
                                                <option value="C">Correct: C</option>
                                            </select>
                                            <input value={quiz.explain || ''} onChange={(e) => updateQuiz(i, 'explain', e.target.value)} placeholder="Explanation" className="p-2 border rounded-lg text-sm bg-white dark:bg-gray-900" />
                                        </div>
                                    </div>
                                ))}
                                <div className="flex gap-2">
                                    <button onClick={addQuiz} className="flex-1 py-2 bg-gray-200 dark:bg-gray-700 rounded-lg text-sm">+ Add Quiz</button>
                                    <button onClick={removeQuiz} disabled={quizzes.length <= 1} className="flex-1 py-2 bg-red-100 dark:bg-red-900/30 text-red-600 rounded-lg text-sm disabled:opacity-50">- Remove</button>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Voice</label>
                                    <select value={quizVoice} onChange={(e) => setQuizVoice(e.target.value)} className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800">
                                        {VOICE_OPTIONS.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}
                                    </select>
                                </div>
                                <button
                                    onClick={handleQuizSubmit}
                                    disabled={isLoading || quizzes.every(q => !q.question.trim())}
                                    className="w-full py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 text-white rounded-lg font-medium flex items-center justify-center gap-2"
                                >
                                    {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Play size={18} />}
                                    {isLoading ? 'Generating...' : 'Generate Quiz Video'}
                                </button>
                            </>
                        )}
                        <StatusDisplay />
                    </div>
                );

            case 'textstory':
                const handleTsAiGenerate = async () => {
                    const config = aiConfigs.find(c => c.id === tsAiConfigId);
                    if (!config || !tsAiPrompt.trim()) {
                        setError('Please select AI provider and enter a prompt');
                        return;
                    }
                    setTsAiLoading(true);
                    setError(null);
                    try {
                        const result = await videoAiService.generateTextStoryContent(
                            config,
                            tsAiPrompt,
                            tsPersonA,
                            tsPersonB,
                            tsAiMsgCount,
                            tsAiTone
                        );
                        setTsMessages(result.messages.map(m => ({ sender: m.sender as any, text: m.text })));
                        setTsEnding(result.ending_text);
                        setTsMode('manual');
                    } catch (err: any) {
                        setError(err.message || 'AI generation failed');
                    } finally {
                        setTsAiLoading(false);
                    }
                };

                return (
                    <div className="space-y-6">
                        {renderNicheContext()}
                        <StatusDisplay />
                        <div className="flex gap-4 mb-4">
                            <div className="flex gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg w-fit">
                                <button
                                    onClick={() => setTsMode('manual')}
                                    className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${tsMode === 'manual' ? 'bg-white dark:bg-gray-700 text-purple-600 shadow' : 'text-gray-500'}`}
                                >
                                    ✍️ Manual
                                </button>
                                <button
                                    onClick={() => setTsMode('ai')}
                                    className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-1.5 ${tsMode === 'ai' ? 'bg-white dark:bg-gray-700 text-purple-600 shadow' : 'text-gray-500'}`}
                                >
                                    <Sparkles size={14} /> AI Generate
                                </button>
                            </div>
                        </div>
                        {tsMode === 'ai' && (
                            <div className="p-4 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg space-y-3">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">AI Provider *</label>
                                    <select
                                        value={tsAiConfigId}
                                        onChange={(e) => setTsAiConfigId(e.target.value)}
                                        className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-sm"
                                    >
                                        <option value="">Select AI...</option>
                                        {aiConfigs.map(c => (
                                            <option key={c.id} value={c.id}>{c.configName} ({c.provider})</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">AI Prompt</label>
                                    <textarea
                                        value={tsAiPrompt}
                                        onChange={(e) => setTsAiPrompt(e.target.value)}
                                        rows={2}
                                        placeholder="e.g., A breakup conversation where the ex wants to get back together"
                                        className="w-full p-2 border rounded-lg bg-white dark:bg-gray-900 text-sm"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <select value={tsAiMsgCount} onChange={(e) => setTsAiMsgCount(Number(e.target.value))} className="p-2 border rounded-lg text-sm bg-white dark:bg-gray-900">
                                        {[5, 7, 10, 15].map(n => <option key={n} value={n}>{n} messages</option>)}
                                    </select>
                                    <select value={tsAiTone} onChange={(e) => setTsAiTone(e.target.value as any)} className="p-2 border rounded-lg text-sm bg-white dark:bg-gray-900">
                                        <option value="emotional">Emotional</option>
                                        <option value="funny">Funny</option>
                                        <option value="shocking">Shocking</option>
                                        <option value="romantic">Romantic</option>
                                    </select>
                                </div>
                                <button
                                    onClick={handleTsAiGenerate}
                                    disabled={tsAiLoading || !tsAiConfigId || !tsAiPrompt.trim()}
                                    className="w-full py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 text-white rounded-lg font-medium flex items-center justify-center gap-2 text-sm"
                                >
                                    {tsAiLoading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                                    {tsAiLoading ? 'Generating Conversation...' : 'Generate Conversation'}
                                </button>
                            </div>
                        )}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-2">Person A (You)</label>
                                <input value={tsPersonA} onChange={(e) => setTsPersonA(e.target.value)} className="w-full p-2 border rounded-lg bg-white dark:bg-gray-900" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-2">Person B</label>
                                <input value={tsPersonB} onChange={(e) => setTsPersonB(e.target.value)} className="w-full p-2 border rounded-lg bg-white dark:bg-gray-900" />
                            </div>
                        </div>
                        {tsMode === 'manual' && (
                            <>
                                {tsMessages.map((msg, i) => (
                                    <div key={i} className="flex gap-2 items-center">
                                        <select value={msg.sender} onChange={(e) => updateMessage(i, 'sender', e.target.value)} className="w-20 p-2 border rounded-lg text-sm bg-white dark:bg-gray-900">
                                            <option value="A">A</option>
                                            <option value="B">B</option>
                                        </select>
                                        <input
                                            value={msg.text}
                                            onChange={(e) => updateMessage(i, 'text', e.target.value)}
                                            placeholder="Message..."
                                            className="flex-1 p-2 border rounded-lg bg-white dark:bg-gray-900 text-sm"
                                        />
                                        <button onClick={() => removeMessage(i)} className="text-red-500"><Trash2 size={16} /></button>
                                    </div>
                                ))}
                                <button onClick={addMessage} className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-500">+ Add Message</button>
                            </>
                        )}
                        <input
                            value={tsEnding}
                            onChange={(e) => setTsEnding(e.target.value)}
                            placeholder="Ending text (optional)"
                            className="w-full p-2 border rounded-lg bg-white dark:bg-gray-900"
                        />
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-2">Voice A</label>
                                <select value={tsVoiceA} onChange={(e) => setTsVoiceA(e.target.value)} className="w-full p-2 border rounded-lg bg-white dark:bg-gray-900">
                                    {VOICE_OPTIONS.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-2">Voice B</label>
                                <select value={tsVoiceB} onChange={(e) => setTsVoiceB(e.target.value)} className="w-full p-2 border rounded-lg bg-white dark:bg-gray-900">
                                    {VOICE_OPTIONS.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}
                                </select>
                            </div>
                        </div>
                        <button
                            onClick={handleTextStorySubmit}
                            disabled={isLoading}
                            className="w-full py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 text-white rounded-lg font-medium flex items-center justify-center gap-2"
                        >
                            {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Play size={18} />}
                            {isLoading ? 'Generating...' : 'Generate Text Story'}
                        </button>
                        <StatusDisplay />
                    </div>
                );

            case 'upload':
                const handleVideoUpload = async () => {
                    // Validate based on source type
                    if (uploadSourceType === 'streaming') {
                        if (!uploadStreamingUrl || !uploadStreamingUrl.startsWith('http')) {
                            setUploadStatus('error');
                            setUploadStatusMessage('Please enter a valid streaming URL.');
                            return;
                        }
                    } else if (!uploadVideoFile && !uploadHfVideoUrl) {
                        setUploadStatus('error');
                        setUploadStatusMessage('Please select a video file or choose from HuggingFace.');
                        return;
                    }
                    if (!uploadSelectedPageId) {
                        setUploadStatus('error');
                        setUploadStatusMessage('Please select an account.');
                        return;
                    }

                };

                return (
                    <div className="space-y-4">
                        <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                            <Upload size={20} className="text-blue-600" />
                            Upload Video to Social Media
                        </h3>

                        {/* Video Source Selection */}
                        <div className="space-y-3">
                            <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Video Source *</label>

                            {/* Source Type Tabs */}
                            <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg">
                                <button
                                    onClick={() => { setUploadSourceType('local'); setUploadStreamingUrl(''); }}
                                    className={`flex-1 py-2 px-3 rounded-md font-medium text-xs transition-all flex items-center justify-center gap-1 ${uploadSourceType === 'local' ? 'bg-white dark:bg-gray-700 shadow-sm text-blue-600' : 'text-gray-500'}`}
                                >
                                    <Upload size={14} /> Local
                                </button>
                                <button
                                    onClick={() => { setUploadSourceType('huggingface'); setUploadStreamingUrl(''); }}
                                    className={`flex-1 py-2 px-3 rounded-md font-medium text-xs transition-all flex items-center justify-center gap-1 ${uploadSourceType === 'huggingface' ? 'bg-white dark:bg-gray-700 shadow-sm text-orange-600' : 'text-gray-500'}`}
                                >
                                    <HardDrive size={14} /> HuggingFace
                                </button>
                                <button
                                    onClick={() => { setUploadSourceType('streaming'); setUploadVideoFile(null); setUploadHfVideoUrl(null); }}
                                    className={`flex-1 py-2 px-3 rounded-md font-medium text-xs transition-all flex items-center justify-center gap-1 ${uploadSourceType === 'streaming' ? 'bg-white dark:bg-gray-700 shadow-sm text-purple-600' : 'text-gray-500'}`}
                                >
                                    <ExternalLink size={14} /> Streaming URL
                                </button>
                            </div>

                            {/* Conditional Content Based on Source Type */}
                            {uploadSourceType === 'local' && (
                                <div className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors relative ${uploadVideoFile ? 'border-green-500 bg-green-50 dark:bg-green-900/20' : 'border-gray-300 dark:border-gray-700 hover:border-blue-500'}`}>
                                    <input
                                        type="file"
                                        accept="video/*"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                                setUploadVideoFile(file);
                                                setUploadHfVideoUrl(null);
                                                setUploadStreamingUrl('');
                                                setUploadVideoTitle(file.name.replace(/\.[^/.]+$/, ''));
                                            }
                                        }}
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                    />
                                    {uploadVideoFile ? (
                                        <div className="flex flex-col items-center gap-1 text-green-600">
                                            <CheckCircle size={24} />
                                            <span className="font-medium text-sm">{uploadVideoFile.name}</span>
                                            <span className="text-xs text-gray-500">({(uploadVideoFile.size / (1024 * 1024)).toFixed(1)} MB)</span>
                                        </div>
                                    ) : (
                                        <div className="text-gray-500">
                                            <Upload size={32} className="mx-auto mb-2 opacity-50" />
                                            <p className="text-sm">Click or drag to select video file</p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {uploadSourceType === 'huggingface' && (
                                <button
                                    onClick={openUploadHfPicker}
                                    className={`w-full border-2 rounded-xl p-6 text-center transition-colors flex flex-col items-center justify-center gap-2 ${uploadHfVideoUrl ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20' : 'border-gray-300 dark:border-gray-700 hover:border-orange-500'}`}
                                >
                                    {uploadHfVideoUrl ? (
                                        <>
                                            <CheckCircle size={24} className="text-orange-500" />
                                            <span className="font-medium text-sm text-orange-600">{uploadVideoTitle}</span>
                                            <span className="text-xs text-gray-500">Selected from HuggingFace</span>
                                        </>
                                    ) : (
                                        <>
                                            <HardDrive size={32} className="text-orange-500 opacity-70" />
                                            <span className="text-sm text-gray-600 dark:text-gray-400">Click to browse HuggingFace files</span>
                                        </>
                                    )}
                                </button>
                            )}

                            {uploadSourceType === 'streaming' && (
                                <div className="space-y-2">
                                    <div className="p-3 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg">
                                        <p className="text-xs text-purple-700 dark:text-purple-300 flex items-center gap-1">
                                            <ExternalLink size={12} />
                                            Streaming URL সরাসরি Facebook এ আপলোড করতে পারবেন। URL অবশ্যই public এবং directly accessible হতে হবে।
                                        </p>
                                    </div>
                                    <input
                                        type="url"
                                        value={uploadStreamingUrl}
                                        onChange={(e) => setUploadStreamingUrl(e.target.value)}
                                        placeholder="https://example.com/video.mp4"
                                        className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                                    />
                                    {uploadStreamingUrl && uploadStreamingUrl.startsWith('http') && (
                                        <div className="flex items-center gap-2 text-green-600 text-sm">
                                            <CheckCircle size={16} />
                                            <span>URL ready for upload</span>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Video Type */}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Video Type</label>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setUploadVideoType('regular')}
                                    className={`flex-1 py-2 rounded-lg font-medium text-sm ${uploadVideoType === 'regular' ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600'}`}
                                >
                                    Regular Video
                                </button>
                                <button
                                    onClick={() => setUploadVideoType('reel')}
                                    className={`flex-1 py-2 rounded-lg font-medium text-sm ${uploadVideoType === 'reel' ? 'bg-pink-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600'}`}
                                >
                                    Reel / Short
                                </button>
                            </div>
                        </div>

                        {/* Title & Caption */}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Title</label>
                            <input
                                value={uploadVideoTitle}
                                onChange={(e) => setUploadVideoTitle(e.target.value)}
                                placeholder="Video title..."
                                className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Caption</label>
                            <textarea
                                value={uploadCaption}
                                onChange={(e) => setUploadCaption(e.target.value)}
                                rows={3}
                                placeholder="Write a caption..."
                                className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                            />
                        </div>

                        {/* Account Selector - Shows only Facebook pages when Streaming URL is selected */}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                                Post to Account
                                {uploadSourceType === 'streaming' && (
                                    <span className="ml-2 text-xs font-normal text-purple-600">(Facebook & Dailymotion)</span>
                                )}
                            </label>
                            <select
                                value={uploadSelectedPageId}
                                onChange={(e) => setUploadSelectedPageId(e.target.value)}
                                className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                            >
                                <option value="">Select Account...</option>
                                {filteredUploadPages.map(p => (
                                    <option key={p.id} value={p.pageId || p.id}>{p.accountName} ({p.platform})</option>
                                ))}
                            </select>
                            {uploadSourceType === 'streaming' && filteredUploadPages.length === 0 && (
                                <p className="text-xs text-red-500 mt-1">No supported pages (Facebook/Dailymotion) configured.</p>
                            )}
                        </div>

                        {/* Status Messages */}
                        {uploadStatus === 'error' && (
                            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 rounded-lg text-red-700 text-sm flex items-center gap-2">
                                <AlertCircle size={16} /> {uploadStatusMessage}
                            </div>
                        )}
                        {uploadStatus === 'success' && (
                            <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 rounded-lg text-green-700 text-sm flex items-center gap-2">
                                <CheckCircle size={16} /> {uploadStatusMessage}
                            </div>
                        )}

                        {/* Upload Button */}
                        <button
                            onClick={handleVideoUpload}
                            disabled={uploadIsPublishing || (!uploadVideoFile && !uploadHfVideoUrl && !uploadStreamingUrl)}
                            className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white rounded-lg font-medium flex items-center justify-center gap-2"
                        >
                            {uploadIsPublishing ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                            {uploadIsPublishing ? 'Uploading...' : 'Upload Video'}
                        </button>

                        {/* HuggingFace Picker Modal */}
                        {showUploadHfPicker && (
                            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                                <div className="bg-white dark:bg-gray-900 rounded-xl p-6 max-w-md w-full max-h-[70vh] overflow-y-auto">
                                    <div className="flex justify-between items-center mb-4">
                                        <h3 className="font-bold text-lg">Select from HuggingFace</h3>
                                        <button onClick={() => setShowUploadHfPicker(false)} className="text-gray-500 hover:text-gray-700">✕</button>
                                    </div>
                                    {uploadHfCurrentPath && (
                                        <button
                                            onClick={() => loadUploadHfFiles(uploadHfCurrentPath.split('/').slice(0, -1).join('/'))}
                                            className="text-blue-600 mb-2 text-sm"
                                        >← Back</button>
                                    )}
                                    {uploadHfLoading ? (
                                        <div className="text-center py-8"><Loader2 className="animate-spin mx-auto" /></div>
                                    ) : (
                                        <div className="space-y-2">
                                            {uploadHfFiles.map((file, i) => (
                                                <div
                                                    key={i}
                                                    onClick={() => file.type === 'directory' ? loadUploadHfFiles(file.path) : selectUploadHfVideo(file)}
                                                    className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2"
                                                >
                                                    {file.type === 'directory' ? '📁' : '🎬'}
                                                    <span className="truncate">{file.name}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                );

            default:
                return null;
        }
    };

    const tabs: { id: VideoTab; label: string; icon: React.ReactNode }[] = [
        { id: 'upload', label: 'Upload', icon: <Upload size={18} /> },
        { id: 'story', label: 'Story', icon: <Film size={18} /> },
        { id: 'video', label: 'Video', icon: <Video size={18} /> },
        { id: 'fact', label: 'Fact', icon: <ImageIcon size={18} /> },
        { id: 'quiz', label: 'Quiz', icon: <HelpCircle size={18} /> },
        { id: 'textstory', label: 'Text', icon: <MessageSquare size={18} /> },
    ];

    return (
        <div className="flex flex-col bg-gray-50 dark:bg-[#101622]">
            {/* Tabs */}
            <div className="bg-white dark:bg-[#1C1E21] border-b border-gray-100 dark:border-[#3b4354] px-2 py-2 overflow-x-auto">
                <div className="flex gap-1 min-w-max">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => {
                                setActiveTab(tab.id);
                                setError(null);
                                setJobStatus(null);
                                setDownloadUrl(null);
                            }}
                            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === tab.id
                                ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
                                : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800'
                                }`}
                        >
                            {tab.icon}
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 p-4 pb-10">
                {renderTabContent()}
            </div>
        </div>
    );
};

export default VideoCreatorScreen;
