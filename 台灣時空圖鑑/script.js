// 從 JSON 讀取古蹟資料，讓地圖、篩選結果與介紹視窗共用相同內容。
const grid = document.querySelector('#monument-grid');
const mapStage = document.querySelector('#map');
const countyMap = document.querySelector('#county-map');
const countyShapes = document.querySelector('#county-shapes');
const countyPins = document.querySelector('#county-pins');
const countyTooltip = document.querySelector('#county-tooltip');
const regionButtons = [...document.querySelectorAll('.filter-chip')];
const categoryFilter = document.querySelector('#category-filter');
const keywordSearch = document.querySelector('#keyword-search');
const resultCount = document.querySelector('#result-count');
const emptyState = document.querySelector('#empty-state');
const loadMoreMonumentsButton = document.querySelector('#load-more-monuments');
const dialog = document.querySelector('#monument-dialog');
const backdrop = document.querySelector('#dialog-backdrop');
const countyPanel = document.querySelector('#county-panel');
const countyPanelBackdrop = document.querySelector('#county-panel-backdrop');
const countyPanelTitle = document.querySelector('#county-panel-title');
const countyPanelCount = document.querySelector('#county-panel-count');
const countyMonuments = document.querySelector('#county-monuments');
const countyLoadMoreButton = document.querySelector('#county-load-more');
const audioButton = document.querySelector('#audio-toggle');
const audioProgress = document.querySelector('#audio-progress');
const audioTime = document.querySelector('#audio-time');
const modalPhoto = document.querySelector('#modal-photo');
const galleryCounter = document.querySelector('#gallery-counter');

let monuments = [];
let activeRegion = '全部';
let playbackTimer = null;
let playbackSeconds = 0;
let galleryImages = [];
let galleryIndex = 0;
let currentMonument = null;
let countyTopology = null;
let filteredMonuments = [];
let currentCountyMonuments = [];
let monumentsByCounty = new Map();
let monumentCountsByCounty = new Map();
let usingFallbackMonuments = false;
let visibleCardCount = 24;
let countyVisibleCount = 20;
let searchTimer = null;
const playbackDuration = 30;
const PAGE_SIZE = 24;
const COUNTY_PAGE_SIZE = 20;

const IMAGE_FALLBACK = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 420'%3E%3Crect width='640' height='420' fill='%23d8d5ca'/%3E%3Ccircle cx='500' cy='90' r='38' fill='%23c59b5f' fill-opacity='.55'/%3E%3Cpath d='M85 340h470M150 340V205h340v135M115 205h410L320 90z' fill='%23896c54'/%3E%3Cpath d='M245 340v-70h48v70m105 0v-70h48v70' fill='%23efece6'/%3E%3C/svg%3E";
const COUNTY_TOPOJSON_URLS = [
	new URL('assets/taiwan-counties.topo.json', document.baseURI).href,
	'https://raw.githubusercontent.com/g0v/twgeojson/master/json/twCounty2010.topo.json'
];
const COUNTY_NAME_ALIASES = {
	'臺北縣': '新北市',
	'臺中縣': '臺中市',
	'臺南縣': '臺南市',
	'高雄縣': '高雄市',
	'桃園縣': '桃園市'
};
const COUNTY_NAMES = [
	'基隆市', '臺北市', '新北市', '桃園市', '新竹市', '新竹縣', '苗栗縣', '臺中市', '彰化縣', '南投縣', '雲林縣',
	'嘉義市', '嘉義縣', '臺南市', '高雄市', '屏東縣', '宜蘭縣', '花蓮縣', '臺東縣', '澎湖縣', '金門縣', '連江縣'
];
const COUNTY_REGIONS = {
	'北部': ['基隆市', '臺北市', '新北市', '桃園市', '新竹市', '新竹縣'],
	'中部': ['苗栗縣', '臺中市', '彰化縣', '南投縣', '雲林縣'],
	'南部': ['嘉義市', '嘉義縣', '臺南市', '高雄市', '屏東縣'],
	'東部': ['宜蘭縣', '花蓮縣', '臺東縣'],
	'離島': ['澎湖縣', '金門縣', '連江縣']
};
const MONUMENT_DATA_URLS = (() => {
	return [new URL('monuments.json', document.baseURI).href];
})();
const FALLBACK_MONUMENTS = [
	{ id: 'fallback-fort', name: '淡水紅毛城', county: '新北市', city: '新北市淡水區', region: '北部', category: '城塞防禦', level: '國定古蹟', era: '1629 年始建', tags: ['海岸防禦'], summary: '淡水河口的重要防禦據點，見證港口貿易與近代外交的變遷。', highlight: '厚實磚牆與拱形門窗保留早期城塞建築尺度。', audioDesc: '紅毛城以磚牆守望河口，記錄海上商路與權力更迭。' },
	{ id: 'fallback-north-gate', name: '臺北府城北門', county: '臺北市', city: '臺北市中正區', region: '北部', category: '城塞防禦', level: '國定古蹟', era: '1884 年落成', tags: ['城門遺構'], summary: '臺北府城現存城門中保存最完整的一座。', highlight: '紅磚與石材砌築，保留清代城門原貌。', audioDesc: '厚重門洞是臺北城市邊界曾經存在的證明。' },
	{ id: 'fallback-taichung-station', name: '臺中火車站', county: '臺中市', city: '臺中市中區', region: '中部', category: '交通設施', level: '市定古蹟', era: '1917 年落成', tags: ['鐵道建築'], summary: '舊車站見證鐵道建設與臺中街區的發展。', highlight: '紅磚與洗石子立面呈現折衷主義風格。', audioDesc: '紅磚立面背後，是鐵道改變城市生活的故事。' },
	{ id: 'fallback-chihkan', name: '赤崁樓', county: '臺南市', city: '臺南市中西區', region: '南部', category: '城塞防禦', level: '國定古蹟', era: '1653 年興建', tags: ['府城地標'], summary: '由普羅民遮城遺址與後期樓閣共同構成府城地景。', highlight: '紅磚遺構與海神廟、文昌閣呈現不同年代的層疊。', audioDesc: '不同年代的建築疊合，留下府城的時間層次。' },
	{ id: 'fallback-keishu-in', name: '吉安慶修院', county: '花蓮縣', city: '花蓮縣吉安鄉', region: '東部', category: '宗教寺廟', level: '縣定古蹟', era: '1917 年創建', tags: ['日式寺院'], summary: '保存完整的日式真言宗寺院，記錄東部移民聚落生活。', highlight: '木造本堂、手水舍與石燈籠組成完整院落。', audioDesc: '木造本堂與石燈籠保留移民聚落的信仰日常。' },
	{ id: 'fallback-penghu', name: '澎湖天后宮', county: '澎湖縣', city: '澎湖縣馬公市', region: '離島', category: '宗教寺廟', level: '國定古蹟', era: '清代重修', tags: ['海洋信仰'], summary: '馬公舊街區的重要信仰中心，與海上生活緊密相連。', highlight: '木雕、石雕與彩繪融合閩南傳統工藝。', audioDesc: '天后宮陪伴出海的人，也成為港邊聚落生活中心。' }
];

// 圖片失效時改用內嵌示意圖，避免卡片、側欄或相簿出現破圖圖示。
function setSafeImage(image, source, alt) {
	image.alt = alt;
	image.onerror = () => {
		image.onerror = null;
		image.src = IMAGE_FALLBACK;
		image.classList.add('image-missing');
	};
	image.classList.remove('image-missing');
	image.src = source || IMAGE_FALLBACK;
}

function createSafeImage(source, alt, className = '') {
	const image = document.createElement('img');
	image.className = className;
	image.loading = 'lazy';
	image.decoding = 'async';
	setSafeImage(image, source, alt);
	return image;
}

function normalizedFieldKey(value) {
	return String(value).toLocaleLowerCase('zh-Hant').replaceAll('台', '臺').replace(/[\s_\-./()（）:：]/g, '');
}

function findField(record, aliases) {
	const keys = new Set(aliases.map(normalizedFieldKey));
	return Object.entries(record || {}).find(([key]) => keys.has(normalizedFieldKey(key)))?.[1];
}

function fieldText(value) {
	if (value == null) return '';
	if (typeof value === 'string' || typeof value === 'number') return String(value).trim();
	if (Array.isArray(value)) return value.map(fieldText).filter(Boolean).join('、');
	if (typeof value === 'object') {
		return fieldText(value.url ?? value.URL ?? value.value ?? value.text ?? value.name ?? value.title ?? '');
	}
	return '';
}

function fieldList(value) {
	if (Array.isArray(value)) return value.flatMap(fieldList).filter(Boolean);
	const text = fieldText(value);
	if (!text) return [];
	if (text.startsWith('[')) {
		try { return fieldList(JSON.parse(text)); } catch { /* CSV 欄位可能不是 JSON 陣列 */ }
	}
	return text.split(/[|;；\r\n]+/).map((item) => item.trim()).filter(Boolean);
}

// 支援標準 CSV 引號、欄位內逗號及雙引號跳脫。
function parseCsv(text) {
	const rows = [];
	let row = [];
	let field = '';
	let quoted = false;
	const source = text.replace(/^\uFEFF/, '');
	for (let index = 0; index < source.length; index += 1) {
		const character = source[index];
		if (character === '"') {
			if (quoted && source[index + 1] === '"') {
				field += '"';
				index += 1;
			} else {
				quoted = !quoted;
			}
		} else if (character === ',' && !quoted) {
			row.push(field);
			field = '';
		} else if ((character === '\n' || character === '\r') && !quoted) {
			if (character === '\r' && source[index + 1] === '\n') index += 1;
			row.push(field);
			if (row.some((cell) => cell.trim())) rows.push(row);
			row = [];
			field = '';
		} else {
			field += character;
		}
	}
	if (field || row.length) {
		row.push(field);
		if (row.some((cell) => cell.trim())) rows.push(row);
	}
	const headers = (rows.shift() || []).map((header) => header.trim().replace(/^\uFEFF/, ''));
	return rows.map((cells) => Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? ''])));
}

function extractRecords(payload) {
	if (Array.isArray(payload)) return payload.filter((item) => item && typeof item === 'object');
	if (!payload || typeof payload !== 'object') return [];
	const wrappers = new Set(['data', 'result', 'results', 'records', 'items', 'list', 'rows', 'docs', 'response', '資料', '清單', '文化資產資料']);
	for (const [key, value] of Object.entries(payload)) {
		if (wrappers.has(normalizedFieldKey(key))) {
			const records = extractRecords(value);
			if (records.length) return records;
		}
	}
	if (findField(payload, ['name', '名稱', '文化資產名稱', '古蹟名稱', '資產名稱'])) return [payload];
	return Object.values(payload).flatMap((value) => extractRecords(value));
}

function parseMonumentData(text) {
	const source = text.replace(/^\uFEFF/, '').trim();
	if (!source) return [];
	try {
		const records = extractRecords(JSON.parse(source));
		if (records.length) return records;
	} catch { /* 匯出的 CSV 也可直接存為 monuments.json */ }
	return parseCsv(source);
}

function regionForCounty(county) {
	return Object.entries(COUNTY_REGIONS).find(([, counties]) => counties.includes(county))?.[0] || '其他';
}

function normalizeMonument(source, index) {
	const record = source.properties || source.attributes || source.fields || source;
	const name = fieldText(findField(record, ['name', 'assetName', 'caseName', '名稱', '文資名稱', '文化資產名稱', '古蹟名稱', '資產名稱', '標的名稱']));
	if (!name) return null;
	const addressRecords = findField(record, ['addresses']);
	const primaryAddress = Array.isArray(addressRecords) ? (addressRecords[0] || {}) : {};
	const address = fieldText(findField(record, ['address', '地址', '所在地', '所在地址', '所在地地址', '地址或位置', '位置', '地理位置']))
		|| [primaryAddress.cityName, primaryAddress.distName, primaryAddress.address].filter(Boolean).join('');
	const countyValue = fieldText(findField(record, ['county', '縣市', '縣市別', '所在縣市', '縣市行政區', '行政區域', 'cityName'])) || primaryAddress.cityName || '';
	const county = canonicalCounty(countyValue || address);
	const city = fieldText(findField(record, ['city', '鄉鎮市區', '行政區', '鄉鎮市區名稱']))
		|| [primaryAddress.cityName, primaryAddress.distName].filter(Boolean).join('') || address || county;
	const representative = findField(record, ['representImage', '代表圖像']);
	const representativeUrl = typeof representative === 'object' && representative
		? representative.original || representative.transform?.c || representative.url || ''
		: fieldText(representative);
	const rawImages = fieldList(findField(record, ['image', 'imageUrl', '圖片', '照片', '影像', '圖片網址', '照片網址', '照片連結']));
	if (rawImages.length === 0 && representativeUrl) rawImages.push(representativeUrl);
	const rawGallery = fieldList(findField(record, ['gallery', 'mediaImageList', '相簿', '圖片清單', '照片清單', '其他照片']));
	const image = rawImages[0] || rawGallery[0] || '';
	const gallery = [...rawImages.slice(1), ...rawGallery].filter((url, imageIndex, all) => url !== image && all.indexOf(url) === imageIndex);
	const tags = fieldList(findField(record, ['tags', 'assetsTypes', '標籤', '特色', '關鍵字']));
	const summary = fieldText(findField(record, ['summary', 'pastHistory', '簡介', '內容摘要', '歷史沿革', '說明', 'description', '介紹']));
	const announcements = findField(record, ['announcementList']);
	const announcementDate = Array.isArray(announcements) ? announcements[0]?.registerDate : '';
	return {
		id: fieldText(findField(record, ['id', 'caseId', '編號', '資料編號', '文資編號', 'assetId'])) || `heritage-${index + 1}`,
		sourceUrl: fieldText(findField(record, ['caseUrl', '網址', '來源網址'])),
		name,
		county,
		city,
		address,
		region: fieldText(findField(record, ['region', '區域'])) || regionForCounty(county),
		category: fieldText(findField(record, ['category', '類別', '種類', 'assetsTypes', '資產類別', '文化資產類別', '類型'])) || '文化資產',
		level: fieldText(findField(record, ['level', 'assetsClassifyName', '等級', '級別', '指定等級', '公告等級', '公告類別', '指定/登錄/公告類別'])) || '文化資產',
		era: fieldText(findField(record, ['era', '年代', '創建年代', '建造年代'])) || (announcementDate ? `${announcementDate.slice(0, 4)} 年公告` : '年代未詳'),
		tags: tags.length ? tags : ['文化資產'],
		image,
		gallery,
		summary: summary || '尚無詳細介紹資料。',
		highlight: fieldText(findField(record, ['highlight', 'buildingFeatures', '建築特色', '特色說明'])) || summary || '尚無建築特色資料。',
		audioDesc: fieldText(findField(record, ['audioDesc', '語音導覽', '導覽文案'])) || summary || '此筆資料尚無語音導覽文案。'
	};
}

// 依古蹟資料建立圖鑑卡片，卡片與地圖熱點共用同一個詳情入口。
function createCard(monument, index) {
	const card = document.createElement('button');
	card.type = 'button';
	card.className = 'monument-card';
	card.style.animationDelay = `${(index % 4) * 55}ms`;
	card.setAttribute('aria-label', `查看${monument.name}詳細介紹`);
	const artwork = document.createElement('span');
	artwork.className = 'card-art';
	artwork.append(createSafeImage(monument.image, `${monument.name}照片`));
	card.append(artwork);

	const national = document.createElement('span');
	national.className = 'national-mark';
	national.textContent = monument.level.replace(/古蹟|考古遺址/g, '');
	artwork.append(national);

	const body = document.createElement('span');
	body.className = 'card-body';
	const kicker = document.createElement('span');
	kicker.className = 'card-kicker';
	const location = document.createElement('span');
	location.textContent = `${monument.region}・${monument.city}`;
	const category = document.createElement('span');
	category.className = 'card-category';
	category.textContent = monument.category;
	kicker.append(location, category);

	const titleRow = document.createElement('span');
	titleRow.className = 'card-title-row';
	const title = document.createElement('span');
	title.className = 'card-title';
	title.textContent = monument.name;
	const era = document.createElement('span');
	era.className = 'card-era';
	era.textContent = monument.era;
	titleRow.append(title, era);

	const tags = document.createElement('span');
	tags.className = 'card-tags';
	monument.tags.slice(0, 2).forEach((tag) => {
		const tagElement = document.createElement('span');
		tagElement.className = 'card-tag';
		tagElement.textContent = tag;
		tags.append(tagElement);
	});
	body.append(kicker, titleRow, tags);
	card.append(body);
	card.addEventListener('click', () => openMonument(monument));
	return card;
}

// 依 TopoJSON 繪製縣界，並在有收錄古蹟的縣市放置互動熱點。
function renderPins() {
	if (!countyTopology) return;
	const topology = countyTopology;
	const countyGeometries = topology.objects.layer1.geometries;
	const features = countyGeometries.map((geometry) => ({
		properties: geometry.properties,
		geometry: decodeTopologyGeometry(topology, geometry)
	})).filter((feature) => feature.geometry);
	const countyPoints = new Map();
	const boundsPoints = [];

	features.forEach((feature) => {
		const county = canonicalCounty(feature.properties.COUNTYNAME);
		const points = outerRingPoints(feature.geometry);
		if (!points.length) return;
		if (!countyPoints.has(county)) countyPoints.set(county, []);
		countyPoints.get(county).push(...points);
		boundsPoints.push(...points.map(projectMercator));
	});

	if (!boundsPoints.length) throw new Error('縣市圖資沒有可繪製的多邊形');
	const xs = boundsPoints.map(([x]) => x);
	const ys = boundsPoints.map(([, y]) => y);
	const minX = Math.min(...xs);
	const maxX = Math.max(...xs);
	const minY = Math.min(...ys);
	const maxY = Math.max(...ys);
	const padding = 28;
	const scale = Math.min(704 / (maxX - minX), 624 / (maxY - minY));
	const offsetX = (760 - (maxX - minX) * scale) / 2;
	const offsetY = (680 - (maxY - minY) * scale) / 2;
	const project = (coordinate) => {
		const [x, y] = projectMercator(coordinate);
		return [offsetX + (x - minX) * scale, offsetY + (maxY - y) * scale];
	};
	const recordsByCounty = new Map();
	monuments.forEach((monument) => {
		const county = canonicalCounty(monument.county);
		if (!recordsByCounty.has(county)) recordsByCounty.set(county, []);
		recordsByCounty.get(county).push(monument);
	});
	monumentsByCounty = recordsByCounty;
	monumentCountsByCounty = new Map([...recordsByCounty].map(([county, records]) => [county, records.length]));
	const countByCounty = monumentCountsByCounty;

	countyShapes.replaceChildren();
	countyPins.replaceChildren();
	features.forEach((feature) => {
		const county = canonicalCounty(feature.properties.COUNTYNAME);
		const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
		path.setAttribute('d', geometryPath(feature.geometry, project));
		path.setAttribute('class', `county-shape${countByCounty.has(county) ? ' has-monuments' : ''}`);
		path.setAttribute('data-county', county);
		path.setAttribute('tabindex', '0');
		path.setAttribute('role', 'button');
		path.setAttribute('aria-label', `${county}，${countByCounty.get(county) || 0} 座古蹟`);
		addCountyInteractions(path, county);
		countyShapes.append(path);
	});

	countyPoints.forEach((points, county) => {
		const count = countByCounty.get(county) || 0;
		const projected = points.map(project);
		const center = projected.reduce((sum, point) => [sum[0] + point[0], sum[1] + point[1]], [0, 0]).map((value) => value / projected.length);
		const pin = document.createElementNS('http://www.w3.org/2000/svg', 'g');
		pin.setAttribute('class', `county-pin${count ? ' has-monuments' : ''}`);
		pin.setAttribute('data-county', county);
		pin.setAttribute('transform', `translate(${center[0]} ${center[1]})`);
		pin.setAttribute('tabindex', '0');
		pin.setAttribute('role', 'button');
		pin.setAttribute('aria-label', `開啟${county}古蹟清單，共 ${count} 座`);
		const pulse = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
		pulse.setAttribute('class', 'pin-pulse');
		pulse.setAttribute('r', '17');
		const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
		dot.setAttribute('r', '7');
		const countLabel = document.createElementNS('http://www.w3.org/2000/svg', 'text');
		countLabel.setAttribute('class', 'county-pin-count');
		countLabel.setAttribute('x', '12');
		countLabel.setAttribute('y', '-12');
		countLabel.textContent = String(count);
		pin.append(pulse, dot);
		if (count) pin.append(countLabel);
		addCountyInteractions(pin, county);
		countyPins.append(pin);
	});

	const bounds = countyShapes.getBBox();
	const marginX = Math.max(bounds.width * .06, 18);
	const marginY = Math.max(bounds.height * .04, 18);
	countyMap.setAttribute('viewBox', `${bounds.x - marginX} ${bounds.y - marginY} ${bounds.width + marginX * 2} ${bounds.height + marginY * 2}`);
}

function canonicalCounty(name = '') {
	const normalized = String(name).replaceAll('台', '臺').trim();
	const aliased = COUNTY_NAME_ALIASES[normalized] || normalized;
	return COUNTY_NAMES.find((county) => aliased.includes(county)) || aliased;
}

function projectMercator([longitude, latitude]) {
	const radians = Math.max(-85, Math.min(85, latitude)) * Math.PI / 180;
	return [longitude * Math.PI / 180, Math.log(Math.tan(Math.PI / 4 + radians / 2))];
}

// TopoJSON arcs 使用增量座標，先還原座標再套用資料內的比例與位移。
function decodeTopologyArc(topology, arcIndex) {
	const reversed = arcIndex < 0;
	const index = reversed ? ~arcIndex : arcIndex;
	let x = 0;
	let y = 0;
	const points = topology.arcs[index].map(([deltaX, deltaY]) => {
		x += deltaX;
		y += deltaY;
		if (!topology.transform) return [x, y];
		return [
			x * topology.transform.scale[0] + topology.transform.translate[0],
			y * topology.transform.scale[1] + topology.transform.translate[1]
		];
	});
	return reversed ? points.reverse() : points;
}

function joinTopologyArcs(topology, arcIndexes) {
	return arcIndexes.reduce((points, arcIndex) => {
		const arc = decodeTopologyArc(topology, arcIndex);
		return points.concat(points.length ? arc.slice(1) : arc);
	}, []);
}

function decodeTopologyGeometry(topology, geometry) {
	if (!geometry.type) return null;
	if (geometry.type === 'Polygon') {
		return { type: 'Polygon', coordinates: geometry.arcs.map((ring) => joinTopologyArcs(topology, ring)) };
	}
	if (geometry.type === 'MultiPolygon') {
		return { type: 'MultiPolygon', coordinates: geometry.arcs.map((polygon) => polygon.map((ring) => joinTopologyArcs(topology, ring))) };
	}
	return null;
}

function geometryPolygons(geometry) {
	return geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
}

function outerRingPoints(geometry) {
	return geometryPolygons(geometry).flatMap((polygon) => polygon[0] || []);
}

function geometryPath(geometry, project) {
	return geometryPolygons(geometry).flatMap((polygon) => polygon).map((ring) => {
		const points = ring.map(project);
		return `${points.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join('')}Z`;
	}).join('');
}

function addCountyInteractions(element, county) {
	element.addEventListener('pointerenter', (event) => showCountyTooltip(county, event));
	element.addEventListener('pointermove', (event) => showCountyTooltip(county, event));
	element.addEventListener('pointerleave', () => countyTooltip.classList.remove('is-visible'));
	element.addEventListener('focus', () => showCountyTooltip(county));
	element.addEventListener('blur', () => countyTooltip.classList.remove('is-visible'));
	element.addEventListener('click', () => openCountyPanel(county));
	element.addEventListener('keydown', (event) => {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			openCountyPanel(county);
		}
	});
}

function showCountyTooltip(county, event) {
	const count = monumentCountsByCounty.get(county) || 0;
	countyTooltip.textContent = `${county} · ${count} 座古蹟`;
	if (event) {
		const bounds = mapStage.getBoundingClientRect();
		countyTooltip.style.left = `${Math.max(8, Math.min(event.clientX - bounds.left + 12, bounds.width - 130))}px`;
		countyTooltip.style.top = `${Math.max(8, event.clientY - bounds.top - 10)}px`;
	}
	countyTooltip.classList.add('is-visible');
}

function openCountyPanel(county) {
	currentCountyMonuments = monumentsByCounty.get(county) || [];
	countyVisibleCount = COUNTY_PAGE_SIZE;
	countyShapes.querySelectorAll('.is-selected').forEach((shape) => shape.classList.remove('is-selected'));
	countyShapes.querySelectorAll(`[data-county="${county}"]`).forEach((shape) => shape.classList.add('is-selected'));
	countyPanelTitle.textContent = county;
	countyPanelCount.textContent = `收錄 ${currentCountyMonuments.length} 座古蹟`;
	renderCountyPanelCards();
	countyPanel.classList.add('is-open');
	countyPanel.setAttribute('aria-hidden', 'false');
	countyPanelBackdrop.classList.add('is-visible');
}

function renderCountyPanelCards() {
	countyMonuments.replaceChildren();
	if (currentCountyMonuments.length === 0) {
		const empty = document.createElement('p');
		empty.className = 'county-empty';
		empty.textContent = '目前尚未收錄這個縣市的古蹟。';
		countyMonuments.append(empty);
	} else {
		currentCountyMonuments.slice(0, countyVisibleCount).forEach((monument) => {
			const card = document.createElement('button');
			card.type = 'button';
			card.className = 'county-monument-card';
			card.append(createSafeImage(monument.image, `${monument.name}照片`, 'county-monument-thumb'));
			const copy = document.createElement('span');
			copy.className = 'county-monument-copy';
			const level = document.createElement('span');
			level.className = 'county-monument-level';
			level.textContent = monument.level;
			const name = document.createElement('span');
			name.className = 'county-monument-name';
			name.textContent = monument.name;
			const summary = document.createElement('span');
			summary.className = 'county-monument-summary';
			summary.textContent = monument.summary;
			copy.append(level, name, summary);
			card.append(copy);
			card.addEventListener('click', () => openMonument(monument));
			countyMonuments.append(card);
		});
	}
	countyLoadMoreButton.hidden = currentCountyMonuments.length <= countyVisibleCount;
	countyLoadMoreButton.textContent = `載入更多（${Math.min(COUNTY_PAGE_SIZE, currentCountyMonuments.length - countyVisibleCount)} 筆）`;
}

function closeCountyPanel() {
	countyPanel.classList.remove('is-open');
	countyPanel.setAttribute('aria-hidden', 'true');
	countyPanelBackdrop.classList.remove('is-visible');
	countyShapes.querySelectorAll('.is-selected').forEach((shape) => shape.classList.remove('is-selected'));
}

// 地區與建築類型可同時套用，並同步更新結果數量。
function renderCards() {
	const searchTerm = normalizedFieldKey(keywordSearch.value);
	filteredMonuments = monuments.filter((monument) => {
		const matchesRegion = activeRegion === '全部' || monument.region === activeRegion;
		const matchesCategory = categoryFilter.value === '全部' || monument.category === categoryFilter.value;
		const searchable = normalizedFieldKey(`${monument.name} ${monument.address} ${monument.city} ${monument.county}`);
		return matchesRegion && matchesCategory && (!searchTerm || searchable.includes(searchTerm));
	});
	const visible = filteredMonuments.slice(0, visibleCardCount);
	grid.replaceChildren(...visible.map(createCard));
	const countSummary = filteredMonuments.length > visible.length
		? `共 ${filteredMonuments.length} 座古蹟，已顯示 ${visible.length} 筆`
		: `共 ${String(filteredMonuments.length).padStart(2, '0')} 座古蹟`;
	resultCount.textContent = usingFallbackMonuments ? `內建示例資料 · ${countSummary}` : countSummary;
	document.querySelector('#total-count').textContent = String(monuments.length).padStart(2, '0');
	document.querySelector('#total-count-chip').textContent = String(monuments.length).padStart(2, '0');
	emptyState.hidden = filteredMonuments.length !== 0;
	loadMoreMonumentsButton.hidden = filteredMonuments.length <= visible.length;
	loadMoreMonumentsButton.textContent = `載入更多古蹟（還有 ${filteredMonuments.length - visible.length} 筆）`;
}

function resetAndRenderCards() {
	visibleCardCount = PAGE_SIZE;
	renderCards();
}

function populateCategoryOptions() {
	const selected = categoryFilter.value;
	const categories = [...new Set(monuments.map((monument) => monument.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh-Hant'));
	categoryFilter.replaceChildren(new Option('所有建築類型', '全部'));
	categories.forEach((category) => categoryFilter.add(new Option(category, category)));
	if (categories.includes(selected)) categoryFilter.value = selected;
}

// 開啟詳情視窗時一併更新建築資訊與該筆語音導覽文案。
function openMonument(monument) {
	currentMonument = monument;
	galleryImages = [monument.image, ...monument.gallery].filter(Boolean);
	galleryIndex = 0;
	document.querySelector('#modal-image-index').textContent = `FIELD ARCHIVE  /  ${String(monuments.indexOf(monument) + 1).padStart(2, '0')}`;
	showGalleryImage();
	document.querySelector('#modal-kicker').textContent = `${monument.category}  /  ${monument.city}`;
	document.querySelector('#modal-title').textContent = monument.name;
	document.querySelector('#modal-meta').textContent = `${monument.county}・${monument.level}　 /　 ${monument.era}　 /　 ${monument.tags.join('・')}`;
	document.querySelector('#modal-summary').textContent = monument.summary;
	document.querySelector('#modal-highlight').textContent = monument.highlight;
	document.querySelector('#audio-description').textContent = monument.audioDesc;
	stopPlayback();
	audioProgress.value = 0;
	updateAudioTime();
	dialog.showModal();
	backdrop.classList.add('is-visible');
	document.body.classList.add('dialog-open');
}

function showGalleryImage() {
	const imagePath = galleryImages[galleryIndex] || currentMonument.image;
	setSafeImage(modalPhoto, imagePath, `${currentMonument.name}照片 ${galleryIndex + 1}`);
	galleryCounter.textContent = `${String(galleryIndex + 1).padStart(2, '0')} / ${String(galleryImages.length).padStart(2, '0')}`;
	document.querySelector('#gallery-prev').disabled = galleryImages.length < 2;
	document.querySelector('#gallery-next').disabled = galleryImages.length < 2;
}

function moveGallery(direction) {
	if (galleryImages.length < 2) return;
	galleryIndex = (galleryIndex + direction + galleryImages.length) % galleryImages.length;
	showGalleryImage();
}

function closeDialog() {
	if (!dialog.open) return;
	dialog.close();
	backdrop.classList.remove('is-visible');
	document.body.classList.remove('dialog-open');
	stopPlayback();
}

function formatTime(seconds) {
	return `00:${String(seconds).padStart(2, '0')}`;
}

function updateAudioTime() {
	audioTime.textContent = `${formatTime(playbackSeconds)} / ${formatTime(playbackDuration)}`;
	audioProgress.value = playbackSeconds;
}

function stopPlayback() {
	window.clearInterval(playbackTimer);
	playbackTimer = null;
	audioButton.setAttribute('aria-label', '播放導覽音訊');
	audioButton.querySelector('.audio-icon').textContent = '▶';
}

// 使用計時器模擬播放器進度，方便日後替換成實際音檔。
function togglePlayback() {
	if (playbackTimer) {
		stopPlayback();
		return;
	}
	if (playbackSeconds >= playbackDuration) playbackSeconds = 0;
	audioButton.setAttribute('aria-label', '暫停導覽音訊');
	audioButton.querySelector('.audio-icon').textContent = 'Ⅱ';
	playbackTimer = window.setInterval(() => {
		playbackSeconds += 1;
		updateAudioTime();
		if (playbackSeconds >= playbackDuration) stopPlayback();
	}, 1000);
}

regionButtons.forEach((button) => {
	button.addEventListener('click', () => {
		activeRegion = button.dataset.region;
		regionButtons.forEach((item) => {
			const selected = item === button;
			item.classList.toggle('is-active', selected);
			item.setAttribute('aria-pressed', String(selected));
		});
		resetAndRenderCards();
	});
});

categoryFilter.addEventListener('change', resetAndRenderCards);
keywordSearch.addEventListener('input', () => {
	window.clearTimeout(searchTimer);
	searchTimer = window.setTimeout(resetAndRenderCards, 140);
});
loadMoreMonumentsButton.addEventListener('click', () => {
	visibleCardCount += PAGE_SIZE;
	renderCards();
});
countyLoadMoreButton.addEventListener('click', () => {
	countyVisibleCount += COUNTY_PAGE_SIZE;
	renderCountyPanelCards();
});
document.querySelector('.modal-close').addEventListener('click', closeDialog);
document.querySelector('#county-panel-close').addEventListener('click', closeCountyPanel);
countyPanelBackdrop.addEventListener('click', closeCountyPanel);
backdrop.addEventListener('click', closeDialog);
dialog.addEventListener('click', (event) => {
	if (event.target === dialog) closeDialog();
});
dialog.addEventListener('close', () => {
	backdrop.classList.remove('is-visible');
	document.body.classList.remove('dialog-open');
	stopPlayback();
});
audioButton.addEventListener('click', togglePlayback);
document.querySelector('#gallery-prev').addEventListener('click', () => moveGallery(-1));
document.querySelector('#gallery-next').addEventListener('click', () => moveGallery(1));
audioProgress.addEventListener('input', () => {
	playbackSeconds = Number(audioProgress.value);
	updateAudioTime();
	if (playbackSeconds >= playbackDuration) stopPlayback();
});

async function loadMonumentData() {
	let lastError;
	for (const url of MONUMENT_DATA_URLS) {
		try {
			const response = await fetch(url, { cache: 'no-cache' });
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const records = parseMonumentData(await response.text()).map(normalizeMonument).filter(Boolean);
			if (records.length === 0) throw new Error('資料中沒有可辨識的古蹟名稱欄位');
			return records;
		} catch (error) {
			lastError = error;
			console.warn(`古蹟資料載入失敗：${url}`, error);
		}
	}
	throw lastError || new Error('找不到 monuments.json');
}

loadMonumentData()
	.then((records) => {
		monuments = records;
		usingFallbackMonuments = false;
		populateCategoryOptions();
		renderCards();
		if (countyTopology) renderPins();
	})
	.catch((error) => {
		console.error(error);
		monuments = FALLBACK_MONUMENTS.map(normalizeMonument).filter(Boolean);
		usingFallbackMonuments = true;
		populateCategoryOptions();
		renderCards();
		resultCount.textContent = '無法讀取 monuments.json，暫用內建示例；請確認外站已發布資料檔。';
		if (countyTopology) renderPins();
	});


async function loadCountyTopology() {
	let lastError;
	for (const url of COUNTY_TOPOJSON_URLS) {
		try {
			const response = await fetch(url);
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const topology = await response.json();
			if (!topology.objects?.layer1?.geometries) throw new Error('縣市圖資格式不符');
			return topology;
		} catch (error) {
			lastError = error;
			console.warn(`縣市圖資載入失敗：${url}`, error);
		}
	}
	throw lastError || new Error('找不到縣市圖資來源');
}

loadCountyTopology()
	.then((data) => {
		countyTopology = data;
		renderPins();
	})
	.catch((error) => {
		countyTooltip.textContent = '縣市地圖無法載入，請確認網路連線後重新整理。';
		countyTooltip.classList.add('is-visible');
		console.error(error);
	});
