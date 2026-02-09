
<div align="center">
<img width="1200" height="475" alt="AutoPoster AI Banner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Nexus ASM - Ultimate Social Media Automation Assistant

**Nexus ASM** is a powerful, local-first automation tool designed to streamline your social media management. It empowers creators to build complex automation flows, generate AI-powered content (Text, Image, Video), and schedule posts across multiple platforms—all from a single dashboard.

---

## 🚀 Key Features

### 🤖 Visual Flow Builder
Create sophisticated automation workflows with a drag-and-drop interface:
*   **RSS to Post:** Automatically fetch news/blogs -> Summarize with AI -> Post to Socials.
*   **Weather Automation:** Generate daily weather reports (Text/Image/Video) for your Time Zone.
*   **Topic-Based Posting:** Define a niche (e.g., "Space Facts") and let AI generate unique content daily.
*   **Story Reels:** Create viral "Person A vs Person B" text story videos automatically.
*   **Quiz & Facts:** Generate engaging Trivia and Fact videos with voiceovers and dynamic backgrounds.

### 🌐 Multi-Platform Support
Manage all your accounts in one place:
*   **Facebook:** Pages & Groups (Text, Image, Video, Reels).
*   **YouTube:** Automated Channel Uploads (Shorts & Long-form).
*   **X (Twitter):** Auto-post Tweets and Media.
*   **Dailymotion:** Video upload automation.

### 🧠 Advanced AI Integration
Bring your content to life with top-tier AI models:
*   **Providers:** Google Gemini, Groq (Llama/Mixtral), OpenRouter, Claude.
*   **Configuration:** Custom System Prompts, Personality Settings, and Writing Styles (Professional, Viral, Casual, etc.).
*   **Image Generation:** Create unique visuals for every post.

### 🎥 Video Automation Powerhouse
Built-in **NCA Kit** for professional video creation:
*   **Text-to-Video:** Turn scripts into polished videos with subtitles and music.
*   **Auto-Voiceover:** Integration with robust TTS engines.
*   **Smart Backgrounds:** AI-driven search for relevant stock footage and images.

### ⚙️ Robust Tools
*   **Deep Backup & Restore:** Securely export your entire configuration (API keys, Accounts, Flows) to an encrypted file.
*   **Time Zone Awareness:** precision scheduling that respects your local time.
*   **Analytics Dashboard:** Track your queue, success rates, and trending topics.
*   **File Manager:** Manage your generated assets locally.

---

## 🛠️ Setup & Installation

**Prerequisites:** Node.js installed on your machine.

1.  **Clone the Repository:**
    ```bash
    git clone https://github.com/yourusername/antigravity.git
    cd antigravity
    ```

2.  **Install Dependencies:**
    ```bash
    npm install
    ```

3.  **Run Locally:**
    ```bash
    npm run dev
    ```
    The app will launch in your browser (typically `http://localhost:5173`).

---

## 🔑 Configuration Guide

### 1. API Keys
Go to **Settings > AI Configuration** and enter your keys:
*   **Gemini API Key:** (Required for base intelligence)
*   **NCA Kit API:** (Required for heavy video rendering)
*   **HuggingFace Token:** (Optional, for advanced storage)

### 2. Social Media Accounts
Go to **Settings > Social Accounts**:
*   **Facebook:** Connect via Graph API Token (Page ID required).
*   **YouTube:** Sign in via Google OAuth (Browser-based).
    *   **Mobile Redirect URI:** `nexusasm://oauth/callback` (Required for Android App in Google Cloud Console).
*   **X (Twitter):** Enter API Key and Secret.
*   **Dailymotion:** Enter Client ID/Secret (Password Grant).

### 3. Time Zone
Go to **Settings > Time Zone** and click **"Local"** to sync with your system time for accurate scheduling.

---

## 🛡️ Privacy & Security
*   **Local Storage:** All your data (keys, accounts, history) is stored locally in your browser/device. We do not have a central server.
*   **Encryption:** Backups are AES-256 encrypted for safety.

---

## 🤝 Contributing
Contributions are welcome! Please open an issue or submit a pull request.

---
*Built with React, TypeScript, Tailwind CSS, and 💖.*
