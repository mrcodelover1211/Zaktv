# Meridian International

A 24/7 AI radio & TV network that runs entirely in the browser (GitHub Pages friendly).

**Channels**
- 📰 **News 24** with Amara Okafor: real world headlines (BBC, Al Jazeera, NPR) and live "correspondent" reports
- 🌍 **Weather World** with Leo Brandt: live weather from 40 cities around the globe
- 🎵 **Music FM** with DJ Kofi Mensah: original songs generated in your browser (afrobeats, amapiano, house, lo-fi, jazz, reggae, synthwave…)
- 🎬 **Cinema** with Elena Voss: original radio movies with different voices for every character, plus a film score
- 🎙️ **Talk Live** with Sam Rivera: hot topics and callers from around the world

The presenters believe they're live on a real international network. They pick their own next segment,
the audience in the chat comes from all over the world, and you can write in or press 📞 to call any show.

## Make the presenters smart
Tap ⚙️ and paste a key: a **free Groq key** (console.groq.com → API Keys, starts with `gsk_`) or an Anthropic key (`sk-ant-`).
It's saved only in your browser, never in this repo. Without a key everything still runs in simple mode.

## Run
Open the GitHub Pages link and tap **Tune in**. Anyone with the link can tune in, and each person gets the network running in their own browser.
Best in Chrome or Safari (voices + microphone). Locally: `python3 -m http.server`, then open http://localhost:8000.
