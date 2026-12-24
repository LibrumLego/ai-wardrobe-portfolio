const PERSONAL_STORAGE_KEY = 'wardrobe-a-state-v1';
const DEMO_STORAGE_KEY = 'wardrobe-a-demo-v1';
const MODE_STORAGE_KEY = 'wardrobe-a-mode-v1';
const DATABASE_NAME = 'wardrobe-a';
const DATABASE_VERSION = 1;
const DATABASE_STORE = 'app-state';

const LEGACY_DEMO_ITEM_IDS = new Set([
  'ivory-shirt', 'teal-cardigan', 'charcoal-slacks', 'cocoa-skirt',
  'mary-jane', 'burgundy-bag', 'cream-trench', 'cobalt-scarf', 'navy-dress'
]);

const garmentCategories = { top: '상의', bottom: '하의', dress: '원피스', outer: '아우터', acc: '잡화' };

const PRIMARY_COLORS = [
  '하얀색', '아이보리', '크림', '블랙', '회색', '차콜', '네이비',
  '블루', '스카이블루', '카키', '베이지', '브라운', '그린', '버건디'
];
const EXTRA_COLORS = [
  '백멜란지', '코발트', '민트', '카멜', '노랑', '주황', '빨강', '핑크', '라벤더', '보라', '실버'
];
const garmentColors = [...PRIMARY_COLORS, ...EXTRA_COLORS];
const garmentColorSwatches = {
  '하얀색': '#FFFDF7', '아이보리': '#F3EDDF', '크림': '#F5E1BD', '블랙': '#1F201F',
  '회색': '#999B9B', '차콜': '#4B4E4D', '네이비': '#202E4A', '블루': '#477DB3',
  '스카이블루': '#A5CBE7', '카키': '#808462', '베이지': '#CDB895', '브라운': '#825D45',
  '그린': '#527557', '버건디': '#712F38', '백멜란지': '#D7D7D1', '코발트': '#3158BD',
  '민트': '#9ED1BB', '카멜': '#B6895C', '노랑': '#EDC94F', '주황': '#E99345',
  '빨강': '#BD4E50', '핑크': '#DFA1AD', '라벤더': '#B8ADD8', '보라': '#805891', '실버': '#B9BEC3'
};
const LIGHT_COLORS = new Set(['하얀색', '아이보리', '크림', '백멜란지', '스카이블루', '민트', '베이지', '노랑', '핑크', '라벤더', '실버']);
const garmentSeasons = ['사계절', '봄', '여름', '가을', '겨울'];
const neutralColors = new Set(['하얀색', '아이보리', '크림', '블랙', '회색', '차콜', '백멜란지', '네이비', '베이지', '브라운', '카멜', '실버']);

function isoDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(days, base = new Date()) {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  return isoDate(d);
}

function sameMonthDate(daysAgo, base = new Date()) {
  const day = Math.max(1, base.getDate() - daysAgo);
  const d = new Date(base.getFullYear(), base.getMonth(), day);
  return isoDate(d);
}

function formatKoreanMonthDay(dateString) {
  if (!dateString) return '';
  const parts = String(dateString).split('-');
  if (parts.length !== 3) return dateString;
  return `${Number(parts[1])}월 ${Number(parts[2])}일`;
}

function defaultState() {
  return {
    version: 6,
    onboardingSeen: false,
    items: [],
    wearLogs: [],
    savedOutfits: [],
    recommendationFeedback: {},
    styleProfile: { configured: false, height: 165, weight: 55, silhouette: '균형 잡힌 비율', preference: '편안하고 단정한 실루엣' },
    tasteProfile: { completed: false, styles: [], staples: [], priorities: [] },
    aiUsage: { date: isoDate(), chat: 0, image: 0, trend: 0 },
    shopping: null,
    chatMessages: []
  };
}

function createDemoState(selectedTaste = null) {
  const now = new Date();
  const d1 = sameMonthDate(2, now);
  const d2 = sameMonthDate(6, now);
  const d3 = sameMonthDate(10, now);
  const rediscoveryDate = addDays(-42, now);

  const demoItems = [
    { id: 'sample-11', name: '아이보리 포켓 셔츠', shortName: '아이보리 포켓 셔츠', type: 'top', color: '아이보리', season: '사계절', photo: 'demo/item-11.jpg', favorite: true, status: 'owned', memo: '포켓 디테일이 단정해서 출근·주말 모두 자주 입어요.', wornCount: 4, lastWornAt: d2, createdAt: addDays(-1, now), deletedAt: null, tags: ['셔츠', '기본템'] },
    { id: 'sample-28', name: '진청 스트레이트 데님', shortName: '진청 스트레이트 데님', type: 'bottom', color: '네이비', season: '사계절', photo: 'demo/item-28.jpg', favorite: true, status: 'owned', memo: '일자 핏이 깔끔해 셔츠와 재킷 모두 잘 어울려요.', wornCount: 5, lastWornAt: d2, createdAt: addDays(-2, now), deletedAt: null, tags: ['데님', '일자핏'] },
    { id: 'sample-66', name: '검정 테일러드 재킷', shortName: '검정 테일러드 재킷', type: 'outer', color: '블랙', season: '봄', photo: 'demo/item-66.jpg', favorite: true, status: 'owned', memo: '어깨선이 깔끔한 기본 출근 재킷이에요.', wornCount: 3, lastWornAt: d2, createdAt: addDays(-3, now), deletedAt: null, tags: ['재킷', '출근'] },
    { id: 'sample-80', name: '짙은 갈색 끈 구두', shortName: '짙은 갈색 끈 구두', type: 'acc', color: '브라운', season: '사계절', photo: 'demo/item-80.jpg', favorite: false, status: 'owned', memo: '오래 걸어도 편하고 어떤 바지에도 무난해요.', wornCount: 4, lastWornAt: d2, createdAt: addDays(-4, now), deletedAt: null, tags: ['구두', '스웨이드'] },
    { id: 'sample-22', name: '카키 플리츠 스커트', shortName: '카키 플리츠 스커트', type: 'bottom', color: '카키', season: '가을', photo: 'demo/item-22.jpg', favorite: false, status: 'owned', memo: '주름이 자연스럽게 잡히는 미디 스커트예요.', wornCount: 2, lastWornAt: rediscoveryDate, createdAt: addDays(-5, now), deletedAt: null, tags: ['스커트', '플리츠'] },
    { id: 'sample-46', name: '네이비 브이넥 원피스', shortName: '네이비 브이넥 원피스', type: 'dress', color: '네이비', season: '여름', photo: 'demo/item-46.jpg', favorite: true, status: 'owned', memo: '단독으로 입기 좋고 목선이 시원해 보여요.', wornCount: 2, lastWornAt: d1, createdAt: addDays(-6, now), deletedAt: null, tags: ['원피스'] },
    { id: 'sample-83', name: '검정 뉴스보이 캡', shortName: '검정 뉴스보이 캡', type: 'acc', color: '블랙', season: '가을', photo: 'demo/item-83.jpg', favorite: false, status: 'owned', memo: '단순한 조합에 포인트가 되는 가죽 모자예요.', wornCount: 2, lastWornAt: d1, createdAt: addDays(-7, now), deletedAt: null, tags: ['모자', '포인트'] },
    { id: 'sample-67', name: '크림 싱글 재킷', shortName: '크림 싱글 재킷', type: 'outer', color: '크림', season: '봄', photo: 'demo/item-67.jpg', favorite: false, status: 'owned', memo: '밝은 톤으로 기분 전환할 때 꺼내 입는 재킷이에요.', wornCount: 1, lastWornAt: d3, createdAt: addDays(-8, now), deletedAt: null, tags: ['재킷', '크림'] },
    { id: 'sample-76', name: '네이비 롱 코트', shortName: '네이비 롱 코트', type: 'outer', color: '네이비', season: '겨울', photo: 'demo/item-76.jpg', favorite: false, status: 'owned', memo: '겨울에 가장 자주 손이 가는 기본 롱 코트예요.', wornCount: 2, lastWornAt: d3, createdAt: addDays(-9, now), deletedAt: null, tags: ['코트', '겨울'] },
    { id: 'sample-41', name: '검정 도트 원피스', shortName: '검정 도트 원피스', type: 'dress', color: '블랙', season: '여름', photo: 'demo/item-41.jpg', favorite: false, status: 'owned', memo: '약속이나 모임 있을 때 크림 재킷과 맞춰 입어요.', wornCount: 1, lastWornAt: addDays(-24, now), createdAt: addDays(-10, now), deletedAt: null, tags: ['원피스', '격식'] },
    { id: 'sample-14', name: '카키 긴팔 티셔츠', shortName: '카키 긴팔 티셔츠', type: 'top', color: '카키', season: '가을', photo: 'demo/item-14.jpg', favorite: false, status: 'owned', memo: '차분한 카키 톤이라 편하게 입기 좋아요.', wornCount: 2, lastWornAt: d3, createdAt: addDays(-11, now), deletedAt: null, tags: ['긴팔', '일상'] },
    { id: 'sample-03', name: '하늘색 프린트 티셔츠', shortName: '하늘색 프린트 티셔츠', type: 'top', color: '스카이블루', season: '여름', photo: 'demo/item-03.jpg', favorite: false, status: 'owned', memo: '진청 데님과 함께 가볍게 입기 좋은 티셔츠예요.', wornCount: 1, lastWornAt: addDays(-21, now), createdAt: addDays(-12, now), deletedAt: null, tags: ['티셔츠', '여름'] }
  ];

  const taste = selectedTaste && (selectedTaste.styles?.length || selectedTaste.staples?.length || selectedTaste.priorities?.length)
    ? { completed: true, ...selectedTaste }
    : { completed: true, styles: ['미니멀', '클래식'], staples: ['셔츠·니트', '데님·슬랙스'], priorities: ['단정함'] };

  return {
    ...defaultState(),
    onboardingSeen: true,
    items: demoItems,
    savedOutfits: [
      {
        id: 'sample-outfit-weekend-navy',
        title: '주말의 네이비',
        occasion: '직접 만든 코디',
        itemIds: ['sample-46', 'sample-83'],
        favorite: true,
        createdAt: d1
      }
    ],
    wearLogs: [
      { id: 'sample-wear-3', date: d3, itemIds: ['sample-14', 'sample-28', 'sample-76'], outfitTitle: '차분한 카키와 네이비 코트' },
      { id: 'sample-wear-2', date: d2, itemIds: ['sample-11', 'sample-28', 'sample-66', 'sample-80'], outfitTitle: '흰 셔츠와 짙은 데님' },
      { id: 'sample-wear-1', date: d1, itemIds: ['sample-46', 'sample-83'], outfitTitle: '주말의 네이비' }
    ],
    tasteProfile: taste,
    shopping: {
      name: '회색 재킷',
      photo: 'demo/shop-63.jpg',
      price: null,
      url: '',
      decision: '고민 중',
      remindAt: addDays(3, now)
    }
  };
}

const DEMO_CURATED_OUTFITS = {
  출근: [
    { itemIds: ['sample-11', 'sample-28', 'sample-66', 'sample-80'], title: '흰 셔츠와 짙은 데님', reason: '검은 재킷으로 어깨선을 잡고, 갈색 구두로 마무리했어요.' },
    { itemIds: ['sample-11', 'sample-22', 'sample-80'], title: '아이보리 셔츠와 카키 스커트', reason: '오래 쉬었던 카키 플리츠 스커트를 밝은 셔츠와 단정하게 맞췄어요.' },
    { itemIds: ['sample-14', 'sample-28', 'sample-76', 'sample-80'], title: '카키 긴팔과 네이비 코트', reason: '어두운 코트와 진청 데님으로 세로선을 차분하게 정돈했어요.' }
  ],
  데이트: [
    { itemIds: ['sample-46', 'sample-80'], title: '네이비 원피스와 갈색 구두', reason: '단정한 네이비 원피스에 따뜻한 갈색 구두로 균형을 맞췄어요.' },
    { itemIds: ['sample-11', 'sample-22', 'sample-67'], title: '크림 재킷과 플리츠 스커트', reason: '밝은 상의와 크림 재킷으로 부드러운 인상을 만들었어요.' },
    { itemIds: ['sample-46', 'sample-83'], title: '주말의 네이비', reason: '원피스 한 벌에 검정 뉴스보이 캡으로 가벼운 포인트를 줬어요.' }
  ],
  일상: [
    { itemIds: ['sample-03', 'sample-28', 'sample-83'], title: '가볍게 입는 주말 데님', reason: '하늘색 티셔츠와 진청 데님에 검정 모자로 포인트를 줬어요.' },
    { itemIds: ['sample-14', 'sample-28', 'sample-80'], title: '차분한 카키 데님', reason: '편안한 긴팔 티셔츠와 데님으로 부담 없이 움직이기 좋아요.' },
    { itemIds: ['sample-11', 'sample-28', 'sample-83'], title: '단정한 주말 셔츠', reason: '아이보리 셔츠에 모자를 더해 깔끔하면서도 편하게 입어요.' }
  ],
  격식: [
    { itemIds: ['sample-41', 'sample-67', 'sample-80'], title: '검정 원피스와 크림 재킷', reason: '크림 재킷으로 밝은 대비를 만들고 갈색 구두로 차분하게 정돈했어요.' },
    { itemIds: ['sample-11', 'sample-28', 'sample-66', 'sample-80'], title: '흰 셔츠와 짙은 데님', reason: '검정 테일러드 재킷을 중심으로 단정한 실루엣을 잡았어요.' },
    { itemIds: ['sample-46', 'sample-76', 'sample-80'], title: '네이비 톤온톤 조합', reason: '원피스와 롱 코트의 톤을 맞춰 정돈된 느낌을 줬어요.' }
  ]
};

function normalizeState(parsed) {
  if (![1, 2, 3, 4, 5, 6].includes(parsed?.version) || !Array.isArray(parsed.items)) return defaultState();
  const hadLegacyDemo = parsed.items.some(item => LEGACY_DEMO_ITEM_IDS.has(item.id));
  const trashExpiry = Date.now() - (30 * 24 * 60 * 60 * 1000);
  const items = parsed.items.filter(item =>
    !LEGACY_DEMO_ITEM_IDS.has(item.id) &&
    (!item.deletedAt || Number.isNaN(new Date(item.deletedAt).getTime()) || new Date(item.deletedAt).getTime() >= trashExpiry)
  );
  const retainedIds = new Set(items.map(item => item.id));
  const savedOutfits = (parsed.savedOutfits || [])
    .map(outfit => ({ ...outfit, itemIds: (outfit.itemIds || []).filter(id => retainedIds.has(id)) }))
    .filter(outfit => outfit.itemIds.length >= 2);
  const shopping = hadLegacyDemo ? null : (parsed.shopping || null);
  return {
    ...defaultState(),
    ...parsed,
    version: 6,
    items,
    savedOutfits,
    shopping,
    styleProfile: { ...defaultState().styleProfile, ...(parsed.styleProfile || {}) },
    tasteProfile: { ...defaultState().tasteProfile, ...(parsed.tasteProfile || {}) },
    aiUsage: { ...defaultState().aiUsage, ...(parsed.aiUsage || {}) },
    wearLogs: (parsed.wearLogs || []).filter(log => log.itemIds?.some(id => retainedIds.has(id))),
    chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages.slice(-12) : []
  };
}

let databasePromise;
function openDatabase() {
  if (databasePromise) return databasePromise;
  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(DATABASE_STORE)) {
        request.result.createObjectStore(DATABASE_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return databasePromise;
}

async function readKey(key) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const req = db.transaction(DATABASE_STORE, 'readonly').objectStore(DATABASE_STORE).get(key);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
  });
}

async function writeKey(key, value) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DATABASE_STORE, 'readwrite');
    tx.objectStore(DATABASE_STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

let workspaceMode = 'personal'; // 'demo' | 'personal'
let demoDirty = false;
let personalState = defaultState();
let demoState = null;
let state = personalState;

let toastTimer;
let activeTab = 'home';
let activeFilter = 'all';
let detailItemId = null;
let detailReturnScroll = 0;
let sortMode = 'recent';
let advancedFilters = { season: 'all', status: 'active', favorite: false };
let outfitContext = { occasion: '출근', index: 0, focusItemId: null };
let newItemPhoto = null;
let newItemAnalysis = null;
let pendingAiSuggestion = null;
let colorPickerExpanded = false;
let lastSavedAt = null;
let autosavePending = false;
let persistQueue = Promise.resolve();

const appEl = document.getElementById('app');
const pages = [...document.querySelectorAll('.page')];
const tabs = [...document.querySelectorAll('.tab')];
const pageScroll = document.getElementById('pageScroll');
const toast = document.getElementById('toast');
const closetSearch = document.getElementById('closetSearch');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const sheetBackdrop = document.getElementById('sheetBackdrop');
const utilityBackdrop = document.getElementById('utilityBackdrop');
const utilityContent = document.getElementById('utilityContent');
const utilityFooter = document.getElementById('utilityFooter');
const cameraArea = document.getElementById('cameraArea');
const saveNewItem = document.getElementById('saveNewItem');
const saveAndAdd = document.getElementById('saveAndAdd');
const detailOverlay = document.getElementById('detailOverlay');
const photoZoomBackdrop = document.getElementById('photoZoomBackdrop');
const photoZoomImg = document.getElementById('photoZoomImg');
const accessOverlay = document.getElementById('accessOverlay');
const accessMessage = document.getElementById('accessMessage');
const welcomeOverlay = document.getElementById('welcomeOverlay');

let appInitialized = false;

function currentStorageKey() {
  return workspaceMode === 'demo' ? DEMO_STORAGE_KEY : PERSONAL_STORAGE_KEY;
}

function updateAutosaveStatus() {
  const status = document.getElementById('autosaveStatus');
  if (!status) return;
  if (autosavePending) { status.textContent = '자동 저장 중…'; return; }
  status.textContent = lastSavedAt
    ? `자동 저장됨 · ${new Date(lastSavedAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}`
    : '자동 저장 켜짐';
}

function persist(markDirty = true) {
  if (workspaceMode === 'demo') {
    demoState = state;
    if (markDirty) demoDirty = true;
  } else {
    personalState = state;
  }
  const key = currentStorageKey();
  const snapshot = JSON.parse(JSON.stringify(state));
  const modeMeta = { mode: workspaceMode, demoDirty };
  autosavePending = true;
  updateAutosaveStatus();
  persistQueue = persistQueue.catch(() => undefined).then(async () => {
    await writeKey(key, snapshot);
    await writeKey(MODE_STORAGE_KEY, modeMeta);
    lastSavedAt = Date.now();
    autosavePending = false;
    updateAutosaveStatus();
  }).catch(error => {
    showToast('저장 공간이 부족해요. 사진을 줄이거나 백업 후 정리해 주세요.');
    console.error(error);
  });
  return persistQueue;
}

function commitAndRender(markDirty = true) {
  persist(markDirty);
  renderAll();
}

setInterval(() => { if (autosavePending) persist(false); }, 30000);
window.addEventListener('pagehide', () => { if (autosavePending) persist(false); });

async function hydrateState() {
  let storedPersonal = await readKey(PERSONAL_STORAGE_KEY);
  if (!storedPersonal) {
    try {
      const legacy = localStorage.getItem(PERSONAL_STORAGE_KEY);
      if (legacy) {
        storedPersonal = JSON.parse(legacy);
        await writeKey(PERSONAL_STORAGE_KEY, normalizeState(storedPersonal));
        localStorage.removeItem(PERSONAL_STORAGE_KEY);
      }
    } catch (err) {
      console.warn('기존 저장 데이터를 옮기지 못했습니다.', err);
    }
  }
  personalState = normalizeState(storedPersonal);
  const storedDemo = await readKey(DEMO_STORAGE_KEY);
  demoState = storedDemo ? normalizeState(storedDemo) : null;
  const modeMeta = await readKey(MODE_STORAGE_KEY);
  workspaceMode = modeMeta?.mode === 'demo' && demoState ? 'demo' : 'personal';
  demoDirty = Boolean(modeMeta?.demoDirty);
  state = workspaceMode === 'demo' ? demoState : personalState;
  lastSavedAt = (storedPersonal || storedDemo) ? Date.now() : null;
  updateAutosaveStatus();
}

const AI_DAILY_LIMITS = { chat: 12, image: 12, trend: 2 };
function currentAiUsage() {
  if (!state.aiUsage || state.aiUsage.date !== isoDate()) {
    state.aiUsage = { date: isoDate(), chat: 0, image: 0, trend: 0 };
  }
  return state.aiUsage;
}
function reserveAiUse(kind) {
  const usage = currentAiUsage();
  if (usage[kind] >= AI_DAILY_LIMITS[kind]) return false;
  usage[kind] += 1;
  persist(false);
  return true;
}

function uid(prefix) { return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[ch]);
}

function setPressed(button, on, className = 'active') {
  button.classList.toggle(className, on);
  button.setAttribute('aria-pressed', String(on));
}

function clearToast() {
  clearTimeout(toastTimer);
  toast.classList.remove('show');
  if (toast.parentElement !== appEl) pageScroll.before(toast);
}

function showToast(message) {
  clearToast();
  // Reserve a row above the active sheet's footer, including multi-line actions.
  const sheet = !utilityBackdrop.hidden ? utilityBackdrop : !sheetBackdrop.hidden ? sheetBackdrop : null;
  if (sheet) sheet.querySelector('.sheet-footer').before(toast);
  toast.textContent = message;
  toast.classList.add('show');
  toastTimer = setTimeout(clearToast, 2000);
}

function localPreview() { return ['localhost', '127.0.0.1'].includes(location.hostname); }
function showAccessGate(message = '') {
  accessOverlay.classList.remove('hidden');
  if (message) accessMessage.textContent = message;
}

async function checkAccess() {
  if (localPreview()) { accessOverlay.classList.add('hidden'); return true; }
  try {
    const response = await fetch('/api/access', { credentials: 'same-origin', cache: 'no-store' });
    if (response.ok) { accessOverlay.classList.add('hidden'); return true; }
    accessMessage.textContent = response.status === 503
      ? '접속 보호를 준비하고 있어요. 잠시 후 다시 열어 주세요.'
      : '함께 보낸 접속 코드를 입력해 주세요.';
  } catch {
    accessMessage.textContent = '인터넷에 연결한 뒤 다시 열어 주세요.';
  }
  showAccessGate();
  return false;
}

function updateDateLabels() {
  const now = new Date();
  const month = now.getMonth() + 1;
  const season = [12, 1, 2].includes(month) ? '겨울' : [3, 4, 5].includes(month) ? '봄' : [6, 7, 8].includes(month) ? '여름' : '가을';
  const label = `${month}월 ${now.getDate()}일 · ${season}`;
  document.getElementById('todayLabel').textContent = label;
  document.getElementById('todayLabelEmpty').textContent = label;
  document.getElementById('recordMonthEn').textContent = `${month}월`;
  document.getElementById('recordYearLabel').textContent = now.getFullYear();
  document.getElementById('recordWearMonthLabel').textContent = `${month}월 착용일`;
}

async function initializeApp() {
  if (appInitialized) return;
  await hydrateState();
  updateDateLabels();
  const showOnboarding = workspaceMode === 'personal' && !personalState.onboardingSeen && personalState.items.length === 0;
  welcomeOverlay.classList.toggle('hidden', !showOnboarding);
  renderAll();
  appInitialized = true;
}

/* ============================================================
   IMAGE RENDERING WITH EXPLICIT ERROR FALLBACK
   ============================================================ */

function renderPhotoImg(container, src, alt) {
  container.replaceChildren();
  if (!src) {
    const fb = document.createElement('div');
    fb.className = 'photo-fallback';
    fb.textContent = '사진 없음';
    container.append(fb);
    return;
  }
  const img = document.createElement('img');
  img.alt = alt || '의류 사진';
  img.decoding = 'async';
  img.src = src;
  img.addEventListener('error', () => {
    container.replaceChildren();
    const fb = document.createElement('div');
    fb.className = 'photo-fallback';
    const msg = document.createElement('span');
    msg.textContent = '사진을 불러오지 못했어요';
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'photo-retry-btn';
    retry.textContent = '다시 시도';
    retry.addEventListener('click', event => {
      event.stopPropagation();
      const sep = src.includes('?') ? '&' : '?';
      renderPhotoImg(container, src.startsWith('data:') ? src : `${src}${sep}r=${Date.now()}`, alt);
    });
    fb.append(msg, retry);
    container.append(fb);
  });
  container.append(img);
}

/* ============================================================
   SHARED LOOKBOOK GRID (2 / 3 / 4+ PIECES)
   ============================================================ */

function orderItemsForLookbook(items) {
  if (items.length === 3) {
    const priority = item => item.type === 'dress' ? 0 : item.type === 'bottom' ? 1 : item.type === 'outer' ? 2 : 3;
    const sorted = [...items].sort((a, b) => priority(a) - priority(b));
    return sorted;
  }
  if (items.length >= 4) {
    const topOrDress = items.find(i => i.type === 'top' || i.type === 'dress');
    const outer = items.find(i => i.type === 'outer' && i !== topOrDress);
    const bottom = items.find(i => i.type === 'bottom' && i !== topOrDress && i !== outer);
    const acc = items.find(i => i.type === 'acc' && i !== topOrDress && i !== outer && i !== bottom);
    const placed = [topOrDress, outer, bottom, acc].filter(Boolean);
    const remaining = items.filter(i => !placed.includes(i));
    return [...placed, ...remaining];
  }
  return items;
}

function garmentCaption(item) {
  const caption = document.createElement('span');
  caption.className = 'item-meta';
  const details = document.createElement('span');
  details.className = 'item-meta-line';
  const dot = document.createElement('i');
  dot.className = 'color-mini-dot';
  dot.setAttribute('aria-hidden', 'true');
  dot.style.setProperty('--dot-color', garmentColorSwatches[item.color] || 'transparent');
  const season = document.createElement('span');
  season.className = 'item-season';
  season.textContent = item.season ? ` · ${item.season}` : '';
  details.append(dot, item.color || garmentCategories[item.type] || '', season);
  const name = document.createElement('span');
  name.className = 'item-name-row';
  name.textContent = item.shortName || item.name;
  caption.append(details, name);
  return caption;
}

function renderLookbookGrid(container, items, options = {}) {
  const { interactive = true, compact = false, onShowAll = null } = options;
  container.replaceChildren();
  const valid = items.filter(Boolean);
  if (valid.length < 2) return;

  const orderedItems = orderItemsForLookbook(valid);
  const displayItems = orderedItems.slice(0, 4);
  const countClass = displayItems.length === 2 ? 'count-2' : displayItems.length === 3 ? 'count-3' : 'count-4';

  const grid = document.createElement('div');
  grid.className = `lookbook-grid ${countClass}`;

  displayItems.forEach(item => {
    const tile = interactive ? document.createElement('button') : document.createElement('div');
    tile.className = `lookbook-tile${item.type === 'acc' ? ' is-acc' : ''}`;
    tile.classList.toggle('is-long', item.type === 'bottom' || item.type === 'dress');
    if (interactive) {
      tile.type = 'button';
      tile.setAttribute('aria-label', `${item.name} 상세 보기`);
      tile.addEventListener('click', () => openDetail(item.id));
    }
    if (displayItems.length === 2) {
      const photo = document.createElement('span');
      photo.className = 'photo-frame true-color';
      renderPhotoImg(photo, item.photo, item.name);
      tile.append(photo, garmentCaption(item));
    } else {
      renderPhotoImg(tile, item.photo, item.name);
    }
    grid.append(tile);
  });

  container.append(grid);

  if (!compact && orderedItems.length > 4) {
    const moreBtn = document.createElement('button');
    moreBtn.type = 'button';
    moreBtn.className = 'lookbook-overflow-link';
    moreBtn.textContent = `외 ${orderedItems.length - 4}벌 · 전체 보기`;
    moreBtn.addEventListener('click', () => {
      if (onShowAll) onShowAll(orderedItems);
    });
    container.append(moreBtn);
  }
}

function renderLookbookGapCard(container, occasion) {
  container.replaceChildren();
  const gap = getWardrobeGap(occasion);
  const card = document.createElement('div');
  card.className = 'lookbook-gap-card';
  const heading = document.createElement('strong');
  heading.textContent = gap ? `${gap}${gap.endsWith('의') ? '가' : '이'} 필요해요` : '다른 조합을 만들 옷이 부족해요';
  const desc = document.createElement('p');
  desc.textContent = gap
    ? '옷을 더 등록하면 함께 입을 조합을 찾아드려요.'
    : '‘별로예요’를 누른 조합은 제외했어요. 옷을 더 등록하거나 직접 코디를 만들어 보세요.';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn-secondary';
  btn.textContent = '＋ 옷 추가하기';
  btn.addEventListener('click', () => openAddSheet(true));
  const owned = ownedItems();
  if (owned.length === 1) {
    const photo = document.createElement('div');
    photo.className = 'photo-frame';
    renderPhotoImg(photo, owned[0].photo, owned[0].name);
    card.append(photo);
  }
  const copy = document.createElement('div');
  copy.append(heading, desc, btn);
  card.append(copy);
  container.append(card);
}

/* ============================================================
   WARDROBE LOGIC & RECOMMENDATIONS
   ============================================================ */

function activeItems() { return state.items.filter(item => !item.deletedAt); }
function ownedItems() { return activeItems().filter(item => item.status === 'owned'); }

function daysSince(dateString) {
  if (!dateString) return null;
  const parts = String(dateString).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.max(0, Math.round((todayStart - target) / 86400000));
}

function recommendationKey(outfit, occasion = outfitContext.occasion) {
  return `${occasion}-${[...(outfit?.itemIds || [])].sort().join('|') || 'empty'}`;
}

function outfitFeedbackValue(outfit, occasion = outfitContext.occasion) {
  const feedback = state.recommendationFeedback?.[recommendationKey(outfit, occasion)];
  return typeof feedback === 'string' ? feedback : feedback?.value;
}

function itemScore(item, occasion) {
  const occasionWeight = { 출근: ['outer', 'bottom'], 데이트: ['dress', 'acc'], 일상: ['top', 'bottom'], 격식: ['outer', 'dress'] }[occasion] || [];
  return (item.favorite ? 3 : 0) + (occasionWeight.includes(item.type) ? 2 : 0) + Math.min(2, Math.floor((daysSince(item.lastWornAt) || 0) / 30));
}

function ordered(items, occasion) {
  return [...items].sort((a, b) => itemScore(b, occasion) - itemScore(a, occasion) || a.name.localeCompare(b.name, 'ko'));
}

function colourScore(items) {
  const colors = items.map(item => item.color).filter(Boolean);
  if (colors.length < 2) return 0;
  const neutralCount = colors.filter(color => neutralColors.has(color)).length;
  if (neutralCount === colors.length || neutralCount >= 1) return 2;
  return new Set(colors).size === 1 ? 1 : 0;
}

function outfitTitle(items, occasion, index) {
  const first = items[0]?.shortName || items[0]?.name || '';
  const second = items[1]?.shortName || items[1]?.name || '';
  if (first && second && first.length <= 11 && second.length <= 11) {
    return `${first}와 ${second}`;
  }
  const colors = [...new Set(items.slice(0, 2).map(item => item.color).filter(Boolean))];
  const endings = { 출근: '단정한 조합', 데이트: '차분한 포인트', 일상: '편안한 조합', 격식: '정돈된 실루엣' };
  return colors.length > 1 ? `${colors.join(' · ')} ${endings[occasion] || '조합'}` : `${occasion} ${index + 1}번째 조합`;
}

function outfitReason(items, occasion) {
  const dormant = items.find(item => (daysSince(item.lastWornAt) || 0) >= 30);
  const names = items.slice(0, 3).map(item => item.shortName || item.name).join(' · ');
  if (dormant) {
    return `오래 쉬었던 ${dormant.shortName || dormant.name}을(를) 포함해 ${names} 조합으로 골랐어요.`;
  }
  return `${names} 조합으로 ${occasion} 일정에 어울리게 정돈했어요.`;
}

function getWardrobeGap(occasion = outfitContext.occasion) {
  const owned = ownedItems();
  const tops = owned.filter(i => i.type === 'top');
  const bottoms = owned.filter(i => i.type === 'bottom');
  const dresses = owned.filter(i => i.type === 'dress');
  const layers = owned.filter(i => i.type === 'outer' || i.type === 'acc');
  if (tops.length && bottoms.length) return null;
  if (dresses.length && layers.length) return null;
  if (!owned.length) return '상의와 하의';
  if (tops.length && !bottoms.length) return '하의 한 벌';
  if (bottoms.length && !tops.length) return '상의 한 벌';
  if (dresses.length) return '아우터나 잡화 한 점';
  return occasion === '격식' ? '상의와 하의' : '상의와 하의';
}

function getRecommendations(occasion = outfitContext.occasion, focusItemId = null) {
  const owned = ownedItems();
  const ownedById = new Map(owned.map(i => [i.id, i]));
  const choices = [];
  const seenKeys = new Set();

  const tryAdd = (pieces, customTitle = null, customReason = null, priorityBoost = 0) => {
    const unique = [...new Map(pieces.filter(Boolean).map(i => [i.id, i])).values()];
    if (unique.length < 2) return;
    if (focusItemId && !unique.some(i => i.id === focusItemId)) return;
    const key = `${occasion}-${[...unique.map(i => i.id)].sort().join('|')}`;
    if (seenKeys.has(key)) return;
    const candidate = {
      itemIds: unique.map(i => i.id),
      title: customTitle || outfitTitle(unique, occasion, choices.length),
      reason: customReason || outfitReason(unique, occasion),
      occasion
    };
    if (outfitFeedbackValue(candidate, occasion) === 'dislike') return;
    candidate.score = priorityBoost
      + unique.reduce((sum, i) => sum + itemScore(i, occasion), 0)
      + colourScore(unique)
      + (outfitFeedbackValue(candidate, occasion) === 'like' ? 8 : 0);
    seenKeys.add(key);
    choices.push(candidate);
  };

  // Curated demo looks first when all pieces exist & are owned
  const curated = DEMO_CURATED_OUTFITS[occasion] || [];
  curated.forEach((entry, idx) => {
    const pieces = entry.itemIds.map(id => ownedById.get(id));
    if (pieces.every(Boolean)) {
      tryAdd(pieces, entry.title, entry.reason, 40 - idx * 5);
    }
  });

  // Also include rediscovery curated look if focused on sample-22
  if (focusItemId === 'sample-22') {
    const pieces = ['sample-11', 'sample-22', 'sample-80'].map(id => ownedById.get(id));
    if (pieces.every(Boolean)) {
      tryAdd(pieces, '아이보리 셔츠와 카키 스커트', '42일 동안 쉬었던 카키 플리츠 스커트를 아이보리 셔츠와 갈색 구두로 맞췄어요.', 60);
    }
  }

  const tops = ordered(owned.filter(i => i.type === 'top'), occasion);
  const bottoms = ordered(owned.filter(i => i.type === 'bottom'), occasion);
  const dresses = ordered(owned.filter(i => i.type === 'dress'), occasion);
  const outers = ordered(owned.filter(i => i.type === 'outer'), occasion);
  const accs = ordered(owned.filter(i => i.type === 'acc'), occasion);

  tops.forEach((top, ti) => {
    bottoms.forEach((bottom, bi) => {
      const acc = accs[(ti + bi) % Math.max(1, accs.length)];
      const outer = (occasion === '출근' || occasion === '격식') ? outers[(ti + bi) % Math.max(1, outers.length)] : null;
      tryAdd([top, bottom, outer, acc]);
      if (focusItemId && (top.id === focusItemId || bottom.id === focusItemId)) {
        tryAdd([top, bottom, acc]);
      }
    });
  });

  dresses.forEach((dress, di) => {
    const acc = accs[di % Math.max(1, accs.length)];
    const outer = outers[di % Math.max(1, outers.length)];
    if (occasion === '격식' && outer && acc) tryAdd([dress, outer, acc]);
    if (acc) tryAdd([dress, acc]);
    if (outer) tryAdd([dress, outer]);
  });

  return choices.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, 'ko')).slice(0, 3);
}

function getRediscoveryCandidate() {
  const owned = ownedItems();
  if (!owned.length) return null;
  const over30 = owned
    .filter(item => item.lastWornAt && (daysSince(item.lastWornAt) || 0) >= 30)
    .sort((a, b) => (a.lastWornAt || '').localeCompare(b.lastWornAt || ''));
  if (over30.length) return over30[0];
  const neverWorn = owned
    .filter(item => !item.lastWornAt)
    .sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
  if (neverWorn.length) return neverWorn[0];
  return [...owned].sort((a, b) => (a.lastWornAt || '').localeCompare(b.lastWornAt || ''))[0];
}

function monthlyWearDaysCount() {
  const prefix = isoDate().slice(0, 7);
  const days = new Set(state.wearLogs.filter(log => String(log.date || '').startsWith(prefix)).map(log => log.date));
  return days.size;
}

/* ============================================================
   RENDERERS
   ============================================================ */

function updateWorkspaceChrome() {
  const isDemo = workspaceMode === 'demo';
  const banner = document.getElementById('demoBanner');
  banner.hidden = !isDemo;
  appEl.classList.toggle('has-demo-banner', isDemo);
  if (isDemo) {
    const count = activeItems().length;
    document.getElementById('demoBannerCount').textContent = `예시 옷장 · ${count}벌`;
  }

  const guide = document.getElementById('desktopGuide');
  if (guide) {
    if (!welcomeOverlay.classList.contains('hidden')) {
      guide.textContent = '예시 옷장에 담긴 12벌로 코디를 시작해 보세요.';
    } else if (isDemo) {
      guide.textContent = '마음에 드는 코디를 저장하고 쇼핑 탭에서 옷을 비교해 보세요.';
    } else {
      guide.textContent = '더보기에서 예시 옷장을 둘러볼 수 있어요.';
    }
  }
}

function renderHome() {
  const items = activeItems();
  const hasItems = items.length > 0;
  document.getElementById('homeActiveContent').hidden = !hasItems;
  document.getElementById('homeEmptyState').hidden = hasItems;
  if (!hasItems) return;

  const outfit = getRecommendations('출근')[0];
  const homeLookGrid = document.getElementById('homeLookGrid');
  const homeMeta = document.getElementById('homeLookMeta');
  const homeTitle = document.getElementById('homeOutfitTitle');
  const homeReason = document.getElementById('homeOutfitReason');
  const homeDetailBtn = document.getElementById('homeLookDetail');
  const homeWearBtn = document.getElementById('homeWearOutfit');

  document.getElementById('homeLookCaption').hidden = !outfit;
  if (outfit) {
    const pieces = outfit.itemIds.map(id => state.items.find(i => i.id === id)).filter(Boolean);
    homeMeta.textContent = `출근 · ${pieces.length}벌`;
    renderLookbookGrid(homeLookGrid, pieces, { interactive: true });
    homeTitle.textContent = outfit.title;
    homeReason.textContent = outfit.reason;
    homeDetailBtn.disabled = false;
    homeWearBtn.disabled = false;
  } else {
    homeMeta.textContent = `보유 ${ownedItems().length}벌`;
    renderLookbookGapCard(homeLookGrid, '출근');
    homeDetailBtn.disabled = true;
    homeWearBtn.disabled = true;
  }

  // Rediscovery
  const rediscovery = getRediscoveryCandidate();
  const rediscoverySection = document.getElementById('homeRediscoverySection');
  rediscoverySection.hidden = items.length < 2 || !rediscovery;
  if (rediscovery) {
    renderPhotoImg(document.getElementById('homeRediscoveryPhoto'), rediscovery.photo, rediscovery.name);
    document.getElementById('homeRediscoveryName').textContent = rediscovery.name;
    const gap = daysSince(rediscovery.lastWornAt);
    const stat = document.getElementById('homeRediscoveryStat');
    if (gap === null) {
      stat.textContent = '아직 입은 기록이 없는 옷';
    } else {
      const days = document.createElement('strong');
      days.className = 'editorial-num';
      days.textContent = gap;
      stat.replaceChildren(days, '일 만에 다시');
    }
    document.getElementById('homeRediscovery').onclick = event => {
      if (event.target.closest('button')) return;
      openDetail(rediscovery.id);
    };
    document.getElementById('homeRediscoveryAction').onclick = () => {
      outfitContext = { occasion: '출근', index: 0, focusItemId: rediscovery.id };
      syncOccasionChips();
      renderOutfit();
      goTo('outfits');
    };
  }

  // Recent 4
  const recent = [...items].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 4);
  const rail = document.getElementById('homeRecentGrid');
  rail.replaceChildren();
  recent.forEach(item => {
    const btn = document.createElement('button');
    btn.className = 'recent-item';
    btn.type = 'button';
    const photoBox = document.createElement('span');
    photoBox.className = 'photo-frame';
    renderPhotoImg(photoBox, item.photo, item.name);
    const name = document.createElement('b');
    name.textContent = item.shortName || item.name;
    btn.append(photoBox, name);
    btn.addEventListener('click', () => openDetail(item.id));
    rail.append(btn);
  });
}

function getFilteredClosetItems(customFilters = advancedFilters) {
  const query = closetSearch.value.trim().toLocaleLowerCase('ko');
  const items = state.items.filter(item => {
    const text = `${item.name} ${item.shortName || ''} ${item.color} ${item.season} ${item.memo || ''}`.toLocaleLowerCase('ko');
    const categoryMatch = activeFilter === 'all' || item.type === activeFilter;
    const seasonMatch = customFilters.season === 'all' || item.season.includes(customFilters.season) || item.season === '사계절';
    const statusMatch = customFilters.status === 'trash'
      ? Boolean(item.deletedAt)
      : !item.deletedAt && (customFilters.status === 'active' || item.status === customFilters.status);
    return categoryMatch && seasonMatch && statusMatch && (!customFilters.favorite || item.favorite) && (!query || text.includes(query));
  });
  items.sort((a, b) =>
    sortMode === 'name'
      ? a.name.localeCompare(b.name, 'ko')
      : sortMode === 'worn'
        ? (b.lastWornAt || '').localeCompare(a.lastWornAt || '')
        : (b.createdAt || '').localeCompare(a.createdAt || '')
  );
  return items;
}

function activeFilterCount() {
  let n = 0;
  if (advancedFilters.season !== 'all') n += 1;
  if (advancedFilters.status !== 'active') n += 1;
  if (advancedFilters.favorite) n += 1;
  return n;
}

function statusLabel(status) {
  return { owned: '보유 중', laundry: '세탁 중', stored: '보관 중', candidate: '정리 후보' }[status] || status;
}

function renderCloset() {
  const totalActive = activeItems().length;
  document.getElementById('itemCount').textContent = `${totalActive}벌`;
  clearSearchBtn.hidden = !closetSearch.value.trim();

  const items = getFilteredClosetItems();
  document.getElementById('closetResultCount').textContent = `결과 ${items.length}벌`;

  const sortLabels = { recent: '최근 등록순 ▾', name: '이름순 ▾', worn: '최근 착용순 ▾' };
  document.getElementById('sortButton').textContent = sortLabels[sortMode];

  const fCount = activeFilterCount();
  const filterBtn = document.getElementById('filterButton');
  filterBtn.textContent = fCount ? `필터 ${fCount}` : '필터';
  filterBtn.classList.toggle('has-active', fCount > 0);

  const grid = document.getElementById('closetGrid');
  grid.replaceChildren();
  items.forEach(item => {
    const button = document.createElement('button');
    button.className = 'closet-item';
    button.type = 'button';
    button.dataset.itemId = item.id;

    const photo = document.createElement('span');
    photo.className = 'photo-frame';
    renderPhotoImg(photo, item.photo, item.name);

    const meta = garmentCaption(item);
    if (item.favorite) {
      const heart = document.createElement('span');
      heart.className = 'fav-heart';
      heart.setAttribute('aria-label', '즐겨찾기');
      heart.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3.5 12.5C-2 6 6-1 12 5.5 18-1 26 6 20.5 12.5Z"/></svg>';
      photo.append(heart);
    }

    if (item.deletedAt) {
      const badge = document.createElement('span');
      badge.className = 'status-badge trash';
      badge.textContent = '휴지통';
      meta.append(badge);
    } else if (item.status && item.status !== 'owned') {
      const badge = document.createElement('span');
      badge.className = `status-badge ${item.status}`;
      badge.textContent = statusLabel(item.status);
      meta.append(badge);
    }

    button.append(photo, meta);
    button.addEventListener('click', () => openDetail(item.id));
    grid.append(button);
  });

  const emptyResult = document.getElementById('emptyResult');
  emptyResult.hidden = items.length > 0;
  if (!items.length) {
    const hasQuery = Boolean(closetSearch.value.trim() || activeFilter !== 'all' || fCount > 0);
    document.getElementById('emptyResultText').textContent = hasQuery
      ? '조건에 맞는 옷이 없어요.'
      : '아직 등록한 옷이 없어요.';
    const resetBtn = document.getElementById('resetClosetQuery');
    resetBtn.textContent = hasQuery ? '검색·필터 지우기 →' : '첫 옷 추가하기 →';
    resetBtn.onclick = hasQuery
      ? () => {
          closetSearch.value = '';
          activeFilter = 'all';
          advancedFilters = { season: 'all', status: 'active', favorite: false };
          document.querySelectorAll('#categoryChips .choice-chip').forEach(c => setPressed(c, c.dataset.filter === 'all'));
          renderCloset();
        }
      : () => openAddSheet(true);
  }
}

function syncOccasionChips() {
  document.querySelectorAll('.occasion-chips .choice-chip').forEach(btn => {
    setPressed(btn, btn.dataset.occasion === outfitContext.occasion);
  });
}

function isOutfitAlreadySaved(outfit) {
  if (!outfit?.itemIds?.length) return false;
  const sig = [...outfit.itemIds].sort().join('|');
  return state.savedOutfits.some(saved => [...(saved.itemIds || [])].sort().join('|') === sig);
}

function renderOutfit() {
  syncOccasionChips();
  const focusItem = outfitContext.focusItemId ? state.items.find(i => i.id === outfitContext.focusItemId && !i.deletedAt) : null;
  if (!focusItem) outfitContext.focusItemId = null;

  const focusPill = document.getElementById('outfitFocusPill');
  focusPill.hidden = !focusItem;
  if (focusItem) {
    document.getElementById('outfitFocusText').textContent = `${focusItem.name} 포함 조합`;
  }

  const choices = getRecommendations(outfitContext.occasion, outfitContext.focusItemId);
  outfitContext.index = choices.length ? outfitContext.index % choices.length : 0;
  const outfit = choices[outfitContext.index] || null;

  const stepEl = document.getElementById('outfitStepIndicator');
  stepEl.hidden = choices.length <= 1;
  stepEl.textContent = `${choices.length}가지 조합`;
  document.getElementById('outfitLookIndex').textContent = String(outfitContext.index + 1).padStart(2, '0');
  document.getElementById('outfitLookCaption').hidden = !outfit;

  const gridEl = document.getElementById('outfitLookGrid');
  const titleEl = document.getElementById('outfitTitle');
  const reasonEl = document.getElementById('outfitReason');
  const saveBtn = document.getElementById('saveOutfit');
  const nextBtn = document.getElementById('nextOutfit');
  const primaryRow = document.getElementById('outfitPrimaryActions');

  if (outfit) {
    const pieces = outfit.itemIds.map(id => state.items.find(i => i.id === id)).filter(Boolean);
    renderLookbookGrid(gridEl, pieces, { interactive: true });
    titleEl.textContent = outfit.title;
    reasonEl.textContent = outfit.reason;
    const saved = isOutfitAlreadySaved(outfit);
    saveBtn.textContent = saved ? '저장됨 ✓' : '코디 저장';
    saveBtn.disabled = false;
    nextBtn.hidden = choices.length <= 1;
    nextBtn.disabled = choices.length <= 1;
    primaryRow.classList.toggle('single-action', choices.length <= 1);
  } else {
    renderLookbookGapCard(gridEl, outfitContext.occasion);
    saveBtn.textContent = '코디 저장';
    saveBtn.disabled = true;
    nextBtn.hidden = true;
    primaryRow.classList.add('single-action');
  }

  ['wearOutfit', 'likeOutfit', 'dislikeOutfit'].forEach(id => {
    document.getElementById(id).disabled = !outfit;
  });
  const feedback = outfit ? outfitFeedbackValue(outfit, outfitContext.occasion) : null;
  setPressed(document.getElementById('likeOutfit'), feedback === 'like', 'selected');
  setPressed(document.getElementById('dislikeOutfit'), feedback === 'dislike', 'selected');

  // Saved outfits section
  const savedGrid = document.getElementById('savedOutfitsGrid');
  const savedEmpty = document.getElementById('savedOutfitsEmpty');
  const savedMoreBtn = document.getElementById('openAllSavedOutfits');
  savedGrid.replaceChildren();
  const savedList = [...state.savedOutfits].reverse();
  savedEmpty.hidden = savedList.length > 0;
  savedMoreBtn.hidden = savedList.length <= 2;

  savedList.slice(0, 2).forEach(saved => {
    const pieces = saved.itemIds.map(id => state.items.find(i => i.id === id && !i.deletedAt)).filter(Boolean);
    if (pieces.length < 2) return;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'saved-outfit-card';
    const preview = document.createElement('div');
    renderLookbookGrid(preview, pieces, { interactive: false, compact: true });
    const title = document.createElement('b');
    title.textContent = saved.title;
    const meta = document.createElement('small');
    meta.textContent = `${pieces.length}벌`;
    card.append(preview, title, meta);
    card.addEventListener('click', () => openSavedOutfitDetail(saved.id));
    savedGrid.append(card);
  });

  // Assistant hint
  const jacket = ownedItems().find(i => i.type === 'outer');
  document.getElementById('assistantCardHint').textContent = jacket
    ? '이 재킷에 어울리는 하의를 찾아볼까요?'
    : '내 옷으로 어떤 조합을 만들 수 있을까요?';
}

function getSimilarItems() {
  if (!state.shopping) return [];
  const name = state.shopping.name.toLocaleLowerCase('ko');
  const matchedColor = garmentColors.find(c => name.includes(c.toLocaleLowerCase('ko')));

  const keywordRules = [
    { regex: /재킷|자켓|블레이저/, type: 'outer', label: '재킷' },
    { regex: /코트|트렌치|패딩|아우터|점퍼|가디건/, type: 'outer', label: '아우터' },
    { regex: /셔츠|블라우스/, type: 'top', label: '셔츠' },
    { regex: /티셔츠|니트|맨투맨|후드|상의/, type: 'top', label: '상의' },
    { regex: /데님|청바지|슬랙스|팬츠|바지/, type: 'bottom', label: '하의' },
    { regex: /스커트|치마/, type: 'bottom', label: '스커트' },
    { regex: /원피스|드레스/, type: 'dress', label: '원피스' },
    { regex: /구두|신발|스니커즈|부츠|로퍼/, type: 'acc', label: '신발' },
    { regex: /모자|캡|베레모|가방|백/, type: 'acc', label: '잡화' }
  ];
  const matchedRule = keywordRules.find(r => r.regex.test(name));

  const results = [];
  activeItems().forEach(item => {
    const itemName = item.name.toLocaleLowerCase('ko');
    const sameKeyword = matchedRule && matchedRule.regex.test(itemName);
    const sameCategory = matchedRule && item.type === matchedRule.type;
    const sameColor = matchedColor && item.color.includes(matchedColor);
    if (!sameKeyword && !sameCategory && !sameColor) return;

    let score = 0;
    const reasons = [];
    if (sameKeyword) {
      score += 6;
      reasons.push(`같은 종류 · ${matchedRule.label}`);
    } else if (sameCategory) {
      score += 3;
      reasons.push(`같은 카테고리 · ${garmentCategories[item.type]}`);
    }
    if (sameColor) {
      score += 4;
      reasons.push(`같은 색상 · ${item.color}`);
    }
    results.push({ item, score, reason: reasons.join(' · ') });
  });

  return results.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name, 'ko')).slice(0, 3);
}

function renderShopping() {
  const shopping = state.shopping;
  document.getElementById('shoppingActive').hidden = !shopping;
  document.getElementById('shoppingEmpty').hidden = Boolean(shopping);
  if (!shopping) return;

  renderPhotoImg(document.getElementById('shoppingImage'), shopping.photo, shopping.name);
  document.getElementById('candidateTag').textContent = `● ${shopping.decision || '고민 중'}`;
  document.getElementById('shoppingName').textContent = shopping.name;

  const metaEl = document.getElementById('shoppingMeta');
  if (shopping.price) {
    metaEl.hidden = false;
    metaEl.textContent = `₩${Number(shopping.price).toLocaleString('ko-KR')}`;
  } else {
    metaEl.hidden = true;
    metaEl.textContent = '';
  }

  const urlEl = document.getElementById('shoppingUrlLink');
  const safeUrl = shopping.url && /^https?:\/\//i.test(shopping.url) ? shopping.url : '';
  urlEl.hidden = !safeUrl;
  if (safeUrl) urlEl.href = safeUrl;

  const remindEl = document.getElementById('shoppingRemindLabel');
  if (shopping.decision === '고민 중' && shopping.remindAt) {
    remindEl.hidden = false;
    remindEl.textContent = `${formatKoreanMonthDay(shopping.remindAt)} 다시 보기`;
  } else {
    remindEl.hidden = true;
  }

  const similar = getSimilarItems();
  document.getElementById('shoppingCompareCount').textContent = similar.length ? `${similar.length}벌` : '';
  const summaryEl = document.getElementById('shoppingCompareSummary');
  summaryEl.hidden = !similar.length;
  summaryEl.textContent = `비교할 옷 ${similar.length}벌`;
  document.getElementById('shoppingNoSimilar').hidden = similar.length > 0;
  const listEl = document.getElementById('shoppingSimilar');
  listEl.replaceChildren();
  similar.forEach(({ item, reason }) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'compare-row';
    const thumb = document.createElement('span');
    thumb.className = 'photo-frame';
    renderPhotoImg(thumb, item.photo, item.name);
    const info = document.createElement('span');
    info.className = 'compare-row-info';
    const title = document.createElement('b');
    title.textContent = item.name;
    const sub = document.createElement('small');
    sub.textContent = reason;
    info.append(title, sub);
    const arrow = document.createElement('span');
    arrow.className = 'compare-row-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '→';
    row.append(thumb, info, arrow);
    row.addEventListener('click', () => openDetail(item.id));
    listEl.append(row);
  });

  document.querySelectorAll('[data-decision]').forEach(btn => {
    setPressed(btn, btn.dataset.decision === shopping.decision, 'selected');
  });
}

function renderRecordAndStats() {
  const items = activeItems();
  const savedCount = state.savedOutfits.length;
  const wearDays = monthlyWearDaysCount();
  const favItems = items.filter(i => i.favorite).length;
  const favOutfits = state.savedOutfits.filter(o => o.favorite).length;
  const candidates = items.filter(i => i.status === 'candidate').length;

  document.getElementById('homeClothingCount').textContent = `${items.length}벌`;
  document.getElementById('homeOutfitCount').textContent = `${savedCount}개`;
  document.getElementById('homeWearCount').textContent = `${wearDays}일`;

  const twoDigits = n => String(n).padStart(2, '0');
  document.getElementById('recordClothingCount').textContent = twoDigits(items.length);
  document.getElementById('recordSavedCount').textContent = twoDigits(savedCount);
  document.getElementById('recordWearDays').textContent = twoDigits(wearDays);

  document.getElementById('favoriteCount').textContent = `옷 ${favItems}개 · 코디 ${favOutfits}개`;
  document.getElementById('archiveCount').textContent = `정리 후보 ${candidates}개`;

  const styles = state.tasteProfile?.styles || [];
  document.getElementById('tasteSummaryShort').textContent = styles.length ? styles.slice(0, 2).join(' · ') : '설정하기';

  const recentList = document.getElementById('recordRecentWears');
  const wearEmpty = document.getElementById('recordWearEmpty');
  const allBtn = document.getElementById('openAllWearLogs');
  recentList.replaceChildren();
  const logs = [...state.wearLogs].reverse();
  wearEmpty.hidden = logs.length > 0;
  allBtn.hidden = logs.length <= 3;

  logs.slice(0, 3).forEach(log => {
    const logItems = (log.itemIds || []).map(id => state.items.find(i => i.id === id)).filter(Boolean);
    const firstItem = logItems[0];
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'wear-log-row';
    const thumb = document.createElement('span');
    thumb.className = 'photo-frame true-color';
    renderPhotoImg(thumb, firstItem?.photo, firstItem?.name || log.outfitTitle);
    const info = document.createElement('span');
    info.className = 'wear-log-info';
    const title = document.createElement('b');
    title.textContent = log.outfitTitle || firstItem?.name || `${log.itemIds.length}벌 착용`;
    const sub = document.createElement('small');
    sub.textContent = `${formatKoreanMonthDay(log.date)} · ${log.itemIds.length}벌`;
    info.append(title, sub);
    const arrow = document.createElement('span');
    arrow.className = 'compare-row-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '→';
    row.append(thumb, info, arrow);
    row.addEventListener('click', () => {
      if (logItems.length === 1) openDetail(logItems[0].id);
      else openWearLogDetail(log);
    });
    recentList.append(row);
  });
}

function renderAll() {
  updateWorkspaceChrome();
  renderHome();
  renderCloset();
  renderOutfit();
  renderShopping();
  renderRecordAndStats();
  if (!detailOverlay.hidden && detailItemId) {
    const stillExists = state.items.find(i => i.id === detailItemId);
    if (stillExists) renderDetailContent(stillExists);
    else detailOverlay.hidden = true;
  }
}

/* ============================================================
   NAVIGATION & WORKSPACE SWITCHING
   ============================================================ */

function goTo(pageName) {
  clearToast();
  activeTab = pageName;
  pages.forEach(page => page.classList.toggle('active', page.dataset.page === pageName));
  tabs.forEach(tab => {
    const on = tab.dataset.tab === pageName;
    tab.classList.toggle('active', on);
    if (on) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  });
  if (pageName === 'closet') renderCloset();
  if (pageName === 'record') renderRecordAndStats();
  if (pageName === 'home') renderHome();
  if (pageName === 'outfits') renderOutfit();
  if (pageName === 'shopping') renderShopping();
  pageScroll.scrollTop = 0;
}

async function enterDemoMode(selectedTaste = null, resetDemo = false) {
  if (!demoState || resetDemo) {
    demoState = createDemoState(selectedTaste);
    demoDirty = false;
  }
  workspaceMode = 'demo';
  state = demoState;
  outfitContext = { occasion: '출근', index: 0, focusItemId: null };
  welcomeOverlay.classList.add('hidden');
  await persist(false);
  renderAll();
  goTo('home');
}

async function switchToPersonalMode() {
  if (workspaceMode === 'demo' && demoDirty) {
    const confirmed = confirm('예시에서 바꾼 내용은 사라져요.\n내 옷장 기록은 그대로예요.');
    if (!confirmed) return;
    demoState = createDemoState();
    demoDirty = false;
    await writeKey(DEMO_STORAGE_KEY, JSON.parse(JSON.stringify(demoState)));
  }
  workspaceMode = 'personal';
  state = personalState;
  state.onboardingSeen = true;
  outfitContext = { occasion: '출근', index: 0, focusItemId: null };
  welcomeOverlay.classList.add('hidden');
  await persist(false);
  renderAll();
  goTo('home');
  showToast('내 옷장으로 전환했어요');
}

/* ============================================================
   ITEM DETAIL & EDIT
   ============================================================ */

function renderDetailContent(item) {
  document.getElementById('detailName').textContent = item.name;
  document.getElementById('detailMeta').textContent = `${item.color} · ${item.season} · ${item.wornCount || 0}회 착용`;
  document.getElementById('detailMemo').textContent = item.memo || '아직 남긴 기록이 없어요.';
  const lastWornEl = document.getElementById('detailLastWorn');
  lastWornEl.textContent = item.lastWornAt ? `최근 착용: ${formatKoreanMonthDay(item.lastWornAt)}` : '아직 착용 기록이 없어요.';
  const favBtn = document.getElementById('detailFavorite');
  favBtn.textContent = item.favorite ? '♥ 즐겨찾기' : '♡ 즐겨찾기';
  setPressed(favBtn, Boolean(item.favorite), 'selected');
  document.getElementById('detailStatus').value = item.status || 'owned';
  document.getElementById('archiveItem').textContent = item.deletedAt ? '옷장으로 복원' : '30일 휴지통으로 이동';
  renderPhotoImg(document.getElementById('detailPhoto'), item.photo, item.name);
}

function openDetail(itemId) {
  const item = state.items.find(entry => entry.id === itemId);
  if (!item) return;
  detailReturnScroll = pageScroll.scrollTop;
  detailItemId = itemId;
  renderDetailContent(item);
  detailOverlay.hidden = false;
}

function closeDetail() {
  detailOverlay.hidden = true;
  detailItemId = null;
  requestAnimationFrame(() => { pageScroll.scrollTop = detailReturnScroll; });
}

function openEditItem() {
  const item = state.items.find(entry => entry.id === detailItemId);
  if (!item) return;
  const categoryButtons = Object.entries(garmentCategories)
    .map(([value, label]) => `<button type="button" class="choice-chip ${item.type === value ? 'active' : ''}" aria-pressed="${item.type === value}" data-edit-category="${value}">${label}</button>`)
    .join('');

  let editExpanded = !PRIMARY_COLORS.includes(item.color);
  openUtility('옷 정보 수정', `
    <label class="field"><span>옷 이름</span><input class="form-input" id="editItemName" maxlength="30" value="${escapeHtml(item.name || '')}" /></label>
    <div class="field"><span>카테고리</span><div class="chips compact-chips" id="editCategoryPicker">${categoryButtons}</div></div>
    <div class="field color-field">
      <div class="color-field-head">
        <span>대표 색상 · <strong id="editSelectedColorLabel">${escapeHtml(item.color || garmentColors[0])}</strong></span>
        <button class="text-link muted-link" id="toggleEditColors" type="button" aria-expanded="${editExpanded}">${editExpanded ? '접기 ▴' : '전체 25색 ▾'}</button>
      </div>
      <div class="color-picker" id="editColorPicker" role="listbox" aria-label="대표 색상"></div>
      <select id="editItemColor" class="visually-hidden">${garmentColors.map(c => `<option>${c}</option>`).join('')}</select>
    </div>
    <label class="field"><span>계절</span><select class="form-input" id="editItemSeason">${garmentSeasons.map(s => `<option>${s}</option>`).join('')}</select></label>
    <label class="field"><span>메모</span><textarea class="form-textarea" id="editItemMemo" maxlength="240" rows="3" placeholder="소재, 핏, 자주 입는 이유 등을 적어두세요.">${escapeHtml(item.memo || '')}</textarea></label>
  `, `<button class="btn-primary" id="saveItemEdit" type="button">수정 내용 저장</button>`, true);

  document.getElementById('editItemColor').value = garmentColors.includes(item.color) ? item.color : garmentColors[0];
  document.getElementById('editItemSeason').value = garmentSeasons.includes(item.season) ? item.season : garmentSeasons[0];

  const paintEditColors = () => renderColorPickerInto('editColorPicker', 'editItemColor', 'editSelectedColorLabel', editExpanded);
  paintEditColors();
  document.getElementById('toggleEditColors').addEventListener('click', event => {
    editExpanded = !editExpanded;
    event.currentTarget.textContent = editExpanded ? '접기 ▴' : '전체 25색 ▾';
    event.currentTarget.setAttribute('aria-expanded', String(editExpanded));
    paintEditColors();
  });

  document.querySelectorAll('#editCategoryPicker [data-edit-category]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#editCategoryPicker [data-edit-category]').forEach(c => setPressed(c, c === btn));
    });
  });

  document.getElementById('saveItemEdit').addEventListener('click', () => {
    const current = state.items.find(entry => entry.id === detailItemId);
    if (!current) return;
    const type = document.querySelector('#editCategoryPicker [data-edit-category].active')?.dataset.editCategory || current.type || 'top';
    const color = document.getElementById('editItemColor').value;
    current.name = document.getElementById('editItemName').value.trim() || `${color} ${garmentCategories[type]}`;
    current.shortName = current.name;
    current.type = type;
    current.color = color;
    current.season = document.getElementById('editItemSeason').value;
    current.memo = document.getElementById('editItemMemo').value.trim();
    closeUtility();
    commitAndRender();
    showToast('옷 정보를 수정했어요');
  });
}

/* ============================================================
   WEAR LOGS & COLOR PICKER
   ============================================================ */

function logWear(itemIds, title = '') {
  const validIds = itemIds.filter(id => state.items.some(i => i.id === id && !i.deletedAt));
  if (!validIds.length) return;
  const date = isoDate();
  const signature = [...validIds].sort().join('|');
  if (state.wearLogs.some(log => log.date === date && [...(log.itemIds || [])].sort().join('|') === signature)) {
    return showToast('오늘 착용 기록에 이미 있어요');
  }
  const fallbackTitle = title || (validIds.length === 1 ? state.items.find(i => i.id === validIds[0])?.name : `${validIds.length}벌 착용`);
  state.wearLogs.push({ id: uid('wear'), date, itemIds: validIds, outfitTitle: fallbackTitle });
  validIds.forEach(id => {
    const item = state.items.find(entry => entry.id === id);
    if (item) {
      item.wornCount = (item.wornCount || 0) + 1;
      item.lastWornAt = date;
    }
  });
  commitAndRender();
  showToast('오늘 입은 기록을 남겼어요');
}

function getVisibleColors(selectedColor, expanded) {
  if (expanded) return garmentColors;
  const cols = window.innerWidth <= 359 ? 12 : 14;
  const base = PRIMARY_COLORS.slice(0, cols);
  if (selectedColor && !base.includes(selectedColor) && garmentColors.includes(selectedColor)) {
    base[base.length - 1] = selectedColor;
  }
  return base;
}

function renderColorPickerInto(pickerId, selectId, labelId, expanded) {
  const picker = document.getElementById(pickerId);
  const select = document.getElementById(selectId);
  const label = document.getElementById(labelId);
  if (!picker || !select) return;
  const selected = select.value || garmentColors[0];
  if (label) label.textContent = selected;
  const visible = getVisibleColors(selected, expanded);
  picker.replaceChildren();
  visible.forEach(color => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `color-swatch${color === selected ? ' selected' : ''}${LIGHT_COLORS.has(color) ? ' is-light' : ''}`;
    button.dataset.color = color;
    button.setAttribute('role', 'option');
    button.setAttribute('aria-label', color);
    button.setAttribute('aria-selected', String(color === selected));
    const dot = document.createElement('i');
    dot.style.setProperty('--swatch-color', garmentColorSwatches[color]);
    button.append(dot);
    button.addEventListener('click', () => {
      select.value = color;
      renderColorPickerInto(pickerId, selectId, labelId, expanded);
      picker.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
    });
    picker.append(button);
  });
}

function renderAddColorPicker() {
  renderColorPickerInto('colorPicker', 'newItemColor', 'selectedColorLabel', colorPickerExpanded);
}

/* ============================================================
   ADD GARMENT SHEET
   ============================================================ */

function openAddSheet(reset = false) {
  clearToast();
  if (reset) resetNewItemForm();
  sheetBackdrop.hidden = false;
}

function closeAddSheet() {
  sheetBackdrop.hidden = true;
}

function resetNewItemForm() {
  newItemPhoto = null;
  newItemAnalysis = null;
  pendingAiSuggestion = null;
  colorPickerExpanded = false;
  cameraArea.className = 'photo-preview-box';
  cameraArea.innerHTML = '<span class="photo-placeholder-icon" aria-hidden="true">＋</span><span class="photo-placeholder-text">사진</span>';
  document.getElementById('pickPhotoBtn').textContent = '사진 선택';
  document.getElementById('clothingPhotoInput').value = '';
  document.getElementById('newItemName').value = '';
  document.getElementById('newItemMemo').value = '';
  document.getElementById('newItemColor').value = garmentColors[0];
  document.getElementById('newItemSeason').value = '사계절';
  document.querySelectorAll('#newItemCategoryChips .choice-chip').forEach(btn => setPressed(btn, btn.dataset.category === 'top'));
  const toggleBtn = document.getElementById('toggleAllColors');
  toggleBtn.textContent = '전체 25색 ▾';
  toggleBtn.setAttribute('aria-expanded', 'false');
  renderAddColorPicker();
  const aiPanel = document.getElementById('aiTagPanel');
  aiPanel.hidden = true;
  aiPanel.replaceChildren();
  document.getElementById('analyzeTags').disabled = true;
  saveNewItem.disabled = true;
  saveAndAdd.disabled = true;
}

async function resizeImage(file, maxSize = 768) {
  const source = await createImageBitmap(file);
  if (source.width < 200 || source.height < 200) {
    source.close();
    throw new Error('image_too_small');
  }
  const scale = Math.min(1, maxSize / Math.max(source.width, source.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(source.width * scale);
  canvas.height = Math.round(source.height * scale);
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  source.close();
  return canvas.toDataURL('image/jpeg', 0.78);
}

async function handleClothingPhoto(file) {
  if (!file?.type.startsWith('image/')) return;
  try {
    newItemPhoto = await resizeImage(file);
    cameraArea.classList.add('ready');
    renderPhotoImg(cameraArea, newItemPhoto, '선택한 옷 사진');
    document.getElementById('pickPhotoBtn').textContent = '사진 변경';
    document.getElementById('analyzeTags').disabled = false;
    saveNewItem.disabled = false;
    saveAndAdd.disabled = false;
    showToast('사진을 불러왔어요');
  } catch (error) {
    showToast(error.message === 'image_too_small' ? '조금 더 큰 옷 사진을 선택해 주세요' : '사진을 읽지 못했어요');
    console.error(error);
  }
}

function renderAiTagPanel(message, suggestion = null) {
  const panel = document.getElementById('aiTagPanel');
  panel.hidden = false;
  panel.replaceChildren();
  const copy = document.createElement('p');
  copy.textContent = message;
  panel.append(copy);

  if (suggestion) {
    const summaryParts = [
      suggestion.name,
      garmentCategories[suggestion.type],
      suggestion.color,
      suggestion.season
    ].filter(Boolean);
    if (summaryParts.length) {
      const summary = document.createElement('p');
      summary.innerHTML = `<strong>${escapeHtml(summaryParts.join(' · '))}</strong>`;
      panel.append(summary);
    }
    if (suggestion.tags?.length) {
      const list = document.createElement('div');
      list.className = 'ai-tag-list';
      suggestion.tags.forEach(tag => {
        const chip = document.createElement('span');
        chip.textContent = `#${tag}`;
        list.append(chip);
      });
      panel.append(list);
    }
    const applyBtn = document.createElement('button');
    applyBtn.type = 'button';
    applyBtn.className = 'surface-btn';
    applyBtn.textContent = '제안 적용';
    applyBtn.addEventListener('click', () => {
      applyClothingAnalysis(suggestion);
      showToast('AI 제안을 입력란에 반영했어요');
    });
    panel.append(applyBtn);
  }
}

function applyClothingAnalysis(analysis) {
  if (Object.hasOwn(garmentCategories, analysis.type)) {
    document.querySelectorAll('#newItemCategoryChips .choice-chip').forEach(btn => {
      setPressed(btn, btn.dataset.category === analysis.type);
    });
  }
  if (garmentColors.includes(analysis.color)) {
    document.getElementById('newItemColor').value = analysis.color;
    renderAddColorPicker();
  }
  if (garmentSeasons.includes(analysis.season)) {
    document.getElementById('newItemSeason').value = analysis.season;
  }
  const nameInput = document.getElementById('newItemName');
  if (analysis.name) nameInput.value = analysis.name.slice(0, 30);
  newItemAnalysis = { tags: analysis.tags || [] };
}

async function analyzeClothingPhoto() {
  if (!newItemPhoto) return;
  const button = document.getElementById('analyzeTags');
  if (!reserveAiUse('image')) {
    renderAiTagPanel(`오늘의 사진 분석 ${AI_DAILY_LIMITS.image}회를 모두 사용했어요. 아래 항목을 직접 입력해 저장할 수 있어요.`);
    return;
  }
  button.disabled = true;
  renderAiTagPanel('사진에서 색상·종류·계절감을 살펴보고 있어요.');
  try {
    const response = await fetch('/api/analyze-garment', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: newItemPhoto })
    });
    const data = await response.json();
    if (response.status === 401) { showAccessGate('접속 코드가 만료됐어요. 다시 입력해 주세요.'); return; }
    if (!response.ok || !data.analysis) throw new Error(data.error || 'analysis_failed');
    pendingAiSuggestion = data.analysis;
    renderAiTagPanel('사진을 분석했어요. 확인 후 제안 적용을 눌러 반영하세요.', pendingAiSuggestion);
  } catch (error) {
    pendingAiSuggestion = null;
    renderAiTagPanel(error.message === 'unclear_garment_image'
      ? '옷 한 벌이 또렷하게 보이지 않아 태그를 건너뛰었어요. 아래 항목을 직접 입력해 저장해 주세요.'
      : 'AI 태그 분석을 불러오지 못했어요. 아래 항목을 직접 입력해 저장할 수 있어요.');
  } finally {
    button.disabled = false;
  }
}

function saveClothing(continueAdding) {
  if (!newItemPhoto) return;
  const type = document.querySelector('#newItemCategoryChips .choice-chip.active')?.dataset.category || 'top';
  const color = document.getElementById('newItemColor').value;
  const name = document.getElementById('newItemName').value.trim() || `${color} ${garmentCategories[type]}`;
  state.items.unshift({
    id: uid('clothing'),
    name,
    shortName: name,
    type,
    color,
    season: document.getElementById('newItemSeason').value,
    tags: newItemAnalysis?.tags || [],
    photo: newItemPhoto,
    favorite: false,
    status: 'owned',
    memo: document.getElementById('newItemMemo').value.trim(),
    wornCount: 0,
    lastWornAt: null,
    createdAt: isoDate(),
    deletedAt: null
  });
  resetNewItemForm();
  commitAndRender();
  showToast('옷장에 저장했어요');
  if (!continueAdding) {
    closeAddSheet();
    goTo('closet');
  }
}

/* ============================================================
   UTILITY SHEET & MODALS
   ============================================================ */

function openUtility(title, bodyHtml, footerHtml = '', singleFooter = false) {
  clearToast();
  document.getElementById('utilityTitle').textContent = title;
  utilityContent.replaceChildren();
  if (typeof bodyHtml === 'string') utilityContent.innerHTML = bodyHtml;
  else utilityContent.append(bodyHtml);

  if (footerHtml) {
    utilityFooter.hidden = false;
    utilityFooter.classList.toggle('single-cta', singleFooter);
    utilityFooter.innerHTML = footerHtml;
  } else {
    utilityFooter.hidden = true;
    utilityFooter.innerHTML = '';
  }
  utilityBackdrop.hidden = false;
}

function closeUtility() {
  utilityBackdrop.hidden = true;
}

function openSortSheet() {
  const options = [
    { value: 'recent', label: '최근 등록순' },
    { value: 'name', label: '이름순' },
    { value: 'worn', label: '최근 착용순' }
  ];
  openUtility('정렬', `
    <div class="sort-options">
      ${options.map(opt => `<button type="button" class="sort-option ${sortMode === opt.value ? 'active' : ''}" aria-pressed="${sortMode === opt.value}" data-sort-val="${opt.value}"><span>${opt.label}</span><span>${sortMode === opt.value ? '✓' : ''}</span></button>`).join('')}
    </div>
  `);
  document.querySelectorAll('[data-sort-val]').forEach(btn => {
    btn.addEventListener('click', () => {
      sortMode = btn.dataset.sortVal;
      closeUtility();
      renderCloset();
    });
  });
}

function openFilterSheet() {
  const draft = { ...advancedFilters };
  openUtility('필터', `
    <label class="field"><span>계절</span><select class="form-input" id="filterSeason"><option value="all">전체 계절</option><option>봄</option><option>여름</option><option>가을</option><option>겨울</option></select></label>
    <label class="field"><span>상태</span><select class="form-input" id="filterStatus"><option value="active">전체 보유 옷</option><option value="owned">보유 중</option><option value="laundry">세탁 중</option><option value="stored">보관 중</option><option value="candidate">정리 후보</option><option value="trash">휴지통</option></select></label>
    <label class="check-row"><input id="filterFavorite" type="checkbox" /> 즐겨찾기만 보기</label>
  `, `<button class="btn-secondary" id="resetFilter" type="button">초기화</button><button class="btn-primary" id="applyFilter" type="button">보기</button>`);

  const seasonEl = document.getElementById('filterSeason');
  const statusEl = document.getElementById('filterStatus');
  const favEl = document.getElementById('filterFavorite');
  const applyBtn = document.getElementById('applyFilter');

  seasonEl.value = draft.season;
  statusEl.value = draft.status;
  favEl.checked = draft.favorite;

  const updateCount = () => {
    const n = getFilteredClosetItems({ season: seasonEl.value, status: statusEl.value, favorite: favEl.checked }).length;
    applyBtn.textContent = `${n}벌 보기`;
  };
  updateCount();
  [seasonEl, statusEl, favEl].forEach(el => el.addEventListener('change', updateCount));

  document.getElementById('resetFilter').addEventListener('click', () => {
    advancedFilters = { season: 'all', status: 'active', favorite: false };
    closeUtility();
    renderCloset();
  });
  applyBtn.addEventListener('click', () => {
    advancedFilters = { season: seasonEl.value, status: statusEl.value, favorite: favEl.checked };
    closeUtility();
    renderCloset();
  });
}

function openOutfitComposer() {
  const owned = ownedItems();
  if (owned.length < 2) {
    showToast('코디를 만들려면 보유 중인 옷이 두 벌 이상 필요해요');
    return;
  }
  const selectedIds = [];
  let composerCategory = 'all';

  openUtility('직접 코디 만들기', `
    <div class="composer-meta"><span class="meta-label" id="composerSelectedCount">0벌 선택</span></div>
    <div class="chips compact-chips" id="composerCatChips">
      <button class="choice-chip active" aria-pressed="true" type="button" data-ccat="all">전체</button>
      <button class="choice-chip" aria-pressed="false" type="button" data-ccat="top">상의</button>
      <button class="choice-chip" aria-pressed="false" type="button" data-ccat="bottom">하의</button>
      <button class="choice-chip" aria-pressed="false" type="button" data-ccat="dress">원피스</button>
      <button class="choice-chip" aria-pressed="false" type="button" data-ccat="outer">아우터</button>
      <button class="choice-chip" aria-pressed="false" type="button" data-ccat="acc">잡화</button>
    </div>
    <div class="composer-grid" id="composerGrid"></div>
  `, `
    <div class="composer-footer-stack">
      <input class="form-input" id="customOutfitName" maxlength="30" aria-label="코디 이름" placeholder="코디 이름 (예: 주말의 네이비)" />
      <button class="btn-primary" id="saveCustomOutfit" type="button" disabled>두 벌 이상 골라 주세요</button>
    </div>
  `, true);

  const countEl = document.getElementById('composerSelectedCount');
  const gridEl = document.getElementById('composerGrid');
  const saveBtn = document.getElementById('saveCustomOutfit');

  const updateFooter = () => {
    const n = selectedIds.length;
    countEl.textContent = `${n}벌 선택`;
    saveBtn.disabled = n < 2;
    saveBtn.textContent = n >= 2 ? `${n}벌로 코디 저장` : '두 벌 이상 골라 주세요';
  };

  const renderGrid = () => {
    gridEl.replaceChildren();
    const list = composerCategory === 'all' ? owned : owned.filter(i => i.type === composerCategory);
    list.forEach(item => {
      const idx = selectedIds.indexOf(item.id);
      const isSelected = idx !== -1;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `composer-card${isSelected ? ' selected' : ''}`;
      card.setAttribute('aria-pressed', String(isSelected));
      const photo = document.createElement('span');
      photo.className = 'photo-frame';
      renderPhotoImg(photo, item.photo, item.name);
      const caption = garmentCaption(item);
      if (isSelected) {
        const order = document.createElement('span');
        order.className = 'composer-order';
        order.textContent = `✓${idx + 1}`;
        caption.append(order);
      }
      card.append(photo, caption);
      card.addEventListener('click', () => {
        const pos = selectedIds.indexOf(item.id);
        if (pos === -1) selectedIds.push(item.id);
        else selectedIds.splice(pos, 1);
        updateFooter();
        const position = [...gridEl.children].indexOf(card);
        renderGrid();
        gridEl.children[position]?.focus({ preventScroll: true });
      });
      gridEl.append(card);
    });
  };

  document.querySelectorAll('#composerCatChips .choice-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      composerCategory = btn.dataset.ccat;
      document.querySelectorAll('#composerCatChips .choice-chip').forEach(c => setPressed(c, c === btn));
      renderGrid();
    });
  });

  renderGrid();
  updateFooter();

  saveBtn.addEventListener('click', () => {
    if (selectedIds.length < 2) return;
    const name = document.getElementById('customOutfitName').value.trim() || `${selectedIds.length}벌 코디`;
    state.savedOutfits.push({
      id: uid('outfit'),
      title: name,
      occasion: '직접 만든 코디',
      itemIds: [...selectedIds],
      favorite: true,
      createdAt: isoDate()
    });
    closeUtility();
    commitAndRender();
    goTo('outfits');
    showToast('새 코디를 저장했어요');
  });
}

function openSavedOutfitDetail(outfitId) {
  const outfit = state.savedOutfits.find(o => o.id === outfitId);
  if (!outfit) return;
  const pieces = outfit.itemIds.map(id => state.items.find(i => i.id === id && !i.deletedAt)).filter(Boolean);
  const body = document.createElement('div');
  const stage = document.createElement('div');
  stage.className = 'saved-look-stage';
  renderLookbookGrid(stage, pieces, {
    interactive: true,
    onShowAll: allItems => openAllPiecesModal(outfit.title, allItems)
  });
  body.append(stage);

  const list = document.createElement('div');
  list.className = 'compare-list';
  list.style.marginTop = '16px';
  pieces.forEach(item => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'compare-row';
    const thumb = document.createElement('span');
    thumb.className = 'photo-frame';
    renderPhotoImg(thumb, item.photo, item.name);
    const info = document.createElement('span');
    info.className = 'compare-row-info';
    info.innerHTML = `<b>${escapeHtml(item.name)}</b><small>${escapeHtml(item.color)} · ${escapeHtml(item.season)}</small>`;
    const arrow = document.createElement('span');
    arrow.className = 'compare-row-arrow';
    arrow.textContent = '→';
    row.append(thumb, info, arrow);
    row.addEventListener('click', () => { closeUtility(); openDetail(item.id); });
    list.append(row);
  });
  body.append(list);

  openUtility(outfit.title, body, `
    <button class="btn-secondary" id="deleteSavedOutfit" type="button">삭제</button>
    <button class="btn-primary" id="wearSavedOutfit" type="button">오늘 입음</button>
  `);

  document.getElementById('wearSavedOutfit').addEventListener('click', () => {
    closeUtility();
    logWear(outfit.itemIds, outfit.title);
  });
  document.getElementById('deleteSavedOutfit').addEventListener('click', () => {
    state.savedOutfits = state.savedOutfits.filter(o => o.id !== outfit.id);
    closeUtility();
    commitAndRender();
    showToast('저장한 코디를 지웠어요');
  });
}

function openAllSavedOutfitsModal() {
  const wrap = document.createElement('div');
  wrap.className = 'saved-outfits-grid';
  [...state.savedOutfits].reverse().forEach(saved => {
    const pieces = saved.itemIds.map(id => state.items.find(i => i.id === id && !i.deletedAt)).filter(Boolean);
    if (pieces.length < 2) return;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'saved-outfit-card';
    const preview = document.createElement('div');
    renderLookbookGrid(preview, pieces, { interactive: false, compact: true });
    const title = document.createElement('b');
    title.textContent = saved.title;
    const meta = document.createElement('small');
    meta.textContent = `${pieces.length}벌`;
    card.append(preview, title, meta);
    card.addEventListener('click', () => openSavedOutfitDetail(saved.id));
    wrap.append(card);
  });
  openUtility('저장한 내 코디', wrap);
}

function openAllPiecesModal(title, items) {
  const list = document.createElement('div');
  list.className = 'compare-list';
  items.forEach(item => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'compare-row';
    const thumb = document.createElement('span');
    thumb.className = 'photo-frame';
    renderPhotoImg(thumb, item.photo, item.name);
    const info = document.createElement('span');
    info.className = 'compare-row-info';
    info.innerHTML = `<b>${escapeHtml(item.name)}</b><small>${escapeHtml(item.color)} · ${escapeHtml(item.season)}</small>`;
    row.append(thumb, info);
    row.addEventListener('click', () => { closeUtility(); openDetail(item.id); });
    list.append(row);
  });
  openUtility(`${title} · 전체 ${items.length}벌`, list);
}

function openWearLogDetail(log) {
  const items = (log.itemIds || []).map(id => state.items.find(i => i.id === id)).filter(Boolean);
  openAllPiecesModal(`${log.outfitTitle || '착용 기록'} (${formatKoreanMonthDay(log.date)})`, items);
}

function currentOutfit() {
  const choices = getRecommendations(outfitContext.occasion, outfitContext.focusItemId);
  return choices[outfitContext.index % Math.max(1, choices.length)] || null;
}

function saveRecommendationFeedback(outfit, value, reasons = []) {
  if (!outfit) return;
  const key = recommendationKey(outfit, outfitContext.occasion);
  const existing = outfitFeedbackValue(outfit, outfitContext.occasion);
  if (existing === value && !reasons.length) {
    delete state.recommendationFeedback[key];
    commitAndRender();
    showToast('선택을 해제했어요');
    return;
  }
  state.recommendationFeedback[key] = {
    value,
    reasons,
    itemIds: outfit.itemIds,
    occasion: outfitContext.occasion,
    updatedAt: new Date().toISOString()
  };
  if (value === 'dislike') outfitContext.index = 0;
  commitAndRender();
  showToast(value === 'like' ? '이 조합의 분위기를 다음 제안에 반영했어요' : '별로였던 이유를 기억하고 다음 조합에서 제외할게요');
}

function openDislikeFeedback() {
  const outfit = currentOutfit();
  if (!outfit) return;
  if (outfitFeedbackValue(outfit, outfitContext.occasion) === 'dislike') {
    saveRecommendationFeedback(outfit, 'dislike');
    return;
  }
  const reasons = ['색 조합이 아쉬워요', '핏·비율이 아쉬워요', '오늘 일정과 안 맞아요', '너무 꾸민 느낌이에요', '그냥 내 취향이 아니에요'];
  openUtility('어떤 점이 아쉬웠나요?', `
    <p class="data-copy">선택한 이유를 다음 추천에서 피하고, 더 잘 맞는 조합을 고르는 기준으로 써요.</p>
    <div class="feedback-chips" id="outfitFeedbackReasons">${reasons.map(r => `<button type="button" aria-pressed="false" data-feedback-reason="${r}">${r}</button>`).join('')}</div>
  `, `<button class="btn-primary" id="saveDislikeFeedback" type="button">다음 추천에 반영</button>`, true);

  document.querySelectorAll('[data-feedback-reason]').forEach(btn => btn.addEventListener('click', () => setPressed(btn, !btn.classList.contains('selected'), 'selected')));
  document.getElementById('saveDislikeFeedback').addEventListener('click', () => {
    const selected = [...document.querySelectorAll('[data-feedback-reason].selected')].map(b => b.dataset.feedbackReason);
    closeUtility();
    saveRecommendationFeedback(outfit, 'dislike', selected);
  });
}

function saveCurrentOutfit() {
  const outfit = currentOutfit();
  if (!outfit) return showToast('먼저 보유 중인 옷을 두 벌 이상 등록해 주세요');
  if (isOutfitAlreadySaved(outfit)) return showToast('이미 저장한 코디예요');
  state.savedOutfits.push({
    id: uid('outfit'),
    title: outfit.title,
    occasion: outfitContext.occasion,
    itemIds: [...outfit.itemIds],
    favorite: true,
    createdAt: isoDate()
  });
  commitAndRender();
  showToast('코디를 저장했어요');
}

function wardrobePayload() {
  return ownedItems().slice(0, 80).map(item => ({
    id: item.id, name: item.name, type: item.type, color: item.color, season: item.season, tags: (item.tags || []).slice(0, 6)
  }));
}

function feedbackForAssistant() {
  return Object.values(state.recommendationFeedback || {}).slice(-16).map(entry => {
    if (typeof entry === 'string') return { value: entry };
    return {
      value: entry?.value,
      reasons: Array.isArray(entry?.reasons) ? entry.reasons.slice(0, 4) : [],
      itemIds: Array.isArray(entry?.itemIds) ? entry.itemIds.slice(0, 4) : [],
      occasion: entry?.occasion || ''
    };
  });
}

function localWardrobeReply(message) {
  if (!/(옷|코디|입|룩|추천|출근|데이트|약속|색|신발|가방|아우터|원피스|상의|하의|재킷|바지|트렌드|유행|시즌)/.test(message)) {
    return '지금 옷장에 있는 옷으로 코디를 고르는 질문만 도와드려요.';
  }
  const outfit = getRecommendations(outfitContext.occasion)[0];
  if (!outfit) {
    const gap = getWardrobeGap(outfitContext.occasion);
    return gap
      ? `지금은 ${gap}${gap.endsWith('의') ? '가' : '이'} 부족해서 억지로 조합을 만들지 않았어요. 부족한 옷을 추가하면 바로 추천해 드릴게요.`
      : '보유 중인 옷으로 새로운 조합을 만들기 어려워요. 옷을 한 벌 더 추가해 보세요.';
  }
  const names = outfit.itemIds.map(id => state.items.find(i => i.id === id)?.name).filter(Boolean).join(' · ');
  return `현재 보유 중인 ${names} 조합을 먼저 추천할게요. ${outfit.reason}`;
}

function openWardrobeChat() {
  const messages = state.chatMessages || [];
  openUtility('옷장 어시스턴트', `
    <div class="chat-notice">보유 중인 옷만 펼쳐보고 답해요. 조합이 부족할 때는 억지로 만들지 않고 부족한 카테고리를 알려드려요.</div>
    <div class="chat-thread" id="chatThread">${messages.length ? messages.slice(-6).map(e => `<p class="chat-bubble ${e.role}">${escapeHtml(e.text)}</p>`).join('') : '<p class="chat-bubble assistant">오늘 어떤 자리인지 물어보세요. 현재 옷장에 있는 옷만으로 조합을 제안해 드릴게요.</p>'}</div>
  `, `
    <form class="chat-form" id="wardrobeChatForm">
      <input class="form-input" id="wardrobeChatInput" maxlength="180" placeholder="예: 이 재킷에 어울리는 하의 골라줘" aria-label="코디 질문" />
      <button type="submit">보내기</button>
    </form>
  `, true);

  const thread = document.getElementById('chatThread');
  thread.scrollTop = thread.scrollHeight;
  document.getElementById('wardrobeChatForm').addEventListener('submit', async event => {
    event.preventDefault();
    const input = document.getElementById('wardrobeChatInput');
    const message = input.value.trim();
    if (!message) return;
    state.chatMessages = [...(state.chatMessages || []), { role: 'user', text: message }].slice(-12);
    persist();
    thread.insertAdjacentHTML('beforeend', `<p class="chat-bubble user">${escapeHtml(message)}</p>`);
    input.value = '';
    input.disabled = true;

    let reply = localWardrobeReply(message);
    const canUseAssistant = reserveAiUse('chat');
    const asksTrend = /트렌드|유행|이번 시즌|요즘|현재/.test(message);
    const allowTrendSearch = canUseAssistant && asksTrend && reserveAiUse('trend');
    if (canUseAssistant) {
      try {
        const response = await fetch('/api/wardrobe-assistant', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message,
            items: wardrobePayload(),
            profile: { ...(state.styleProfile || defaultState().styleProfile), taste: state.tasteProfile || defaultState().tasteProfile },
            feedback: feedbackForAssistant(),
            allowTrendSearch
          })
        });
        if (response.status === 401) { showAccessGate('접속 코드가 만료됐어요. 다시 입력해 주세요.'); return; }
        if (response.ok) {
          const data = await response.json();
          if (data.reply) reply = data.reply;
        }
      } catch {
        // Local fallback already prepared
      }
    } else {
      showToast(`오늘의 AI 코디 대화 ${AI_DAILY_LIMITS.chat}회를 모두 사용했어요`);
    }
    state.chatMessages = [...state.chatMessages, { role: 'assistant', text: reply }].slice(-12);
    persist();
    thread.insertAdjacentHTML('beforeend', `<p class="chat-bubble assistant">${escapeHtml(reply)}</p>`);
    thread.scrollTop = thread.scrollHeight;
    input.disabled = false;
    input.focus();
  });
}

function openShoppingImport() {
  openUtility('상품 가져오기', `
    <div class="photo-upload-block">
      <button class="photo-preview-box" id="shoppingPhotoButton" type="button"><span class="photo-placeholder-icon">＋</span><span class="photo-placeholder-text">사진</span></button>
      <div class="photo-upload-controls">
        <button class="surface-btn" id="pickShoppingPhotoBtn" type="button">상품 사진 선택</button>
        <p class="field-hint">사진이나 상품명으로 보유 옷과 비교해 드려요.</p>
      </div>
    </div>
    <input class="visually-hidden" id="shoppingPhotoInput" type="file" accept="image/*" />
    <label class="field"><span>상품명</span><input class="form-input" id="productNameInput" maxlength="40" placeholder="예: 베이지 재킷" /></label>
    <label class="field"><span>가격 <small>선택</small></span><input class="form-input" id="productPriceInput" inputmode="numeric" placeholder="예: 189000" /></label>
    <label class="field"><span>상품 링크 <small>선택</small></span><input class="form-input" id="productUrlInput" type="url" placeholder="https://" /></label>
  `, `<button class="btn-primary" id="saveProduct" type="button">옷장과 비교하기</button>`, true);

  let productPhoto = null;
  const photoInput = document.getElementById('shoppingPhotoInput');
  const openPicker = () => photoInput.click();
  document.getElementById('shoppingPhotoButton').addEventListener('click', openPicker);
  document.getElementById('pickShoppingPhotoBtn').addEventListener('click', openPicker);
  photoInput.addEventListener('change', async () => {
    if (!photoInput.files[0]) return;
    try {
      productPhoto = await resizeImage(photoInput.files[0]);
      const box = document.getElementById('shoppingPhotoButton');
      box.classList.add('ready');
      renderPhotoImg(box, productPhoto, '상품 사진');
    } catch {
      showToast('조금 더 큰 사진을 선택해 주세요');
    }
  });

  document.getElementById('saveProduct').addEventListener('click', () => {
    const name = document.getElementById('productNameInput').value.trim();
    if (!name) return showToast('상품명을 적어 주세요');
    const rawPrice = document.getElementById('productPriceInput').value.replace(/\D/g, '');
    const price = rawPrice ? Number(rawPrice) : null;
    state.shopping = {
      name,
      photo: productPhoto,
      price,
      url: document.getElementById('productUrlInput').value.trim(),
      decision: '고민 중',
      remindAt: addDays(3)
    };
    closeUtility();
    commitAndRender();
    goTo('shopping');
    showToast('내 옷장과 비교했어요');
  });
}

function openTasteAndProfile() {
  const taste = state.tasteProfile || defaultState().tasteProfile;
  const profile = state.styleProfile || defaultState().styleProfile;
  const styleOpts = ['미니멀', '클래식', '페미닌', '캐주얼', '빈티지', '스트릿'];
  const stapleOpts = ['셔츠·니트', '데님·슬랙스', '원피스·스커트', '재킷·아우터'];
  const priorityOpts = ['편안함', '단정함', '분위기', '포인트'];

  openUtility('내 취향 설정', `
    <div class="onboarding-form">
      <fieldset>
        <legend>좋아하는 분위기</legend>
        <div class="taste-grid" id="editStyles">${styleOpts.map(s => `<button type="button" class="${taste.styles?.includes(s) ? 'selected' : ''}" aria-pressed="${Boolean(taste.styles?.includes(s))}" data-val="${s}">${s}</button>`).join('')}</div>
      </fieldset>
      <fieldset>
        <legend>자주 입는 옷</legend>
        <div class="taste-grid two-col" id="editStaples">${stapleOpts.map(s => `<button type="button" class="${taste.staples?.includes(s) ? 'selected' : ''}" aria-pressed="${Boolean(taste.staples?.includes(s))}" data-val="${s}">${s}</button>`).join('')}</div>
      </fieldset>
      <fieldset>
        <legend>가장 중요한 기준</legend>
        <div class="taste-grid two-col" id="editPriorities">${priorityOpts.map(s => `<button type="button" class="${taste.priorities?.includes(s) ? 'selected' : ''}" aria-pressed="${Boolean(taste.priorities?.includes(s))}" data-val="${s}">${s}</button>`).join('')}</div>
      </fieldset>
      <details class="more-taste-details" ${profile.configured ? 'open' : ''}>
        <summary>체형·실루엣 기준 설정 (선택)</summary>
        <div class="more-taste-body">
          <div class="compact-fields">
            <label class="field"><span>키 (cm)</span><input class="form-input" id="profileHeight" inputmode="numeric" value="${profile.configured ? escapeHtml(profile.height) : ''}" placeholder="선택" /></label>
            <label class="field"><span>몸무게 (kg)</span><input class="form-input" id="profileWeight" inputmode="numeric" value="${profile.configured ? escapeHtml(profile.weight) : ''}" placeholder="선택" /></label>
          </div>
          <label class="field"><span>선호하는 연출</span><input class="form-input" id="profilePreferenceInput" maxlength="60" value="${profile.configured ? escapeHtml(profile.preference) : ''}" placeholder="예: 편안하고 단정한 실루엣" /></label>
        </div>
      </details>
    </div>
  `, `<button class="btn-primary" id="saveTasteSettings" type="button">취향 저장</button>`, true);

  document.querySelectorAll('#editStyles button, #editStaples button, #editPriorities button').forEach(btn => {
    btn.addEventListener('click', () => setPressed(btn, !btn.classList.contains('selected'), 'selected'));
  });

  document.getElementById('saveTasteSettings').addEventListener('click', () => {
    const pick = id => [...document.querySelectorAll(`#${id} button.selected`)].map(b => b.dataset.val);
    state.tasteProfile = { completed: true, styles: pick('editStyles'), staples: pick('editStaples'), priorities: pick('editPriorities') };
    const hVal = document.getElementById('profileHeight').value.trim();
    const wVal = document.getElementById('profileWeight').value.trim();
    const prefVal = document.getElementById('profilePreferenceInput').value.trim();
    if (hVal || wVal || prefVal) {
      const h = Number(hVal) || profile.height;
      const w = Number(wVal) || profile.weight;
      state.styleProfile = {
        configured: true,
        height: Math.min(220, Math.max(120, h)),
        weight: Math.min(180, Math.max(30, w)),
        silhouette: profile.silhouette,
        preference: prefVal || profile.preference
      };
    }
    closeUtility();
    commitAndRender();
    showToast('취향 설정을 저장했어요');
  });
}

function openRecordView(view) {
  let rows = '';
  let title = '';
  if (view === 'wear') {
    title = '착용 기록';
    rows = state.wearLogs.slice().reverse().map(log =>
      `<li><b>${escapeHtml(log.outfitTitle || `${log.itemIds.length}벌 착용`)}</b><span>${escapeHtml(formatKoreanMonthDay(log.date))} · ${log.itemIds.length}벌</span></li>`
    ).join('');
  } else if (view === 'favorites') {
    title = '즐겨찾기';
    const itemRows = activeItems().filter(i => i.favorite).map(i =>
      `<li><b>${escapeHtml(i.name)}</b><span>${escapeHtml(i.color)} · ${escapeHtml(i.season)}</span></li>`
    );
    const outfitRows = state.savedOutfits.filter(o => o.favorite).map(o =>
      `<li><b>${escapeHtml(o.title)}</b><span>저장한 코디 · ${o.itemIds.length}벌</span></li>`
    );
    rows = [...itemRows, ...outfitRows].join('');
  } else {
    title = '보관·정리';
    rows = activeItems().filter(i => i.status !== 'owned').map(i =>
      `<li><b>${escapeHtml(i.name)}</b><span>${escapeHtml(statusLabel(i.status))}</span></li>`
    ).join('');
  }
  openUtility(title, `<ul class="history-list">${rows || '<li class="empty-line">아직 남긴 기록이 없어요.</li>'}</ul>`);
}

function openDataSettings() {
  const usage = currentAiUsage();
  const isDemo = workspaceMode === 'demo';
  openUtility('더보기 · 데이터 관리', `
    <p class="data-copy">사진과 기록은 변경할 때마다 이 기기에 자동 저장됩니다. ${isDemo ? '현재는 예시 옷장을 체험 중이며 개인 기록과 분리되어 있어요.' : ''}</p>
    <span class="autosave-status" id="autosaveStatus">${lastSavedAt ? `자동 저장됨 · ${new Date(lastSavedAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}` : '자동 저장 켜짐'}</span>
    <p class="data-copy">오늘의 AI 사용량 · 대화 ${usage.chat}/${AI_DAILY_LIMITS.chat} · 사진 분석 ${usage.image}/${AI_DAILY_LIMITS.image} · 트렌드 ${usage.trend}/${AI_DAILY_LIMITS.trend}</p>
    <div class="data-actions">
      ${isDemo
        ? `<button class="btn-secondary" id="resetDemoFresh" type="button">예시 옷장 처음으로</button>
           <button class="btn-primary" id="switchToPersonalFromMenu" type="button">내 옷장으로 전환</button>`
        : `<button class="btn-secondary" id="openDemoFromMenu" type="button">예시 옷장 둘러보기 (12벌)</button>`
      }
      <button class="btn-secondary" id="exportData" type="button">백업 파일 내보내기 (JSON)</button>
      <button class="btn-secondary" id="importData" type="button">백업 파일 가져오기</button>
      <input class="visually-hidden" id="backupInput" type="file" accept="application/json" />
      <button class="btn-secondary" id="lockThisDevice" type="button">이 기기에서 잠그기</button>
      ${!isDemo ? `<button class="danger-link" id="resetData" type="button">내 옷장 전체 초기화</button>` : ''}
    </div>
  `);

  document.getElementById('resetDemoFresh')?.addEventListener('click', async () => {
    closeUtility();
    await enterDemoMode(null, true);
    showToast('예시 옷장을 처음 상태로 되돌렸어요');
  });
  document.getElementById('switchToPersonalFromMenu')?.addEventListener('click', async () => {
    closeUtility();
    await switchToPersonalMode();
  });
  document.getElementById('openDemoFromMenu')?.addEventListener('click', async () => {
    closeUtility();
    await enterDemoMode(state.tasteProfile, false);
    showToast('예시 옷장 12벌을 열었어요');
  });

  document.getElementById('exportData').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ai-wardrobe-backup-${isoDate()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('백업 파일을 만들었어요');
  });

  const backupInput = document.getElementById('backupInput');
  document.getElementById('importData').addEventListener('click', () => backupInput.click());
  backupInput.addEventListener('change', async () => {
    try {
      const incoming = JSON.parse(await backupInput.files[0].text());
      if (![1, 2, 3, 4, 5, 6].includes(incoming?.version) || !Array.isArray(incoming.items)) throw new Error('invalid');
      workspaceMode = 'personal';
      personalState = normalizeState(incoming);
      personalState.onboardingSeen = true;
      state = personalState;
      closeUtility();
      await persist(false);
      renderAll();
      showToast('백업을 복원했어요');
    } catch {
      showToast('올바른 백업 파일이 아니에요');
    }
  });

  document.getElementById('resetData')?.addEventListener('click', async () => {
    if (!confirm('내 옷장의 옷과 기록을 모두 지울까요? 이 작업은 되돌릴 수 없어요.')) return;
    personalState = defaultState();
    personalState.onboardingSeen = true;
    state = personalState;
    closeUtility();
    await persist(false);
    renderAll();
    goTo('home');
    showToast('내 옷장을 초기화했어요');
  });

  document.getElementById('lockThisDevice').addEventListener('click', async () => {
    if (localPreview()) return showToast('로컬 미리보기에서는 잠금을 사용하지 않아요');
    await fetch('/api/access', { method: 'DELETE', credentials: 'same-origin' });
    closeUtility();
    showAccessGate('이 기기에서 옷장을 잠갔어요. 다시 열려면 접속 코드를 입력해 주세요.');
  });
}

/* ============================================================
   EVENT BINDINGS
   ============================================================ */

tabs.forEach(tab => tab.addEventListener('click', () => goTo(tab.dataset.tab)));
document.querySelectorAll('[data-go]').forEach(btn => btn.addEventListener('click', () => goTo(btn.dataset.go)));
document.getElementById('headerAddBtn').addEventListener('click', () => openAddSheet(true));
document.getElementById('moreButton').addEventListener('click', openDataSettings);
document.getElementById('switchWorkspaceBtn').addEventListener('click', switchToPersonalMode);

// Home actions
document.getElementById('homeLookDetail').addEventListener('click', () => {
  outfitContext = { occasion: '출근', index: 0, focusItemId: null };
  renderOutfit();
  goTo('outfits');
});
document.getElementById('homeWearOutfit').addEventListener('click', () => {
  const outfit = getRecommendations('출근')[0];
  if (outfit) logWear(outfit.itemIds, outfit.title);
  else showToast('보유 중인 옷을 두 벌 이상 등록해 주세요');
});
document.getElementById('homeAdd').addEventListener('click', () => openAddSheet(true));
document.getElementById('homeComposer').addEventListener('click', openOutfitComposer);
document.getElementById('homeShopping').addEventListener('click', () => goTo('shopping'));
document.getElementById('emptyHomeAdd').addEventListener('click', () => openAddSheet(true));
document.getElementById('emptyHomeDemo').addEventListener('click', () => enterDemoMode(state.tasteProfile, false));

// Closet controls
closetSearch.addEventListener('input', renderCloset);
clearSearchBtn.addEventListener('click', () => { closetSearch.value = ''; renderCloset(); closetSearch.focus(); });
document.querySelectorAll('#categoryChips .choice-chip').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#categoryChips .choice-chip').forEach(c => setPressed(c, c === btn));
    activeFilter = btn.dataset.filter;
    renderCloset();
  });
});
document.getElementById('sortButton').addEventListener('click', openSortSheet);
document.getElementById('filterButton').addEventListener('click', openFilterSheet);

// Outfits controls
document.querySelectorAll('.occasion-chips .choice-chip').forEach(btn => {
  btn.addEventListener('click', () => {
    outfitContext = { occasion: btn.dataset.occasion, index: 0, focusItemId: outfitContext.focusItemId };
    renderOutfit();
  });
});
document.getElementById('clearOutfitFocus').addEventListener('click', () => {
  outfitContext.focusItemId = null;
  outfitContext.index = 0;
  renderOutfit();
});
document.getElementById('nextOutfit').addEventListener('click', () => {
  const choices = getRecommendations(outfitContext.occasion, outfitContext.focusItemId);
  if (choices.length > 1) {
    outfitContext.index = (outfitContext.index + 1) % choices.length;
    renderOutfit();
  }
});
document.getElementById('saveOutfit').addEventListener('click', saveCurrentOutfit);
document.getElementById('wearOutfit').addEventListener('click', () => {
  const outfit = currentOutfit();
  if (outfit) logWear(outfit.itemIds, outfit.title);
});
document.getElementById('likeOutfit').addEventListener('click', () => saveRecommendationFeedback(currentOutfit(), 'like'));
document.getElementById('dislikeOutfit').addEventListener('click', openDislikeFeedback);
document.getElementById('openOutfitComposer').addEventListener('click', openOutfitComposer);
document.getElementById('openAllSavedOutfits').addEventListener('click', openAllSavedOutfitsModal);
document.getElementById('openWardrobeChat').addEventListener('click', openWardrobeChat);

// Shopping controls
document.getElementById('importProduct').addEventListener('click', openShoppingImport);
document.getElementById('emptyImportProduct').addEventListener('click', openShoppingImport);
document.querySelectorAll('[data-decision]').forEach(btn => {
  btn.addEventListener('click', () => {
    if (!state.shopping) return;
    state.shopping.decision = btn.dataset.decision;
    state.shopping.remindAt = btn.dataset.decision === '고민 중' ? addDays(3) : null;
    commitAndRender();
    showToast(btn.dataset.decision === '고민 중' ? `${formatKoreanMonthDay(state.shopping.remindAt)} 다시 확인해요` : `${btn.dataset.decision}로 기록했어요`);
  });
});

// Record controls
document.getElementById('openAllWearLogs').addEventListener('click', () => openRecordView('wear'));
document.querySelectorAll('[data-record-view]').forEach(btn => btn.addEventListener('click', () => openRecordView(btn.dataset.recordView)));
document.getElementById('openStyleProfile').addEventListener('click', openTasteAndProfile);
document.getElementById('openDataSettings').addEventListener('click', openDataSettings);

// Add Sheet controls
document.getElementById('closeSheet').addEventListener('click', closeAddSheet);
sheetBackdrop.addEventListener('click', event => { if (event.target === sheetBackdrop) closeAddSheet(); });
document.getElementById('pickPhotoBtn').addEventListener('click', () => document.getElementById('clothingPhotoInput').click());
cameraArea.addEventListener('click', () => {
  if (newItemPhoto) {
    photoZoomImg.src = newItemPhoto;
    photoZoomBackdrop.hidden = false;
  } else {
    document.getElementById('clothingPhotoInput').click();
  }
});
document.getElementById('closePhotoZoom').addEventListener('click', () => { photoZoomBackdrop.hidden = true; });
photoZoomBackdrop.addEventListener('click', event => { if (event.target === photoZoomBackdrop) photoZoomBackdrop.hidden = true; });
document.getElementById('clothingPhotoInput').addEventListener('change', event => handleClothingPhoto(event.target.files[0]));
document.getElementById('analyzeTags').addEventListener('click', analyzeClothingPhoto);
document.querySelectorAll('#newItemCategoryChips .choice-chip').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#newItemCategoryChips .choice-chip').forEach(c => setPressed(c, c === btn));
  });
});
document.getElementById('toggleAllColors').addEventListener('click', event => {
  colorPickerExpanded = !colorPickerExpanded;
  event.currentTarget.textContent = colorPickerExpanded ? '접기 ▴' : '전체 25색 ▾';
  event.currentTarget.setAttribute('aria-expanded', String(colorPickerExpanded));
  renderAddColorPicker();
});
document.getElementById('newItemColor').addEventListener('change', renderAddColorPicker);
window.addEventListener('resize', () => { if (!sheetBackdrop.hidden) renderAddColorPicker(); });
renderAddColorPicker();
saveNewItem.addEventListener('click', () => saveClothing(false));
saveAndAdd.addEventListener('click', () => saveClothing(true));

// Detail controls
document.getElementById('detailClose').addEventListener('click', closeDetail);
document.getElementById('detailEdit').addEventListener('click', openEditItem);
document.getElementById('detailWear').addEventListener('click', () => { if (detailItemId) logWear([detailItemId]); });
document.getElementById('detailFavorite').addEventListener('click', () => {
  const item = state.items.find(entry => entry.id === detailItemId);
  if (!item) return;
  item.favorite = !item.favorite;
  commitAndRender();
  showToast(item.favorite ? '즐겨찾기에 담았어요' : '즐겨찾기에서 뺐어요');
});
document.getElementById('detailStatus').addEventListener('change', event => {
  const item = state.items.find(entry => entry.id === detailItemId);
  if (!item) return;
  item.status = event.target.value;
  commitAndRender();
  showToast(`${statusLabel(item.status)}으로 변경했어요`);
});
document.getElementById('archiveItem').addEventListener('click', () => {
  const item = state.items.find(entry => entry.id === detailItemId);
  if (!item) return;
  item.deletedAt = item.deletedAt ? null : isoDate();
  closeDetail();
  commitAndRender();
  showToast(item.deletedAt ? '휴지통으로 이동했어요' : '옷장으로 복원했어요');
});

// Utility sheet controls
document.getElementById('closeUtility').addEventListener('click', closeUtility);
utilityBackdrop.addEventListener('click', event => { if (event.target === utilityBackdrop) closeUtility(); });

// Onboarding controls
document.querySelectorAll('[data-taste-group] button').forEach(btn => {
  btn.addEventListener('click', () => setPressed(btn, !btn.classList.contains('selected'), 'selected'));
});

function readOnboardingTaste() {
  const pick = group => [...document.querySelectorAll(`[data-taste-group="${group}"] .selected`)].map(b => b.dataset.taste);
  return { styles: pick('styles'), staples: pick('staples'), priorities: pick('priorities') };
}

document.getElementById('startDemoWardrobe').addEventListener('click', async () => {
  await enterDemoMode(readOnboardingTaste(), true);
});

document.getElementById('openWardrobe').addEventListener('click', async () => {
  const taste = readOnboardingTaste();
  workspaceMode = 'personal';
  personalState.tasteProfile = { completed: true, ...taste };
  personalState.onboardingSeen = true;
  state = personalState;
  welcomeOverlay.classList.add('hidden');
  await persist(false);
  renderAll();
  goTo('home');
  openAddSheet(true);
});

// Access gate form
document.getElementById('accessForm').addEventListener('submit', async event => {
  event.preventDefault();
  if (localPreview()) { accessOverlay.classList.add('hidden'); await initializeApp(); return; }
  const input = document.getElementById('accessCodeInput');
  const button = event.currentTarget.querySelector('button');
  button.disabled = true;
  accessMessage.textContent = '접속 코드를 확인하고 있어요.';
  try {
    const response = await fetch('/api/access', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: input.value })
    });
    if (!response.ok) throw new Error(response.status === 503 ? 'not_configured' : 'invalid_code');
    input.value = '';
    accessOverlay.classList.add('hidden');
    await initializeApp();
  } catch (error) {
    accessMessage.textContent = error.message === 'not_configured'
      ? '접속 보호를 준비하고 있어요. 잠시 후 다시 열어 주세요.'
      : '코드가 맞지 않아요. 다시 확인해 주세요.';
  } finally {
    button.disabled = false;
  }
});

// Keyboard Escape handling
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (!photoZoomBackdrop.hidden) photoZoomBackdrop.hidden = true;
  else if (!utilityBackdrop.hidden) closeUtility();
  else if (!detailOverlay.hidden) closeDetail();
  else if (!sheetBackdrop.hidden) closeAddSheet();
});

checkAccess().then(allowed => { if (allowed) return initializeApp(); });
