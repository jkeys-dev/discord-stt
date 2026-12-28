# discord-stt

A Discord server that enables real-time transcription on a voice channel via a bot listening and sending messages.

![Discord Speech-to-Text](https://github.com/jkeys-dev/discord-stt/blob/main/static/discord-stt.gif?raw=true)

## Setup

```
# install Python STT engines (Whisper and/or nano-parakeet)
pip install -U openai-whisper nano-parakeet torch

cp .env.local .env

# insert values for your bot, STT_ENGINE (whisper or nano-parakeet), and PostgreSQL connection (DATABASE_URL) into .env

# setup slash commands
pip install python-dotenv requests
python src/create_slash_commands.py # or, `python3 src/create_slash_commands.py`
```

Paste your Discord bot token, application ID, `STT_ENGINE` (`whisper` or `nano-parakeet`), and PostgreSQL `DATABASE_URL` into your `.env` file. The `transcriptions` table and indexes are automatically created on startup.

## Usage

Invite your bot to your discord server with the environment variables configured correctly, then run the program.

URL to invite the bot: `https://discord.com/api/oauth2/authorize?client_id=<client_id>&permissions=<permission_integer>&scope=bot%20applications.commands`

```
# bare metal
yarn build
node build/app.mjs

# docker
docker build -t discord-stt -f ./Dockerfile .
docker run -it --rm --gpus all discord-stt

```

## Dynamic DM Whisper Forwarding (`dm-whisper.app`)

You can stream live speaker-attributed transcripts straight to a DM Screen room **without editing `.env` on the server**:

1. Re-register slash commands once: `python src/create_slash_commands.py`
2. Open a session on `dm-whisper.app`, click **Discord**, and copy the room's connect link.
3. In Discord (while connected to a voice channel):
   - Start and link immediately: `/start dm_link:<paste-url>`
   - Or attach/switch rooms mid-session: `/link dm_link:<paste-url>`
   - Disconnect webhook forwarding without stopping transcription: `/unlink`

Any `?token=...` parameter on `dm_link` is automatically stripped from the URL and sent via `Authorization: Bearer <token>`. You can also set optional `DM_WEBHOOK_URL` and `DM_WEBHOOK_TOKEN` in `.env` as a default fallback.

## Limitations and Known Problems

This repository is mostly a proof of concept that shows that it is possible to transcribe audio buffers from Discord and post the transcriptions to a text channel, in near-time that is close enough to real-time to be useful. However, it is not a complete solution, and known problems are listed below.

- fast machine required
- lack of cleanup -- The bot will not presently attempt to clean up after itself by deleting old discord messages.
- approximate outputs -- transcriptions might be posted out of order
