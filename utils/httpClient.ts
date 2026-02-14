
import { storageService } from '../services/storageService';

/**
 * Universal HTTP Client for the Nexus ASM Frontend.
 * Automatically handles:
 * 1. Backend URL resolution
 * 2. X-App-Secret authentication header
 * 3. Default Content-Type (JSON)
 * 4. Common Error handling
 */

export const DEFAULT_SECRET_KEY = "SECURE_AUTOMATION_APP_KEY_2025";

export interface RequestOptions extends RequestInit {
    params?: Record<string, string>;
    useBaseUrl?: boolean; // Default true: prepends backend URL
}

export const httpClient = {
    /**
     * Core Fetch Wrapper
     */
    request: async (path: string, options: RequestOptions = {}) => {
        const { useBaseUrl = true, params, headers, ...rest } = options;

        // 1. Resolve URL
        let url = path;
        if (useBaseUrl) {
            const baseUrl = storageService._getApiUrl();
            url = `${baseUrl}${path.startsWith('/') ? '' : '/'}${path}`;
        }

        // 2. Add Query Params if provided
        if (params) {
            const searchParams = new URLSearchParams(params);
            url += `?${searchParams.toString()}`;
        }

        // 3. Prepare Headers
        const settings = storageService.getSettings();
        const authHeader = settings.appSecretKey || DEFAULT_SECRET_KEY;

        const mergedHeaders: Record<string, string> = {
            'X-App-Secret': authHeader,
            ...((headers as Record<string, string>) || {})
        };

        // Auto-set Content-Type if body is not FormData
        if (!(rest.body instanceof FormData) && !mergedHeaders['Content-Type']) {
            mergedHeaders['Content-Type'] = 'application/json';
        }

        // 4. Execute Fetch
        try {
            const response = await fetch(url, {
                ...rest,
                headers: mergedHeaders
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ detail: response.statusText }));
                throw new Error(errorData.detail || `HTTP Error ${response.status}`);
            }

            return response;
        } catch (error: any) {
            console.error(`[HttpClient Error] ${url}:`, error.message);
            throw error;
        }
    },

    /**
     * GET Convenience Method
     */
    get: async (path: string, options: RequestOptions = {}) => {
        return httpClient.request(path, { ...options, method: 'GET' });
    },

    /**
     * POST Convenience Method
     */
    post: async (path: string, body?: any, options: RequestOptions = {}) => {
        return httpClient.request(path, {
            ...options,
            method: 'POST',
            body: body instanceof FormData ? body : JSON.stringify(body)
        });
    },

    /**
     * PUT Convenience Method
     */
    put: async (path: string, body?: any, options: RequestOptions = {}) => {
        return httpClient.request(path, {
            ...options,
            method: 'PUT',
            body: body instanceof FormData ? body : JSON.stringify(body)
        });
    },

    /**
     * DELETE Convenience Method
     */
    delete: async (path: string, options: RequestOptions = {}) => {
        return httpClient.request(path, { ...options, method: 'DELETE' });
    }
};
