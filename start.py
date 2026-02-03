import os
import subprocess
import webbrowser
import time
import platform
import threading

def open_browser():
    """서버가 시작될 시간을 기다린 후 브라우저를 엽니다."""
    time.sleep(3)
    # Vite 기본 포트인 5173으로 접속
    print("브라우저를 실행합니다: http://localhost:5173")
    webbrowser.open('http://localhost:5173')

def main():
    print("===")
    print("Bold Fixer 실행기")
    print("===")
    
    # OS에 따른 npm 명령어 설정
    npm_cmd = 'npm.cmd' if platform.system() == 'Windows' else 'npm'

    # API KEY 확인 로직 제거됨 (로컬 모드로 전환)
    
    # node_modules가 없으면 설치 진행
    if not os.path.exists('node_modules'):
        print("\n[알림] 첫 실행입니다. 필요한 패키지를 설치합니다 (시간이 걸릴 수 있습니다)...")
        try:
            subprocess.check_call([npm_cmd, 'install'])
            print("설치 완료!")
        except Exception as e:
            print(f"\n[오류] 패키지 설치 실패: {e}")
            print("Node.js가 설치되어 있는지 확인해주세요.")
            input("엔터 키를 눌러 종료하세요...")
            return

    # 백그라운드 스레드에서 브라우저 실행 예약
    threading.Thread(target=open_browser, daemon=True).start()

    # 개발 서버 실행
    print("\n[알림] 서버를 시작합니다...")
    print("이 창을 닫으면 서버가 종료됩니다.")
    
    try:
        subprocess.call([npm_cmd, 'run', 'dev'])
    except KeyboardInterrupt:
        print("\n서버를 종료합니다.")
    except Exception as e:
        print(f"\n[오류] 서버 실행 중 문제 발생: {e}")
        input("엔터 키를 눌러 종료하세요...")

if __name__ == "__main__":
    main()