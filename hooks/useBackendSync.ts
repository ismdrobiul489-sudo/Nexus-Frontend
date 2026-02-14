import { useState, useEffect, useCallback } from 'react';
import { syncService } from '../services/syncService';
import { storageService } from '../services/storageService';

const APP_SECRET_KEY = "SECURE_AUTOMATION_APP_KEY_2025";

export const useBackendSync = () => {
    const [isSyncing, setIsSyncing] = useState(false);
    const [serverStatus, setServerStatus] = useState<any>(null);
    const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);

    // 1. Sync Configs to Backend
    const triggerSync = useCallback(async () => {
        setIsSyncing(true);
        try {
            const success = await syncService.syncAll();
            if (success) setLastSyncTime(new Date());
            return success;
        } finally {
            setIsSyncing(false);
        }
    }, []);

    // 2. Fetch Server Health/Status
    const fetchHealth = useCallback(async () => {
        try {
            // We need to access getBackendUrl from syncService or similar
            // Assuming syncService exposes it or we reconstruct it.
            // For now, simple fetch relative if web or hardcoded logic
            // (Ideally refactor getBackendUrl to be exported)

            // Re-implementing URL logic for Hook simplicity
            const settings = storageService.getSettings();
            const apiUrl = storageService._getApiUrl();

            const response = await fetch(`${apiUrl}/api/health`, {
                headers: {
                    "X-App-Secret": settings.appSecretKey || APP_SECRET_KEY
                }
            });
            const data = await response.json();
            setServerStatus(data);
        } catch (e) {
            console.error("Health Check Failed", e);
            setServerStatus(null);
        }
    }, []);

    // Auto-fetch status on mount
    useEffect(() => {
        fetchHealth();
        const interval = setInterval(fetchHealth, 30000); // Poll every 30s
        return () => clearInterval(interval);
    }, [fetchHealth]);

    return {
        isSyncing,
        serverStatus,
        lastSyncTime,
        triggerSync,
        refreshStatus: fetchHealth
    };
};
