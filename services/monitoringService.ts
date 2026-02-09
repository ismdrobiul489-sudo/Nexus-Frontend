import { storageService } from './storageService';

// Backend URL (FastAPI) - reads from settings.backendUrl with auto-detect fallback
const getBackendUrl = () => {
    return storageService._getApiUrl();
};

export interface SystemStats {
    status: string;
    jobs: {
        total_success: number;
        total_failed: number;
        currently_processing: number;
        pending: number;
        delayed: number;
    };
    next_scheduled_job?: string | null;
}

export const monitoringService = {
    getSystemStats: async (): Promise<SystemStats | null> => {
        try {
            const backendUrl = getBackendUrl();
            const response = await fetch(`${backendUrl}/api/system/stats`);

            if (!response.ok) {
                console.warn(`Stats Fetch Failed: ${response.status}`);
                return null;
            }

            const data = await response.json();
            return data;
        } catch (e) {
            console.error("Failed to fetch system stats", e);
            return null;
        }
    }
};
