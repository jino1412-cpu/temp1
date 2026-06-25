/* ───────────────────────────────────────────────────────────────
   여행 사진 지도 - 메인 로직
   1) 사진 업로드 → 2) EXIF 에서 GPS 추출 → 3) 카카오맵에 마커 표시
   ─────────────────────────────────────────────────────────────── */

const els = {
  fileInput: document.getElementById("fileInput"),
  dropzone: document.getElementById("dropzone"),
  status: document.getElementById("status"),
  photoList: document.getElementById("photoList"),
  map: document.getElementById("map"),
  mapNotice: document.getElementById("mapNotice"),
};

let map = null; // 카카오 지도 객체
let geocoder = null; // 주소 변환기
let bounds = null; // 전체 마커를 담는 영역
let openInfoWindow = null; // 현재 열린 인포윈도우
let photoSeq = 0; // 사진 고유 id
const photos = []; // { id, name, url, lat, lng, marker, infoWindow }

/* ── 카카오 SDK 준비 ───────────────────────────────────────── */
function initWhenReady() {
  if (!window.KAKAO_JS_KEY || window.KAKAO_JS_KEY === "YOUR_KAKAO_JAVASCRIPT_KEY") {
    els.mapNotice.classList.remove("hidden");
    els.mapNotice.innerHTML =
      "카카오맵 키가 설정되지 않았습니다.<br><code>config.js</code> 의 " +
      "<code>KAKAO_JS_KEY</code> 에 발급받은 JavaScript 키를 넣어주세요.";
    return;
  }

  if (window.__kakaoSdkReady) {
    bootMap();
  } else {
    document.addEventListener("kakao-sdk-loaded", bootMap, { once: true });
  }
}

function bootMap() {
  kakao.maps.load(() => {
    map = new kakao.maps.Map(els.map, {
      center: new kakao.maps.LatLng(36.5, 127.8), // 대한민국 중심 근처
      level: 13,
    });
    geocoder = new kakao.maps.services.Geocoder();
    bounds = new kakao.maps.LatLngBounds();
    els.mapNotice.classList.add("hidden");

    // 빈 곳 클릭 시 인포윈도우 닫기
    kakao.maps.event.addListener(map, "click", () => {
      if (openInfoWindow) openInfoWindow.close();
    });
  });
}

/* ── 상태 표시 ─────────────────────────────────────────────── */
function setStatus(msg, isError = false) {
  if (!msg) {
    els.status.hidden = true;
    return;
  }
  els.status.hidden = false;
  els.status.textContent = msg;
  els.status.classList.toggle("error", isError);
}

/* ── 파일 처리 ─────────────────────────────────────────────── */
async function handleFiles(fileList) {
  const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
  if (files.length === 0) return;

  if (!map) {
    setStatus("지도가 아직 준비되지 않았습니다. 키 설정을 확인해주세요.", true);
    return;
  }

  setStatus(`사진 ${files.length}장 분석 중…`);
  let withGps = 0;

  for (const file of files) {
    try {
      const gps = await exifr.gps(file); // { latitude, longitude } 또는 undefined
      const photo = {
        id: ++photoSeq,
        name: file.name,
        url: URL.createObjectURL(file),
        lat: gps ? gps.latitude : null,
        lng: gps ? gps.longitude : null,
      };
      photos.push(photo);
      addPhotoToList(photo);
      if (gps) {
        addMarker(photo);
        withGps++;
      }
    } catch (err) {
      console.error("EXIF 읽기 실패:", file.name, err);
      const photo = {
        id: ++photoSeq,
        name: file.name,
        url: URL.createObjectURL(file),
        lat: null,
        lng: null,
      };
      photos.push(photo);
      addPhotoToList(photo);
    }
  }

  // 마커가 있으면 전체가 보이도록 지도 영역 맞춤
  const anyMarker = photos.some((p) => p.marker);
  if (anyMarker) map.setBounds(bounds);

  const noGps = files.length - withGps;
  setStatus(
    `완료: ${withGps}장 위치 표시${noGps ? `, ${noGps}장은 위치 정보 없음` : ""}`,
    withGps === 0
  );
}

/* ── 사진 목록 UI ──────────────────────────────────────────── */
function addPhotoToList(photo) {
  const li = document.createElement("li");
  li.className = "photo-item" + (photo.lat == null ? " no-gps" : "");

  const img = document.createElement("img");
  img.src = photo.url;
  img.alt = photo.name;
  img.loading = "lazy";

  const meta = document.createElement("div");
  meta.className = "photo-meta";

  const name = document.createElement("div");
  name.className = "photo-name";
  name.textContent = photo.name;
  meta.appendChild(name);

  if (photo.lat != null) {
    const coord = document.createElement("div");
    coord.className = "photo-coord";
    coord.textContent = `${photo.lat.toFixed(5)}, ${photo.lng.toFixed(5)}`;
    meta.appendChild(coord);

    // 주소 역지오코딩(가능하면 표시)
    fillAddress(photo, coord);

    li.addEventListener("click", () => focusPhoto(photo));
  } else {
    const badge = document.createElement("div");
    badge.className = "photo-badge";
    badge.textContent = "위치 정보 없음";
    meta.appendChild(badge);
  }

  li.appendChild(img);
  li.appendChild(meta);
  els.photoList.appendChild(li);
}

/* ── 마커 + 인포윈도우 ─────────────────────────────────────── */
function addMarker(photo) {
  const pos = new kakao.maps.LatLng(photo.lat, photo.lng);
  const marker = new kakao.maps.Marker({ position: pos, map });

  const infoWindow = new kakao.maps.InfoWindow({
    content: `<div class="iw"><img src="${photo.url}" alt="">
              <div class="iw-name">${escapeHtml(photo.name)}</div></div>`,
    removable: true,
  });

  kakao.maps.event.addListener(marker, "click", () => {
    if (openInfoWindow) openInfoWindow.close();
    infoWindow.open(map, marker);
    openInfoWindow = infoWindow;
  });

  photo.marker = marker;
  photo.infoWindow = infoWindow;
  bounds.extend(pos);
}

/* 목록에서 사진 클릭 → 해당 마커로 이동 + 인포윈도우 열기 */
function focusPhoto(photo) {
  if (!photo.marker) return;
  map.setLevel(5);
  map.panTo(photo.marker.getPosition());
  if (openInfoWindow) openInfoWindow.close();
  photo.infoWindow.open(map, photo.marker);
  openInfoWindow = photo.infoWindow;
}

/* 좌표 → 주소 변환 (성공 시 목록에 표시) */
function fillAddress(photo, coordEl) {
  if (!geocoder) return;
  geocoder.coord2Address(photo.lng, photo.lat, (result, status) => {
    if (status === kakao.maps.services.Status.OK && result[0]) {
      const a = result[0].address;
      if (a) coordEl.textContent = a.address_name;
    }
  });
}

/* ── 유틸 ──────────────────────────────────────────────────── */
function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

/* ── 이벤트 바인딩 ─────────────────────────────────────────── */
els.fileInput.addEventListener("change", (e) => {
  handleFiles(e.target.files);
  e.target.value = ""; // 같은 파일 재선택 허용
});

["dragenter", "dragover"].forEach((evt) =>
  els.dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    els.dropzone.classList.add("dragover");
  })
);
["dragleave", "drop"].forEach((evt) =>
  els.dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    els.dropzone.classList.remove("dragover");
  })
);
els.dropzone.addEventListener("drop", (e) => {
  if (e.dataTransfer && e.dataTransfer.files) handleFiles(e.dataTransfer.files);
});

initWhenReady();
