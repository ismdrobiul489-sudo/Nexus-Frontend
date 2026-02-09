import { storageService } from './storageService';
import { Capacitor } from '@capacitor/core';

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
        const url = `${getBackendUrl()}/api/video/story-reel`;
        console.log('[Backend] Creating Story Reel:', { url, request });

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(request),
        });
        const res = await handleResponse(response);
        return { job_id: res.job_id || res.videoId || res.jobId || res.id };
    },

    getStoryReelStatus: async (jobId: string): Promise<NcaJobStatus> => {
        const response = await fetch(`${getBackendUrl()}/api/video/status/story-reel/${jobId}`);
        return handleResponse(response);
    },

    // --- Text Story ---

    createTextStory: async (request: NcaTextStoryRequest): Promise<{ job_id: string }> => {
        const url = `${getBackendUrl()}/api/video/text-story`;
        console.log('[Backend] Creating Text Story:', { url, request });

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(request),
        });
        const res = await handleResponse(response);
        return { job_id: res.job_id || res.videoId || res.jobId || res.id };
    },

    getTextStoryStatus: async (jobId: string): Promise<NcaJobStatus> => {
        const response = await fetch(`${getBackendUrl()}/api/video/status/text-story/${jobId}`);
        return handleResponse(response);
    },

    // --- Short Video Creator ---

    createShortVideo: async (request: NcaShortVideoRequest): Promise<{ videoId: string }> => {
        const url = `${getBackendUrl()}/api/video/short-video`;
        console.log('[Backend] Creating Short Video:', { url, request });

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(request),
        });
        const res = await handleResponse(response);
        // Robust capture of ID (NCAKit uses videoId or job_id)
        const id = res.job_id || res.videoId || res.jobId || res.id;
        return { videoId: id };
    },

    getShortVideoStatus: async (videoId: string): Promise<NcaJobStatus> => {
        const response = await fetch(`${getBackendUrl()}/api/video/status/short-video/${videoId}`);
        return handleResponse(response);
    },

    // --- Fact Image ---

    createFactImage: async (request: NcaFactImageRequest): Promise<{ job_id: string }> => {
        const url = `${getBackendUrl()}/api/video/fact-image`;
        console.log('[Backend] Creating Fact Image:', { url, request });

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(request),
        });
        const res = await handleResponse(response);
        return { job_id: res.job_id || res.videoId || res.jobId || res.id };
    },

    getFactImageStatus: async (jobId: string): Promise<NcaJobStatus> => {
        const response = await fetch(`${getBackendUrl()}/api/video/status/fact-image/${jobId}`);
        return handleResponse(response);
    },

    // --- Quiz Reel ---

    createQuizReel: async (request: NcaQuizRequest): Promise<{ job_id: string }> => {
        const url = `${getBackendUrl()}/api/video/quiz`;
        console.log('[Backend] Creating Quiz Reel:', { url, request });

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(request),
        });
        const res = await handleResponse(response);
        return { job_id: res.job_id || res.videoId || res.jobId || res.id };
    },

    getQuizReelStatus: async (jobId: string): Promise<NcaJobStatus> => {
        const response = await fetch(`${getBackendUrl()}/api/video/status/quiz/${jobId}`);
        return handleResponse(response);
    },

    // --- Trends ---

    getTrendingNow: async (request: NcaTrendingRequest): Promise<{ success: boolean; count: number; trends: any[] }> => {
        const response = await fetch(`${getBaseUrl()}/api/trends/trending-now`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(request),
        });
        return handleResponse(response);
    },

    keywordResearch: async (request: NcaKeywordResearchRequest): Promise<any> => {
        const response = await fetch(`${getBaseUrl()}/api/trends/keyword-research`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(request),
        });
        return handleResponse(response);
    },

    // --- Metadata ---

    getVoices: async (): Promise<string[]> => {
        const response = await fetch(`${getBaseUrl()}/api/voices`);
        return handleResponse(response);
    },

    getMusicTags: async (): Promise<string[]> => {
        const response = await fetch(`${getBaseUrl()}/api/music-tags`);
        return handleResponse(response);
    },

    getStyles: async (): Promise<string[]> => {
        const response = await fetch(`${getBaseUrl()}/api/styles`);
        return handleResponse(response);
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
