# 📄 DocAnalyzer AI: Open Document Analyzer

DocAnalyzer AI is a premium, lightweight, and modern document analysis application powered by Google Gemini AI. It allows users to upload documents (PDF, TXT, MD, CSV) and interactively chat, summarize, extract entities, and identify risks with a beautifully responsive, glassmorphic UI.

---

## ✨ Features

- **Multi-Format Support**: Easily analyze PDFs, CSVs, plain text, and Markdown files.
- **Robust PDF Parsing**: Powered by `PyMuPDF` (`fitz`) for fast and precise text extraction.
- **Smart Model Fallbacks**: Automatically fetches and utilizes the most suitable Gemini model (e.g., `gemini-2.5-flash`, `gemini-2.0-flash`, `gemini-1.5-flash`, `gemini-1.5-pro`) depending on availability.
- **Premium Glassmorphism UI**: A gorgeous, modern user interface built using pure CSS/HTML/JS, featuring rich dark-mode aesthetics, dynamic animations, and fully responsive layouts.
- **Secure Key Storage**: Your Gemini API key is stored locally in your browser's `localStorage` and is only sent to your locally hosted backend server.
- **Quick Action Presets**:
  - 📝 **Summarize**: Get a 3-paragraph summary outlining key points and action items.
  - 🔍 **Extract Entities**: Extract major concepts, terms, and names from the text.
  - ⚠️ **Identify Risks**: Detect critical warnings, concerns, and potential issues.

---

## 🏗️ Project Structure

```text
Doc Analysis/
├── backend/
│   ├── main.py          # FastAPI application & Gemini integration
│   └── uploads/         # Local directory for temporary file storage
├── frontend/
│   ├── index.html       # Web app layout & Google Fonts integration
│   ├── app.js           # UI logic, AJAX calls, drag-and-drop
│   └── style.css        # Premium dark glassmorphism styling
├── .gitignore           # Excludes virtual environments and local uploads
└── README.md            # You are here!
```

---

## ⚡ Getting Started

### 1. Prerequisites
- Python 3.9+
- A Gemini API Key (Get one from [Google AI Studio](https://aistudio.google.com/))

### 2. Setup Virtual Environment & Install Dependencies
From the project root directory, activate your virtual environment and verify packages:

```bash
# Create venv if not already created
python -m venv .venv

# Activate venv (Windows)
.venv\Scripts\activate

# Install required packages
pip install fastapi uvicorn pymupdf google-genai pydantic
```

### 3. Run the Servers

#### Start the FastAPI Backend (Port 8001)
```bash
cd backend
python main.py
```
The API documentation will be available at `http://localhost:8001/docs`.

#### Start the Static Frontend (Port 8000)
In a new terminal window:
```bash
cd frontend
python -m http.server 8000
```

### 4. Open the Web Application
Navigate to [http://localhost:8000](http://localhost:8000) in your web browser. Click the **Gear** icon in the top right, enter your **Gemini API Key**, save, and upload a document to begin!

---

## 🛠️ Tech Stack

- **Frontend**: Vanilla HTML5, CSS3 (Modern custom design system, Outfit & Inter typography, FontAwesome), JavaScript (ES6+ fetch, marked.js for Markdown rendering).
- **Backend**: FastAPI (Python), Uvicorn (ASGI server), PyMuPDF (PDF processing), Google GenAI SDK (Gemini Integration).

---

## 🛡️ License

This project is open-source and free to use.
