import os
import requests
from dotenv import load_dotenv

load_dotenv()

bot_token = os.getenv('DISCORD_TOKEN') or os.getenv('DISCORD_BOT_TOKEN')
application_id = os.getenv('DISCORD_APPLICATION_ID')

url = f"https://discord.com/api/v10/applications/{application_id}/commands"

commands = [
    {
        "name": "start",
        "type": 1,
        "description": "Start transcription in the voice channel that you are connected to",
        "options": [
            {
                "name": "dm_link",
                "description": "Optional DM Whisper webhook link (https://dm-whisper.app/api/sessions/.../ingest?token=...)",
                "type": 3,
                "required": False,
            }
        ],
    },
    {
        "name": "stop",
        "type": 1,
        "description": "Stop transcription in the voice channel that you are connected to",
    },
    {
        "name": "link",
        "type": 1,
        "description": "Dynamically link the active voice transcription to a DM Screen room",
        "options": [
            {
                "name": "dm_link",
                "description": "DM Whisper webhook link (https://dm-whisper.app/api/sessions/.../ingest?token=...)",
                "type": 3,
                "required": True,
            }
        ],
    },
    {
        "name": "unlink",
        "type": 1,
        "description": "Disconnect DM Screen webhook forwarding for the active voice channel",
    },
]

headers = {
    "Authorization": f"Bot {bot_token}"
}

for cmd in commands:
    res = requests.post(url, headers=headers, json=cmd)
    print(cmd["name"], res.status_code, res.text[:200])
