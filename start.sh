#!/bin/bash

# 스크립트가 있는 디렉토리로 이동 (더블 클릭 실행 시 중요)
cd "$(dirname "$0")"

echo "Bold Fixer를 실행합니다..."
echo ""

# Python 3 확인
if ! command -v python3 &> /dev/null; then
    echo "[오류] Python 3를 찾을 수 없습니다."
    echo "Python 3가 설치되어 있는지 확인해주세요."
    echo "다운로드: https://www.python.org/downloads/"
    read -p "엔터 키를 눌러 종료하세요..."
    exit 1
fi

# 스크립트 실행
python3 start.py

# 실행 종료 후 창이 바로 닫히지 않도록 대기
echo ""
read -p "엔터 키를 눌러 종료하세요..."
