import { storageService } from './storageService';
import { httpClient } from '../utils/httpClient';
import { ImageGenConfig } from '../types';

export interface ManualPublishPayload {
    caption: string;
    accounts: string[]; // List of IDs
    videoType?: 'regular' | 'reel';
    videoTitle?: string;
    file?: File | Blob;
    hfUrl?: string;
    queue_only?: boolean;
}

export const manualService = {

    /**
     * Publishes a post explicitly via the Backend API.
     */
    publish: async (payload: ManualPublishPayload) => {
        try {
            const formData = new FormData();

            formData.append('caption', payload.caption);
            formData.append('accounts', JSON.stringify(payload.accounts));
            formData.append('videoType', payload.videoType || 'regular');
            formData.append('videoTitle', payload.videoTitle || 'Untitled');
            formData.append('queue_only', payload.queue_only ? 'true' : 'false');

            if (payload.file) {
                formData.append('file', payload.file);
            }
            if (payload.hfUrl) {
                formData.append('hfUrl', payload.hfUrl);
            }

            const response = await httpClient.post('/api/manual-publish', formData);
            return await response.json();
        } catch (e) {
            console.error("Manual Publish Error:", e);
            throw e;
        }
    },

    /**
     * Generates text via Backend AI
     */
    generateText: async (prompt: string, provider: string, apiKey: string, model?: string) => {
        const res = await httpClient.post('/api/generate-text', {
            prompt, provider, api_key: apiKey, model
        });
        return await res.json(); // { content: "..." }
    },

    /**
     * Generates Image via Backend
     */
    generateImage: async (prompt: string, config: ImageGenConfig) => {
        const res = await httpClient.post('/api/generate-image', {
            prompt,
            provider: config.provider,
            api_key: config.apiKey,
            worker_url: config.workerUrl,
            model: config.model
        });

        const json = await res.json();
        const baseUrl = storageService._getApiUrl();
        // Resolve to absolute URL for Frontend display
        return `${baseUrl}${json.url}`;
    }
};
