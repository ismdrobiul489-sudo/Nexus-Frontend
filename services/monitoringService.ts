
import { httpClient } from '../utils/httpClient';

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
            const response = await httpClient.get('/api/system/stats');
            return response.json();
        } catch (e) {
            console.error("Failed to fetch system stats", e);
            return null;
        }
    }
};
