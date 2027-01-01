"""Start this extracted Space Explorer snapshot on the local machine only."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading
import webbrowser

ROOT = Path(__file__).resolve().parent
if not (ROOT / "play.html").is_file() or not (ROOT / "chunks" / "index.js").is_file():
    raise SystemExit("Extract the entire ZIP, then run this launcher in the extracted game folder.")

class LocalGameHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

def run():
    handler = partial(LocalGameHandler, directory=str(ROOT))
    # Use an available ephemeral port, rather than the old download's 8080.
    # Listen on loopback only; the local computer is the only intended client.
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        url = f"http://127.0.0.1:{server.server_port}/play.html"
        print("\nSPACE EXPLORER — local development snapshot")
        print(f"Open {url}")
        print("Keep this window open while playing. Press Ctrl+C to stop.\n", flush=True)
        threading.Timer(0.8, lambda: webbrowser.open(url, new=2)).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nLocal game server stopped.")

if __name__ == "__main__":
    run()
