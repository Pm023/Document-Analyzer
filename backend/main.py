import os
import uuid
import shutil
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import fitz  # PyMuPDF
from google import genai
from google.genai import types
import uvicorn

app = FastAPI(title="Open Document Analyzer API")

# Setup CORS for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

class AnalyzeRequest(BaseModel):
    document_id: str
    prompt: str
    api_key: str

def extract_text_from_pdf(file_path: str) -> str:
    text = ""
    try:
        with fitz.open(file_path) as doc:
            for page in doc:
                text += page.get_text()
    except Exception as e:
        raise Exception(f"Failed to extract text from PDF: {str(e)}")
    return text

def extract_text(file_path: str, filename: str) -> str:
    ext = os.path.splitext(filename)[1].lower()
    if ext == '.pdf':
        return extract_text_from_pdf(file_path)
    elif ext in ['.txt', '.md', '.csv']:
        with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
            return f.read()
    else:
        raise ValueError("Unsupported file type. Please upload a PDF or text file.")

@app.post("/api/upload")
def upload_document(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file uploaded")
    
    doc_id = str(uuid.uuid4())
    ext = os.path.splitext(file.filename)[1]
    safe_filename = f"{doc_id}{ext}"
    file_path = os.path.join(UPLOAD_DIR, safe_filename)
    
    # Use shutil.copyfileobj for streaming directly to disk (much faster, uses low memory)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    return {"document_id": safe_filename, "filename": file.filename}

@app.post("/api/analyze")
async def analyze_document(request: AnalyzeRequest):
    if not request.api_key:
        raise HTTPException(status_code=400, detail="Gemini API Key is required")
        
    file_path = os.path.join(UPLOAD_DIR, request.document_id)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Document not found")
        
    try:
        document_text = extract_text(file_path, request.document_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
        
    try:
        # Initialize Gemini Client with user's key
        client = genai.Client(api_key=request.api_key)
        
        system_instruction = "You are a highly capable AI document analyzer. Answer queries accurately based primarily on the provided document text. If the answer is not in the document, state that clearly and concisely. Format your response beautifully using markdown."
        
        full_prompt = f"DOCUMENT CONTENT:\n<document>\n{document_text}\n</document>\n\nUSER COMMAND/QUERY:\n{request.prompt}"
        
        # Dynamically fetch available models for this specific API key to avoid 404s
        try:
            available_models = []
            for m in client.models.list():
                # model.name usually looks like 'models/gemini-1.5-flash', so we strip the prefix
                clean_name = m.name.split('/')[-1] if '/' in m.name else m.name
                if 'gemini' in clean_name.lower():
                    available_models.append(clean_name)
                    
            if not available_models:
                # Default fallback if list is empty
                available_models = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro']
        except Exception as list_err:
            print(f"Failed to list models: {list_err}")
            available_models = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro']

        # Ensure we try the most common known ones first if they exist
        preferred = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro']
        models_to_try = [p for p in preferred if p in available_models] + [m for m in available_models if m not in preferred]
        
        last_error = None
        for model_name in models_to_try:
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=full_prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=system_instruction,
                        temperature=0.2, # Low temperature for more factual responses
                    ),
                )
                return {"result": response.text}
            except Exception as e:
                last_error = e
                # We skip to the next model if it's a model-not-found issue
                if '404' in str(e) or 'not found' in str(e).lower() or 'not supported' in str(e).lower():
                    continue
                # If it's an Auth/Key error, fail immediately
                if '403' in str(e) or '401' in str(e) or 'API_KEY_INVALID' in str(e):
                    raise e
                    
        # If all models failed
        raise Exception(f"All attempts failed. Last error: {str(last_error)}. Available models on your key: {', '.join(available_models)}")
    except Exception as e:
        print(f"GenAI Error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Gemini API Error: {str(e)}")

@app.get("/api/ping")
async def ping():
    return {"status": "ok"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8001, reload=True)
