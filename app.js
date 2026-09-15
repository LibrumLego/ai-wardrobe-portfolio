const STORAGE_KEY = 'wardrobe-a-state-v1';
const DATABASE_NAME = 'wardrobe-a';
const DATABASE_VERSION = 1;
const DATABASE_STORE = 'app-state';

const LEGACY_DEMO_ITEM_IDS = new Set(['ivory-shirt', 'teal-cardigan', 'charcoal-slacks', 'cocoa-skirt', 'mary-jane', 'burgundy-bag', 'cream-trench', 'cobalt-scarf', 'navy-dress']);

function isoDate(date = new Date()) { return date.toISOString().slice(0, 10); }
function addDays(days) { const date = new Date(); date.setDate(date.getDate() + days); return isoDate(date); }

const defaultState = () => ({
  version: 5,
  onboardingSeen: false,
  items: [],
  wearLogs: [],
  savedOutfits: [],
  recommendationFeedback: {},
  styleProfile: { height: 165, weight: 55, silhouette: '균형 잡힌 비율', preference: '편안하고 단정한 실루엣' },
  tasteProfile: { completed: false, styles: [], staples: [], priorities: [] },
  aiUsage: { date: isoDate(), chat: 0, image: 0, trend: 0 },
  shopping: null
});

function normalizeState(parsed) {
  if (![1, 2, 3, 4, 5].includes(parsed?.version) || !Array.isArray(parsed.items)) return defaultState();
  const hadDemoItems = parsed.items.some(item => LEGACY_DEMO_ITEM_IDS.has(item.id));
  const trashExpiry = Date.now() - (30 * 24 * 60 * 60 * 1000);
  const items = parsed.items.filter(item => !LEGACY_DEMO_ITEM_IDS.has(item.id) && (!item.deletedAt || Number.isNaN(new Date(item.deletedAt).getTime()) || new Date(item.deletedAt).getTime() >= trashExpiry));
  const retainedIds = new Set(items.map(item => item.id));
  const savedOutfits = (parsed.savedOutfits || []).map(outfit => ({ ...outfit, itemIds: outfit.itemIds?.filter(id => retainedIds.has(id)) || [] })).filter(outfit => outfit.itemIds.length >= 2);
  const shopping = hadDemoItems ? null : (parsed.shopping || null);
  return { ...defaultState(), ...parsed, version: 5, items, savedOutfits, shopping, styleProfile: { ...defaultState().styleProfile, ...(parsed.styleProfile || {}) }, tasteProfile: { ...defaultState().tasteProfile, ...(parsed.tasteProfile || {}) }, aiUsage: { ...defaultState().aiUsage, ...(parsed.aiUsage || {}) }, wearLogs: (parsed.wearLogs || []).filter(log => log.itemIds?.some(id => retainedIds.has(id))) };
}

let databasePromise;
function openDatabase() {
  if (databasePromise) return databasePromise;
  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => request.result.createObjectStore(DATABASE_STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return databasePromise;
}

async function readStoredState() {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction(DATABASE_STORE, 'readonly').objectStore(DATABASE_STORE).get(STORAGE_KEY);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

async function writeStoredState(snapshot) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(DATABASE_STORE, 'readwrite');
    transaction.objectStore(DATABASE_STORE).put(snapshot, STORAGE_KEY);
    transaction.oncomplete = () => { lastSavedAt = Date.now(); autosavePending = false; updateAutosaveStatus(); resolve(); };
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

async function hydrateState() {
  let stored = await readStoredState();
  if (!stored) {
    try {
      const legacy = localStorage.getItem(STORAGE_KEY);
      if (legacy) {
        stored = JSON.parse(legacy);
        await writeStoredState(normalizeState(stored));
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (error) { console.warn('기존 저장 데이터를 옮기지 못했습니다.', error); }
  }
  state = normalizeState(stored);
  lastSavedAt = stored ? Date.now() : null;
  updateAutosaveStatus();
}

let state = defaultState();
let toastTimer;
let activeFilter = 'all';
let detailItemId = null;
let sortMode = 'recent';
let advancedFilters = { season: 'all', status: 'active', favorite: false };
let outfitContext = { occasion: '출근', index: 0 };
let newItemPhoto = null;
let newItemAnalysis = null;
let lastSavedAt = null;
let autosavePending = false;

const pages = [...document.querySelectorAll('.page')];
const tabs = [...document.querySelectorAll('.tab')];
const pageScroll = document.getElementById('pageScroll');
const toast = document.getElementById('toast');
const closetSearch = document.getElementById('closetSearch');
const sheetBackdrop = document.getElementById('sheetBackdrop');
const utilityBackdrop = document.getElementById('utilityBackdrop');
const cameraArea = document.getElementById('cameraArea');
const saveNewItem = document.getElementById('saveNewItem');
const saveAndAdd = document.getElementById('saveAndAdd');
const detailOverlay = document.getElementById('detailOverlay');

let persistQueue = Promise.resolve();
function updateAutosaveStatus() {
  const status = document.getElementById('autosaveStatus');
  if (!status) return;
  if (autosavePending) { status.textContent = '자동 저장 중…'; return; }
  status.textContent = lastSavedAt ? `자동 저장됨 · ${new Date(lastSavedAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}` : '자동 저장 켜짐';
}
function persist() {
  const snapshot = JSON.parse(JSON.stringify(state));
  autosavePending = true;
  updateAutosaveStatus();
  persistQueue = persistQueue.catch(() => undefined).then(() => writeStoredState(snapshot));
  persistQueue = persistQueue.catch(error => { showToast('저장 공간이 부족해요. 사진을 줄이거나 백업 후 정리해 주세요.'); console.error(error); });
  return persistQueue;
}

// 변경 직후 저장을 기본으로 하고, 앱을 오래 열어둔 경우에도 대기 중인 변경을 놓치지 않아요.
setInterval(() => { if (autosavePending) persist(); }, 30000);
window.addEventListener('pagehide', () => { if (autosavePending) persist(); });

const AI_DAILY_LIMITS = { chat: 12, image: 12, trend: 2 };
function currentAiUsage() {
  if (!state.aiUsage || state.aiUsage.date !== isoDate()) state.aiUsage = { date: isoDate(), chat: 0, image: 0, trend: 0 };
  return state.aiUsage;
}
function reserveAiUse(kind) {
  const usage = currentAiUsage();
  if (usage[kind] >= AI_DAILY_LIMITS[kind]) return false;
  usage[kind] += 1; persist(); return true;
}

function uid(prefix) { return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }
function escapeHtml(value) { return String(value).replace(/[&<>'"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]); }

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('show');
  toastTimer = setTimeout(() => toast.classList.remove('show'), 1900);
}

const accessOverlay = document.getElementById('accessOverlay');
const accessMessage = document.getElementById('accessMessage');
let appInitialized = false;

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
    accessMessage.textContent = response.status === 503 ? '접속 보호를 준비하고 있어요. 잠시 후 다시 열어 주세요.' : '함께 보낸 접속 코드를 입력해 주세요.';
  } catch (error) {
    accessMessage.textContent = '인터넷에 연결한 뒤 다시 열어 주세요.';
  }
  showAccessGate();
  return false;
}

async function initializeApp() {
  if (appInitialized) return;
  await hydrateState();
  const now = new Date();
  const season = [12, 1, 2].includes(now.getMonth() + 1) ? '겨울' : [3, 4, 5].includes(now.getMonth() + 1) ? '봄' : [6, 7, 8].includes(now.getMonth() + 1) ? '여름' : '가을';
  document.getElementById('todayLabel').textContent = `${now.getMonth() + 1}월 ${now.getDate()}일 · ${season}`;
  document.getElementById('welcomeOverlay').classList.toggle('hidden', state.onboardingSeen && state.tasteProfile?.completed);
  renderAll();
  appInitialized = true;
}

function goTo(pageName) {
  pages.forEach(page => page.classList.toggle('active', page.dataset.page === pageName));
  tabs.forEach(tab => tab.classList.toggle('active', tab.dataset.tab === pageName));
  pageScroll.scrollTop = 0;
  document.querySelectorAll(`[data-page="${pageName}"] .reveal`).forEach(element => {
    element.style.animation = 'none';
    requestAnimationFrame(() => { element.style.animation = ''; });
  });
  if (pageName === 'closet') renderCloset();
  if (pageName === 'record') renderStats();
}

function setPhoto(element, item) {
  element.className = element.className.replace(/\bcrop-\d\b/g, '').trim();
  element.style.backgroundImage = '';
  element.style.backgroundPosition = '';
  element.style.backgroundSize = '';
  if (item.photo) {
    element.style.backgroundImage = `url("${item.photo}")`;
    element.style.backgroundPosition = 'center';
    element.style.backgroundSize = 'cover';
  } else element.classList.add(`crop-${item.crop || 1}`);
}

function activeItems() { return state.items.filter(item => !item.deletedAt); }
function ownedItems() { return activeItems().filter(item => item.status === 'owned'); }
function daysSince(dateString) { return dateString ? Math.max(0, Math.floor((new Date() - new Date(dateString)) / 86400000)) : null; }

function ordered(items, occasion) {
  const occasionWeight = { 출근: ['outer', 'bottom'], 데이트: ['dress', 'acc'], 일상: ['top', 'bottom'], 격식: ['outer', 'dress'] }[occasion] || [];
  return [...items].sort((a, b) => {
    const aScore = (a.favorite ? 3 : 0) + (occasionWeight.includes(a.type) ? 2 : 0) + Math.min(2, Math.floor((daysSince(a.lastWornAt) || 0) / 30));
    const bScore = (b.favorite ? 3 : 0) + (occasionWeight.includes(b.type) ? 2 : 0) + Math.min(2, Math.floor((daysSince(b.lastWornAt) || 0) / 30));
    return bScore - aScore || a.name.localeCompare(b.name, 'ko');
  });
}

const neutralColors = new Set(['하얀색', '아이보리', '크림', '블랙', '회색', '차콜', '백멜란지', '네이비', '베이지', '브라운', '카멜', '실버']);

function outfitTitle(items, occasion, index) {
  const colors = items.slice(0, 2).map(item => item.color).filter(Boolean);
  const endings = { 출근: '단정한 균형', 데이트: '조용한 포인트', 일상: '가벼운 하루', 격식: '정돈된 선' };
  return colors.length > 1 ? `${colors.join('과 ')} ${endings[occasion]}` : `${occasion}을 위한 ${index + 1}번째 조합`;
}

function outfitReason(items, occasion) {
  const dormant = items.find(item => (daysSince(item.lastWornAt) || 0) > 30);
  const names = items.slice(0, 3).map(item => item.shortName || item.name).join(' · ');
  const profile = state.styleProfile || defaultState().styleProfile;
  const fitNote = `${profile.preference}을 살리도록 비율을 정리했어요.`;
  return dormant ? `${names} 모두 보유 중인 옷이에요. 오래 쉬었던 ${dormant.shortName || dormant.name}도 함께 골랐어요. ${fitNote}` : `${names} 모두 현재 보유 중인 옷만으로 조합했어요. ${occasion} 일정에 맞게 간결하게 정리했어요. ${fitNote}`;
}

function outfitFeedbackValue(outfit, occasion = outfitContext.occasion) {
  const feedback = state.recommendationFeedback?.[recommendationKey(outfit, occasion)];
  return typeof feedback === 'string' ? feedback : feedback?.value;
}

function itemScore(item, occasion) {
  const occasionWeight = { 출근: ['outer', 'bottom'], 데이트: ['dress', 'acc'], 일상: ['top', 'bottom'], 격식: ['outer', 'dress'] }[occasion] || [];
  return (item.favorite ? 3 : 0) + (occasionWeight.includes(item.type) ? 2 : 0) + Math.min(2, Math.floor((daysSince(item.lastWornAt) || 0) / 30));
}

function colourScore(items) {
  const colors = items.map(item => item.color).filter(Boolean);
  if (colors.length < 2) return 0;
  const neutralCount = colors.filter(color => neutralColors.has(color)).length;
  if (neutralCount === colors.length || neutralCount >= 1) return 2;
  return new Set(colors).size === 1 ? 1 : 0;
}

function getWardrobeGap(occasion = outfitContext.occasion) {
  const owned = ownedItems();
  const tops = owned.filter(item => item.type === 'top');
  const bottoms = owned.filter(item => item.type === 'bottom');
  const dresses = owned.filter(item => item.type === 'dress');
  const layers = owned.filter(item => item.type === 'outer' || item.type === 'acc');
  if (tops.length && bottoms.length) return null;
  if (dresses.length && layers.length) return null;
  if (!owned.length) return '상의와 하의, 또는 원피스와 가방·신발';
  if (tops.length && !bottoms.length) return '상의에 어울리는 하의 한 벌';
  if (bottoms.length && !tops.length) return '하의에 어울리는 상의 한 벌';
  if (dresses.length) return '원피스에 더할 가방·신발이나 아우터 한 점';
  return occasion === '격식' ? '단정한 상의와 하의 조합' : '상의와 하의 조합';
}

function referenceOutfitCopy(occasion = outfitContext.occasion) {
  const gap = getWardrobeGap(occasion);
  const examples = {
    출근: '밝은 상의와 일자 하의로 세로선을 정돈하는 방식',
    데이트: '편한 상의에 분위기 있는 하의를 더하거나 원피스에 작은 가방을 더하는 방식',
    일상: '기본 상의와 편한 하의에 포인트 하나만 더하는 방식',
    격식: '단정한 상의·하의를 아우터나 가방으로 마무리하는 방식'
  };
  if (!gap) return `별로라고 한 조합은 다음 추천에서 제외했어요. 지금은 억지로 새 조합을 만들기보다, 예시로 ${examples[occasion] || examples.일상}을 시도해 보는 건 어때요?`;
  return `지금은 ${gap}이 부족해서 가진 옷을 억지로 묶지 않았어요. 예시로 ${examples[occasion] || examples.일상}을 시도해 보는 건 어때요?`;
}

function getRecommendations(occasion = outfitContext.occasion) {
  const owned = ownedItems();
  const tops = ordered(owned.filter(item => item.type === 'top'), occasion);
  const bottoms = ordered(owned.filter(item => item.type === 'bottom'), occasion);
  const dresses = ordered(owned.filter(item => item.type === 'dress'), occasion);
  const outers = ordered(owned.filter(item => item.type === 'outer'), occasion);
  const accessories = ordered(owned.filter(item => item.type === 'acc'), occasion);
  const choices = [];
  const add = pieces => {
    const unique = [...new Map(pieces.filter(Boolean).map(item => [item.id, item])).values()];
    if (unique.length < 2 || choices.some(choice => recommendationKey(choice, occasion) === `${occasion}-${[...unique.map(item => item.id)].sort().join('|')}`)) return;
    const candidate = { itemIds: unique.map(item => item.id), crops: unique.map(item => item.crop || 1), title: outfitTitle(unique, occasion, choices.length), reason: outfitReason(unique, occasion) };
    if (outfitFeedbackValue(candidate, occasion) === 'dislike') return;
    candidate.score = unique.reduce((sum, item) => sum + itemScore(item, occasion), 0) + colourScore(unique) + (outfitFeedbackValue(candidate, occasion) === 'like' ? 8 : 0);
    choices.push(candidate);
  };
  tops.forEach((top, topIndex) => bottoms.forEach((bottom, bottomIndex) => add([top, bottom, accessories[(topIndex + bottomIndex) % Math.max(1, accessories.length)], (occasion === '격식' || occasion === '출근') ? outers[(topIndex + bottomIndex) % Math.max(1, outers.length)] : null])));
  dresses.forEach((dress, dressIndex) => {
    const accent = accessories[dressIndex % Math.max(1, accessories.length)] || outers[dressIndex % Math.max(1, outers.length)];
    if (accent) add([dress, accent, occasion === '격식' || occasion === '출근' ? outers[dressIndex % Math.max(1, outers.length)] : null]);
  });
  return choices.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, 'ko')).slice(0, 3);
}

function recommendationKey(outfit, occasion = outfitContext.occasion) { return `${occasion}-${[...(outfit?.itemIds || [])].sort().join('|') || 'empty'}`; }

function renderHome() {
  const items = activeItems();
  const profile = state.styleProfile || defaultState().styleProfile;
  document.getElementById('homeFitHint').textContent = `${profile.height}cm · ${profile.weight}kg의 ${profile.silhouette}을 기준으로, ${profile.preference}을 살린 보유 옷 조합이에요.`;
  const recent = [...items].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 4);
  const rail = document.getElementById('homeRecentGrid');
  rail.replaceChildren();
  recent.forEach(item => {
    const button = document.createElement('button'); button.className = 'recent-item'; button.type = 'button';
    const photo = document.createElement('span'); photo.className = 'item-photo'; setPhoto(photo, item);
    const name = document.createElement('b'); name.textContent = item.shortName || item.name;
    button.append(photo, name); button.addEventListener('click', () => openDetail(item.id)); rail.append(button);
  });
  if (!recent.length) rail.innerHTML = '<p class="empty-archive">첫 번째 옷을 등록하면 여기서 다시 볼 수 있어요.</p>';

  const rediscovery = [...items].filter(item => item.status === 'owned').sort((a, b) => (a.lastWornAt || '0000').localeCompare(b.lastWornAt || '0000'))[0];
  if (rediscovery) {
    document.getElementById('homeRediscovery').classList.remove('empty-rediscovery');
    setPhoto(document.getElementById('homeRediscoveryPhoto'), rediscovery);
    document.getElementById('homeRediscoverySeason').textContent = `${rediscovery.season} · 다시 꺼내보기`;
    document.getElementById('homeRediscoveryName').textContent = rediscovery.name;
    const gap = daysSince(rediscovery.lastWornAt);
    document.getElementById('homeRediscoveryText').textContent = gap === null ? '아직 착용 기록이 없어요. 새 코디로 꺼내볼까요?' : `마지막으로 입은 지 ${gap}일 됐어요.\n오늘의 제안에 함께 넣어봤어요.`;
    document.getElementById('homeRediscoveryAction').onclick = () => { goTo('outfits'); showToast(`${rediscovery.shortName}를 떠올리며 코디를 골랐어요`); };
    document.getElementById('homeRediscovery').onclick = event => { if (event.target.closest('button')) return; openDetail(rediscovery.id); };
  } else {
    const card = document.getElementById('homeRediscovery');
    card.classList.add('empty-rediscovery');
    document.getElementById('homeRediscoveryPhoto').className = 'item-photo';
    document.getElementById('homeRediscoverySeason').textContent = 'YOUR WARDROBE';
    document.getElementById('homeRediscoveryName').textContent = '아직 꺼내볼 옷이 없어요';
    document.getElementById('homeRediscoveryText').textContent = '사진으로 첫 옷을 등록하면, 오래 입지 않은 옷을 조용히 다시 찾아드릴게요.';
    document.getElementById('homeRediscoveryAction').textContent = '옷 등록하기 →';
    document.getElementById('homeRediscoveryAction').onclick = () => openAddSheet(true);
    card.onclick = null;
  }

  const outfit = getRecommendations('출근')[0];
  document.getElementById('homeLookVisual').classList.toggle('reference-look', !outfit);
  document.getElementById('homeOutfitTitle').textContent = outfit?.title || 'AI가 그려본 오늘의 방향';
  document.getElementById('homeOutfitReason').textContent = outfit?.reason || referenceOutfitCopy('출근');
  ['homeGarmentOne', 'homeGarmentTwo', 'homeGarmentThree'].forEach((id, index) => {
    const element = document.getElementById(id); const item = outfit?.itemIds?.map(itemId => state.items.find(entry => entry.id === itemId))[index];
    element.hidden = !item;
    if (item) setPhoto(element, item);
  });
}

function renderCloset() {
  const grid = document.getElementById('closetGrid');
  const query = closetSearch.value.trim().toLocaleLowerCase('ko');
  const items = state.items.filter(item => {
    const text = `${item.name} ${item.shortName} ${item.color} ${item.season} ${item.memo}`.toLocaleLowerCase('ko');
    const categoryMatch = activeFilter === 'all' || item.type === activeFilter;
    const seasonMatch = advancedFilters.season === 'all' || item.season.includes(advancedFilters.season) || item.season === '사계절';
    const statusMatch = advancedFilters.status === 'trash' ? Boolean(item.deletedAt) : !item.deletedAt && (advancedFilters.status === 'active' || item.status === advancedFilters.status);
    return categoryMatch && seasonMatch && statusMatch && (!advancedFilters.favorite || item.favorite) && (!query || text.includes(query));
  });
  items.sort((a, b) => sortMode === 'name' ? a.name.localeCompare(b.name, 'ko') : sortMode === 'worn' ? (b.lastWornAt || '').localeCompare(a.lastWornAt || '') : (b.createdAt || '').localeCompare(a.createdAt || ''));
  grid.replaceChildren();
  items.forEach(item => {
    const button = document.createElement('button');
    button.className = 'closet-item'; button.type = 'button'; button.dataset.itemId = item.id;
    const photo = document.createElement('span'); photo.className = 'item-photo'; setPhoto(photo, item);
    const meta = document.createElement('span'); meta.className = 'item-meta';
    const name = document.createElement('b'); name.textContent = item.shortName || item.name;
    const details = document.createElement('small'); details.textContent = `${item.favorite ? '♥ · ' : ''}${item.color} · ${item.season}`;
    meta.append(name, details); button.append(photo, meta); button.addEventListener('click', () => openDetail(item.id)); grid.append(button);
  });
  document.getElementById('itemCount').textContent = items.length;
  document.getElementById('emptyResult').classList.toggle('show', items.length === 0);
  document.querySelector('.filter-dot').hidden = advancedFilters.season === 'all' && advancedFilters.status === 'active' && !advancedFilters.favorite;
}

function renderStats() {
  const items = activeItems();
  const monthlyWear = state.wearLogs.filter(log => log.date.startsWith(isoDate().slice(0, 7))).length;
  const favoriteItems = items.filter(item => item.favorite).length;
  const favoriteOutfits = state.savedOutfits.filter(outfit => outfit.favorite).length;
  const archiveCandidates = items.filter(item => item.status === 'candidate').length;
  document.getElementById('homeClothingCount').textContent = items.length;
  document.getElementById('homeOutfitCount').textContent = getRecommendations('출근').length + state.savedOutfits.length;
  document.getElementById('homeWearCount').textContent = monthlyWear;
  document.getElementById('recordWearCount').textContent = `이번 달 ${monthlyWear}회`;
  document.getElementById('favoriteCount').textContent = `옷 ${favoriteItems}개 · 코디 ${favoriteOutfits}개`;
  document.getElementById('archiveCount').textContent = `정리 후보 ${archiveCandidates}개`;
}

function renderStyleProfile() {
  const profile = state.styleProfile || defaultState().styleProfile;
  document.getElementById('profileMeasurements').textContent = `${profile.height}cm · ${profile.weight}kg`;
  document.getElementById('profileSilhouette').textContent = profile.silhouette;
  document.getElementById('profilePreference').textContent = profile.preference;
}

function renderTasteProfile() {
  const taste = state.tasteProfile || defaultState().tasteProfile;
  const summary = document.getElementById('tasteProfileSummary');
  if (!taste.completed) { summary.innerHTML = '“좋아하는 옷의 분위기를 알려주면,<br />다음 코디의 기준으로 기억해요.”'; return; }
  const styles = taste.styles?.join(' · ') || '나만의';
  const staples = taste.staples?.join(' · ') || '매일의 옷';
  const priority = taste.priorities?.[0] || '나다운 분위기';
  summary.innerHTML = `“${styles} 무드를 좋아하고,<br />${staples}에서 ${priority}을 먼저 봐요.”`;
}

function openDetail(itemId) {
  const item = state.items.find(entry => entry.id === itemId); if (!item) return;
  detailItemId = itemId;
  document.getElementById('detailName').textContent = item.name;
  document.getElementById('detailNo').textContent = String(state.items.indexOf(item) + 1).padStart(2, '0');
  document.getElementById('detailMeta').textContent = `${item.color} · ${item.season} · ${item.wornCount || 0}회 착용`;
  document.getElementById('detailMemo').textContent = item.memo || '아직 남긴 기록이 없어요.';
  document.getElementById('detailFavorite').textContent = item.favorite ? '♥ 즐겨찾기' : '♡ 즐겨찾기';
  document.getElementById('detailFavorite').classList.toggle('selected', item.favorite);
  document.getElementById('detailStatus').value = item.status || 'owned';
  document.getElementById('archiveItem').textContent = item.deletedAt ? '옷장으로 복원' : '30일 휴지통으로 이동';
  setPhoto(document.getElementById('detailPhoto'), item); detailOverlay.hidden = false;
}

function openEditItem() {
  const item = state.items.find(entry => entry.id === detailItemId);
  if (!item) return;
  const categoryButtons = Object.entries(garmentCategories).map(([value, label]) => `<button type="button" class="chip ${item.type === value ? 'active' : ''}" data-edit-category="${value}">${label}</button>`).join('');
  openUtility('옷 정보 수정', 'EDIT ARCHIVE', `
    <div class="utility-form edit-item-form">
      <label class="field"><span>이름</span><input id="editItemName" maxlength="30" value="${escapeHtml(item.name || '')}" /></label>
      <div class="category-picker"><p>카테고리</p><div class="chips" id="editCategoryPicker">${categoryButtons}</div></div>
      <div class="field color-field"><span>대표 색상</span><div class="color-picker" id="editColorPicker" role="listbox" aria-label="대표 색상"></div><select id="editItemColor" class="visually-hidden">${garmentColors.map(color => `<option>${color}</option>`).join('')}</select></div>
      <label class="field"><span>계절</span><select id="editItemSeason">${garmentSeasons.map(season => `<option>${season}</option>`).join('')}</select></label>
      <label class="field"><span>메모</span><textarea id="editItemMemo" maxlength="240" rows="3" placeholder="소재, 핏, 자주 입는 이유 등을 적어두세요.">${escapeHtml(item.memo || '')}</textarea></label>
      <button class="primary-button" id="saveItemEdit">수정 내용 저장</button>
    </div>`);
  document.getElementById('editItemColor').value = garmentColors.includes(item.color) ? item.color : garmentColors[0];
  document.getElementById('editItemSeason').value = garmentSeasons.includes(item.season) ? item.season : garmentSeasons[0];
  renderColorPickerInto('editColorPicker', 'editItemColor');
  document.querySelectorAll('#editCategoryPicker [data-edit-category]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('#editCategoryPicker [data-edit-category]').forEach(chip => chip.classList.remove('active')); button.classList.add('active');
  }));
  document.getElementById('saveItemEdit').addEventListener('click', () => {
    const current = state.items.find(entry => entry.id === detailItemId);
    if (!current) return;
    const type = document.querySelector('#editCategoryPicker [data-edit-category].active')?.dataset.editCategory || current.type || 'top';
    const color = document.getElementById('editItemColor').value;
    current.name = document.getElementById('editItemName').value.trim() || `${color} ${garmentCategories[type]}`;
    current.shortName = current.name; current.type = type; current.color = color; current.season = document.getElementById('editItemSeason').value; current.memo = document.getElementById('editItemMemo').value.trim();
    persist(); closeUtility(); openDetail(current.id); renderCloset(); renderStats(); renderHome(); renderOutfit(); showToast('옷 정보를 수정했어요');
  });
}

function logWear(itemIds, outfitTitle = '') {
  const date = isoDate(); const signature = [...itemIds].sort().join('|');
  if (state.wearLogs.some(log => log.date === date && [...log.itemIds].sort().join('|') === signature)) return showToast('오늘 착용 기록에 이미 있어요');
  state.wearLogs.push({ id: uid('wear'), date, itemIds, outfitTitle });
  itemIds.forEach(id => { const item = state.items.find(entry => entry.id === id); if (item) { item.wornCount = (item.wornCount || 0) + 1; item.lastWornAt = date; } });
  persist(); renderStats(); showToast('오늘 입은 기록을 남겼어요');
}

function openAddSheet(reset = false) { if (reset) resetNewItemForm(); sheetBackdrop.hidden = false; }
function closeAddSheet() { sheetBackdrop.hidden = true; }
function resetNewItemForm() {
  newItemPhoto = null; newItemAnalysis = null; cameraArea.className = 'camera-area'; cameraArea.style.backgroundImage = '';
  document.getElementById('clothingPhotoInput').value = ''; document.getElementById('newItemName').value = ''; document.getElementById('newItemMemo').value = ''; document.getElementById('newItemColor').value = garmentColors[0]; syncColorPicker();
  document.getElementById('aiTagPanel').hidden = true; document.getElementById('aiTagPanel').replaceChildren(); document.getElementById('analyzeTags').disabled = true;
  saveNewItem.disabled = true; saveAndAdd.disabled = true;
}

async function resizeImage(file, maxSize = 768) {
  const source = await createImageBitmap(file);
  if (source.width < 200 || source.height < 200) { source.close(); throw new Error('image_too_small'); }
  const scale = Math.min(1, maxSize / Math.max(source.width, source.height));
  const canvas = document.createElement('canvas'); canvas.width = Math.round(source.width * scale); canvas.height = Math.round(source.height * scale);
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height); source.close(); return canvas.toDataURL('image/jpeg', .72);
}

async function handleClothingPhoto(file) {
  if (!file?.type.startsWith('image/')) return;
  try {
    newItemPhoto = await resizeImage(file); cameraArea.classList.add('ready'); cameraArea.style.backgroundImage = `url("${newItemPhoto}")`;
    document.getElementById('analyzeTags').disabled = false; saveNewItem.disabled = false; saveAndAdd.disabled = false; showToast('사진을 불러왔어요. 필요하면 AI 태그를 눌러 주세요');
  } catch (error) { showToast(error.message === 'image_too_small' ? '조금 더 큰 옷 사진을 선택해 주세요' : '사진을 읽지 못했어요'); console.error(error); }
}

const garmentCategories = { top: '상의', bottom: '하의', dress: '원피스', outer: '아우터', acc: '가방·신발' };
const garmentColors = ['하얀색', '아이보리', '크림', '블랙', '회색', '차콜', '백멜란지', '네이비', '블루', '스카이블루', '코발트', '민트', '그린', '카키', '베이지', '브라운', '카멜', '노랑', '주황', '빨강', '버건디', '핑크', '라벤더', '보라', '실버'];
const garmentColorSwatches = { '하얀색': '#fffdf7', '아이보리': '#f3eddf', '크림': '#f5e1bd', '블랙': '#1f201f', '회색': '#999b9b', '차콜': '#4b4e4d', '백멜란지': '#d7d7d1', '네이비': '#202e4a', '블루': '#477db3', '스카이블루': '#a5cbe7', '코발트': '#3158bd', '민트': '#9ed1bb', '그린': '#527557', '카키': '#808462', '베이지': '#cdb895', '브라운': '#825d45', '카멜': '#b6895c', '노랑': '#edc94f', '주황': '#e99345', '빨강': '#bd4e50', '버건디': '#712f38', '핑크': '#dfa1ad', '라벤더': '#b8add8', '보라': '#805891', '실버': '#b9bec3' };
const garmentSeasons = ['사계절', '봄', '여름', '가을', '겨울'];

function renderColorPickerInto(pickerId, selectId) {
  const picker = document.getElementById(pickerId);
  const select = document.getElementById(selectId);
  if (!picker || !select) return;
  picker.replaceChildren();
  garmentColors.forEach(color => {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'color-swatch'; button.dataset.color = color; button.setAttribute('role', 'option'); button.setAttribute('aria-label', color);
    button.innerHTML = `<i style="--swatch-color:${garmentColorSwatches[color]}"></i><span>${color}</span>`;
    button.addEventListener('click', () => { select.value = color; syncColorPicker(pickerId, selectId); });
    picker.append(button);
  });
  syncColorPicker(pickerId, selectId);
}

function renderColorPicker() { renderColorPickerInto('colorPicker', 'newItemColor'); }

function syncColorPicker(pickerId = 'colorPicker', selectId = 'newItemColor') {
  const selected = document.getElementById(selectId)?.value;
  document.querySelectorAll(`#${pickerId} .color-swatch`).forEach(button => {
    const active = button.dataset.color === selected;
    button.classList.toggle('selected', active); button.setAttribute('aria-selected', String(active));
  });
}

function renderAiTagPanel(message, tags = [], pending = false) {
  const panel = document.getElementById('aiTagPanel');
  panel.hidden = false;
  panel.replaceChildren();
  const label = document.createElement('span'); label.textContent = pending ? 'ANALYSING PHOTO' : 'AI TAG SUGGESTION';
  const copy = document.createElement('p'); copy.textContent = message;
  panel.append(label, copy);
  if (tags.length) {
    const tagList = document.createElement('div'); tagList.className = 'ai-tag-list';
    tags.forEach(tag => { const chip = document.createElement('b'); chip.textContent = `#${tag}`; tagList.append(chip); });
    panel.append(tagList);
  }
}

function applyClothingAnalysis(analysis) {
  const type = Object.hasOwn(garmentCategories, analysis.type) ? analysis.type : null;
  const color = garmentColors.includes(analysis.color) ? analysis.color : null;
  const season = garmentSeasons.includes(analysis.season) ? analysis.season : null;
  if (type) {
    document.querySelectorAll('.category-picker .chip').forEach(button => button.classList.toggle('active', button.dataset.category === type));
  }
  if (color) { document.getElementById('newItemColor').value = color; syncColorPicker(); }
  if (season) document.getElementById('newItemSeason').value = season;
  const nameInput = document.getElementById('newItemName');
  if (!nameInput.value.trim() && analysis.name) nameInput.value = analysis.name.slice(0, 30);
  const tags = Array.isArray(analysis.tags) ? analysis.tags.map(tag => String(tag).trim()).filter(Boolean).slice(0, 6) : [];
  newItemAnalysis = { tags };
  renderAiTagPanel('사진을 보고 입력칸에 제안해뒀어요. 저장 전 언제든 직접 고칠 수 있어요.', tags);
}

async function analyzeClothingPhoto() {
  if (!newItemPhoto) return;
  const button = document.getElementById('analyzeTags');
  if (!reserveAiUse('image')) { renderAiTagPanel(`오늘의 사진 분석 ${AI_DAILY_LIMITS.image}회를 모두 사용했어요. 아래 항목을 직접 입력해 저장할 수 있어요.`); return; }
  button.disabled = true;
  renderAiTagPanel('사진에서 색상·종류·계절감을 살펴보고 있어요.', [], true);
  try {
    const response = await fetch('/api/analyze-garment', {
      method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: newItemPhoto })
    });
    const data = await response.json();
    if (response.status === 401) { showAccessGate('접속 코드가 만료됐어요. 다시 입력해 주세요.'); return; }
    if (!response.ok || !data.analysis) throw new Error(data.error || 'analysis_failed');
    applyClothingAnalysis(data.analysis);
  } catch (error) {
    newItemAnalysis = null;
    renderAiTagPanel(error.message === 'unclear_garment_image' ? '옷 한 벌이 또렷하게 보이지 않아 태그를 건너뛰었어요. 아래 항목을 직접 정해 저장해 주세요.' : 'AI 태그 연결 전이에요. 아래 항목을 직접 정해 저장할 수 있어요.');
    console.info('Garment analysis is unavailable; manual entry remains available.', error);
  } finally {
    button.disabled = false;
  }
}

function saveClothing(continueAdding) {
  if (!newItemPhoto) return;
  const type = document.querySelector('.category-picker .chip.active')?.dataset.category || 'top';
  const name = document.getElementById('newItemName').value.trim() || `${document.getElementById('newItemColor').value} ${garmentCategories[type]}`;
  state.items.unshift({ id: uid('clothing'), name, shortName: name, type, color: document.getElementById('newItemColor').value, season: document.getElementById('newItemSeason').value, tags: newItemAnalysis?.tags || [], crop: 1, photo: newItemPhoto, favorite: false, status: 'owned', memo: document.getElementById('newItemMemo').value.trim(), wornCount: 0, lastWornAt: null, createdAt: isoDate(), deletedAt: null });
  persist(); renderCloset(); renderStats(); resetNewItemForm(); showToast('옷장에 저장했어요');
  if (!continueAdding) { closeAddSheet(); goTo('closet'); }
}

function renderOutfit() {
  const choices = getRecommendations();
  outfitContext.index = choices.length ? outfitContext.index % choices.length : 0;
  const outfit = choices[outfitContext.index];
  document.getElementById('featuredOutfit').classList.toggle('reference-look', !outfit);
  document.getElementById('outfitVisualLabel').textContent = outfit ? 'MY WARDROBE · VIRTUAL LOOK' : 'STYLE REFERENCE · NOT IN WARDROBE';
  document.getElementById('outfitTitle').textContent = outfit?.title || '이렇게 시작해 보는 건 어때요?';
  document.getElementById('outfitReason').textContent = outfit?.reason || referenceOutfitCopy();
  const referenceHint = document.getElementById('outfitReferenceHint');
  referenceHint.hidden = Boolean(outfit);
  referenceHint.textContent = outfit ? '' : (getWardrobeGap() ? `필요한 옷 · ${getWardrobeGap()}` : '별로였던 조합은 다시 고르지 않아요.');
  document.querySelectorAll('#featuredOutfit .floating-item').forEach((element, index) => {
    const item = outfit?.itemIds?.map(itemId => state.items.find(entry => entry.id === itemId))[index];
    element.className = `floating-item ${['a', 'b', 'c'][index]}`; element.hidden = !item;
    if (item) setPhoto(element, item);
  });
  ['saveOutfit', 'wearOutfit', 'likeOutfit', 'dislikeOutfit', 'nextOutfit'].forEach(id => { document.getElementById(id).disabled = !outfit; });
  const feedback = outfit ? outfitFeedbackValue(outfit) : null;
  document.getElementById('likeOutfit').classList.toggle('selected', feedback === 'like');
  document.getElementById('dislikeOutfit').classList.toggle('selected', feedback === 'dislike');
  renderOutfitRows();
}

function renderOutfitRows() {
  const rail = document.getElementById('outfitRows');
  rail.replaceChildren();
  const choices = getRecommendations();
  choices.forEach((outfit, index) => {
    if (index === outfitContext.index) return;
    const row = document.createElement('article'); row.className = 'outfit-row reveal'; row.tabIndex = 0;
    row.innerHTML = `<span class="outfit-thumb"><i></i><i></i></span><div><small>0${index + 1}</small><h3>${escapeHtml(outfit.title)}</h3><p>${escapeHtml(outfit.reason)}</p></div><button aria-label="${escapeHtml(outfit.title)} 보기">↗</button>`;
    row.querySelectorAll('.outfit-thumb i').forEach((image, imageIndex) => { const item = state.items.find(entry => entry.id === outfit.itemIds[imageIndex]); if (item) setPhoto(image, item); else image.hidden = true; });
    const select = () => { outfitContext.index = index; renderOutfit(); pageScroll.scrollTo({ top: 115, behavior: 'smooth' }); };
    row.addEventListener('click', select); row.addEventListener('keydown', event => { if (event.key === 'Enter') select(); }); rail.append(row);
  });
}

function currentOutfit() { return getRecommendations()[outfitContext.index]; }

function saveRecommendationFeedback(outfit, value, reasons = []) {
  if (!outfit) return;
  state.recommendationFeedback[recommendationKey(outfit)] = { value, reasons, itemIds: outfit.itemIds, occasion: outfitContext.occasion, updatedAt: new Date().toISOString() };
  persist();
  if (value === 'dislike') outfitContext.index = 0;
  renderOutfit(); renderHome();
  showToast(value === 'like' ? '이 조합의 분위기를 다음 제안에 반영했어요' : '별로였던 이유를 기억하고 다음 조합에서 제외할게요');
}

function openDislikeFeedback() {
  const outfit = currentOutfit();
  if (!outfit) return;
  const reasons = ['색 조합이 아쉬워요', '핏·비율이 아쉬워요', '오늘 일정과 안 맞아요', '너무 꾸민 느낌이에요', '그냥 내 취향이 아니에요'];
  openUtility('어떤 점이 아쉬웠나요?', 'OUTFIT FEEDBACK', `
    <div class="utility-form">
      <p class="composer-copy">선택한 이유를 다음 추천에서 피하고, 더 잘 맞는 조합을 고르는 기준으로 써요.</p>
      <div class="taste-chips feedback-chips" id="outfitFeedbackReasons">${reasons.map(reason => `<button type="button" data-feedback-reason="${reason}">${reason}</button>`).join('')}</div>
      <button class="primary-button" id="saveDislikeFeedback">다음 추천에 반영</button>
    </div>`);
  document.querySelectorAll('[data-feedback-reason]').forEach(button => button.addEventListener('click', () => button.classList.toggle('selected')));
  document.getElementById('saveDislikeFeedback').addEventListener('click', () => {
    const selected = [...document.querySelectorAll('[data-feedback-reason].selected')].map(button => button.dataset.feedbackReason);
    closeUtility(); saveRecommendationFeedback(outfit, 'dislike', selected);
  });
}

function feedbackForAssistant() {
  return Object.values(state.recommendationFeedback || {}).slice(-16).map(entry => {
    if (typeof entry === 'string') return { value: entry };
    return { value: entry?.value, reasons: Array.isArray(entry?.reasons) ? entry.reasons.slice(0, 4) : [], itemIds: Array.isArray(entry?.itemIds) ? entry.itemIds.slice(0, 4) : [], occasion: entry?.occasion || '' };
  });
}

function saveCurrentOutfit() {
  const outfit = currentOutfit();
  if (!outfit) return showToast('먼저 보유 중인 옷을 두 벌 이상 등록해 주세요');
  if (state.savedOutfits.some(entry => entry.title === outfit.title && entry.occasion === outfitContext.occasion)) return showToast('이미 저장한 코디예요');
  state.savedOutfits.push({ id: uid('outfit'), title: outfit.title, occasion: outfitContext.occasion, itemIds: outfit.itemIds, crops: outfit.crops, favorite: true, createdAt: isoDate() });
  persist(); renderStats(); showToast('코디를 저장했어요');
}
function recommendationItemIds(outfit) { return outfit?.itemIds?.filter(id => ownedItems().some(item => item.id === id)) || []; }

function openOutfitComposer() {
  const items = ownedItems();
  openUtility('직접 코디 만들기', 'MY EDIT', `
    <div class="utility-form">
      <p class="composer-copy">두 벌 이상 골라 새로운 조합을 저장해요.</p>
      <div class="composer-items">${items.map(item => `<label><input type="checkbox" value="${escapeHtml(item.id)}" /><span class="composer-thumb crop-${item.crop || 1}"></span><b>${escapeHtml(item.shortName || item.name)}</b><small>${escapeHtml(item.color)}</small></label>`).join('')}</div>
      <label class="field"><span>코디 이름</span><input id="customOutfitName" maxlength="30" placeholder="예: 늦여름 저녁 산책" /></label>
      <button class="primary-button" id="saveCustomOutfit">코디 저장</button>
    </div>`);
  document.getElementById('saveCustomOutfit').addEventListener('click', () => {
    const ids = [...document.querySelectorAll('.composer-items input:checked')].map(input => input.value);
    if (ids.length < 2) return showToast('두 벌 이상 골라 주세요');
    const selected = items.filter(item => ids.includes(item.id));
    const name = document.getElementById('customOutfitName').value.trim() || '새로운 조합';
    state.savedOutfits.push({ id: uid('outfit'), title: name, occasion: '직접 만든 코디', itemIds: ids, crops: selected.map(item => item.crop || 1), favorite: true, createdAt: isoDate() });
    persist(); closeUtility(); renderStats(); showToast('새 코디를 저장했어요');
  });
}

function wardrobePayload() { return ownedItems().slice(0, 80).map(item => ({ id: item.id, name: item.name, type: item.type, color: item.color, season: item.season, tags: (item.tags || []).slice(0, 6) })); }
function aiStyleProfile() { return { ...(state.styleProfile || defaultState().styleProfile), taste: state.tasteProfile || defaultState().tasteProfile }; }
function localWardrobeReply(message) {
  if (!/(옷|코디|입|룩|추천|출근|데이트|약속|색|신발|가방|아우터|원피스|상의|하의|트렌드|유행|시즌)/.test(message)) return '나는 지금 옷장에 있는 옷으로 코디를 고르는 질문만 도와줄게요.';
  const outfit = getRecommendations(outfitContext.occasion)[0];
  if (!outfit) return `지금은 ${getWardrobeGap() || '새로운 보유 옷 조합'}이 부족해서 억지로 코디를 만들지 않을게요. ${referenceOutfitCopy()}`;
  const names = outfit.itemIds.map(id => state.items.find(item => item.id === id)?.name).filter(Boolean).join(' · ');
  const profile = aiStyleProfile();
  const taste = profile.taste?.styles?.join(' · ');
  return `“${message}”에 맞춰 ${taste ? `${taste} 무드와 ` : ''}${profile.silhouette}에 어울리도록 현재 보유 중인 ${names} 조합을 먼저 추천할게요. ${outfit.reason}`;
}
function openWardrobeChat() {
  const profile = state.styleProfile || defaultState().styleProfile;
  const messages = state.chatMessages || [];
  openUtility('옷장 코디 어시스턴트', 'WARDROBE ASSISTANT', `
    <div class="chat-notice"><span>STYLE PROFILE · ${profile.height}CM / ${profile.weight}KG</span>${escapeHtml(profile.silhouette)}을 기준으로 보유 옷을 먼저 고르고, 조합이 부족할 때만 “참고 예시”라고 분명히 구분해 제안해요. 별로였던 피드백도 다음 답변에 반영해요.</div>
    <div class="chat-thread" id="chatThread">${messages.length ? messages.slice(-6).map(entry => `<p class="chat-bubble ${entry.role}">${escapeHtml(entry.text)}</p>`).join('') : '<p class="chat-bubble assistant">오늘 어떤 자리인지 물어보세요. 먼저 내 옷 사진으로 조합을 보여주고, 부족할 때만 참고 예시를 드릴게요.</p>'}</div>
    <form class="chat-form" id="wardrobeChatForm"><label for="wardrobeChatInput">코디 질문</label><div><input id="wardrobeChatInput" maxlength="180" placeholder="예: 이번 시즌 분위기로 내 출근룩 골라줘" /><button aria-label="질문 보내기">보내기</button></div></form>`);
  const thread = document.getElementById('chatThread'); thread.scrollTop = thread.scrollHeight;
  document.getElementById('wardrobeChatForm').addEventListener('submit', async event => {
    event.preventDefault(); const input = document.getElementById('wardrobeChatInput'); const message = input.value.trim(); if (!message) return;
    state.chatMessages = [...(state.chatMessages || []), { role: 'user', text: message }].slice(-12); persist();
    thread.insertAdjacentHTML('beforeend', `<p class="chat-bubble user">${escapeHtml(message)}</p>`); input.value = ''; input.disabled = true;
    let reply = localWardrobeReply(message);
    const canUseAssistant = reserveAiUse('chat');
    const asksTrend = /트렌드|유행|이번 시즌|요즘|현재/.test(message);
    const allowTrendSearch = canUseAssistant && asksTrend && reserveAiUse('trend');
    if (canUseAssistant) {
      try {
        const response = await fetch('/api/wardrobe-assistant', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message, items: wardrobePayload(), profile: aiStyleProfile(), feedback: feedbackForAssistant(), allowTrendSearch }) });
        if (response.status === 401) { showAccessGate('접속 코드가 만료됐어요. 다시 입력해 주세요.'); return; }
        if (response.ok) { const data = await response.json(); if (data.reply) reply = data.reply; }
      } catch (error) { console.info('Wardrobe assistant is using the local wardrobe-only fallback.', error); }
    } else showToast(`오늘의 AI 코디 대화 ${AI_DAILY_LIMITS.chat}회를 모두 사용했어요. 내일 다시 이어갈 수 있어요.`);
    state.chatMessages = [...state.chatMessages, { role: 'assistant', text: reply }].slice(-12); persist();
    thread.insertAdjacentHTML('beforeend', `<p class="chat-bubble assistant">${escapeHtml(reply)}</p>`); thread.scrollTop = thread.scrollHeight; input.disabled = false; input.focus();
  });
}

function openStyleProfile() {
  const profile = state.styleProfile || defaultState().styleProfile;
  openUtility('AI 스타일 기준', 'FIT & STYLE PROFILE', `
    <div class="utility-form">
      <p class="composer-copy">이 정보는 이 기기에 저장하고, AI 코디 기준으로만 사용해요.</p>
      <div class="compact-fields"><label class="field"><span>키 (cm)</span><input id="profileHeight" inputmode="numeric" min="120" max="220" value="${escapeHtml(profile.height)}" /></label><label class="field"><span>몸무게 (kg)</span><input id="profileWeight" inputmode="numeric" min="30" max="180" value="${escapeHtml(profile.weight)}" /></label></div>
      <label class="field"><span>비율·실루엣</span><input id="profileSilhouetteInput" maxlength="40" value="${escapeHtml(profile.silhouette)}" /></label>
      <label class="field"><span>선호하는 연출</span><input id="profilePreferenceInput" maxlength="60" value="${escapeHtml(profile.preference)}" /></label>
      <button class="primary-button" id="saveStyleProfile">AI 기준 저장</button>
    </div>`);
  document.getElementById('saveStyleProfile').addEventListener('click', () => {
    const height = Number(document.getElementById('profileHeight').value); const weight = Number(document.getElementById('profileWeight').value);
    if (!Number.isFinite(height) || !Number.isFinite(weight) || height < 120 || height > 220 || weight < 30 || weight > 180) return showToast('키와 몸무게를 다시 확인해 주세요');
    state.styleProfile = { height, weight, silhouette: document.getElementById('profileSilhouetteInput').value.trim() || '나에게 편안한 비율', preference: document.getElementById('profilePreferenceInput').value.trim() || '정돈된 실루엣' };
    persist(); renderStyleProfile(); renderHome(); renderOutfit(); closeUtility(); showToast('AI 스타일 기준을 저장했어요');
  });
}

function openUtility(title, eyebrow, content) {
  document.getElementById('utilityTitle').textContent = title; document.getElementById('utilityEyebrow').textContent = eyebrow;
  const target = document.getElementById('utilityContent'); target.replaceChildren();
  if (typeof content === 'string') target.innerHTML = content; else target.append(content); utilityBackdrop.hidden = false;
}
function closeUtility() { utilityBackdrop.hidden = true; }

function openFilterSheet() {
  openUtility('옷장 필터', 'FIND YOUR PIECES', `
    <div class="utility-form">
      <label class="field"><span>계절</span><select id="filterSeason"><option value="all">전체 계절</option><option>봄</option><option>여름</option><option>가을</option><option>겨울</option></select></label>
      <label class="field"><span>상태</span><select id="filterStatus"><option value="active">전체 보유 옷</option><option value="owned">보유 중</option><option value="laundry">세탁 중</option><option value="stored">보관 중</option><option value="candidate">정리 후보</option><option value="trash">휴지통</option></select></label>
      <label class="check-row"><input id="filterFavorite" type="checkbox" /> 즐겨찾기만 보기</label>
      <div class="sheet-actions"><button class="secondary-button" id="resetFilter">초기화</button><button class="primary-button" id="applyFilter">적용</button></div>
    </div>`);
  document.getElementById('filterSeason').value = advancedFilters.season; document.getElementById('filterStatus').value = advancedFilters.status; document.getElementById('filterFavorite').checked = advancedFilters.favorite;
  document.getElementById('resetFilter').addEventListener('click', () => { advancedFilters = { season: 'all', status: 'active', favorite: false }; closeUtility(); renderCloset(); });
  document.getElementById('applyFilter').addEventListener('click', () => {
    advancedFilters = { season: document.getElementById('filterSeason').value, status: document.getElementById('filterStatus').value, favorite: document.getElementById('filterFavorite').checked };
    closeUtility(); renderCloset();
  });
}

function openShoppingImport() {
  openUtility('상품 가져오기', 'SHOPPING CANDIDATE', `
    <div class="utility-form">
      <button class="camera-area compact-camera" id="shoppingPhotoButton" type="button"><span class="nacre-orb">＋</span><b>상품 사진 선택</b><small>사진 또는 화면 캡처</small></button>
      <input class="visually-hidden" id="shoppingPhotoInput" type="file" accept="image/*" />
      <label class="field"><span>상품명</span><input id="productNameInput" maxlength="40" placeholder="예: 베이지 재킷" /></label>
      <label class="field"><span>가격</span><input id="productPriceInput" inputmode="numeric" placeholder="189000" /></label>
      <label class="field"><span>상품 링크</span><input id="productUrlInput" type="url" placeholder="https://" /></label>
      <button class="primary-button" id="saveProduct">옷장과 비교하기</button>
    </div>`);
  let productPhoto = null; const photoInput = document.getElementById('shoppingPhotoInput');
  document.getElementById('shoppingPhotoButton').addEventListener('click', () => photoInput.click());
  photoInput.addEventListener('change', async () => { productPhoto = await resizeImage(photoInput.files[0]); const button = document.getElementById('shoppingPhotoButton'); button.classList.add('ready'); button.style.backgroundImage = `url("${productPhoto}")`; });
  document.getElementById('saveProduct').addEventListener('click', () => {
    const name = document.getElementById('productNameInput').value.trim(); if (!name) return showToast('상품명을 적어 주세요');
    const price = Number(document.getElementById('productPriceInput').value.replace(/\D/g, ''));
    state.shopping = { name, photo: productPhoto, url: document.getElementById('productUrlInput').value.trim(), meta: `${name.toLocaleUpperCase('ko')}${price ? ` · ₩${price.toLocaleString('ko-KR')}` : ''}`, decision: '고민 중', remindAt: addDays(3) };
    persist(); closeUtility(); renderShopping(); showToast('비슷한 옷과 비교했어요');
  });
}

function renderShopping() {
  const shopping = state.shopping;
  const card = document.getElementById('shoppingCard');
  const evidence = document.getElementById('shoppingEvidence');
  const related = document.querySelector('.shopping-related');
  const image = document.getElementById('shoppingImage');
  const emptyMark = document.getElementById('shoppingEmptyMark');
  card.classList.toggle('empty-shopping', !shopping); evidence.hidden = !shopping; related.hidden = !shopping; emptyMark.hidden = Boolean(shopping);
  if (!shopping) {
    document.getElementById('shoppingName').textContent = '아직 가져온 쇼핑 후보가 없어요';
    document.getElementById('shoppingMeta').textContent = 'YOUR NEXT CONSIDERATION';
    document.getElementById('shoppingVerdictTitle').textContent = '사기 전 옷장과 비교해요';
    document.getElementById('shoppingVerdictCopy').textContent = '사진이나 링크를 가져오면, 지금 가진 옷을 기준으로만 차분히 비교해드릴게요.';
    document.getElementById('candidateTag').hidden = true;
    image.style.backgroundImage = ''; image.style.backgroundSize = ''; image.style.backgroundPosition = '';
    document.querySelectorAll('[data-decision]').forEach(button => { button.hidden = true; });
    return;
  }
  document.getElementById('shoppingName').textContent = shopping.name; document.getElementById('shoppingMeta').textContent = shopping.meta; document.getElementById('candidateTag').textContent = shopping.decision; document.getElementById('candidateTag').hidden = false;
  document.querySelectorAll('[data-decision]').forEach(button => { button.hidden = false; });
  if (shopping.photo) { image.style.backgroundImage = `url("${shopping.photo}")`; image.style.backgroundSize = 'cover'; image.style.backgroundPosition = 'center'; }
  else { image.style.backgroundImage = ''; image.style.backgroundSize = ''; image.style.backgroundPosition = ''; }
  const similar = getSimilarItems();
  const usableItems = activeItems().filter(item => item.status === 'owned').length;
  document.getElementById('shoppingDuplicateCount').textContent = similar.length ? `${similar.length}벌` : '낮음';
  document.getElementById('shoppingDuplicateText').textContent = similar.length ? `${similar[0].shortName}과 색 또는 형태 정보가 가까워요` : '등록 정보상 가까운 옷은 없어요';
  document.getElementById('shoppingOutfitCount').textContent = `${usableItems}벌`;
  document.getElementById('shoppingNovelty').textContent = similar.length > 1 ? '보통' : '높음';
  document.getElementById('shoppingNoveltyText').textContent = similar.length > 1 ? '색상과 종류가 겹치는지 먼저 봐요' : '등록한 이름과 속성 기준의 첫 비교예요';
  document.getElementById('shoppingVerdictTitle').textContent = similar.length > 1 ? '비슷한 정보가 있어요' : '첫 비교 메모';
  document.getElementById('shoppingVerdictCopy').textContent = similar.length > 1 ? `비슷한 정보의 옷이 ${similar.length}벌 있어요. 사진과 소재를 직접 비교한 뒤 결정해요.` : `지금 보유 중인 옷은 ${usableItems}벌이에요. 사진과 소재를 확인하며 조합을 생각해 봐요.`;
  const rail = document.getElementById('shoppingSimilar'); rail.replaceChildren();
  similar.forEach(item => {
    const button = document.createElement('button'); button.type = 'button';
    const photo = document.createElement('span'); photo.className = 'item-photo'; setPhoto(photo, item);
    const copy = document.createElement('span'); copy.innerHTML = `<b>${escapeHtml(item.shortName)}</b><small>${escapeHtml(item.color)} · ${escapeHtml(item.season)}</small>`;
    button.append(photo, copy); button.addEventListener('click', () => openDetail(item.id)); rail.append(button);
  });
  document.querySelectorAll('[data-decision]').forEach(button => button.classList.toggle('selected', button.dataset.decision === shopping.decision));
}

function getSimilarItems() {
  if (!state.shopping) return [];
  const name = state.shopping.name.toLocaleLowerCase('ko');
  const color = garmentColors.find(value => name.includes(value));
  const type = /재킷|코트|아우터|가디건/.test(name) ? 'outer' : /원피스/.test(name) ? 'dress' : /신발|구두|부츠/.test(name) ? 'acc' : null;
  const ranked = activeItems().map(item => ({ item, score: (color && item.color.includes(color) ? 4 : 0) + (type && item.type === type ? 3 : 0) + (item.favorite ? 1 : 0) }));
  return ranked.sort((a, b) => b.score - a.score).filter(entry => entry.score > 0).slice(0, 3).map(entry => entry.item) || [];
}

function openShoppingComparison() {
  if (!state.shopping) return showToast('먼저 고민 중인 옷을 가져와 주세요');
  const similar = getSimilarItems();
  openUtility('옷장과 비교하기', 'A QUIET SECOND LOOK', `
    <div class="comparison-note"><b>${escapeHtml(state.shopping.name)}</b><p>${similar.length ? '색상과 형태가 가까운 옷을 먼저 모았어요. 같은지 다른지는 직접 확인해요.' : '정확히 같은 옷은 찾지 못했어요. 새로운 조합이 될 수 있어요.'}</p></div>
    <div class="comparison-list">${similar.map(item => `<button data-compare-item="${escapeHtml(item.id)}"><span class="composer-thumb crop-${item.crop || 1}"></span><span><b>${escapeHtml(item.name)}</b><small>${escapeHtml(item.color)} · ${escapeHtml(item.season)}</small></span><em>비슷함</em></button>`).join('') || '<p class="empty-line">비슷한 옷이 아직 없어요.</p>'}</div>`);
  document.querySelectorAll('[data-compare-item]').forEach(button => button.addEventListener('click', () => { closeUtility(); openDetail(button.dataset.compareItem); }));
}

function statusLabel(status) { return { owned: '보유 중', laundry: '세탁 중', stored: '보관 중', candidate: '정리 후보' }[status] || status; }
function openRecordView(view) {
  let rows;
  if (view === 'wear') rows = state.wearLogs.slice().reverse().map(log => `<li><b>${escapeHtml(log.date)}</b><span>${escapeHtml(log.outfitTitle || `${log.itemIds.length}벌 착용`)}</span></li>`).join('');
  else if (view === 'favorites') rows = activeItems().filter(item => item.favorite).map(item => `<li><b>${escapeHtml(item.shortName)}</b><span>${escapeHtml(item.color)} · ${escapeHtml(item.season)}</span></li>`).join('');
  else rows = activeItems().filter(item => item.status !== 'owned').map(item => `<li><b>${escapeHtml(item.shortName)}</b><span>${escapeHtml(statusLabel(item.status))}</span></li>`).join('');
  openUtility(view === 'wear' ? '착용 기록' : view === 'favorites' ? '즐겨찾기' : '보관과 정리', view === 'wear' ? 'WEAR LOG' : view === 'favorites' ? 'FAVORITES' : 'ARCHIVE STATUS', `<ul class="history-list">${rows || '<li class="empty-line">아직 남긴 기록이 없어요.</li>'}</ul>`);
}

function openDataSettings() {
  const usage = currentAiUsage();
  openUtility('백업 및 개인정보', 'LOCAL DATA', `
    <div class="data-copy"><p>사진과 기록은 변경할 때마다 이 기기에 자동 저장됩니다. ${lastSavedAt ? `마지막 저장: ${new Date(lastSavedAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}` : '자동 저장이 켜져 있어요.'}</p><span class="autosave-status" id="autosaveStatus">자동 저장 켜짐</span></div>
    <div class="data-copy"><p>오늘의 AI 사용량 · 코디 대화 ${usage.chat}/${AI_DAILY_LIMITS.chat} · 사진 태그 ${usage.image}/${AI_DAILY_LIMITS.image} · 트렌드 검색 ${usage.trend}/${AI_DAILY_LIMITS.trend}</p></div>
    <div class="data-actions"><button id="exportData">백업 파일 내보내기</button><button id="importData">백업 파일 가져오기</button><input class="visually-hidden" id="backupInput" type="file" accept="application/json" /><button id="lockThisDevice">이 기기에서 잠그기</button><button class="danger-link" id="resetData">전체 데이터 초기화</button></div>`);
  document.getElementById('exportData').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = url; link.download = `ai-wardrobe-backup-${isoDate()}.json`; link.click(); URL.revokeObjectURL(url); showToast('백업 파일을 만들었어요');
  });
  const input = document.getElementById('backupInput'); document.getElementById('importData').addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    try { const incoming = JSON.parse(await input.files[0].text()); if (![1, 2, 3, 4, 5].includes(incoming?.version) || !Array.isArray(incoming.items)) throw new Error('invalid'); state = normalizeState(incoming); await persist(); closeUtility(); renderAll(); showToast('백업을 복원했어요'); }
    catch (error) { showToast('올바른 백업 파일이 아니에요'); }
  });
  document.getElementById('resetData').addEventListener('click', () => {
    if (!confirm('옷과 기록을 모두 지울까요? 이 작업은 되돌릴 수 없어요.')) return;
    state = defaultState(); state.onboardingSeen = true; persist(); closeUtility(); renderAll(); goTo('home'); showToast('처음 상태로 돌아왔어요');
  });
  document.getElementById('lockThisDevice').addEventListener('click', async () => {
    if (localPreview()) return showToast('로컬 미리보기에서는 잠금을 사용하지 않아요');
    await fetch('/api/access', { method: 'DELETE', credentials: 'same-origin' });
    closeUtility(); showAccessGate('이 기기에서 옷장을 잠갔어요. 다시 열려면 접속 코드를 입력해 주세요.');
  });
}

function renderAll() { renderCloset(); renderStats(); renderStyleProfile(); renderTasteProfile(); renderHome(); renderOutfit(); renderShopping(); }

tabs.forEach(tab => tab.addEventListener('click', () => goTo(tab.dataset.tab)));
document.querySelectorAll('[data-go]').forEach(button => button.addEventListener('click', () => goTo(button.dataset.go)));
document.querySelectorAll('[data-toast]').forEach(button => button.addEventListener('click', () => showToast(button.dataset.toast)));
document.querySelectorAll('#categoryChips .chip').forEach(button => button.addEventListener('click', () => { document.querySelectorAll('#categoryChips .chip').forEach(item => item.classList.remove('active')); button.classList.add('active'); activeFilter = button.dataset.filter; renderCloset(); }));
closetSearch.addEventListener('input', renderCloset);
document.getElementById('searchButton').addEventListener('click', () => { goTo('closet'); setTimeout(() => closetSearch.focus(), 50); });
document.getElementById('moreButton').addEventListener('click', openDataSettings);
document.getElementById('filterButton').addEventListener('click', openFilterSheet);
document.getElementById('sortButton').addEventListener('click', event => { sortMode = sortMode === 'recent' ? 'name' : sortMode === 'name' ? 'worn' : 'recent'; event.currentTarget.textContent = { recent: '최근 등록순 ↓', name: '이름순 A–Z', worn: '최근 착용순 ↓' }[sortMode]; renderCloset(); });
document.getElementById('homeAdd').addEventListener('click', () => openAddSheet(true));
document.getElementById('homeOutfits').addEventListener('click', () => goTo('outfits'));
document.getElementById('homeShopping').addEventListener('click', () => goTo('shopping'));
document.getElementById('homeWearOutfit').addEventListener('click', () => { const outfit = getRecommendations('출근')[0]; if (outfit) logWear(recommendationItemIds(outfit), outfit.title); else showToast('보유 중인 옷을 두 벌 이상 등록해 주세요'); });

document.getElementById('addButton').addEventListener('click', () => openAddSheet(true));
document.getElementById('closeSheet').addEventListener('click', closeAddSheet);
sheetBackdrop.addEventListener('click', event => { if (event.target === sheetBackdrop) closeAddSheet(); });
cameraArea.addEventListener('click', () => document.getElementById('clothingPhotoInput').click());
document.getElementById('clothingPhotoInput').addEventListener('change', event => handleClothingPhoto(event.target.files[0]));
document.getElementById('analyzeTags').addEventListener('click', analyzeClothingPhoto);
document.querySelectorAll('.category-picker .chip').forEach(button => button.addEventListener('click', () => { document.querySelectorAll('.category-picker .chip').forEach(item => item.classList.remove('active')); button.classList.add('active'); }));
document.getElementById('newItemColor').addEventListener('change', syncColorPicker);
renderColorPicker();
saveNewItem.addEventListener('click', () => saveClothing(false)); saveAndAdd.addEventListener('click', () => saveClothing(true));

document.getElementById('detailClose').addEventListener('click', () => { detailOverlay.hidden = true; });
document.getElementById('detailWear').addEventListener('click', () => logWear([detailItemId]));
document.getElementById('detailEdit').addEventListener('click', openEditItem);
document.getElementById('detailFavorite').addEventListener('click', () => { const item = state.items.find(entry => entry.id === detailItemId); if (!item) return; item.favorite = !item.favorite; persist(); openDetail(item.id); renderCloset(); renderStats(); showToast(item.favorite ? '즐겨찾기에 담았어요' : '즐겨찾기에서 뺐어요'); });
document.getElementById('detailStatus').addEventListener('change', event => { const item = state.items.find(entry => entry.id === detailItemId); if (!item) return; item.status = event.target.value; persist(); renderCloset(); renderStats(); showToast(`${statusLabel(item.status)}으로 변경했어요`); });
document.getElementById('archiveItem').addEventListener('click', () => { const item = state.items.find(entry => entry.id === detailItemId); if (!item) return; item.deletedAt = item.deletedAt ? null : isoDate(); persist(); detailOverlay.hidden = true; renderCloset(); renderStats(); showToast(item.deletedAt ? '휴지통에 보관했어요' : '옷장으로 복원했어요'); });

document.querySelectorAll('.occasion-chips .chip').forEach(button => button.addEventListener('click', () => { document.querySelectorAll('.occasion-chips .chip').forEach(item => item.classList.remove('active')); button.classList.add('active'); outfitContext = { occasion: button.textContent, index: 0 }; renderOutfit(); }));
document.getElementById('openOutfitComposer').addEventListener('click', openOutfitComposer);
document.getElementById('openWardrobeChat').addEventListener('click', openWardrobeChat);
document.getElementById('openStyleProfile').addEventListener('click', openStyleProfile);
document.getElementById('nextOutfit').addEventListener('click', () => { const choices = getRecommendations(); if (choices.length) { outfitContext.index = (outfitContext.index + 1) % choices.length; renderOutfit(); } });
document.getElementById('saveOutfit').addEventListener('click', saveCurrentOutfit);
document.getElementById('wearOutfit').addEventListener('click', () => { const outfit = currentOutfit(); if (outfit) logWear(recommendationItemIds(outfit), outfit.title); });
document.getElementById('likeOutfit').addEventListener('click', () => saveRecommendationFeedback(currentOutfit(), 'like'));
document.getElementById('dislikeOutfit').addEventListener('click', openDislikeFeedback);

document.getElementById('importProduct').addEventListener('click', openShoppingImport);
document.getElementById('openShoppingCompare').addEventListener('click', openShoppingComparison);
document.querySelectorAll('[data-decision]').forEach(button => button.addEventListener('click', () => { if (!state.shopping) return; state.shopping.decision = button.dataset.decision; state.shopping.remindAt = button.dataset.decision === '고민 중' ? addDays(3) : null; persist(); renderShopping(); showToast(button.dataset.decision === '고민 중' ? '3일 뒤 다시 확인할게요' : `${button.dataset.decision} 결정으로 기록했어요`); }));
document.querySelectorAll('[data-record-view]').forEach(button => button.addEventListener('click', () => openRecordView(button.dataset.recordView)));
document.getElementById('openDataSettings').addEventListener('click', openDataSettings);
document.getElementById('closeUtility').addEventListener('click', closeUtility);
utilityBackdrop.addEventListener('click', event => { if (event.target === utilityBackdrop) closeUtility(); });
document.querySelectorAll('[data-taste-group] button').forEach(button => button.addEventListener('click', () => button.classList.toggle('selected')));
document.getElementById('openWardrobe').addEventListener('click', () => {
  const readTaste = group => [...document.querySelectorAll(`[data-taste-group="${group}"] .selected`)].map(button => button.dataset.taste);
  state.tasteProfile = { completed: true, styles: readTaste('styles'), staples: readTaste('staples'), priorities: readTaste('priorities') };
  state.onboardingSeen = true; persist(); renderTasteProfile(); renderHome(); document.getElementById('welcomeOverlay').classList.add('hidden');
});
document.getElementById('accessForm').addEventListener('submit', async event => {
  event.preventDefault();
  if (localPreview()) { accessOverlay.classList.add('hidden'); await initializeApp(); return; }
  const input = document.getElementById('accessCodeInput');
  const button = event.currentTarget.querySelector('button');
  button.disabled = true; accessMessage.textContent = '접속 코드를 확인하고 있어요.';
  try {
    const response = await fetch('/api/access', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: input.value }) });
    if (!response.ok) throw new Error(response.status === 503 ? 'not_configured' : 'invalid_code');
    input.value = ''; accessOverlay.classList.add('hidden'); await initializeApp();
  } catch (error) {
    accessMessage.textContent = error.message === 'not_configured' ? '접속 보호를 준비하고 있어요. 잠시 후 다시 열어 주세요.' : '코드가 맞지 않아요. 다시 확인해 주세요.';
  } finally { button.disabled = false; }
});
document.addEventListener('keydown', event => { if (event.key !== 'Escape') return; if (!utilityBackdrop.hidden) closeUtility(); else if (!detailOverlay.hidden) detailOverlay.hidden = true; else if (!sheetBackdrop.hidden) closeAddSheet(); });

checkAccess().then(allowed => { if (allowed) return initializeApp(); });
