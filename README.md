# Back To Basics

AI-powered exam preparation website focused on last-minute revision.

## Features

- Upload a syllabus and generate bilingual notes in English and Hinglish
- Upload previous year questions and get bilingual worked solutions
- Upload screenshots/images of syllabus or PYQ pages
- Store generated content locally inside the app
- Reopen saved study packs anytime
- Export saved content as PDF
- Login and signup with email/password
- Separate admin page for the configured admin account

## Local Setup

1. Install frontend dependencies:

```bash
npm install
```

2. Create `.env` from `.env.example`.

3. Add your OpenAI key to `.env`:

```env
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4.1-mini
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

If `OPENAI_API_KEY` is empty, the app still runs in local demo mode so upload,
save, viewer, and PDF flows can be tested. Add a real key and restart the dev
server to enable full AI generation.

4. Start the app:

```bash
npm run dev
```

5. Open `http://localhost:3000`

## Supported Uploads

- `.txt`
- `.md`
- `.pdf`
- `.docx`
- `.png`
- `.jpg`
- `.jpeg`
- `.webp`

## Storage

Generated content is stored locally in the `data` folder.
