# ZAK TV

A non-stop AI weather & news show that runs entirely in your browser — perfect for GitHub Pages.

- **Nova**, an animated host (blinks, looks around, talks with a moving mouth) reads live weather and world headlines out loud, forever.
- ~30 **bot viewers** chat, come and go, and tip coins. The host spends coins on studio upgrades (new themes).
- **You** write in the chat (👑) or press 📞 to talk to the host by voice.

## Make the host smart
Tap ⚙️ and paste a key: a **free Groq key** (console.groq.com → API Keys, starts with `gsk_`) or an Anthropic key (`sk-ant-`). It's saved only in your browser (localStorage), never in this repo.
Without a key the show runs in simple template mode.

## Run
Open the GitHub Pages URL, tap **Enter the studio**. Best in Chrome or Safari (voice + mic).
Locally: `python3 -m http.server` in this folder, then open http://localhost:8000.
