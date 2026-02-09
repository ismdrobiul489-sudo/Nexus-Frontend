/**
 * X (Twitter) Service
 * Handles OAuth 1.0a authentication and API calls for X/Twitter
 * 
 * Free Tier Limits:
 * - 500 posts/month
 * - 100 reads/month
 * - NO trends access
 */

import OAuth from 'oauth-1.0a';
import CryptoJS from 'crypto-js';
import { SocialMediaAccount } from '../types';

// API Base URLs
const API_BASE = 'https://api.x.com';
const UPLOAD_BASE = 'https://upload.twitter.com';

// Create OAuth 1.0a instance
function createOAuth(apiKey: string, apiSecret: string): OAuth {
    return new OAuth({
        consumer: { key: apiKey, secret: apiSecret },
        signature_method: 'HMAC-SHA1',
        hash_function(baseString: string, key: string) {
            return CryptoJS.HmacSHA1(baseString, key).toString(CryptoJS.enc.Base64);
        }
    });
}

// Generate authorization header
function getAuthHeader(
    oauth: OAuth,
    url: string,
    method: string,
    accessToken: string,
    accessTokenSecret: string
): string {
    const token = { key: accessToken, secret: accessTokenSecret };
    const authData = oauth.authorize({ url, method }, token);
    return oauth.toHeader(authData).Authorization;
}

/**
 * Post a text-only tweet
 */
export async function postTweet(
    account: SocialMediaAccount,
    text: string
): Promise<{ id: string; text: string }> {
    if (!account.xApiKey || !account.xApiSecret || !account.xAccessToken || !account.xAccessTokenSecret) {
        throw new Error('X API credentials not configured');
    }

    const oauth = createOAuth(account.xApiKey, account.xApiSecret);
    const url = `${API_BASE}/2/tweets`;

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Authorization': getAuthHeader(oauth, url, 'POST', account.xAccessToken, account.xAccessTokenSecret),
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ text })
    });

    const data = await response.json();

    if (data.errors) {
        throw new Error(data.errors[0]?.message || 'Failed to post tweet');
    }

    console.log('[X Service] Tweet posted:', data.data?.id);
    return data.data;
}

/**
 * Post a tweet with media (image or video)
 */
export async function postTweetWithMedia(
    account: SocialMediaAccount,
    text: string,
    mediaIds: string[]
): Promise<{ id: string; text: string }> {
    if (!account.xApiKey || !account.xApiSecret || !account.xAccessToken || !account.xAccessTokenSecret) {
        throw new Error('X API credentials not configured');
    }

    const oauth = createOAuth(account.xApiKey, account.xApiSecret);
    const url = `${API_BASE}/2/tweets`;

    const body: any = { text };
    if (mediaIds.length > 0) {
        body.media = { media_ids: mediaIds };
    }

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Authorization': getAuthHeader(oauth, url, 'POST', account.xAccessToken, account.xAccessTokenSecret),
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
    });

    const data = await response.json();

    if (data.errors) {
        throw new Error(data.errors[0]?.message || 'Failed to post tweet with media');
    }

    console.log('[X Service] Tweet with media posted:', data.data?.id);
    return data.data;
}

/**
 * Upload image (simple upload for images < 5MB)
 */
export async function uploadImage(
    account: SocialMediaAccount,
    imageBase64: string
): Promise<string> {
    if (!account.xApiKey || !account.xApiSecret || !account.xAccessToken || !account.xAccessTokenSecret) {
        throw new Error('X API credentials not configured');
    }

    const oauth = createOAuth(account.xApiKey, account.xApiSecret);
    const url = `${UPLOAD_BASE}/1.1/media/upload.json`;

    // Remove data URL prefix if present
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');

    const formData = new URLSearchParams();
    formData.append('media_data', base64Data);

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Authorization': getAuthHeader(oauth, url, 'POST', account.xAccessToken, account.xAccessTokenSecret),
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: formData.toString()
    });

    const data = await response.json();

    if (data.errors) {
        throw new Error(data.errors[0]?.message || 'Failed to upload image');
    }

    console.log('[X Service] Image uploaded, media_id:', data.media_id_string);
    return data.media_id_string;
}

/**
 * Chunked video upload for videos up to 512MB
 * Uses INIT -> APPEND -> FINALIZE flow
 */
export async function uploadVideo(
    account: SocialMediaAccount,
    videoFile: File
): Promise<string> {
    if (!account.xApiKey || !account.xApiSecret || !account.xAccessToken || !account.xAccessTokenSecret) {
        throw new Error('X API credentials not configured');
    }

    const oauth = createOAuth(account.xApiKey, account.xApiSecret);
    const baseUrl = `${UPLOAD_BASE}/1.1/media/upload.json`;

    // Step 1: INIT
    console.log('[X Service] Starting chunked upload for video:', videoFile.name, 'size:', videoFile.size);

    const initParams = new URLSearchParams();
    initParams.append('command', 'INIT');
    initParams.append('total_bytes', videoFile.size.toString());
    initParams.append('media_type', 'video/mp4');
    initParams.append('media_category', 'tweet_video'); // For videos < 2:20

    const initUrl = `${baseUrl}`;
    const initResponse = await fetch(initUrl, {
        method: 'POST',
        headers: {
            'Authorization': getAuthHeader(oauth, initUrl, 'POST', account.xAccessToken, account.xAccessTokenSecret),
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: initParams.toString()
    });

    const initData = await initResponse.json();
    if (initData.errors) {
        throw new Error(initData.errors[0]?.message || 'Failed to initialize video upload');
    }

    const mediaId = initData.media_id_string;
    console.log('[X Service] INIT complete, media_id:', mediaId);

    // Step 2: APPEND (chunked)
    const chunkSize = 5 * 1024 * 1024; // 5MB chunks
    const totalChunks = Math.ceil(videoFile.size / chunkSize);

    for (let i = 0; i < totalChunks; i++) {
        const start = i * chunkSize;
        const end = Math.min(start + chunkSize, videoFile.size);
        const chunk = videoFile.slice(start, end);

        // Convert chunk to base64
        const arrayBuffer = await chunk.arrayBuffer();
        const base64Chunk = btoa(
            new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
        );

        const appendParams = new URLSearchParams();
        appendParams.append('command', 'APPEND');
        appendParams.append('media_id', mediaId);
        appendParams.append('media_data', base64Chunk);
        appendParams.append('segment_index', i.toString());

        const appendResponse = await fetch(baseUrl, {
            method: 'POST',
            headers: {
                'Authorization': getAuthHeader(oauth, baseUrl, 'POST', account.xAccessToken, account.xAccessTokenSecret),
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: appendParams.toString()
        });

        if (!appendResponse.ok) {
            const error = await appendResponse.text();
            throw new Error(`Failed to append chunk ${i}: ${error}`);
        }

        console.log(`[X Service] APPEND chunk ${i + 1}/${totalChunks} complete`);
    }

    // Step 3: FINALIZE
    const finalizeParams = new URLSearchParams();
    finalizeParams.append('command', 'FINALIZE');
    finalizeParams.append('media_id', mediaId);

    const finalizeResponse = await fetch(baseUrl, {
        method: 'POST',
        headers: {
            'Authorization': getAuthHeader(oauth, baseUrl, 'POST', account.xAccessToken, account.xAccessTokenSecret),
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: finalizeParams.toString()
    });

    const finalizeData = await finalizeResponse.json();
    if (finalizeData.errors) {
        throw new Error(finalizeData.errors[0]?.message || 'Failed to finalize video upload');
    }

    // Check if processing is needed
    if (finalizeData.processing_info) {
        console.log('[X Service] Video processing started, waiting...');
        await waitForProcessing(account, mediaId);
    }

    console.log('[X Service] Video upload complete, media_id:', mediaId);
    return mediaId;
}

/**
 * Wait for video processing to complete
 */
async function waitForProcessing(
    account: SocialMediaAccount,
    mediaId: string,
    maxWaitMs: number = 120000
): Promise<void> {
    const oauth = createOAuth(account.xApiKey!, account.xApiSecret!);
    const baseUrl = `${UPLOAD_BASE}/1.1/media/upload.json`;
    const startTime = Date.now();

    while (Date.now() - startTime < maxWaitMs) {
        const statusUrl = `${baseUrl}?command=STATUS&media_id=${mediaId}`;

        const response = await fetch(statusUrl, {
            method: 'GET',
            headers: {
                'Authorization': getAuthHeader(oauth, statusUrl, 'GET', account.xAccessToken!, account.xAccessTokenSecret!)
            }
        });

        const data = await response.json();

        if (!data.processing_info) {
            console.log('[X Service] Video processing complete');
            return;
        }

        const state = data.processing_info.state;
        if (state === 'succeeded') {
            console.log('[X Service] Video processing succeeded');
            return;
        } else if (state === 'failed') {
            throw new Error('Video processing failed: ' + (data.processing_info.error?.message || 'Unknown error'));
        }

        // Wait before checking again
        const checkAfterSecs = data.processing_info.check_after_secs || 5;
        console.log(`[X Service] Processing ${state}, checking again in ${checkAfterSecs}s`);
        await new Promise(resolve => setTimeout(resolve, checkAfterSecs * 1000));
    }

    throw new Error('Video processing timed out');
}

/**
 * Validate X account credentials
 */
export async function validateCredentials(account: SocialMediaAccount): Promise<boolean> {
    if (!account.xApiKey || !account.xApiSecret || !account.xAccessToken || !account.xAccessTokenSecret) {
        return false;
    }

    try {
        const oauth = createOAuth(account.xApiKey, account.xApiSecret);
        const url = `${API_BASE}/2/users/me`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': getAuthHeader(oauth, url, 'GET', account.xAccessToken, account.xAccessTokenSecret)
            }
        });

        const data = await response.json();
        return !!data.data?.id;
    } catch (error) {
        console.error('[X Service] Credential validation failed:', error);
        return false;
    }
}

// Export service object for convenience
export const xService = {
    postTweet,
    postTweetWithMedia,
    uploadImage,
    uploadVideo,
    validateCredentials
};
