import { storageService } from './storageService';
import { Capacitor } from '@capacitor/core';
import { httpClient } from '../utils/httpClient';

// --- Types for NCAKit API ---

export interface NcaStoryReelRequest {
    script: string;
    image_style?: string;
    voice?: string;
}

export interface NcaShortVideoScene {
    text: string;
    searchTerms: string[];
}

export interface NcaShortVideoConfig {
    voice?: string;
    music?: string | null;
    musicVolume?: 'low' | 'medium' | 'high' | 'muted';
    captionPosition?: 'top' | 'center' | 'bottom';
    captionBackgroundColor?: string;
    orientation?: 'portrait' | 'landscape';
    paddingBack?: number;
}

export interface NcaShortVideoRequest {
    scenes: NcaShortVideoScene[];
    config: NcaShortVideoConfig;
}

export interface NcaFactImageRequest {
    model?: 'nvidia' | 'cloudflare' | 'pexels';
    image_prompt: string;
    fact_heading?: string;
    heading_background?: {
        enabled?: boolean;
        color?: string;
        padding?: number;
        corner_radius?: number;
    };
    fact_text: string;
    duration?: number;
}

export interface NcaQuizItem {
    hook?: string;
    question: string;
    options: { A: string; B: string; C: string };
    correct: 'A' | 'B' | 'C';
    explain?: string;
}

export interface NcaQuizRequest {
    quizzes: NcaQuizItem[];
    voice?: string;
}

export interface NcaTextStoryMessage {
    sender: 'A' | 'B';
    text: string;
}

export interface NcaTextStoryRequest {
    person_a_name?: string;
    person_b_name?: string;
    person_b_avatar?: string;
    messages: NcaTextStoryMessage[];
    ending_text?: string;
    voice_a?: string;
    voice_b?: string;
}

export interface NcaTextStoryAiRequest {
    prompt: string;
    person_a_name?: string;
    person_b_name?: string;
    message_count?: number;
    tone?: 'emotional' | 'funny' | 'shocking' | 'romantic' | 'angry';
}

export interface NcaTrendingRequest {
    country: string;
    limit?: number;
}

export interface NcaKeywordResearchRequest {
    keyword: string;
    region?: string;
    timeframe?: string;
    category?: string;
    search_type?: 'web' | 'youtube' | 'news' | 'images' | 'shopping';
}

export interface NcaJobStatus {
    job_id?: string;
    videoId?: string;
    status: 'queued' | 'processing' | 'generating_audio' | 'generating_images' | 'composing_video' | 'ready' | 'failed';
    progress?: number;
    video_url?: string | null;
    current_step?: string;
    error?: string | null;
    duration?: number | null;
}

// --- Helper Functions ---

const getBaseUrl = (): string => {
    const settings = storageService.getSettings();
    const url = storageService._sanitizeUrl(settings.ncaApiUrl);
    console.log('[NCAKit] getBaseUrl (Video Engine):', url);
    return url;
};

const getBackendUrl = () => {
    return storageService._getApiUrl();
};

const handleResponse = async (response: Response) => {
    if (!response.ok) {
        console.error(`[NCAKit API Error] ${response.status} - ${response.url}`);
        const errorData = await response.json().catch(() => ({ detail: 'Unknown error' }));
        console.error('[NCAKit API Error Detail]', JSON.stringify(errorData, null, 2));
        const errorMessage = typeof errorData.detail === 'object'
            ? JSON.stringify(errorData.detail)
            : (errorData.detail || `HTTP ${response.status}`);
        throw new Error(errorMessage);
    }
    return response.json();
};

// --- NCAKit Service ---

export const ncakitService = {
    /**
     * Verify API health with explicit URL (for verification before saving)
     */
    verifyHealthWithUrl: async (url: string): Promise<boolean> => {
        if (!url) return false;

        try {
            const response = await fetch(`${url}/health`);
            if (response.ok) {
                const data = await response.json().catch(() => ({}));
                return data.status === 'healthy' || data.status === 'ok' || true;
            }
            return false;
        } catch {
            return false;
        }
    },

    /**
     * Verify API health using stored URL
     */
    verifyHealth: async (): Promise<boolean> => {
        const baseUrl = getBaseUrl();
        if (!baseUrl) return false;

        try {
            const response = await fetch(`${baseUrl}/health`);
            const data = await response.json();
            return data.status === 'healthy' || data.status === 'ok' || response.ok;
        } catch {
            return false;
        }
    },

    // --- Story Reels ---

    createStoryReel: async (request: NcaStoryReelRequest): Promise<{ job_id: string }> => {
        const response = await httpClient.post('/api/video/story-reel', request);
        const res = await response.json();
        return { job_id: res.job_id || res.videoId || res.jobId || res.id };
    },

    getStoryReelStatus: async (jobId: string): Promise<NcaJobStatus> => {
        const response = await httpClient.get(`/api/video/status/story-reel/${jobId}`);
        return response.json();
    },

    // --- Text Story ---

    createTextStory: async (request: NcaTextStoryRequest): Promise<{ job_id: string }> => {
        const response = await httpClient.post('/api/video/text-story', request);
        const res = await response.json();
        return { job_id: res.job_id || res.videoId || res.jobId || res.id };
    },

    getTextStoryStatus: async (jobId: string): Promise<NcaJobStatus> => {
        const response = await httpClient.get(`/api/video/status/text-story/${jobId}`);
        return response.json();
    },

    // --- Short Video Creator ---

    createShortVideo: async (request: NcaShortVideoRequest): Promise<{ videoId: string }> => {
        const response = await httpClient.post('/api/video/short-video', request);
        const res = await response.json();
        const id = res.job_id || res.videoId || res.jobId || res.id;
        return { videoId: id };
    },

    getShortVideoStatus: async (videoId: string): Promise<NcaJobStatus> => {
        const response = await httpClient.get(`/api/video/status/short-video/${videoId}`);
        return response.json();
    },

    // --- Fact Image ---

    createFactImage: async (request: NcaFactImageRequest): Promise<{ job_id: string }> => {
        const response = await httpClient.post('/api/video/fact-image', request);
        const res = await response.json();
        return { job_id: res.job_id || res.videoId || res.jobId || res.id };
    },

    getFactImageStatus: async (jobId: string): Promise<NcaJobStatus> => {
        const response = await httpClient.get(`/api/video/status/fact-image/${jobId}`);
        return response.json();
    },

    // --- Quiz Reel ---

    createQuizReel: async (request: NcaQuizRequest): Promise<{ job_id: string }> => {
        const response = await httpClient.post('/api/video/quiz', request);
        const res = await response.json();
        return { job_id: res.job_id || res.videoId || res.jobId || res.id };
    },

    getQuizReelStatus: async (jobId: string): Promise<NcaJobStatus> => {
        const response = await httpClient.get(`/api/video/status/quiz/${jobId}`);
        return response.json();
    },

    // --- Trends ---

    getTrendingNow: async (request: NcaTrendingRequest): Promise<{ success: boolean; count: number; trends: any[] }> => {
        const response = await httpClient.post(`${getBaseUrl()}/api/trends/trending-now`, request, {
            useBaseUrl: false
        });
        return await response.json();
    },

    keywordResearch: async (request: NcaKeywordResearchRequest): Promise<any> => {
        const response = await httpClient.post(`${getBaseUrl()}/api/trends/keyword-research`, request, {
            useBaseUrl: false
        });
        return await response.json();
    },

    // --- Metadata ---

    getVoices: async (): Promise<string[]> => {
        const response = await httpClient.get(`${getBaseUrl()}/api/voices`, {
            useBaseUrl: false
        });
        return await response.json();
    },

    getMusicTags: async (): Promise<string[]> => {
        const response = await httpClient.get(`${getBaseUrl()}/api/music-tags`, {
            useBaseUrl: false
        });
        return await response.json();
    },

    getStyles: async (): Promise<string[]> => {
        const response = await httpClient.get(`${getBaseUrl()}/api/styles`, {
            useBaseUrl: false
        });
        return await response.json();
    },

    // --- Download URL Helper ---

    getDownloadUrl: (module: 'story-reel' | 'short-video' | 'fact-image' | 'quiz' | 'text-story', jobId: string): string => {
        const baseUrl = getBaseUrl();
        switch (module) {
            case 'story-reel':
                return `${baseUrl}/api/story/story-reel/${jobId}`;
            case 'short-video':
                // --- HF DATASET URL FOR SHORT VIDEO ---
                // Per API_DOCUMENTATION.md, short-video is stored in HF Dataset.
                // Construct the direct download URL using the job ID.
                return `https://huggingface.co/datasets/robiul487/NCAkit/resolve/main/short_video/${jobId}.mp4?download=true`;
            case 'fact-image':
                return `${baseUrl}/api/fact-image/${jobId}`;
            case 'quiz':
                return `${baseUrl}/api/quiz/video/${jobId}`;
            case 'text-story':
                return `${baseUrl}/api/text-story/${jobId}/video`;
            default:
                return `${baseUrl}/api/${module}/${jobId}`;
        }
    },
};
