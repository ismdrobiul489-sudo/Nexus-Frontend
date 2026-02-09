import { storageService } from './storageService';
import { syncService } from './syncService'; // To get backend URL
import { ImageGenConfig } from '../types';

// Helper to get Backend URL (Duplicate logic from syncService, ideally shared)
// For now, we'll ask syncService if it exposes it, or copy the logic.
// syncService doesn't expose getBackendUrl. Let's make a shared helper or just copy for now.
import { Capacitor } from '@capacitor/core';

// Backend URL (FastAPI) - reads from settings.backendUrl with auto-detect fallback
const getBackendUrl = () => {
    return storageService._getApiUrl();
};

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
            const backendUrl = getBackendUrl();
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

            const response = await fetch(`${backendUrl}/api/manual-publish`, {
                method: 'POST',
                body: formData, // Auto-sets Content-Type to multipart/form-data
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.detail || response.statusText);
            }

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
        const backendUrl = getBackendUrl();
        const res = await fetch(`${backendUrl}/api/generate-text`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt, provider, api_key: apiKey, model })
        });
        if (!res.ok) throw new Error((await res.json()).detail);
        return await res.json(); // { content: "..." }
    },

    /**
     * Generates Image via Backend
     */
    generateImage: async (prompt: string, config: ImageGenConfig) => {
        const backendUrl = getBackendUrl();
        const res = await fetch(`${backendUrl}/api/generate-image`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                prompt,
                provider: config.provider,
                api_key: config.apiKey,
                worker_url: config.workerUrl,
                model: config.model
            })
        });
        if (!res.ok) throw new Error((await res.json()).detail);

        // Backend returns relative URL like /static/generated/xyz.png
        const json = await res.json();
        // Resolve to absolute URL for Frontend display
        return `${backendUrl}${json.url}`;
    }
};
