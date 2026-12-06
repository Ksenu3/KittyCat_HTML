"""One-click local launcher. Windows settings are encrypted for this OS user."""
import base64
import ctypes
from ctypes import wintypes
import json
import os
from pathlib import Path
import queue
import socket
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser

import tkinter as tk
from tkinter import ttk, messagebox

ROOT = Path(__file__).resolve().parent
URL = "http://127.0.0.1:5000/"
CONFIG = Path(os.getenv("LOCALAPPDATA", str(Path.home()))) / "KittyCatTraveler" / "connection.json"
FLAGS = getattr(subprocess, "CREATE_NO_WINDOW", 0)


class Blob(ctypes.Structure):
    _fields_ = [("cbData", wintypes.DWORD), ("pbData", ctypes.POINTER(ctypes.c_ubyte))]


def crypt(data, protect):
    """Use Windows DPAPI (current Windows user, no plaintext on disk)."""
    if os.name != "nt":
        raise OSError("Windows DPAPI is unavailable")
    buffer = (ctypes.c_ubyte * len(data)).from_buffer_copy(data)
    source = Blob(len(data), ctypes.cast(buffer, ctypes.POINTER(ctypes.c_ubyte)))
    output = Blob()
    function = (ctypes.windll.crypt32.CryptProtectData if protect
                else ctypes.windll.crypt32.CryptUnprotectData)
    function.argtypes = [ctypes.POINTER(Blob), ctypes.c_void_p, ctypes.c_void_p,
                         ctypes.c_void_p, ctypes.c_void_p, wintypes.DWORD,
                         ctypes.POINTER(Blob)]
    function.restype = wintypes.BOOL
    # CRYPTPROTECT_UI_FORBIDDEN: never show an unexpected OS dialog.
    if not function(ctypes.byref(source), None, None, None, None, 1, ctypes.byref(output)):
        raise ctypes.WinError()
    try:
        return ctypes.string_at(output.pbData, output.cbData)
    finally:
        free = ctypes.windll.kernel32.LocalFree
        free.argtypes = [ctypes.c_void_p]
        free.restype = ctypes.c_void_p
        free(ctypes.cast(output.pbData, ctypes.c_void_p))


def read_settings():
    try:
        data = json.loads(CONFIG.read_text(encoding="utf-8"))
        if not isinstance(data, dict) or not all(isinstance(data.get(key), str) for key in ("host", "port", "user", "encrypted_password")):
            return None
        data["password"] = crypt(base64.b64decode(data.pop("encrypted_password")), False).decode("utf-8")
        return data
    except (OSError, ValueError, KeyError, TypeError):
        return None


def save_settings(data):
    safe = dict(data)
    safe["encrypted_password"] = base64.b64encode(crypt(safe.pop("password").encode("utf-8"), True)).decode("ascii")
    CONFIG.parent.mkdir(parents=True, exist_ok=True)
    temporary = CONFIG.with_suffix(".tmp")
    temporary.write_text(json.dumps(safe, ensure_ascii=False), encoding="utf-8")
    temporary.replace(CONFIG)


def child_env(data):
    env = os.environ.copy()
    env.update(DB_HOST=data["host"], DB_PORT=data["port"], DB_NAME="flight_game",
               DB_USER=data["user"], DB_PASSWORD=data["password"], PYTHONUTF8="1")
    return env


def run(args, **kw):
    return subprocess.run(args, cwd=ROOT, creationflags=FLAGS, capture_output=True, text=True, encoding="utf-8", errors="replace", **kw)


def choose_python(report):
    # Reuse a working interpreter or create an isolated environment once.
    current = Path(sys.executable)
    if os.name == "nt" and current.name.lower() == "pythonw.exe":
        current = current.with_name("python.exe")
    venv_python = ROOT / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    for exe in (venv_python, current):
        if exe.is_file() and run([str(exe), "-c", "import flask, pymysql"], timeout=20).returncode == 0:
            return str(exe)
    if not venv_python.is_file():
        report("Luodaan Python-ympäristö ensimmäistä käynnistystä varten…")
        result = run([str(current), "-m", "venv", str(ROOT / ".venv")], timeout=180)
        if result.returncode:
            raise RuntimeError("Python-ympäristöä ei voitu luoda. Tarkista Python-asennus ja kansion kirjoitusoikeus.")
    report("Asennetaan Flask ja PyMySQL automaattisesti…")
    result = run([str(venv_python), "-m", "pip", "install", "--disable-pip-version-check", "-r", str(ROOT / "requirements.txt")], timeout=240)
    if result.returncode:
        raise RuntimeError("Kirjastojen asennus epäonnistui. Tarkista internetyhteys ja yritä uudelleen.")
    return str(venv_python)


def port_in_use():
    with socket.socket() as sock:
        sock.settimeout(0.5)
        return sock.connect_ex(("127.0.0.1", 5000)) == 0


def ready():
    try:
        with urllib.request.urlopen(URL + "api/health", timeout=2) as response:
            data = json.load(response)
            return isinstance(data, dict) and data.get("ok") is True and data.get("service") == "kitty-cat-traveler-launcher-v3"
    except (OSError, ValueError):
        return False


class Launcher:
    def __init__(self):
        self.root = tk.Tk()
        self.root.title("Kitty Cat Traveler – käynnistys")
        self.root.geometry("510x440")
        self.root.minsize(480, 420)
        self.root.protocol("WM_DELETE_WINDOW", self.close)
        self.events = queue.Queue()
        self.process = None
        self.busy = False
        self.running = False
        self.saved = read_settings()
        self.status = tk.StringVar(value="Yhdistetään peli omaan flight_game-tietokantaan.")
        body = ttk.Frame(self.root, padding=22)
        body.pack(fill="both", expand=True)
        ttk.Label(body, text="Kitty Cat Traveler", font=("Segoe UI", 20, "bold")).pack(anchor="w")
        ttk.Label(body, text="Ensimmäisellä kerralla anna samat tiedot kuin HeidiSQL:ssä.", wraplength=450).pack(anchor="w", pady=(6, 12))
        self.form = ttk.Frame(body)
        self.form.pack(fill="x")
        self.vars = {}
        self.entries = []
        defaults = {"host": "127.0.0.1", "port": "3306", "user": "root", "password": ""}
        if self.saved:
            defaults.update(self.saved)
        for i, (key, label) in enumerate((("host", "Palvelin"), ("port", "Portti"), ("user", "Käyttäjätunnus"), ("password", "Salasana"))):
            ttk.Label(self.form, text=label).grid(row=i, column=0, sticky="w", pady=5)
            var = tk.StringVar(value=defaults[key]); self.vars[key] = var
            entry = ttk.Entry(self.form, textvariable=var, show="*" if key == "password" else "")
            entry.grid(row=i, column=1, sticky="ew", padx=(12, 0), pady=5)
            self.entries.append(entry)
        self.form.columnconfigure(1, weight=1)
        self.remember = tk.BooleanVar(value=os.name == "nt")
        self.check = ttk.Checkbutton(body, text="Muista tunnukset tällä Windows-käyttäjällä", variable=self.remember)
        self.check.pack(anchor="w", pady=(8, 10))
        if os.name != "nt":
            self.check.state(["disabled"])
        self.button = ttk.Button(body, text="Käynnistä peli", command=self.start)
        self.button.pack(fill="x")
        self.open_button = ttk.Button(body, text="Avaa peli selaimessa", command=lambda: webbrowser.open(URL), state="disabled")
        self.open_button.pack(fill="x", pady=(5, 0))
        ttk.Label(body, textvariable=self.status, wraplength=450).pack(anchor="w", pady=(12, 0))
        self.root.after(100, self.poll)
        if self.saved:
            self.root.after(250, self.start)

    def start(self):
        if self.busy or self.running:
            return
        data = {key: var.get() for key, var in self.vars.items()}
        for key in ("host", "port", "user"):
            data[key] = data[key].strip()
        if not data["host"] or not data["user"] or not data["port"].isdigit() or not 1 <= int(data["port"]) <= 65535:
            self.status.set("Tarkista palvelin, käyttäjätunnus ja portti.")
            return
        self.busy = True
        self.button.state(["disabled"])
        self.check.state(["disabled"])
        for entry in self.entries:
            entry.state(["disabled"])
        threading.Thread(target=self.worker, args=(data, self.remember.get()), daemon=True).start()

    def worker(self, data, remember):
        process = None
        report = lambda message: self.events.put(("status", message))
        try:
            if port_in_use():
                if ready():
                    self.events.put(("existing", None))
                    return
                raise RuntimeError("Portti 5000 on jo käytössä. Sulje vanha app.py tai muu palvelin ja yritä uudelleen.")
            python = choose_python(report)
            report("Tarkistetaan tietokanta ja pelaaja-taulu…")
            env = child_env(data)
            check = ('from database import get_connection\n'
                     'from routes import schema_check\n'
                     'with get_connection() as conn:\n'
                     '    with conn.cursor() as cursor:\n'
                     '        schema_check(cursor)\n')
            result = run([python, "-c", "import sys; sys.path.insert(0, 'backend');\n" + check], env=env, timeout=20)
            if result.returncode:
                raise RuntimeError("Tietokantayhteys epäonnistui. Tarkista HeidiSQL:n palvelin, portti, tunnukset ja että MariaDB/MySQL on käynnissä sekä pelaaja-, country- ja airport-taulut olemassa (katso README).")
            report("Käynnistetään pelipalvelin…")
            process = subprocess.Popen([python, "-u", str(ROOT / "backend/app.py")], cwd=ROOT, env=env,
                                       creationflags=FLAGS, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            deadline = time.monotonic() + 15
            while time.monotonic() < deadline:
                if process.poll() is not None:
                    raise RuntimeError("Pelipalvelin ei käynnistynyt. Tarkista, ettei portti 5000 ole käytössä.")
                if ready():
                    break
                time.sleep(0.2)
            else:
                raise RuntimeError("Pelipalvelin ei vastannut. Tarkista tietokantapalvelin ja yritä uudelleen.")
            warning = ""
            try:
                if remember:
                    save_settings(data)
                elif CONFIG.exists():
                    CONFIG.unlink()
            except (OSError, ValueError):
                warning = " Tunnuksia ei voitu muistaa; ne kysytään seuraavalla kerralla."
            self.events.put(("running", (process, warning)))
        except (OSError, RuntimeError, subprocess.SubprocessError) as exc:
            if process and process.poll() is None:
                process.terminate()
            self.events.put(("error", str(exc)))
        except Exception:
            if process and process.poll() is None:
                process.terminate()
            self.events.put(("error", "Käynnistys epäonnistui. Tarkista Python-asennus ja tietokantayhteys."))

    def poll(self):
        try:
            while True:
                kind, value = self.events.get_nowait()
                if kind == "status":
                    self.status.set(value)
                elif kind == "error":
                    self.busy = False
                    self.status.set(value)
                    self.button.state(["!disabled"])
                    if os.name == "nt": self.check.state(["!disabled"])
                    for entry in self.entries: entry.state(["!disabled"])
                elif kind == "existing":
                    self.busy = False
                    self.button.configure(text="Sulje tämä ikkuna", command=self.close)
                    self.button.state(["!disabled"])
                    self.open_button.state(["!disabled"])
                    self.status.set("Peli on jo käynnissä toisessa käynnistysikkunassa. Selain avataan automaattisesti.")
                    self.vars["password"].set("")
                    webbrowser.open(URL)
                elif kind == "running":
                    self.process, warning = value
                    self.busy = False
                    self.running = True
                    self.button.configure(text="Sulje peli", command=self.close)
                    self.button.state(["!disabled"])
                    self.open_button.state(["!disabled"])
                    self.status.set("Peli on käynnissä. Pidä tämä ikkuna auki pelaamisen ajan." + warning)
                    self.vars["password"].set("")
                    webbrowser.open(URL)
        except queue.Empty:
            pass
        if self.running and self.process.poll() is not None:
            self.running = False
            self.status.set("Pelipalvelin pysähtyi. Sulje tämä ikkuna ja käynnistä peli uudelleen.")
            self.open_button.state(["disabled"])
        self.root.after(150, self.poll)

    def close(self):
        if self.busy:
            messagebox.showinfo("Käynnistys", "Käynnistys on kesken. Sulje ikkuna, kun käynnistys on valmis tai virhe näkyy.")
            return
        if self.process and self.process.poll() is None:
            self.process.terminate()
            try: self.process.wait(timeout=3)
            except subprocess.TimeoutExpired: self.process.kill()
        self.root.destroy()


if __name__ == "__main__":
    Launcher().root.mainloop()
