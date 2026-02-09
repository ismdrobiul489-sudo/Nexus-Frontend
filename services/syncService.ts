import { AppSettings, FlowConfig } from '../types';
import { storageService } from './storageService';
import { AesCryptoService } from './cryptoService'; // Encrypt credentials locally before sending if needed
import { Capacitor } from '@capacitor/core';

// Production URL (Hugging Face / VPS) or Localhost
// In production build, this should be relative '/api/sync' if served from same origin, or configured via ENV.
const getBackendUrl = () => {
    return storageService._getApiUrl();
};

export const syncService = {

    /**
     * Syncs ALL active assistants to the Python Backend.
     * Call this on "Save" or "Startup".
     */
    syncAll: async () => {
        try {
            const backendUrl = getBackendUrl();
            console.log(`🔄 Syncing with Backend at ${backendUrl}...`);

            const settings = storageService.getSettings();
            const assistants = storageService.getAssistants().filter(a => a.isActive);

            // Filter AI Configs: Only send those used by Active Assistants
            const usedAiConfigIds = new Set(
                assistants
                    .map(a => a.aiConfigId || a.imageGenConfigId || (a.videoAutomationConfig ? a.aiConfigId : null))
                    .filter(id => id) // Remove null/undefined
            );

            // Also include the default one if no specific ID is set?
            // User requested strict "only what we select".

            const filteredAiConfigs = (settings.aiConfigs || []).filter(c => usedAiConfigIds.has(c.id));

            console.log(`🧹 Specific AI Configs Used: ${usedAiConfigIds.size} / Total: ${(settings.aiConfigs || []).length}`);

            // Transform to Protocol DTO
            const payload = {
                client_id: "mobile_app_v1", // Identity
                timestamp: Date.now(),
                assistants: assistants.map(a => syncService._mapAssistantToProtocol(a, settings)),
                social_accounts: settings.socialMediaAccounts?.map(acc => ({
                    id: acc.id,
                    platform: acc.platform,
                    name: acc.accountName,
                    handle: acc.handle,
                    access_token: acc.accessToken,
                    page_id: acc.pageId,
                    refresh_token: acc.refreshToken,
                    client_id: acc.clientId,
                    client_secret: acc.clientSecret
                })) || [],
                ai_configs: filteredAiConfigs
            };

            const response = await fetch(`${backendUrl}/api/sync`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                throw new Error(`Sync Failed: ${response.statusText}`);
            }

            const resJson = await response.json();
            console.log("✅ Backend Sync Success:", resJson);
            return true;

        } catch (e) {
            console.error("❌ Sync Error:", e);
            return false;
        }
    },

    /**
     * Syncs a SINGLE assistant Atomically.
     * Use this when saving a specific flow to avoid sending the whole world state.
     */
    syncOne: async (flow: FlowConfig) => {
        try {
            const backendUrl = getBackendUrl();
            console.log(`⚡ Atomic Syncing ${flow.name} with Backend...`);

            const settings = storageService.getSettings();

            // 1. Prepare Single Assistant Payload
            const assistantProto = syncService._mapAssistantToProtocol(flow, settings);

            // 2. Filter ONLY relevant AI Configs for THIS assistant
            const usedAiConfigIds = new Set(
                [flow.aiConfigId, flow.imageGenConfigId, flow.videoAutomationConfig?.aiConfigId]
                    .filter(id => id)
            );
            const filteredAiConfigs = (settings.aiConfigs || []).filter(c => usedAiConfigIds.has(c.id));

            const payload = {
                client_id: "mobile_app_v1",
                timestamp: Date.now(),
                assistants: [assistantProto], // Array of 1
                ai_configs: filteredAiConfigs,
                // We don't send social_accounts list here, they are extracted from credentials inside assistant
                social_accounts: []
            };

            const response = await fetch(`${backendUrl}/api/sync/assistant`, {
                method: 'PUT', // Atomic Upsert
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.detail || `Sync Failed: ${response.statusText}`);
            }

            const resJson = await response.json();
            console.log("✅ Atomic Sync Success:", resJson);
            return true;

        } catch (e) {
            console.error("❌ Atomic Sync Error:", e);
            return false;
        }
    },

    /**
     * Sends a Remote Control Command (START | PAUSE | RESUME)
     */
    controlAssistant: async (assistantId: string, action: 'START' | 'PAUSE' | 'RESUME') => {
        try {
            const backendUrl = getBackendUrl();
            console.log(`🕹️ Sending Control Command: ${action} for ${assistantId}`);

            const response = await fetch(`${backendUrl}/api/sync/control`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    assistant_id: assistantId,
                    action: action
                })
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.detail || response.statusText);
            }

            const resJson = await response.json();
            console.log("✅ Control Success:", resJson);
            return true;

        } catch (e) {
            console.error("❌ Control Error:", e);
            throw e;
        }
    },

    /**
     * Maps TS 'FlowConfig' + 'AppSettings' -> Python 'SyncAssistant'
     */
    _mapAssistantToProtocol: (flow: FlowConfig, settings: AppSettings) => {

        // Resolve Credentials logic (simplified)
        const credentials: any = {};
        if (settings.geminiApiKey) credentials.gemini_key = settings.geminiApiKey;
        if (settings.fbAccessToken) credentials.fb_token = settings.fbAccessToken;
        if (settings.ncaApiUrl) credentials.nca_api_url = storageService._sanitizeUrl(settings.ncaApiUrl);

        // --- SELECTIVE SYNC: Only sync accounts that are SELECTED for this flow ---
        // Get the target IDs for this specific flow
        const selectedTargetIds = new Set([
            flow.targetPageId,
            ...(flow.targetPageIds || [])
        ].filter(Boolean));

        if (settings.socialMediaAccounts && settings.socialMediaAccounts.length > 0) {
            // Filter to only include accounts that are selected as targets
            const filteredAccounts = selectedTargetIds.size > 0
                ? settings.socialMediaAccounts.filter(acc => selectedTargetIds.has(acc.id))
                : []; // If no targets selected, sync empty

            credentials.social_accounts = filteredAccounts.map(acc => ({
                id: acc.id,
                platform: acc.platform,
                name: acc.accountName,
                // FB
                access_token: acc.accessToken,
                page_id: acc.pageId,
                // X
                api_key: acc.xApiKey,
                api_secret: acc.xApiSecret,
                access_token_secret: acc.xAccessTokenSecret,
                // YouTube
                client_id: acc.clientId,
                client_secret: acc.clientSecret,
                refresh_token: acc.refreshToken,
                // DM
                username: acc.dmUsername,
                password: acc.dmPassword
            }));
        }

        // Specific AI Config override
        if (flow.aiConfigId) {
            const ai = settings.aiConfigs.find(c => c.id === flow.aiConfigId);
            if (ai) {
                credentials.gemini_key = ai.apiKey;
                credentials.model = ai.model;
                credentials.provider = ai.provider; // Critical for routing
                credentials.base_url = ai.baseUrl;
            }
        }

        // Determine Flow Type
        let flowType = 'MANUAL';
        if (flow.sourceType === 'RSS') flowType = 'RSS_POST';
        else if (flow.sourceType === 'AI_TOPIC') flowType = 'AI_TOPIC';
        else if (['VIDEO_AUTOMATION', 'STORY_REEL', 'SHORT_VIDEO'].includes(flow.sourceType)) flowType = 'VIDEO_AUTO';
        else if (flow.sourceType === 'IMAGE_CAPTION') flowType = 'IMAGE_CAPTION';

        // Safe Niche Resolution
        const videoNiche = flow.videoAutomationConfig?.niche;
        const imgNiche = flow.imageCaptionConfig?.niche;
        const finalNiche = videoNiche || imgNiche || "";

        return {
            id: flow.id,
            name: flow.name,
            flow_type: flowType,
            updated_at: Date.now(),

            schedule: {
                enabled: flow.isActive,
                // Map Frequency -> Cron (Simple Approx)
                cron_expression: syncService._mapScheduleToCron(flow),
                timezone: settings.timeZone || "Asia/Dhaka",
                fixed_times: [...new Set(flow.fixedTimes || [])]
            },

            credentials: credentials,

            config: {
                // Generic Payload
                niche: finalNiche,
                prompt: flow.aiTopicPrompt || flow.customAiPrompt,

                rss_urls: flow.rssFeeds?.map(f => f.url) || (flow.rssUrl ? [flow.rssUrl] : []),

                // Video specific
                video_style: flow.videoAutomationConfig?.style,
                voice: flow.videoAutomationConfig?.voice,

                // --- Critical Headers for Backend Pipeline ---
                video_automation_config: flow.videoAutomationConfig,
                ai_config_id: flow.aiConfigId,
                image_gen_config_id: flow.imageGenConfigId,

                // Strict Payload Construction (No more pollution)
                raw_config: (() => {
                    // 1. Common Metadata (Scheduled & Identity)
                    const core = {
                        targetPageId: flow.targetPageId,
                        targetPageIds: flow.targetPageIds,
                        targets: flow.targetPageIds, // Legacy support
                        aiConfigId: flow.aiConfigId,
                        imageGenConfigId: flow.imageGenConfigId,
                        imageGenModel: flow.imageGenModel,

                        // Scheduling & Policy
                        scheduleFrequency: flow.scheduleFrequency,
                        postingTime: flow.postingTime,
                        fixedTimes: [...new Set(flow.fixedTimes || [])],
                        errorPolicy: flow.errorPolicy,
                        enableQuietHours: flow.enableQuietHours,
                        postingWindowStart: flow.postingWindowStart,
                        postingWindowEnd: flow.postingWindowEnd,
                        fallbackAction: flow.fallbackAction
                    };

                    // 2. Module Specific Payloads
                    if (flowType === 'RSS_POST') {
                        return {
                            ...core,
                            rssFeeds: flow.rssFeeds,
                            maxItemsPerRefresh: flow.maxItemsPerRefresh,
                            minArticlesRequired: flow.minArticlesRequired,
                            postingOrder: flow.postingOrder,
                            feedAddedTimestamp: flow.feedAddedTimestamp,
                            // Transformation
                            rewritePolicy: flow.rewritePolicy,
                            customAiPrompt: flow.customAiPrompt,
                            postTemplate: flow.postTemplate,
                            hashtagStrategy: flow.hashtagStrategy,
                            fixedHashtags: flow.fixedHashtags
                        };
                    }

                    if (flowType === 'VIDEO_AUTO') {
                        return {
                            ...core,
                            video_automation_config: flow.videoAutomationConfig,
                            niche: flow.videoAutomationConfig?.niche || finalNiche,
                            // Ensure nested AI config is also at top level for easy access
                            ai_config_id: flow.videoAutomationConfig?.aiConfigId || flow.aiConfigId
                        };
                    }

                    if (flowType === 'IMAGE_CAPTION') {
                        return {
                            ...core,
                            imageCaptionConfig: flow.imageCaptionConfig,
                            niche: flow.imageCaptionConfig?.niche || finalNiche
                        };
                    }

                    if (flowType === 'AI_TOPIC') {
                        return {
                            ...core,
                            aiTopicPrompt: flow.aiTopicPrompt,
                            dailyLimit: flow.dailyLimit,
                            contentTone: flow.contentTone,
                            rewritePolicy: flow.rewritePolicy,
                            niche: finalNiche
                        };
                    }

                    // Default Fallback
                    return {
                        ...core,
                        niche: finalNiche
                    };
                })()
            }
        };
    },

    _mapScheduleToCron: (flow: FlowConfig) => {
        // Basic Mapping
        if (flow.scheduleFrequency === 'Hourly') return "0 * * * *";
        if (flow.fixedTimes && flow.fixedTimes.length > 0) {
            // Create a composite cron or just return null and let backend handle fixed_times list
            // We'll return null here and assume backend checks 'fixed_times' for multishot
            return null;
        }
        // Default Daily
        const [h, m] = (flow.postingTime || "09:00").split(':');
        return `${Number(m)} ${Number(h)} * * *`;
    }
};
