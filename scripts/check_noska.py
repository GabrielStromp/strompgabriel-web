import hashlib
import json
import os
import re
from datetime import datetime
from pathlib import Path
from urllib.request import Request, urlopen

URL = "https://www.noska.sk/terminy-vycvikov-na-rok-2027-budu-zverejnene-v-januari-2027/"
STATE_FILE = Path("data/noska_status.json")
WEB3FORMS_KEY = os.environ.get("WEB3FORMS_KEY", "")


def fetch_page_text(url: str) -> str:
    req = Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urlopen(req, timeout=20) as resp:
        html = resp.read().decode("utf-8", errors="ignore")
    # Odstránenie skriptov, štýlov a HTML značiek pre čisté porovnanie textu
    html = re.sub(r"<(script|style).*?>.*?</\1>", " ", html, flags=re.S | re.I)
    text = re.sub(r"<[^>]+>", " ", html)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def send_email(subject: str, message: str) -> None:
    if not WEB3FORMS_KEY:
        print("Chýba WEB3FORMS_KEY, e-mail sa neodoslal.")
        return
    payload = json.dumps({
        "access_key": WEB3FORMS_KEY,
        "subject": subject,
        "from_name": "Monitor NOSKA 2027",
        "message": message,
    }).encode("utf-8")
    req = Request(
        "https://api.web3forms.com/submit",
        data=payload,
        headers={"Content-Type": "application/json", "Accept": "application/json"},
        method="POST",
    )
    with urlopen(req, timeout=20) as resp:
        print("E-mail odoslaný, stav:", resp.status)


def main() -> None:
    STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
    text = fetch_page_text(URL)
    new_hash = hashlib.sha256(text.encode("utf-8")).hexdigest()
    now = datetime.now().strftime("%Y-%m-%d %H:%M")

    old_data = {}
    if STATE_FILE.exists():
        old_data = json.loads(STATE_FILE.read_text(encoding="utf-8"))

    old_hash = old_data.get("hash")
    changed = old_hash is not None and old_hash != new_hash

    status_data = {
        "url": URL,
        "checked_at": now,
        "last_changed": now if changed else old_data.get("last_changed", now),
        "changed": changed,
        "hash": new_hash,
    }
    STATE_FILE.write_text(json.dumps(status_data, ensure_ascii=False, indent=2), encoding="utf-8")

    if changed:
        send_email(
            "Zmena na NOSKA.sk – nové údaje o termínoch 2027!",
            f"Na stránke nastala zmena ({now}).\nSkontrolujte nové termíny na:\n{URL}",
        )
    else:
        print("Bez zmeny.")


if __name__ == "__main__":
    main()
