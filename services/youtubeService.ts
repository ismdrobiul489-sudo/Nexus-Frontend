
import { SocialMediaAccount } from '../types';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';

const OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const YOUTUBE_UPLOAD_URL = 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status';
const YOUTUBE_API_URL = 'https://www.googleapis.com/youtube/v3';

const SCOPES = [
    'https://www.googleapis.com/auth/youtube.upload',
    'https://www.googleapis.com/auth/youtube.readonly',
];

interface YouTubeCredentials {
    clientId: string;
    clientSecret: string;
    refreshToken: string;
}

import { storageService } from './storageService';

// Helper to get Backend URL (Standardized)
const getBackendUrl = () => {
    return storageService._getApiUrl();
};

// Helper to exchange code for tokens
const exchangeCodeForTokens = async (code: string, clientId: string, clientSecret: string, redirectUri: string) => {
    const backendBaseUrl = getBackendUrl();
    const tokenExchangeUrl = `${backendBaseUrl}/api/auth/google/exchange`;

    console.log('[YouTubeService] Exchanging code for tokens via:', tokenExchangeUrl);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000); // 15s timeout

    try {
        const tokenResponse = await fetch(tokenExchangeUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                client_id: clientId,
                client_secret: clientSecret,
                code: code,
                redirect_uri: redirectUri,
                grant_type: 'authorization_code',
            }),
            signal: controller.signal
        });

        clearTimeout(timeout);
        const tokenData = await tokenResponse.json();

        if (!tokenResponse.ok || tokenData.error) {
            console.error('[YouTubeService] Token exchange error response:', tokenData);
            throw new Error(`Token exchange failed: ${tokenData.error_description || tokenData.error}`);
        }

        return {
            accessToken: tokenData.access_token,
            refreshToken: tokenData.refresh_token,
        };
    } catch (e: any) {
        clearTimeout(timeout);
        if (e.name === 'AbortError') throw new Error("Token exchange timed out. Please check your internet/backend.");
        throw e;
    }
};

export const youtubeService = {

    /**
     * Start OAuth flow - Opens backend auth start page which redirects to Google.
     * Backend handles token exchange and returns tokens + channel via postMessage.
     * Returns { accessToken, refreshToken, expiryDate, channel } on success
     */
    startOAuthFlow: (clientId: string, clientSecret: string): Promise<{ accessToken: string; refreshToken: string; expiryDate: number; channel: { id: string; name: string; thumbnail: string } }> => {
        return new Promise((resolve, reject) => {
            if (!clientId || !clientSecret) {
                reject(new Error('Client ID and Client Secret are required.'));
                return;
            }

            const isNative = Capacitor.isNativePlatform();

            if (isNative) {
                // Native flow - not changed for now
                reject(new Error('Native YouTube OAuth not yet implemented in new architecture.'));
                return;
            }

            // --- WEB FLOW (Popup to Backend) ---
            const backendUrl = getBackendUrl();
            const authStartUrl = `${backendUrl}/auth/youtube/start?client_id=${encodeURIComponent(clientId)}&client_secret=${encodeURIComponent(clientSecret)}`;

            const width = 500;
            const height = 600;
            const left = window.screenX + (window.innerWidth - width) / 2;
            const top = window.screenY + (window.innerHeight - height) / 2;

            const popup = window.open(
                authStartUrl,
                'youtube_oauth',
                `width=${width},height=${height},left=${left},top=${top}`
            );

            if (!popup) {
                reject(new Error('Popup blocked. Please allow popups for this site.'));
                return;
            }

            const handleMessage = (event: MessageEvent) => {
                console.log('[YouTubeService] Received postMessage:', event.origin, event.data);

                // Allow messages from backend origin
                const allowedOrigins = [window.location.origin, 'http://localhost:8000', 'http://127.0.0.1:8000', 'http://localhost:3001'];
                if (!allowedOrigins.includes(event.origin)) {
                    console.warn("[YouTubeService] Ignored message from unknown origin:", event.origin);
                    return;
                }

                if (event.data?.type === 'youtube_oauth_success') {
                    console.log('[YouTubeService] OAuth SUCCESS! Channel:', event.data.channel?.name);
                    cleanup();
                    resolve({
                        accessToken: event.data.tokens?.access_token || '',
                        refreshToken: event.data.tokens?.refresh_token || '',
                        expiryDate: event.data.tokens?.expiry_date || 0,
                        channel: event.data.channel || { id: '', name: 'Unknown', thumbnail: '' }
                    });
                } else if (event.data?.type === 'youtube_oauth_error') {
                    console.error('[YouTubeService] OAuth error received:', event.data.error);
                    cleanup();
                    reject(new Error(event.data.error || 'OAuth failed'));
                }
            };

            const cleanup = () => {
                window.removeEventListener('message', handleMessage);
                clearInterval(checkClosedInterval);
            };

            window.addEventListener('message', handleMessage);

            const checkClosedInterval = setInterval(() => {
                try {
                    if (popup.closed) {
                        cleanup();
                        reject(new Error('OAuth cancelled by user.'));
                    }
                } catch (e) {
                    // COOP may block this - ignore
                }
            }, 1000);
        });
    },

    /**
     * Handle Deep Link Callback (for Native apps)
     */
    handleDeepLink: (url: string) => {
        if (!url.startsWith('nexusasm://oauth/callback')) return;

        try {
            const params = new URL(url).searchParams;
            const code = params.get('code');
            const state = params.get('state');
            const error = params.get('error');

            if (error) {
                window.dispatchEvent(new CustomEvent('youtube_oauth_native_error', { detail: { error } }));
            } else if (code && state) {
                window.dispatchEvent(new CustomEvent('youtube_oauth_native_success', { detail: { code, state } }));
            }
        } catch (e) {
            console.error("Deep Link Parse Error", e);
        }
    },



    /**
     * Exchanges a refresh token for a new access token.
     */
    refreshAccessToken: async (creds: YouTubeCredentials): Promise<string> => {
        try {
            const backendBaseUrl = getBackendUrl();
            const tokenExchangeUrl = `${backendBaseUrl}/api/auth/google/exchange`;

            console.log('[YouTubeService] Refreshing access token via:', tokenExchangeUrl);

            const response = await fetch(tokenExchangeUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    client_id: creds.clientId,
                    client_secret: creds.clientSecret,
                    refresh_token: creds.refreshToken,
                    grant_type: 'refresh_token',
                }),
            });

            const data = await response.json();

            if (!response.ok || data.error) {
                console.error("YouTube Token Refresh Proxy Response Error:", data);
                throw new Error(`YouTube Token Refresh Failed: ${data.error_description || data.error || 'Unknown Error'}`);
            }

            return data.access_token;
        } catch (error) {
            console.error('YouTube Refresh Token Proxy Error:', error);
            throw error;
        }
    },

    /**
     * Uploads a video to YouTube using Resumable Upload Protocol.
     */


    /**
     * Uploads a video to YouTube using Backend Proxy
     */
    uploadVideo: async (pageConfig: any, file: File, metadata: { title: string; description: string; privacy: string; tags: string[] }) => {
        // 1. Stage the file (Upload to Backend Temp)
        const stageFormData = new FormData();
        stageFormData.append('video', file);

        const stageRes = await fetch('/api/youtube/stage', {
            method: 'POST',
            body: stageFormData
        });

        if (!stageRes.ok) {
            throw new Error('Failed to stage video file on server.');
        }

        const stageData = await stageRes.json();
        const serverFilePath = stageData.filePath;

        // 2. Trigger Upload from Backend
        // We pass the tokens from the pageConfig (which should contain cached OAuth tokens)
        const uploadRes = await fetch('/api/youtube/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                videoPath: serverFilePath,
                title: metadata.title,
                description: metadata.description,
                privacy: metadata.privacy,
                tags: metadata.tags,
                tokens: {
                    token: pageConfig.accessToken,
                    refresh_token: pageConfig.refreshToken,
                    client_id: sessionStorage.getItem('youtube_oauth_client_id'), // Best effort if not in pageConfig
                    client_secret: sessionStorage.getItem('youtube_oauth_client_secret')
                }
            })
        });

        if (!uploadRes.ok) {
            const err = await uploadRes.json();
            throw new Error(err.detail || 'YouTube Upload Failed');
        }

        return await uploadRes.json();
    },

    /**
     * Verifies credentials by attempting to refresh token.
     */
    verifyParams: async (clientId: string, clientSecret: string, refreshToken: string): Promise<boolean> => {
        try {
            const token = await youtubeService.refreshAccessToken({ clientId, clientSecret, refreshToken });
            return !!token;
        } catch (e: any) {
            console.error("Verify Params Failed:", e);
            throw new Error(e.message || "Credential Verification Failed");
        }
    },

    /**
     * Fetches Channel ID and Title.
     */
    getChannelProfile: async (creds: { accessToken?: string; clientId?: string; clientSecret?: string; refreshToken?: string }): Promise<{ id: string, name: string, thumbnail: string }> => {
        // Use existing access token if provided, otherwise refresh
        let token = creds.accessToken;
        if (!token && creds.clientId && creds.clientSecret && creds.refreshToken) {
            token = await youtubeService.refreshAccessToken({
                clientId: creds.clientId,
                clientSecret: creds.clientSecret,
                refreshToken: creds.refreshToken
            });
        }

        if (!token) throw new Error("No access token or refresh token provided.");

        console.log('[YouTubeService] Fetching channel profile with token...');
        const res = await fetch('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await res.json();

        if (data.items && data.items.length > 0) {
            const snippet = data.items[0].snippet;
            return {
                id: data.items[0].id,
                name: snippet.title,
                thumbnail: snippet.thumbnails?.default?.url || ''
            };
        }
        throw new Error("No Channel found for these credentials.");
    }
};
