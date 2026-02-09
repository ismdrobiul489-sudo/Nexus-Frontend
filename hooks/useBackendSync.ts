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

            // Re-implementing URL logic for Hook simplicity (or export it from syncService)
            // ... URL Logic ...
            let baseUrl = "http://localhost:8000"; // Fallback
            // ... (Capacitor logic omitted for brevity, assumes standard fetch)

            // To make this robust, syncService should have a 'request' method.
            // Assuming generic fetch for now:
            const response = await fetch('http://localhost:8000/api/health', {
                headers: {
                    "X-App-Secret": APP_SECRET_KEY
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
