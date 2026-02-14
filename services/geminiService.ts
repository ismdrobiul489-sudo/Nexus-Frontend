
import { storageService } from './storageService';
import { Capacitor } from '@capacitor/core';
import { httpClient } from '../utils/httpClient';

const callBackendAI = async (endpoint: string, payload: any) => {
  try {
    const res = await httpClient.post(`/api${endpoint}`, payload);
    const data = await res.json();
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
    const res = await httpClient.post('/api/ai/verify', { provider: "Gemini", apiKey });
    return await res.json();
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