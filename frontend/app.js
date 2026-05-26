const API_BASE_URL = 'http://localhost:8001/api';

// DOM Elements
const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settingsModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const apiKeyInput = document.getElementById('apiKeyInput');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');
const toast = document.getElementById('toast');

const uploadZone = document.getElementById('uploadZone');
const fileInput = document.getElementById('fileInput');
const fileInfo = document.getElementById('fileInfo');
const fileName = document.getElementById('fileName');
const uploadStatus = document.getElementById('uploadStatus');
const uploadProgress = document.getElementById('uploadProgress');
const removeFileBtn = document.getElementById('removeFileBtn');
const quickActions = document.getElementById('quickActions');

const chatHistory = document.getElementById('chatHistory');
const promptInput = document.getElementById('promptInput');
const sendBtn = document.getElementById('sendBtn');

// State
let currentDocumentId = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    const savedKey = localStorage.getItem('gemini_api_key');
    if (savedKey) {
        apiKeyInput.value = savedKey;
    } else {
        // Prompt for key on first load
        setTimeout(() => settingsModal.classList.add('active'), 1000);
    }
    
    // Auto-resize textarea
    promptInput.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight) + 'px';
        sendBtn.disabled = this.value.trim() === '' || !currentDocumentId;
    });
});

// Toast Notification
function showToast(message, type = 'info') {
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    setTimeout(() => {
        toast.className = 'toast';
    }, 3000);
}

// Settings Modal
settingsBtn.addEventListener('click', () => settingsModal.classList.add('active'));
closeModalBtn.addEventListener('click', () => settingsModal.classList.remove('active'));
settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) settingsModal.classList.remove('active');
});

saveSettingsBtn.addEventListener('click', () => {
    const key = apiKeyInput.value.trim();
    if (key) {
        localStorage.setItem('gemini_api_key', key);
        showToast('Settings saved successfully', 'success');
        settingsModal.classList.remove('active');
    } else {
        showToast('Please enter a valid API key', 'error');
    }
});

// File Upload Logic
uploadZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadZone.classList.add('dragover');
});

uploadZone.addEventListener('dragleave', () => {
    uploadZone.classList.remove('dragover');
});

uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadZone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
        handleFile(e.dataTransfer.files[0]);
    }
});

fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        handleFile(e.target.files[0]);
    }
});

removeFileBtn.addEventListener('click', () => {
    currentDocumentId = null;
    fileInput.value = '';
    uploadZone.classList.remove('hidden');
    fileInfo.classList.add('hidden');
    quickActions.classList.add('hidden');
    promptInput.disabled = true;
    sendBtn.disabled = true;
    addSystemMessage("Document removed. Upload a new one to continue.");
});

async function handleFile(file) {
    const validTypes = ['.pdf', '.txt', '.md', '.csv'];
    const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    
    if (!validTypes.includes(fileExtension)) {
        showToast('Unsupported file type', 'error');
        return;
    }

    // UI Updates
    fileName.textContent = file.name;
    uploadZone.classList.add('hidden');
    fileInfo.classList.remove('hidden');
    uploadStatus.textContent = 'Uploading...';
    uploadProgress.style.width = '30%';

    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await fetch(`${API_BASE_URL}/upload`, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) throw new Error('Upload failed');
        
        uploadProgress.style.width = '100%';
        const data = await response.json();
        currentDocumentId = data.document_id;
        
        uploadStatus.textContent = 'Ready for analysis';
        uploadStatus.style.color = 'var(--success)';
        quickActions.classList.remove('hidden');
        
        promptInput.disabled = false;
        addSystemMessage(`Successfully uploaded **${file.name}**. What would you like to know about it?`);
    } catch (error) {
        uploadStatus.textContent = 'Upload failed';
        uploadStatus.style.color = 'var(--danger)';
        showToast(error.message, 'error');
        setTimeout(() => removeFileBtn.click(), 2000);
    }
}

// Chat Logic
function addMessage(content, isUser = false) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${isUser ? 'user-message' : 'system-message'}`;
    
    const icon = isUser ? '<i class="fa-solid fa-user"></i>' : '<i class="fa-solid fa-robot"></i>';
    
    // Parse markdown if it's from the system
    const safeContent = isUser ? content.replace(/</g, "&lt;").replace(/>/g, "&gt;") : marked.parse(content);
    
    msgDiv.innerHTML = `
        <div class="message-avatar">${icon}</div>
        <div class="message-content">${safeContent}</div>
    `;
    
    chatHistory.appendChild(msgDiv);
    chatHistory.scrollTop = chatHistory.scrollHeight;
}

function addSystemMessage(text) {
    addMessage(text, false);
}

function showTypingIndicator() {
    const msgDiv = document.createElement('div');
    msgDiv.className = 'message system-message typing-msg';
    msgDiv.id = 'typingIndicator';
    msgDiv.innerHTML = `
        <div class="message-avatar"><i class="fa-solid fa-robot"></i></div>
        <div class="message-content">
            <div class="typing-indicator">
                <span></span><span></span><span></span>
            </div>
        </div>
    `;
    chatHistory.appendChild(msgDiv);
    chatHistory.scrollTop = chatHistory.scrollHeight;
}

function removeTypingIndicator() {
    const el = document.getElementById('typingIndicator');
    if (el) el.remove();
}

async function sendPrompt(promptText) {
    const apiKey = localStorage.getItem('gemini_api_key');
    if (!apiKey) {
        showToast('Please set your Gemini API Key in settings', 'error');
        settingsModal.classList.add('active');
        return;
    }

    if (!currentDocumentId) {
        showToast('Please upload a document first', 'error');
        return;
    }

    // Add user message
    addMessage(promptText, true);
    
    // Reset input
    promptInput.value = '';
    promptInput.style.height = 'auto';
    sendBtn.disabled = true;

    showTypingIndicator();

    try {
        const response = await fetch(`${API_BASE_URL}/analyze`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                document_id: currentDocumentId,
                prompt: promptText,
                api_key: apiKey
            })
        });

        const data = await response.json();
        removeTypingIndicator();

        if (!response.ok) {
            throw new Error(data.detail || 'Analysis failed');
        }

        addSystemMessage(data.result);
    } catch (error) {
        removeTypingIndicator();
        showToast(error.message, 'error');
        addSystemMessage(`❌ **Error:** ${error.message}`);
    }
}

// Event Listeners for Chat
sendBtn.addEventListener('click', () => {
    const text = promptInput.value.trim();
    if (text) sendPrompt(text);
});

promptInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        const text = promptInput.value.trim();
        if (text && !sendBtn.disabled) sendPrompt(text);
    }
});

// Quick Actions
document.querySelectorAll('.action-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        const action = this.getAttribute('data-action');
        if (action) sendPrompt(action);
    });
});
