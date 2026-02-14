import { SocialPlatform } from '../types';
import { httpClient } from '../utils/httpClient';

export const socialMediaService = {
    validateConnection: async (platform: SocialPlatform, token: string, identifier?: string): Promise<boolean> => {
        try {
            const payload = {
                platform,
                credentials: {
                    accessToken: token,
                    pageId: identifier, // Normalized: identifier used as pageId/username
                    handle: identifier
                }
            };

            const response = await httpClient.post('/api/social/verify', payload);

            if (!response.ok) return false;
            const data = await response.json();
            return data.status === 'success';

        } catch (e) {
            console.error("Validation Error:", e);
            return false;
        }
    },

    fetchAccountProfile: async (platform: SocialPlatform, token: string, identifier?: string): Promise<{ accountName: string, profilePictureUrl: string } | null> => {
        try {
            const payload = {
                platform,
                credentials: {
                    accessToken: token,
                    pageId: identifier,
                    handle: identifier
                }
            };

            const response = await httpClient.post('/api/social/profile', payload);

            if (!response.ok) return null;
            const data = await response.json();
            return data.profile; // Expects { accountName, profilePictureUrl, ... }

        } catch (e) {
            console.error("Profile Fetch Error:", e);
            // Fallback for UI if offline/server error, but warn user
            if (identifier) {
                return {
                    accountName: `${platform} (${identifier})`,
                    profilePictureUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(identifier)}&background=random`
                };
            }
            return null;
        }
    }
};

