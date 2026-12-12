# 학습 기록과 데이터 관리

## 기록 열기

화면 상단의 **학습 기록**에서 기사 제목을 누르면 저장한 본문과 표시, 마지막 요약문이 열린다. 오늘 추천에서 빠진 기사도 다시 열 수 있다. **이전 요약 보기**에서는 저장한 글을, **첨삭 기록**에서는 제출 당시의 요약문과 AI 교정문, 수정 이유 및 힌트를 확인할 수 있다.

요약은 입력을 멈춘 후 약 0.4초에 한 번 또는 초안 저장 버튼을 누를 때 저장한다. 내용이 달라진 비어 있지 않은 요약만 이전 요약 목록에 추가한다. 형광펜, 빨간 밑줄, 자유펜, 체크 표시는 변경할 때마다 현재 상태를 저장한다. 지우개와 실행 취소 결과도 반영한다. 필기의 작업 취소 이력은 해당 화면에서만 유지한다.

기존 브라우저에서 같은 주소로 접속하면 추천 목록에 포함된 기사 ID 중 아직 서버에 기록이 없는 초안과 필기를 가져온다. 본문 버전이 일치하는 필기만 표시한다. 기존 파일 시안, 다른 도메인이나 포트의 브라우저 저장소는 자동으로 읽지 않는다. 이전 버전에서 탭 메모리에만 있던 첨삭은 복구할 수 없다.

다른 탭에서 먼저 저장한 경우 덮어쓰지 않고 충돌을 표시한다. 사본을 내려받은 뒤 새로고침해 서버 기록과 비교한다. 네트워크 오류 시에는 초안 저장 버튼으로 재시도할 수 있다. 저장되지 않은 작업은 브라우저 저장 공간이 허용하는 범위에서 임시 보관한다.

## 저장 구조

Flyway가 src/main/resources/db/migration의 SQL을 순서대로 적용한다.

| 테이블 | 저장 항목 |
|---|---|
| article | 기사 ID, 출처, 제목, 기사일, 처음 열었을 때의 본문 문단 |
| daily_pick | 추천 기준일과 기사 순서 |
| study | 기사별 최신 요약, 본문 버전별 필기 좌표 및 표시 범위, 충돌 방지용 버전 |
| draft_version | 저장된 요약문과 시각 |
| feedback | 첨삭마다 제출한 요약, 교정 결과 전체, 생성 시각 |

데이터베이스는 Docker 명명 볼륨 pgdata에 저장한다. 일반적인 재시작과 컨테이너 재생성 후에도 유지된다. 백업 파일에는 개인 학습 내용과 기사 본문이 포함되므로 외부로 공개하지 않는다.

## PostgreSQL 백업

프로젝트 루트에서 다음 PowerShell 명령을 실행한다. 날짜별로 다른 이름을 만들어 기존 백업과 구분한다.

~~~powershell
$backup = "writing-$(Get-Date -Format yyyyMMdd-HHmmss).dump"
docker compose exec -T db pg_dump -U writer -d writing -Fc -f /tmp/writing.dump
docker compose cp db:/tmp/writing.dump "$HOME/$backup"
~~~

빈 별도 DB로 복원해 확인하는 방법은 아래와 같다. 기존 writing DB에는 쓰지 않는다.

~~~powershell
docker compose cp "$HOME/$backup" db:/tmp/restore.dump
docker compose exec -T db createdb -U writer writing_restore
docker compose exec -T db pg_restore -U writer --exit-on-error --no-owner -d writing_restore /tmp/restore.dump
docker compose exec -T db psql -U writer -d writing_restore -c "SELECT count(*) FROM feedback"
~~~
