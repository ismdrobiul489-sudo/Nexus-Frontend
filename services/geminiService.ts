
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
    console.error("AI Service Error:", e);
    return `Error: ${e.message}`;
  }
}

export const generatePostFromTopic = async (apiKey: string, prompt: string, model: string = 'gemini-2.5-flash'): Promise<string> => {
  // Use generic generation endpoint
  return callBackendAI('/generate-text', {
    provider: 'Gemini',
    apiKey,
    prompt: `Generate a Facebook post about: ${prompt}`,
    model
  });
};

// --- Backend API Validation ---
export const validateAndFetchModels = async (apiKey: string): Promise<{ isValid: boolean, models: string[], error?: string }> => {
  try {
    const response = await fetch(`${getBackendUrl()}/api/ai/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: "Gemini", apiKey })
    });

    if (!response.ok) {
      throw new Error(`Server Verification Failed: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error: any) {
    console.error("Gemini Validation Error:", error);
    return { isValid: false, models: [], error: error.message };
  }
};

// --- Generic Gemini Generation (Added for Video Service Reuse) ---
export const generateContentWithGemini = async (apiKey: string, prompt: string, model?: string): Promise<string> => {
  return callBackendAI('/generate-text', {
    provider: 'Gemini',
    apiKey,
    prompt,
    model: model || 'gemini-1.5-flash' // Fallback if still missing
  });
};

export const generatePostWithGemini = generateContentWithGemini;