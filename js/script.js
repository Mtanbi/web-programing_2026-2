console.log("complete");

$(function () {
  // 01. 재생 요소 및 상태

  // ID가 bgm인 첫 번째 HTML 요소를 가져와 상수에 저장
  const bgm = $("#bgm").get(0);
  // 클래스가 back인 첫 번째 HTML 요소를 가져와 상수에 저장
  const backVideo = $(".back").get(0);
  // 조명 전환 타이머를 저장할 변수 생성 및 초기화
  let switchTimer = null;

  // 02. 멤버별 공연 정보
  const charInfoData = {
    /* 이블린 - 콘서트 세트리스트 */
    evelynn: {
      role: "CONCERT SETLIST",
      name: "FIRESTARTER",
      sub: "EVELYNN / SETLIST PREVIEW",

      desc: `
        <p>
          Featuring the brand<br>
          new comeback single
          <strong>'Firestarter'</strong>
          &amp; classic hits.
        </p>

        <button
          type="button"
          class="concert-link"
          data-action="setlist"
        >
          Listen to Setlist Preview
        </button>
      `,
    },

    /* 아칼리 - 월드 투어 일정 */
    akali: {
      role: "TOUR SCHEDULE",
      name: "K/DA [FIRESTARTER] WORLD TOUR",
      sub: "AKALI / WORLD TOUR INFORMATION",

      desc: `
        <div class="concert-data">
          <span>DATE</span>
          xx.xx.2027
        </div>

        <div class="concert-data">
          <span>VENUE</span>
          Seoul, Korea
        </div>

        <button
          type="button"
          class="concert-link"
          data-action="schedule"
        >
          View Full Schedule &amp; Map
        </button>
      `,
    },

    /* 아리 - 티켓 예매 */
    ahri: {
      role: "TICKET INFORMATION",
      name: "VIP Soundcheck & General Admission Available",
      sub: "AHRI / TICKET RESERVATION",

      desc: `
        <p class="concert-highlight">
          Secure your spot in the spotlight.
        </p>

        <button
          type="button"
          class="concert-link"
          data-action="tickets"
        >
          Book Tickets Here
        </button>
      `,
    },

    /* 카이사 - 굿즈 및 공지사항 */
    kaisa: {
      role: "MERCHANDISE & NOTICE",
      name: "Official Tour Merchandise",
      sub: "KAI'SA / OFFICIAL INFORMATION",

      desc: `
        <button
          type="button"
          class="concert-link"
          data-action="merch"
        >
          Shop Official MD Store
        </button>

        <div class="concert-section-line"></div>

        <p>
          Admission Guidelines,
          Security Policy &amp; FAQ
        </p>

        <button
          type="button"
          class="concert-link"
          data-action="notice"
        >
          Read Official Notice
        </button>
      `,
    },
  };

  // 03. 백스테이지 초기화

  // SVG 요소를 생성할 때 사용할 네임스페이스 주소 저장
  const ns = "http://www.w3.org/2000/svg";
  // 클래스가 char-poly-svg인 SVG 요소를 찾아 저장
  const svg = document.querySelector(".char-poly-svg");
  // 태그 이름과 속성을 전달받아 SVG 요소를 생성하는 함수
  // attrs가 전달되지 않으면 빈 객체를 기본값으로 사용
  const make = (tag, attrs = {}) => {
    // 지정한 태그 이름으로 SVG 요소 생성
    const el = document.createElementNS(ns, tag);
    // 속성 객체를 이름(k)과 값(v)으로 나누어 각각 SVG 요소에 적용
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    // 생성한 SVG 요소 반환
    return el;
  };

  // 캐릭터 강조 클리핑 영역 생성
  const clip = make("clipPath", {
    // 클리핑 영역의 고유 ID 지정
    id: "backstageClip",
    // SVG 자체의 좌표계를 기준으로 클리핑 영역 설정
    clipPathUnits: "userSpaceOnUse",
  });

  // 첫 번째 다각형 영역 생성
  const hole1 = make("polygon");
  // 두 번째 다각형 영역 생성
  const hole2 = make("polygon");
  // 두 다각형을 클리핑 영역 내부에 추가
  clip.append(hole1, hole2);
  // SVG의 defs 내부에 클리핑 영역 추가
  svg.querySelector("defs").append(clip);

  // 캐릭터 강조 이미지
  // 캐릭터의 밝기를 복원할 SVG 이미지 생성
  const vivid = make("image", {
    href: "./assets/group.jpg",
    width: 1000,
    height: 500,
    // 원본 이미지 비율과 관계없이 지정한 크기에 맞춤
    preserveAspectRatio: "none",
    // backstageClip 영역에 해당하는 이미지 부분만 표시
    "clip-path": "url(#backstageClip)",
    class: "backstage-vivid",
  });

  // 강조 이미지를 화면을 어둡게 하는 SVG 사각형 앞에 삽입
  svg.insertBefore(vivid, svg.querySelector(".stage-dim-rect"));

  // 멤버 이름 및 마커 좌표
  const members = [
    ["evelynn", "EVELYNN", 125, 340],
    ["akali", "AKALI", 390, 275],
    ["ahri", "AHRI", 590, 340],
    ["kaisa", "KAI’SA", 865, 340],
  ];

  // 탐색 기록 및 마커 레이어
  // 탐색한 캐릭터를 중복 없이 저장하는 Set 객체 생성
  const visited = new Set();
  // 모든 캐릭터 마커를 담을 SVG 그룹 생성
  const markers = make("g", {
    class: "backstage-markers",
  });

  svg.append(markers);

  // 백스테이지 안내 UI
  // 백스테이지 안내 UI를 담을 div 요소 생성
  const ui = document.createElement("div");
  // 생성한 div에 backstage-ui 클래스 지정
  ui.className = "backstage-ui";
  // 백스테이지 안내 UI의 내부 HTML 구조 작성
  ui.innerHTML = `
    <div class="bs-heading">
      <span>K/DA · FIRESTARTER</span>
      <strong>BACKSTAGE ACCESS</strong>
    </div>

    <div class="bs-frame"></div>

    <div class="bs-eq bs-eq-left"></div>
    <div class="bs-eq bs-eq-right"></div>

    <div class="bs-guide">
      <span class="bs-kicker">
        ◆ &nbsp; DISCOVER THE STAGE &nbsp; ◆
      </span>

      <strong>SELECT A MEMBER</strong>

      <span>멤버를 클릭하고 특별한 정보를 확인하세요.</span>

      <div class="bs-progress" aria-live="polite">
      0 / ${members.length} DISCOVERED
      </div>
    </div>
  `;
  // 생성한 안내 UI를 HTML의 body 내부에 추가
  document.body.append(ui);

  // 이퀄라이저 장식 생성
  // UI 내부의 모든 bs-eq 요소를 찾아 각각 반복 실행
  ui.querySelectorAll(".bs-eq").forEach((el) => {
    // i를 0부터 시작하여 22보다 작을 동안 1씩 증가시키며 반복
    for (let i = 0; i < 22; i++) {
      // 이퀄라이저 막대로 사용할 i 태그 생성
      const b = document.createElement("i");
      // 반복 순서에 따라 막대 높이를 계산하고 CSS 변수 --h에 저장
      b.style.setProperty("--h", `${12 + ((i * 17 + i * i * 3) % 55)}px`);
      // 생성한 막대를 현재 이퀄라이저 요소에 추가
      el.append(b);
    }
  });

  // 현재 마우스를 올린 캐릭터를 저장할 변수 초기화
  let hovered = null;
  // 현재 클릭한 캐릭터를 저장할 변수 초기화
  let selected = null;

  // 04. 캐릭터 강조 및 정보창 제어
  // 전달받은 캐릭터의 영역과 마커를 강조하는 함수
  function paint(key) {
    // key가 있으면 해당 캐릭터의 모든 폴리곤을 배열로 저장
    // key가 없으면 빈 배열 저장
    const parts = key
      ? [...svg.querySelectorAll(`.char-poly[data-char="${key}"]`)]
      : [];
    // 첫 번째 폴리곤의 좌표를 첫 번째 클리핑 영역에 적용
    // 해당 폴리곤이 없으면 빈 문자열 적용
    hole1.setAttribute("points", parts[0]?.getAttribute("points") || "");
    // 두 번째 폴리곤의 좌표를 두 번째 클리핑 영역에 적용
    // 해당 폴리곤이 없으면 빈 문자열 적용
    hole2.setAttribute("points", parts[1]?.getAttribute("points") || "");
    // key가 있으면 is-lit 클래스 추가, 없으면 제거
    vivid.classList.toggle("is-lit", !!key);
    // 모든 마커를 찾아 현재 캐릭터와 일치하는 마커만 is-hot 클래스 추가
    // 일치하지 않는 마커에서는 is-hot 클래스 제거
    markers
      .querySelectorAll(".bs-marker")
      .forEach((m) => m.classList.toggle("is-hot", m.dataset.char === key));
  }

  // 호버 상태 갱신
  // 전달받은 캐릭터의 호버 상태를 변경하는 함수
  function hover(key) {
    // 조명이 켜져 있거나, 조명 전환 중이거나, 정보창이 열려 있는지 확인
    if (
      !$("body").hasClass("lights-off") ||
      $("body").hasClass("switching") ||
      $("body").hasClass("detail-open")
    ) {
      // 위 조건 중 하나라도 충족하면 함수 실행 중단
      return;
    }
    // 현재 호버한 캐릭터의 식별 이름 저장
    hovered = key;
    // 해당 캐릭터의 강조 효과 실행
    paint(key);
  }

  // 멤버 마커 생성 및 이벤트
  members.forEach(([key, name, x, y]) => {
    const g = make("g", {
      class: "bs-marker",
      transform: `translate(${x} ${y})`,
      // 마커가 어떤 캐릭터에 해당하는지 식별 정보 저장
      "data-char": key,
      // 보조 기술에서 해당 요소를 버튼으로 인식하도록 설정
      role: "button",
      // 초기 상태에서는 Tab 키로 선택되지 않도록 설정
      tabindex: "-1",
      // 보조 기술에서 읽을 마커의 설명 지정
      "aria-label": `${name} 정보 보기`,
    });

    // 마커의 클릭 영역, 원형 장식, 플러스, 체크 표시 및 이름표 생성
    g.innerHTML = `
      <rect
        class="bs-hit"
        x="-58"
        y="-30"
        width="116"
        height="86"
        rx="8"
      />

      <circle class="bs-pulse" r="24"/>

      <circle class="bs-ring" r="17"/>

      <path class="bs-plus" d="M-6 0H6 M0 -6V6"/>

      <path class="bs-check" d="M-6 0L-1 5L8 -5"/>

      <rect
        class="bs-name-bg"
        x="-52"
        y="24"
        width="104"
        height="23"
        rx="2"
      />

      <text class="bs-name" y="39">${name}</text>
    `;
    // 생성한 캐릭터 마커를 전체 마커 그룹에 추가
    markers.append(g);
    // 마커에 키보드 포커스가 들어오면 캐릭터 강조
    g.addEventListener("focus", () => hover(key));
    // 마커에서 키보드 포커스가 벗어나면 강조 해제 요청
    g.addEventListener("blur", () => hover(null));

    // 마커 선택
    // 마커를 선택했을 때 실행할 함수 생성
    const activate = () => {
      // 조명이 꺼져 있고 정보창이 열려 있지 않은지 확인
      if (
        document.body.classList.contains("lights-off") &&
        !document.body.classList.contains("detail-open")
      ) {
        // 해당 캐릭터의 첫 번째 폴리곤을 찾아 클릭 이벤트 실행
        $(svg.querySelector(`.char-poly[data-char="${key}"]`)).trigger("click");
      }
    };

    // 마커를 마우스로 클릭했을 때 실행
    g.addEventListener("click", (e) => {
      // 클릭 이벤트가 상위 요소로 전달되는 것을 방지
      e.stopPropagation();
      // 마커 선택 함수 실행
      activate();
    });

    // 마커에 포커스가 있는 상태에서 키보드를 눌렀을 때 실행
    g.addEventListener("keydown", (e) => {
      // 입력한 키가 Enter 또는 Space인지 확인
      if (e.key === "Enter" || e.key === " ") {
        // 스페이스바 스크롤 등의 기본 동작 방지
        e.preventDefault();
        // 마커 선택 함수 실행
        activate();
      }
    });
  });

  // 정보창 닫기
  // 상세 정보창을 닫고 선택 상태를 초기화하는 함수
  function closeDetailPanel() {
    $("body").removeClass("detail-open");
    $(".char-poly").removeClass("is-selected");
    // 두 마스크 폴리곤의 좌표를 비워 강조 영역 초기화
    $("#activeSpotHole, #activeSpotHoleSub").attr("points", "");

    // 정보창의 표시 상태 및 좌측 배치 클래스 제거
    // 보조 기술에서 정보창을 숨김 상태로 인식하도록 설정
    $("#infoPanel")
      .removeClass("is-visible align-left")
      .attr("aria-hidden", "true");
  }

  $("#closeInfo").on("click", function (event) {
    // 클릭 이벤트가 상위 요소로 전달되는 것을 방지
    event.stopPropagation();
    // 정보창 닫기 함수 실행
    closeDetailPanel();
  });

  // 05. 영상 및 음악 재생
  // 음량 값을 전달받아 영상과 음악을 재생하는 함수
  function playMedia(volume) {
    // 배경 동영상이 존재하고 재생이 멈춰 있는지 확인
    if (backVideo && backVideo.paused) {
      // 배경 동영상 재생 시도 및 재생 실패 시 별도 처리 생략
      backVideo.play().catch(function () {});
    }

    // 배경 음악 요소가 존재하는지 확인
    if (bgm) {
      // 전달받은 음량 값을 배경 음악에 적용
      bgm.volume = volume;
      // 배경 음악의 재생이 멈춰 있는지 확인
      if (bgm.paused) {
        // 배경 음악 재생 시도 및 재생 실패 시 별도 처리 생략
        bgm.play().catch(function () {});
      }
    }
  }

  // 문서까지 전달된 첫 번째 클릭 이벤트에서 한 번만 실행
  $(document).one("click", function () {
    // 조명이 꺼져 있으면 음량 20%, 켜져 있으면 75%로 미디어 재생
    playMedia($("body").hasClass("lights-off") ? 0.2 : 0.75);
  });

  // 06. 조명 ON/OFF
  // 조명 스위치를 클릭했을 때 실행
  $("#stageLightsSwitch").on("click", function (event) {
    // 클릭 이벤트가 상위 요소로 전달되는 것을 방지
    event.stopPropagation();
    // 열려 있는 상세 정보창 닫기 및 선택 상태 초기화
    closeDetailPanel();

    // body에 lights-off 클래스가 있으면 제거하고 없으면 추가
    $("body").toggleClass("lights-off");
    // 현재 조명이 꺼져 있는지 확인하여 true 또는 false로 저장
    const isOff = $("body").hasClass("lights-off");
    // 현재 조명 상태를 문자열로 변환하여 버튼의 접근성 속성에 적용
    $(this).attr("aria-pressed", String(isOff));

    $("body").removeClass("switching");

    // body의 너비를 읽어 브라우저의 레이아웃 계산을 강제로 실행
    // 동일한 CSS 애니메이션을 다시 실행하기 위한 처리
    void $("body")[0].offsetWidth;
    // 조명 전환 애니메이션 클래스 다시 추가
    $("body").addClass("switching");
    // 이전에 실행 중이던 조명 전환 타이머 취소
    clearTimeout(switchTimer);
    // 1400ms(1.4초) 후 실행할 타이머 생성 및 저장
    switchTimer = setTimeout(function () {
      $("body").removeClass("switching");
    }, 1400);
    // 조명이 꺼졌으면 음량 20%, 켜졌으면 75%로 설정
    playMedia(isOff ? 0.2 : 0.75);
  });

  // 07. 캐릭터 선택 및 정보창 표시
  // 캐릭터 폴리곤을 클릭했을 때 실행
  $(".char-poly").on("click", function (event) {
    // 클릭 이벤트가 상위 요소로 전달되는 것을 방지
    event.stopPropagation();
    // 조명이 켜져 있거나, 조명 전환 중이거나, 정보창이 열려 있는지 확인
    if (
      !$("body").hasClass("lights-off") ||
      $("body").hasClass("switching") ||
      $("body").hasClass("detail-open")
    ) {
      // 위 조건 중 하나라도 충족하면 클릭 함수 실행 중단
      return;
    }

    // 클릭한 폴리곤의 data-char 값을 가져와 캐릭터 식별 이름으로 저장
    const key = $(this).data("char");
    // 캐릭터 식별 이름에 해당하는 공연 정보 가져오기
    const info = charInfoData[key];
    // 해당 캐릭터의 정보가 존재하지 않으면 함수 실행 중단
    if (!info) return;

    // 선택 영역 초기화
    $(".char-poly").removeClass("is-selected");

    // 선택한 캐릭터 영역 적용
    // 모든 캐릭터 폴리곤의 기존 선택 상태 제거
    $(".char-poly").removeClass("is-selected");
    // 선택한 캐릭터와 동일한 data-char 값을 가진 모든 폴리곤 가져오기
    const parts = $(`.char-poly[data-char="${key}"]`);
    // 선택한 캐릭터의 모든 폴리곤에 선택 상태 클래스 추가
    parts.addClass("is-selected");
    // 첫 번째 폴리곤의 좌표를 첫 번째 마스크 영역에 적용
    // 좌표가 존재하지 않으면 빈 문자열 적용
    $("#activeSpotHole").attr("points", parts.eq(0).attr("points") || "");
    // 두 번째 폴리곤의 좌표를 두 번째 마스크 영역에 적용
    // 두 번째 폴리곤이 존재하지 않으면 빈 문자열 적용
    $("#activeSpotHoleSub").attr("points", parts.eq(1).attr("points") || "");
    // body에 정보창이 열려 있음을 나타내는 클래스 추가
    $("body").addClass("detail-open");

    // 공연 정보 적용
    // 선택한 캐릭터의 공연 정보 카테고리를 정보창에 표시
    $("#infoRole").text(info.role);
    // 선택한 캐릭터의 공연 정보 제목을 정보창에 표시
    $("#infoName").text(info.name);
    // 선택한 캐릭터의 공연 정보 부제목을 정보창에 표시
    $("#infoSub").text(info.sub);
    // 선택한 캐릭터의 상세 내용을 HTML 형태로 정보창에 삽입
    $("#infoDesc").html(info.desc);

    // 선택한 캐릭터 반대편에 정보창 배치
    // 선택한 캐릭터가 아리 또는 카이사라면 align-left 클래스 추가
    // 이블린 또는 아칼리라면 align-left 클래스 제거
    $("#infoPanel").toggleClass(
      "align-left",
      key === "ahri" || key === "kaisa",
    );

    // 정보창을 표시하고 보조 기술에서도 표시 상태로 인식하도록 설정
    $("#infoPanel").addClass("is-visible").attr("aria-hidden", "false");

    // 탐색 기록 갱신
    // 현재 선택한 캐릭터의 식별 이름 저장
    selected = key;

    // 선택한 캐릭터를 탐색 기록에 추가
    // Set 객체이므로 이미 탐색한 캐릭터는 중복 저장되지 않음
    visited.add(selected);
    // 선택한 캐릭터의 강조 효과 실행
    paint(selected);
    // 선택한 캐릭터의 마커를 찾아 탐색 완료 클래스 추가
    markers
      .querySelector(`[data-char="${selected}"]`)
      .classList.add("is-visited");

    // 탐색한 캐릭터 수와 전체 캐릭터 수를 진행도에 표시
    ui.querySelector(".bs-progress").textContent =
      `${visited.size} / ${members.length} DISCOVERED`;
  });

  // 08. 정보창 닫기 이벤트
  // 정보창 바깥 클릭 시 닫기
  // HTML 문서에서 클릭 이벤트가 발생했을 때 실행
  $(document).on("click", function (event) {
    // 정보창이 열려 있는지 확인
    // 클릭한 요소 또는 그 상위 요소가 정보창, 캐릭터, 조명 스위치에 해당하지 않는지 확인
    if (
      $("body").hasClass("detail-open") &&
      !$(event.target).closest("#infoPanel, .char-poly, .stage-switch-panel")
        .length
    ) {
      // 두 조건을 모두 충족하면 정보창 닫기
      closeDetailPanel();
    }
  });

  // ESC 키 입력 시 닫기
  // HTML 문서에서 키보드 입력이 발생했을 때 실행
  $(document).on("keydown", function (event) {
    // 입력한 키가 ESC이고 정보창이 열려 있는지 확인
    if (event.key === "Escape" && $("body").hasClass("detail-open")) {
      // 정보창 닫기 함수 실행
      closeDetailPanel();
    }
  });

  // 09. 마우스 호버 이벤트
  // SVG 영역 내부에서 마우스 등의 포인터가 움직일 때 실행
  svg.addEventListener("pointermove", function (e) {
    // 포인터가 위치한 요소부터 상위 요소까지 검색하여
    // 가장 가까운 캐릭터 마커 또는 폴리곤을 가져옴
    const target = e.target.closest(".bs-marker, .char-poly");
    // 대상 요소가 존재하면 data-char 값을 저장
    // 대상 요소가 존재하지 않으면 null 저장
    const key = target ? target.dataset.char : null;
    // 현재 포인터가 위치한 캐릭터와 이전 호버 캐릭터가 다른지 확인
    if (key !== hovered) {
      // 새로운 캐릭터의 호버 효과 실행
      hover(key);
    }
  });

  // 포인터가 SVG 영역 밖으로 벗어났을 때 실행
  svg.addEventListener("pointerleave", function () {
    // 캐릭터 식별 이름을 null로 전달하여 호버 강조 해제 요청
    hover(null);
  });

  // 10. 화면 상태 동기화
  // 현재 화면 상태에 맞춰 마커와 캐릭터 강조 상태를 갱신하는 함수
  const sync = () => {
    // 조명이 꺼져 있는지 확인하여 true 또는 false로 저장
    const off = $("body").hasClass("lights-off");
    // 정보창이 열려 있는지 확인하여 true 또는 false로 저장
    const detail = $("body").hasClass("detail-open");
    // 조명 전환 중인지 확인하여 true 또는 false로 저장
    const switching = $("body").hasClass("switching");
    // 모든 캐릭터 마커를 찾아 각각 반복 실행
    markers.querySelectorAll(".bs-marker").forEach((m) => {
      // 조명이 꺼져 있고 정보창이 닫혀 있으며 전환 중이 아닐 때
      // tabindex를 0으로 설정하여 Tab 키로 접근할 수 있도록 함
      // 그 외의 상태에서는 -1로 설정하여 Tab 키 접근 제한
      m.setAttribute("tabindex", off && !detail && !switching ? "0" : "-1");
    });

    // 조명이 켜져 있거나, 조명 전환 중이거나,
    // 정보창이 닫혀 있지만 선택 기록이 남아 있는지 확인
    if (!off || switching || (!detail && selected)) {
      // 선택한 캐릭터 기록 초기화
      selected = null;
      // 호버한 캐릭터 기록 초기화
      hovered = null;
      // 캐릭터 및 마커 강조 효과 해제
      paint(null);
    }
  };

  // body 요소의 속성 변경을 감지하는 MutationObserver 생성
  // 변경이 감지되면 sync 함수 실행
  new MutationObserver(sync).observe(document.body, {
    // HTML 요소의 속성 변경을 감지하도록 설정
    attributes: true,
    // 여러 속성 중 class 속성의 변경만 감지
    attributeFilter: ["class"],
  });
  // 페이지 초기 실행 시 화면 상태 동기화 함수 실행
  sync();
  // 문서 준비 완료 시 실행되는 jQuery 함수 종료
});

// 코드 및 기호	의미
// const	재할당할 수 없는 변수 선언
// let	재할당할 수 있는 변수 선언
// null	값이 없는 상태
// =	변수에 값을 대입
// ===	값과 자료형이 모두 같은지 비교
// !==	값 또는 자료형이 다른지 비교
// !	참과 거짓을 반대로 변경
// !!	값을 불리언(true 또는 false)으로 변환
// &&	AND, 두 조건 모두 충족
// \|\|	OR, 둘 중 하나의 조건 충족 또는 대체 값 사용
// ? A : B	조건이 참이면 A, 거짓이면 B
// ?.	대상이 존재할 때만 속성이나 메서드에 접근
// =>	화살표 함수
// ...	배열 등의 요소를 펼치는 전개 구문
// ${}	템플릿 리터럴 내부에 변수 또는 계산 결과 삽입
// %	나눗셈의 나머지
// ++	값을 1 증가
// return	값을 반환하거나 함수 실행 종료
// []	배열
// {}	객체 또는 코드 블록
// .length	배열이나 선택된 요소 등의 개수
// .size	Set 객체에 저장된 값의 개수
// this	해당 이벤트에서는 이벤트가 연결된 요소
