# Jieun Ha · 독립 학술 홈페이지

기존 janeha0209-sudo/janeha0209-sudo.github.io의 independent-academic 작업 브랜치 내 standalone 폴더입니다. GitHub Pages용 main과 기존 ChatGPT Sites는 변경할 필요가 없습니다. 공개 항목 65건 및 공개 프로필 사진을 최초 배포용으로 포함합니다. 공개했던 이 자료는 Git 이력에도 남을 수 있으므로 별도 비공개 저장소 사용도 가능합니다.

## 최초 배포
Node 24와 npm 사용. Cloudflare 계정에서 Workers, D1, R2 이용 권한이 필요합니다. R2가 결제수단 등록을 요구하면 계정 소유자가 요금과 사용 범위를 확인하세요.

1. 이 폴더에서 npm ci, npm run build, npm test 순으로 실행
2. npx wrangler login 실행 후 브라우저로 Cloudflare 인증
3. npx wrangler d1 create jieun-ha-studio 실행
4. wrangler.example.json을 wrangler.jsonc로 복사하고 REPLACE_D1_UUID를 3번의 database_id로 교체
5. npx wrangler r2 bucket create jieun-ha-studio-files 실행
6. npx wrangler d1 migrations apply DB --remote 실행
7. npm run deploy 실행. 이 단계에서 독립 주소에 공개 콘텐츠가 게시됩니다. 비밀번호 설정 전 관리 기능은 잠깁니다.
8. npx wrangler secret put ADMIN_PASSWORD 실행 후 암호 관리자에서 생성한 영숫자 32자 이상의 암호를 터미널 입력창에만 입력
9. 배포된 주소 뒤에 /manage를 붙여 접속합니다. 사용자명은 owner입니다. 공개 주소에서 /?lang=en, /cv?lang=en 및 /api/studio?manage=1 비로그인 차단 여부를 확인하세요.

서버에서 브라우저 기본 인증을 사용합니다. 공용 기기에서는 시크릿 창을 사용하고 종료하세요. 추가 보호가 필요하면 Cloudflare Access로 /manage를 보호하고 로그인 요청 속도 제한도 설정하세요. 비밀번호와 계정 키를 Git에 저장하지 마세요.

## 콘텐츠 관리
- 일반 편집은 /manage에서 진행합니다. D1과 비공개 R2 버킷에 저장되며 ChatGPT 계정은 필요 없습니다. 최초 공개 데이터는 한 번만 적재됩니다. 원본과 자동으로 동기화되지 않습니다.
- 기기 내 번역이나 동의 후 Google 온라인 번역을 사용합니다. 번역 서비스 가용성에 따라 실패할 수 있습니다. 외부 번역은 공개·완료 텍스트만 대상입니다. 문의는 방문자의 메일 앱에서 전송합니다.
- 기존 Notion에서 공개한 자료는 원래 GitHub Actions가 main/data/site-data.json으로 내보냅니다. 관리 화면의 Notion 변경분 가져오기로 최초 기준 이후 새 항목과 변경 항목을 최대 35건씩 비공개 초안으로 수신합니다. 같은 내용의 중복 등록을 방지합니다. 기존 글 변경 시 새 초안과 대조 후 직접 반영하세요. 삭제와 비공개 전환은 각 사이트에서 별도로 진행하세요. 원본 GitHub 공개 저장소에는 민감한 내용을 넣지 마세요.
- 서버 소스 업데이트는 이 디렉터리에서 npm run deploy로 수행합니다. GitHub Pages는 정적 파일만 지원하므로 관리자 API 서버는 Workers를 사용합니다. 사이트에서 내보낸 백업에는 첨부파일이 포함되지 않습니다. D1과 R2 백업은 별도로 관리하세요.

## 도메인
도메인 구입 후 Workers의 Settings → Domains & Routes → Custom Domain에 등록하세요. 원래 사이트 주소와 DNS는 독립판 동작 확인 전까지 그대로 유지하세요.
