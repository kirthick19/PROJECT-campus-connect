# Campus Connect — University Portal & Community Platform

Campus Connect is a secure, full-stack, professional university intranet portal and student collaboration platform. It serves as a centralized feed, notes hub, and events scheduler for students, faculty, and administrative staff.

---

## 🌟 Core Features

### 1. Unified Student Forums & Feed
*   **LinkedIn/Reddit-Style Feeds**: Supports **Recent**, **Top (Upvotes/Downvotes)**, and **Hot (Custom Gravity time-decay algorithm)** sorting filters.
*   **Interactive Comments**: Students can engage in collaborative discussions, ask questions, and leave threaded feedback on peer posts.
*   **Security & AI Safety Guards**: Integrates server-side **Gemini AI Safety Scans** to automatically flags policy violations (e.g., cheating services, profanity, or harassment).

### 2. Multi-Role Simulated Accounts & Role Switcher
*   **Diverse Role Ecosystem**: Native database check constraints for **Students**, **Faculty**, **Club Leads**, and **Administrators** to view distinct system permissions.
*   **Instant Persona Switcher**: Seamlessly switch between pre-seeded college profiles (Sarah Jenkins, Prof. Harrison, Alex Chen) in the header to view specific capabilities (such as admin moderation panels).

### 3. Comprehensive Google SSO Support
*   **Google Auth Support**: Sign up or log in via a realistic **Google SSO Accounts Chooser Popup**.
*   **Real Email Support**: Input custom university Google accounts (e.g., `kirthickkanna19@gmail.com`) to register and save custom user data directly in SQLite!

### 4. Events RSVP Scheduler
*   **University RSVP Portal**: Allows students, club leaders, and departments to publish events, track capacities, and RSVP (Attending, Maybe, Cancel) with live attendee tallies.

### 5. Hubs & Clubs
*   **Campus Sub-Communities**: Group-joining boards with customizable branding banners and icons. Easily join or leave student organizations.

### 6. Interactive Polls & Live Analytics
*   **Live Voting Distributions**: View voting statistics in real-time, complete with responsive progress bars, expiration limits, and category tags.

### 7. Academic Hub & Gemini AI summaries
*   **Resource Sharing**: Upload subject resources (e.g., study guides, lecture summaries).
*   **AI Study Guide Generator**: Uses server-side **Gemini 3.5 Flash** to automatically summarize notes, producing dynamic, highly polished Markdown study outlines for students!

### 8. Campus Branding & Dynamic Themes
*   **Dynamic Theme Swapper**: Toggle between 6 bespoke, gorgeous campus themes (**Cosmic Slate**, **Emerald Forest**, **Royal Crimson**, **Ocean Breeze**, **Amber Harvest**, and **Classic Swiss**) instantly via the header color tray!
*   **Perfect UI Real Estate**: Reorganized into a two-row header with separate, cleanly spaced navigation links to eliminate any overlapping or cramped alignment.

---

## 🛠️ Tech Stack & Architecture

*   **Frontend**: React (v19), Vite, Tailwind CSS, Lucide Icons, and Motion transitions.
*   **Backend**: Node.js, Express, tsx (TypeScript execute), and esbuild.
*   **Database**: SQLite (Relational, local persistent schema file storage).
*   **AI Services**: Server-side `@google/genai` (using `gemini-3.5-flash`).

---

## 🚀 Local Installation & Setup

1.  **Clone or Open the Repository** in your workspace.
2.  **Install Dependencies**:
    ```bash
    npm install
    ```
3.  **Configure Environment Variables**:
    Create a `.env` file from the `.env.example` template:
    ```env
    GEMINI_API_KEY="YOUR_GOOGLE_GEMINI_API_KEY"
    ```
4.  **Launch Dev Server**:
    ```bash
    npm run dev
    ```
    The application boots on port `3000`. Open `http://localhost:3000` in your browser.
