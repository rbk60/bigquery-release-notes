# BigQuery Release Notes Explorer & Tweet Dashboard

A premium, interactive web application built with **Python Flask** and **Vanilla HTML/CSS/JS** that fetches Google Cloud BigQuery release notes from the official XML feed and parses them into a sleek dashboard. Users can browse, search, and filter updates, select individual items, and instantly prepare optimized, character-limited tweets to share on X (Twitter).

---

## 🛠️ Technology Stack

- **Backend**: Python Flask, `BeautifulSoup4` (for HTML parsing/splitting), `urllib` (for XML fetching)
- **Frontend**: Plain HTML5, Vanilla CSS3 (custom HSL variables, glassmorphism, keyframe animations), Vanilla JavaScript (ES6+)
- **APIs & Integrations**: GCP BigQuery RSS Feed, Twitter/X Web Intent API

---

## 📂 Project Directory Structure

```text
bigquery_release_notes/
├── app.py                     # Flask backend server, parser, and caching logic
├── README.md                  # Project documentation (this file)
├── templates/
│   └── index.html             # Main dashboard UI structure
├── static/
│   ├── css/
│   │   └── style.css          # Theme design styles (cyber-tech dark mode)
│   └── js/
│       └── app.js             # Client controller (AJAX, filter/search, composer, truncation)
└── venv/                      # Local Python Virtual Environment
```

---

## 🚀 Key Features

### 1. Smart Feed Decomposition
The official GCP XML feed aggregates release notes by date (meaning multiple features or issues can be bundled inside a single day's element). The backend parser uses `BeautifulSoup` to scan individual `<h3>` headers (e.g., *Feature*, *Announcement*, *Issue*, *Deprecated*, *Changed*) and separate them into distinct, visually sorted cards.

### 2. Modern Cyber-Tech UI
- Tailored HSL colors, neon borders, and dynamic gradients.
- Custom HSL-coded type badges indicating the severity/type of the update.
- Scrollable release feed layout paired with a sticky sidebar composer.
- Circular SVG progress meter visually representing the Twitter 280-character limit boundary.
- Dynamic toast notifications confirming copy-to-clipboard updates.

### 3. Filters, Sorting & Full-Text Search
- **Categories**: Filter notes instantly by clicking specific category tags.
- **Search**: Live-text search scanning dates, types, summaries, and HTML content.
- **Sort**: Toggle between *Newest First* (default) and *Oldest First*.

### 4. Advanced Tweet Composer
- Click any card in the feed to populate the composer draft instantly.
- Select from 4 templates:
  - 🚀 **Feature** (Product update vibe)
  - 📣 **Casual** (Informative community update)
  - 🔥 **Hype** (Exciting announcement style)
  - ⚡ **Minimal** (Simple type-first style)
- Toggle hashtags (`#BigQuery`, `#GoogleCloud`, `#GCP`, etc.) with real-time draft updates.
- **Smart Truncation**: Automatically calculates fixed layout sizes (hashtags, links, templates) and truncates only the core update text using an ellipsis (`...`) so the final draft **never exceeds the 280-character limit**.

---

## ⚙️ Setup and Installation

Follow these steps to run the application on your local machine:

### 1. Prerequisites
Ensure you have Python 3.8+ installed on your system.

### 2. Navigate to Project Directory
Open your terminal (PowerShell, Git Bash, or Cmd) and enter:
```bash
cd C:\Users\ranim\agy-cli-projects\bigquery_release_notes
```

### 3. Activate the Virtual Environment
- **On Windows (PowerShell)**:
  ```powershell
  .\venv\Scripts\Activate.ps1
  ```
- **On Windows (Command Prompt)**:
  ```cmd
  .\venv\Scripts\activate.bat
  ```
- **On macOS/Linux**:
  ```bash
  source venv/bin/activate
  ```

### 4. Install Dependencies
*(Note: If dependencies are already installed, you can skip this step)*
```bash
pip install flask requests beautifulsoup4
```

### 5. Start the Server
```bash
python app.py
```
The server will boot in debug mode and listen on:
👉 **[http://127.0.0.1:5000](http://127.0.0.1:5000)**

---

## 📝 Usage Guide

1. **Explore Feed**: The feed loads automatically on start using cached data.
2. **Refresh Feed**: Click the **Refresh Feed** button at the top right to bypass the server-side cache and fetch the XML data live from Google.
3. **Draft a Tweet**: 
   - Click a release note card.
   - Choose a tone/style template (e.g. *Hype*, *Casual*).
   - Check or uncheck hashtags in the composer section.
   - Modify the draft manually inside the textarea.
   - Watch the SVG circular indicator change from Cyan to Yellow, and then Red if you exceed the limit.
4. **Publish/Share**:
   - Click **Copy Content** to copy the text draft.
   - Click **Post to X** to open a new tab containing X/Twitter with the text prepopulated.
