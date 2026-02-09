
import { SocialMediaAccount } from '../types';
import { CapacitorHttp } from '@capacitor/core';
import { Capacitor } from '@capacitor/core';

interface DailymotionAuthResponse {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    scope: string;
    uid: string;
}

interface DailymotionUploadResponse {
    upload_url: string;
    progress_url: string;
}

interface DailymotionVideoResponse {
    id: string;
    title: string;
    channel: string;
    url: string;
}

export const dailymotionService = {

    /**
     * authenticate: Exchange Username/Password for Access Token
     */
    authenticate: async (
        clientId: string,
        clientSecret: string,
        username: string,
        pass: string
    ): Promise<DailymotionAuthResponse> => {

        const data = {
            grant_type: 'password',
            client_id: clientId,
            client_secret: clientSecret,
            username: username,
            password: pass,
            scope: 'manage_videos userinfo'
        };

        try {
            // CapacitorHttp for Native and Web (if proxied, else fetch fallback logic handled internally by some plugins but safer to explicit)
            // Actually CapacitorHttp works on Web but hits CORS unless proxy. 
            // On Device -> Bypasses CORS.
            const response = await CapacitorHttp.post({
                url: 'https://api.dailymotion.com/oauth/token',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                data: data,
            });

            if (response.status !== 200) {
                console.error('DM Auth Error:', response.data);
                throw new Error(response.data.error_description || response.data.error || 'Dailymotion Authentication Failed');
            }
            return response.data;
        } catch (e: any) {
            throw new Error(e.message || 'Network Error during DM Auth');
        }
    },

    /**
     * getProfile: Fetch user info (ID, name, avatar)
     */
    getProfile: async (accessToken: string) => {
        try {
            const response = await CapacitorHttp.get({
                url: 'https://api.dailymotion.com/me',
                params: {
                    fields: 'id,username,avatar_720_url'
                },
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                },
            });

            if (response.status !== 200) {
                throw new Error('Failed to fetch Dailymotion profile');
            }

            return {
                id: response.data.id,
                name: response.data.username,
                avatar: response.data.avatar_720_url
            };
        } catch (e: any) {
            throw new Error(e.message || 'Network Error during DM Profile');
        }
    },

    /**
     * 1. Get Upload URL
     */
    getUploadUrl: async (accessToken: string): Promise<string> => {
        try {
            const response = await CapacitorHttp.get({
                url: 'https://api.dailymotion.com/file/upload',
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                },
            });

            if (response.status !== 200) {
                throw new Error(response.data.error?.message || 'Failed to get DM upload URL');
            }
            return response.data.upload_url;
        } catch (e: any) {
            throw new Error(e.message || 'Network Error during DM Upload URL');
        }
    },


    /**
     * 2. Upload File
     * Uses standard fetch because binary upload via CapacitorHttp is complex/limited.
     * Upload URLs usually have better CORS policies.
     */
    uploadFile: async (uploadUrl: string, fileBlob: Blob | File): Promise<string> => {
        const formData = new FormData();
        formData.append('file', fileBlob);

        const response = await fetch(uploadUrl, {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error?.message || 'Failed to upload video file');
        }

        const data: { url: string } = await response.json();
        return data.url;
    },

    /**
     * 3. Create & Publish Video
     */
    createVideo: async (
        accessToken: string,
        videoUrl: string,
        metadata: { title: string; description?: string; tags?: string; channel?: string; published?: boolean }
    ): Promise<DailymotionVideoResponse> => {

        // Explicitly serialize using URLSearchParams to ensure API receives Form-Encoded data correctly
        const params = new URLSearchParams();
        params.append('url', videoUrl);
        params.append('title', metadata.title);
        params.append('description', metadata.description || '');
        if (metadata.tags) params.append('tags', metadata.tags);
        params.append('channel', metadata.channel || 'tech');
        params.append('published', metadata.published ? 'true' : 'false');
        params.append('is_created_for_kids', 'false');
        params.append('private', 'false');

        console.log(`[Dailymotion] Creating video with params: ${params.toString()}`);

        try {
            // Use toString() for the data to send as raw string body
            const response = await CapacitorHttp.post({
                url: 'https://api.dailymotion.com/me/videos',
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                data: params.toString() as any // Force string body
            });

            console.log('[Dailymotion] Create Video Response:', response.data);

            if (response.status !== 200) {
                console.error('[Dailymotion] Error creating video:', response.data);
                throw new Error(response.data.error?.message || 'Failed to create video on DM');
            }

            return response.data;
        } catch (e: any) {
            console.error('[Dailymotion] Exception:', e);
            throw new Error(e.message || 'Network Error during DM Creation');
        }
    }

};
