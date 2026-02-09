import { storageService } from './storageService';
import { Capacitor } from '@capacitor/core';

// Backend URL (FastAPI) - reads from settings.backendUrl with auto-detect fallback
const getBackendUrl = () => {
  return storageService._getApiUrl();
};

const callBackendAI = async (endpoint: string, payload: any) => {
  try {
    const response = await fetch(`${getBackendUrl()}/api${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.detail || "AI Generation Failed");
    }

    const data = await response.json();
    return data.content || data;
  } catch (e: any) {
    console.error("OpenRouter Service Error:", e);
    throw new Error(e.message || "OpenRouter Backend Call Failed");
  }
}

export const validateAndFetchModels = async (apiKey: string): Promise<{ isValid: boolean, models: string[], error?: string }> => {
  try {
    const response = await fetch(`${getBackendUrl()}/api/ai/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: "OpenRouter", apiKey })
    });

    if (!response.ok) {
      throw new Error(`Server Verification Failed: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error: any) {
    console.error("OpenRouter Validation Error:", error);
    return { isValid: false, models: [], error: error.message };
  }
};

// --- Generic OpenRouter Generation (For Video Service) ---
export const generateContentWithOpenRouter = async (apiKey: string, prompt: string, model: string = 'openrouter/auto'): Promise<string> => {
  return callBackendAI('/generate-text', {
    provider: 'OpenRouter',
    apiKey,
    prompt,
    model
  });
};


