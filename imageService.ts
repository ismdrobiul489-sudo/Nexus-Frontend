import { ImageGenConfig } from './types';

export const generateImage = async (
    config: ImageGenConfig,
    prompt: string,
    width: number = 1024,
    height: number = 1024
): Promise<string> => {
    // Use config or fallback to env vars (if config has empty fields, though usually config is complete)
    const API_URL = config.workerUrl || import.meta.env.VITE_IMAGE_WORKER_URL;
    const API_KEY = config.apiKey || import.meta.env.VITE_IMAGE_WORKER_KEY;

    if (!API_URL || !API_KEY) {
        throw new Error("Missing Image API Configuration (URL or Key).");
    }

    const body = {
        prompt,
        width,
        height,
        // Default settings
        model: "@cf/stabilityai/stable-diffusion-xl-base-1.0",
        format: "png",
        quality: 90,
        download: false,
    };

    try {
        const res = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${API_KEY}`,
            },
            body: JSON.stringify(body),
        });

        if (!res.ok) {
            let errorMsg = "Failed to generate image";
            try {
                const e = await res.json();
                errorMsg = e.error || errorMsg;
            } catch { }
            throw new Error(`Image API Error: ${errorMsg}`);
        }

        const blob = await res.blob();
        return URL.createObjectURL(blob);
    } catch (error: any) {
        console.error("Image Generation Error:", error);
        throw new Error(`Image Generation Failed: ${error.message}`);
    }
};
