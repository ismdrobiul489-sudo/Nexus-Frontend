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
    console.error("Groq Service Error:", e);
    throw new Error(e.message || "Groq Backend Call Failed");
  }
}

export const validateAndFetchModels = async (apiKey: string): Promise<{ isValid: boolean, models: string[], error?: string }> => {
  try {
    const response = await fetch(`${getBackendUrl()}/api/ai/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: "Groq", apiKey })
    });

    if (!response.ok) {
      throw new Error(`Server Verification Failed: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error: any) {
    console.error("Groq Validation Error:", error);
    return { isValid: false, models: [], error: error.message };
  }
};

// --- Groq post generation (Backend Wrapper) ---
export const generatePostWithGroq = async (apiKey: string, prompt: string, model?: string): Promise<string> => {
  return callBackendAI('/generate-text', {
    provider: 'Groq',
    apiKey,
    prompt: `Generate a Facebook post about: ${prompt}`,
    model: model || 'llama-3.3-70b-versatile'
  });
};

export const generatePostFromTopic = async (apiKey: string, prompt: string, model: string = 'llama-3.3-70b-versatile'): Promise<string> => {
  return callBackendAI('/generate-text', {
    provider: 'Groq',
    apiKey,
    prompt,
    model
  });
};

// --- Generic Groq Generation (For Video Service) ---
export const generateContentWithGroq = async (apiKey: string, prompt: string, model?: string): Promise<string> => {
  return callBackendAI('/generate-text', {
    provider: 'Groq',
    apiKey,
    prompt,
    model: model || 'llama-3.3-70b-versatile'
  });
};


