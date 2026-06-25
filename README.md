# 📸 여행 사진 지도 (Travel Photo Map)

여행지에서 찍은 사진을 올리면, 사진에 담긴 위치 정보(GPS)를 읽어
**카카오맵** 위에 마커로 표시해 주는 웹 앱입니다.

## 기능
- 사진 드래그&드롭 또는 클릭 업로드 (여러 장 동시 가능)
- 사진의 EXIF GPS 좌표 자동 추출
- 카카오맵에 위치 마커 + 사진 썸네일 인포윈도우 표시
- 좌표 → 주소 자동 변환 (역지오코딩)
- 사이드바 목록 클릭 시 해당 위치로 지도 이동
- 위치 정보가 없는 사진은 "위치 정보 없음"으로 구분 표시

## 준비물: 카카오 JavaScript 키
1. https://developers.kakao.com 로그인
2. **내 애플리케이션 → 애플리케이션 추가하기**로 앱 생성
3. **앱 키** 탭에서 **JavaScript 키** 복사
4. **플랫폼 → Web 플랫폼 등록**에서 사이트 도메인 추가
   - 로컬 실행 시: `http://localhost:5500` (사용하는 포트에 맞게)
5. 프로젝트의 [`config.js`](config.js)를 열어 키 교체:
   ```js
   window.KAKAO_JS_KEY = "여기에_발급받은_JavaScript_키";
   ```

> ⚠️ 플랫폼에 등록한 도메인과 실제 접속 주소가 다르면 지도가 뜨지 않습니다.
> `file://` 로 직접 열면 동작하지 않으니 아래처럼 로컬 서버로 실행하세요.

## 실행 방법
파일을 더블클릭(`file://`)하면 안 되고, 간단한 로컬 서버가 필요합니다.

**방법 A — VS Code Live Server**
- VS Code 확장 "Live Server" 설치 → `index.html`에서 우클릭 → *Open with Live Server*
- (기본 포트 5500 → 카카오 플랫폼에 `http://localhost:5500` 등록)

**방법 B — Python**
```bash
python -m http.server 5500
# 브라우저에서 http://localhost:5500 접속
```

**방법 C — Node**
```bash
npx serve -l 5500
```

## 테스트용 사진
- 스마트폰 카메라로 **위치 태그(위치 정보)를 켠 상태**에서 찍은 사진을 사용하세요.
- 카카오톡/인스타그램 등으로 전송한 사진은 GPS가 제거되는 경우가 많습니다.
  원본 파일(갤러리에서 직접 내보낸 파일)을 사용하세요.

## 파일 구성
| 파일 | 설명 |
|------|------|
| `index.html` | 화면 구조, 카카오 SDK / EXIF 라이브러리 로드 |
| `style.css` | 스타일 |
| `app.js` | 업로드·EXIF 파싱·지도 마커 로직 |
| `config.js` | 카카오 JavaScript 키 설정 (개인 키 입력) |

## 사용 라이브러리
- [exifr](https://github.com/MikeKovarik/exifr) — EXIF GPS 추출 (CDN)
- [Kakao Maps JavaScript API](https://apis.map.kakao.com/) — 지도/마커/지오코딩
