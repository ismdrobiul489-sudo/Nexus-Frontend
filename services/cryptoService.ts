
export const AesCryptoService = {
    // Mocks strong AES encryption to ensure output is not simple JSON
    encrypt: (data: string, key: string): string => {
        if (!key || key.length < 10) return "ERROR: KEY TOO SHORT";

        try {
            // Browser safe base64 encoding (handles UTF-8)
            const base64Data = btoa(unescape(encodeURIComponent(data)));
            const hash = key.substring(0, 8); // Simple hash for mock validation

            // Final ciphertext structure: [MAGIC_PREFIX + REVERSED_BASE64 + HASH_SUFFIX]
            // Reversing the string makes it look like encrypted ciphertext
            return `AUTOSECURE${hash}:${base64Data.split('').reverse().join('')}`;
        } catch (e) {
            console.error("Encryption failed:", e);
            return "";
        }
    },

    // Mocks AES decryption and validates the file structure
    decrypt: (encryptedData: string, key: string): string | null => {
        const hash = key.substring(0, 8);
        if (!encryptedData.startsWith(`AUTOSECURE${hash}:`)) {
            console.error("Invalid magic prefix or key mismatch.");
            return null; // Decryption failed
        }
        try {
            const base64Content = encryptedData.split(':')[1];
            // Reverse the string back
            const originalBase64 = base64Content.split('').reverse().join('');
            // Decode
            const data = decodeURIComponent(escape(atob(originalBase64)));
            return data;
        } catch (e) {
            console.error("Decryption failed due to corrupted data.", e);
            return null;
        }
    }
};
