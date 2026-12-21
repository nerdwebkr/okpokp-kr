#!/usr/bin/env python3
"""오케이박의 수학교실 로컬 미리보기. 별도 패키지가 필요 없는 Python 3 서버."""
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading
import webbrowser

def main():
    parser = ArgumentParser(description="수학교실 로컬 서버 (Ctrl+C로 종료)")
    parser.add_argument("--port", type=int, default=3000)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    dist = Path(__file__).resolve().parent / "dist"
    if not (dist / "index.html").is_file():
        parser.exit(1, "dist/index.html이 없습니다. ZIP 전체를 압축 해제하세요.\n")
    handler = partial(SimpleHTTPRequestHandler, directory=str(dist))
    try:
        # 내 컴퓨터에서만 접근하도록 기본 주소를 localhost로 제한한다.
        server = ThreadingHTTPServer(("127.0.0.1", args.port), handler)
    except OSError as exc:
        parser.exit(1, f"서버 시작 실패: {exc}\n기존 서버를 종료하거나 --port 3001을 사용하세요.\n")
    url = f"http://127.0.0.1:{server.server_port}/"
    print(f"수학교실: {url}\nCtrl+C로 종료합니다.", flush=True)
    if not args.no_browser:
        threading.Timer(0.3, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n서버를 종료합니다.")
    finally:
        server.server_close()

if __name__ == "__main__":
    main()
