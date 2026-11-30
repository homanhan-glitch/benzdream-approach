# 현재 운영 · 2026-11-30 현재 재고 우선 갱신

사용자 확정: 현재 재고를 우선 갱신하고, 11/11 이후 계약 누락 기간은 **미집계**로 둔다. 과거 실적을 0으로 만들거나 중복 원본을 임의로 정정하지 않는다. 아래 11/10 절차는 보관용이며 현재 실행 명령은 이 절을 따른다.

```powershell
python -B pipeline/update_current_inventory.py --source-file <검증할-최신-전국재고.xlsx> --state-dir C:/Users/user/.codex/benzdream-inventory/private/nationwide --report <비공개-QA-경로>
python -B -m unittest discover -s pipeline -p "test_*.py"
python -B pipeline/check_public_boundary.py
```

- 원본은 Downloads에서 사용자가 제공하며, 커미션 원문·보고서 Date·회사·모든 차종/연식/색상 조합·총합을 검증한다. 동일 SHA256은 재처리하지 않으며 동일 날짜 정정본은 명시 검토한다.
- 이 모드의 처리 기록은 비공개 `current_inventory_updates.json`, 차량 상태는 `current_inventory_state.json`이다. 과거 계약용 `state.json`, `nationwide_daily.json`, 11/4 기준선과 legacy 이력은 변경하지 않는다.
- 고객 JSON은 `customer_availability_v2` allowlist만, 내부 집계는 비공개 `web/contracts_web.json`에만 쓴다. 내부 JSON의 `inventory_date`와 `history_complete_through`, `unmeasured_period`를 구분한다. 현재 재고와 누락 계약을 같은 기준일 실적으로 표시하지 않는다.
- 활성 MY26 E200 고객 안내 제외는 원본 갱신만으로 해제하지 않는다. 표시 제외를 계약으로 세지 않는다.
- 처리 전 비공개 상태·현재 집계를 백업한다. 내부 사이트는 기존 owner-only 프로젝트 `appgprj_6aee8e4974d4819183d002794ca2e540`의 최신 소스를 공식 Sites workflow로 열고 `sync_private_site.py`로 집계를 복사한 뒤 테스트·빌드·기존 private 배포·운영 데이터 기준일을 확인한다. 복사는 배포가 아니다. 권한·인증·D1 자료는 유지한다.
- 공개 소스와 패키지에 경계 검사를 모두 적용한다. staged 파일을 검토한 후 main을 배포하고 실제 Pages 기준일/바이트를 확인한다. 비공개 Sites와 Pages 배포 상태를 따로 기록한다. 일부 실패 시 마지막 정상 배포와 대응하는 백업을 보존한다.
- 이전 내부 HTML 원본도 비공개에 해시 보관하며 공개 경로는 로그인 후 내부 사이트로 연결한다. Git 과거 이력과 캐시 삭제는 수행하지 않는다. Pages 설정 변경은 이 작업에 포함하지 않는다.
- 계약 연속 집계 재개는 정정 원본·누락 구간 검증 및 사용자 결정 후 별도로 진행한다.

# 과거 운영 문서 · 효성 전국재고 2026-11-10 전환

고객 재고와 내부 분석은 `update_nationwide.py`로 함께 생성한다. 이전 `allocation` 파서에 새 파일을 넘기지 않는다. 최초 기준일은 2026-11-04이며 최초 계약 수는 0이다. 이전 `contracts_daily.json`·`contracts_state.json.gz`는 수정하지 않고, 이전 웹 집계는 `contracts_web_legacy_20261022.json`에 그대로 보관한다.

## 실행

최신 main을 받아 별도 작업 디렉터리에서 실행한다. 현재 저장소의 `pipeline/nationwide_daily.json`과 마지막 배포 기준일의 비공개 상태를 쌍으로 사용한다.

```powershell
python pipeline/update_nationwide.py --source-dir C:/Users/user/Downloads --state-dir C:/Users/user/.codex/benzdream-inventory/private/nationwide --report C:/Users/user/.codex/benzdream-inventory/private/nationwide/validation.json
python -m unittest discover -s pipeline -p "test_*.py"
```

비공개 상태는 커미션 원문과 고객정보를 제외한 차량 속성만 저장한다. 저장소 안에 둘 수 없다. 배포 전 상태 사본을 보존하고 생성·검증·배포 실패 시 배포된 ledger에 맞는 사본으로 복원한다. 검증된 생성물은 함께 커밋한다. GitHub Pages 배포 성공 후 운영 JSON과 HTML의 기준일·합계를 비교한다. 배포 성공 전에는 최종 배포 상태를 갱신하지 않는다.

파일의 SHA256으로 동일 원본을 건너뛴다. 같은 기준일의 변경 원본, 날짜 역전, 비공개 상태와 공개 ledger 불일치는 자동 재작성하지 않고 중단한다. `no_new_source`는 배포할 변경이 없는 상태다. 새 날짜가 없어도 미배포된 생성물이 있으면 Git 상태와 마지막 배포 상태를 확인한다.

## 출처와 필터

- `Sheet1`: 유효성, 회사 범위, 열 이름, 커미션번호 결측·중복·형식을 검사한다. 숫자 10자리의 선행 0과 DKR 접두사를 보존한다. 과거 9자리 번호로 강제 변환하거나 새 회사와 과거 회사를 직접 차분하지 않는다.
- `Stock Balance Report`: Date로 파일명 MMDD와 연도를 검증하고 회사가 HS HYOSUNG인지 확인한다. 차량 행이 Sheet1과 중복되는지 검사하며 재고에 더하지 않는다.
- 고객 및 내부 판매가능 재고: 입고 물량, 미배정, 차량 상태 판매 가능, 가용 여부 판매 가능, 배정 전시장 Mercedes Benz Korea. 전시·MPC 위탁·Virtual VIN·Pre-Order VIN 제외. 데이터 검증 오류, 유형 누락, 상태 충돌, 차종·연식·색상 결측은 격리한다.
- 자율 배정 제한과 실제 출고 여부는 별도 확인이 필요하다. 공개 화면은 대수를 표시하지 않고 색상 조합을 보여준다. PDD 과거 날짜를 즉시출고 확정으로 표시하지 않는다.
- 실제 모델 연도별·차종별·외장/내장 조합 전체를 재구성한다. 신규 커미션도 포함한다. 원문에 없는 색상이나 연식을 추측하지 않는다.

## 계약 추정 정의

### STS 현재 조회에 따른 고객 표시 보정

`customer_stock_overrides.json`의 활성 규칙은 고객 JSON·정적 목록·차종 가이드에 적용한다. 2026-11-10 사용자 지시로 MY26 E 200을 현재 안내 재고 없음으로 표시한다. 오전 원본만으로 이 규칙을 해제하지 않고 STS 재확인 후 변경한다. 원본의 22대를 계약으로 간주하거나 과거 ledger에서 빼지 않는다. 고객 표시 합계4,579대와 오전 원본 분석4,601대의 차이는 `display_excluded_total`22대이며 오류가 아니다. 원본 수지 검증과 표시 보정 수지를 구분한다.

고객 표시 보정만 바꿀 때는 비공개 현재 상태의 rows/date로 `customer_snapshot`과 `render_snapshot`을 실행한다. 일별 계약 ledger 및 비공개 원본 상태를 다시 처리하지 않는다. 같은 원본의 다음 실행에서도 활성 규칙은 유지한다.

**전국 순계약 추정 = 효성 입고 차량의 관측 신규 계약 전환 − 계약 해제 + 전국 판매가능 재고의 원본 이탈 − 이탈 차량 재등장.**

효성 계약은 전국 확정 계약이 아니다. 다른 회사 계약은 원본에 직접 노출되지 않으므로 전국 이탈분은 추정이며, 조회범위 변경·정정·이관도 포함될 수 있다. 일·주·월 합계는 파일 관측일 기준이고 정확한 계약일이 아니다. 기간 합계를 고유 차량 판매대수로 표시하지 않는다.

처음부터 계약 상태인 신규 관측 차량, 예정→입고 전환, 회사 범위 변경은 신규 계약으로 세지 않는다. 별도 수지 조정 항목으로 검증한다. 계약→미계약→계약이면 +1/−1/+1이고 누계는 +1이다. 전국 이탈 차량은 재등장 때 한 번 차감한다. 원본에 남아 있으면서 판매 대상에서 제외된 차량을 원본 이탈로 세지 않는다. 가상·예정 차량이 대량 삭제되어도 계약으로 합산하지 않는다.

주간/월간 차트는 달력 구간, 최근 1주/1개월 분석은 최근 7일/30일 내 관측 구간이다. 새 기준선 이전은 0 실적이라고 가정하지 않는다. 이전 이력 선택 메뉴는 원래 계산 정의·값을 보존한다.

## 배포 검증

커미션 결측·중복 0, 재고 수지(이전+편입−이탈=현재), 계약 범위 수지, 전체 차종·연식·외장·내장 조합 커버리지와 총합을 검사한다. 기존 ledger와 상태 및 기존 웹 보관본의 SHA256을 보존한다. 새 파일 내 개인고객·UCID·차대번호·엔진번호·계약 원문·인센티브 자료는 공개 JSON/기록에 넣지 않는다.

새 양식의 큰 행 증감, 격리 행, 범위 편입은 검증 보고서의 수치로 보고한다. 운영 페이지 갱신과 자동화 상태 기록을 별도 검증한다.

### STS 비교 주의 (2026-11-10)
오전 원본의 STS=No/Manual Posting인 E200 AMG MY26 9대 중 8대가 현재 STS 조회에서 확인됐다. STS/DCP 열을 현재 가용성의 확정값으로 보거나 STS=No를 전부 제외하지 않는다. STS 조회에는 오전 회사 보고서 밖의 차량도 포함됐다. 조회 조건·커미션·관측시각·회사범위를 함께 맞춘다. STS 노출/실물 입고/실제 배정 가능/계약 완료는 별개이며 조회 누락을 계약으로 확정하지 않는다. MY26 E200 고객 표시 제외는 사용자 요청에 따른 안내 보정이고 전국 물리재고 0이라는 판정이 아니다.
