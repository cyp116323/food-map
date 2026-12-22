// ui.js：只負責「畫畫面」，不負責拿資料

const statusBox = document.querySelector("#status");
const foodList = document.querySelector("#foodList");
const filterForm = document.querySelector("#filterForm");
const resultCount = document.querySelector("#resultCount");
const pickButton = document.querySelector("#pickButton");
const pickAgainButton = document.querySelector("#pickAgainButton");
const pickModal = document.querySelector("#pickModal");
const notice = document.querySelector("#notice");
const importForm = document.querySelector("#importForm");
const importModal = document.querySelector("#importModal");
const importButton = document.querySelector("#importButton");
const importError = document.querySelector("#importError");
const csvFiles = document.querySelector("#csvFiles");
const resetButton = document.querySelector("#resetButton");
const openRemovedButton = document.querySelector("#openRemovedButton");
const editForm = document.querySelector("#editForm");
const editModal = document.querySelector("#editModal");
const removeButton = document.querySelector("#removeButton");
const removedList = document.querySelector("#removedList");

// 每種料理在餐盤上顯示的字
const PLATE_TEXT = {
  "麵食／餃子／包子": "麵",
  "飯食／便當": "飯",
  "小吃": "吃",
  "中式餐館": "中",
  "早餐／豆漿／燒餅": "早",
  "火鍋／羊肉／湯品": "鍋",
  "燒臘／鴨鵝肉": "鴨",
  "牛排／鐵板燒": "牛",
  "海鮮": "魚",
  "日韓料理": "日",
  "東南亞料理": "南",
  "西式料理": "西",
  "咖啡／下午茶": "茶",
  "甜點／烘焙／冰品": "甜",
  "待分類": "？",
};

// 把特殊符號轉成純文字，避免店名裡的 < > 被當成 HTML
function escapeHtml(text) {
  const box = document.createElement("div");
  box.textContent = text;
  return box.innerHTML.replaceAll('"', "&quot;");
}

function showLoading() {
  statusBox.innerHTML = `
    <div class="d-flex align-items-center gap-3 py-5">
      <div class="spinner-border" aria-hidden="true"></div>
      <span>載入餐廳中…</span>
    </div>`;
}

function showEmpty() {
  statusBox.innerHTML = `<div class="alert alert-light">目前沒有餐廳資料。</div>`;
}

function showError() {
  statusBox.innerHTML = `
    <div class="alert alert-danger">
      <p>讀不到餐廳資料。請檢查網路連線，再試一次。</p>
      <button type="button" class="btn btn-danger" id="retryButton">重新載入</button>
    </div>`;
}

function showNoResult() {
  statusBox.innerHTML = `
    <div class="alert alert-light">
      <p>沒有符合條件的餐廳。換個關鍵字，或放寬篩選條件。</p>
      <button type="button" class="btn btn-dark" id="clearButton">清除條件</button>
    </div>`;
}

function clearStatus() {
  statusBox.innerHTML = "";
}

// 說明目前看的是誰的資料，並切換按鈕
function renderSource(isMine) {
  document.querySelector("#sourceBar").hidden = false;
  document.querySelector("#sourceText").textContent = isMine
    ? "這是你匯入的收藏，只存在這個瀏覽器。"
    : "這是示範資料，來自作者的收藏。你也可以換成自己的。";
  document.querySelector("#openImportButton").textContent = isMine ? "匯入更多清單" : "匯入我的收藏";
  resetButton.hidden = !isMine;
}

// 可以關掉的提示訊息；type 是 Bootstrap 的顏色，例如 success、danger
function showNotice(html, type) {
  notice.innerHTML = `
    <div class="alert alert-${type} alert-dismissible fade show">
      ${html}
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="關閉"></button>
    </div>`;
}

function showImportReport(report, foods, isSaved) {
  const removed = foods.filter((food) => food.removed).length;
  const unknown = foods.filter((food) => !food.removed && food.category === UNKNOWN_CATEGORY).length;
  const lines = [
    `這次讀到 ${report.total} 筆，新增 ${report.added} 個地點，合併 ${report.repeated} 筆重複的。`,
    `目前共有 ${foods.length - removed} 家餐廳，其中 ${unknown} 家待分類；另外 ${removed} 個看起來不是餐廳，已先移除。`,
  ];
  if (report.notMap > 0) lines.push(`略過 ${report.notMap} 筆不是 Google 地圖地點的資料。`);
  if (report.badFiles.length > 0) lines.push(`讀不懂這些檔案，已略過：${report.badFiles.map(escapeHtml).join("、")}`);
  if (!isSaved) lines.push("瀏覽器無法保存資料，關閉網頁後需要重新匯入。");

  showNotice(lines.map((line) => `<p class="mb-1">${line}</p>`).join(""), isSaved ? "success" : "warning");
}

function showImportError(text) {
  importError.innerHTML = text ? `<div class="alert alert-danger mt-3 mb-0">${escapeHtml(text)}</div>` : "";
}

// 產生一個下拉選單，第一項是「全部」
function renderSelect(selector, options) {
  document.querySelector(selector).innerHTML =
    `<option value="">全部</option>` +
    options.map(([value, count]) =>
      `<option value="${escapeHtml(value)}">${escapeHtml(value)}（${count}）</option>`).join("");
}

// 選項從資料裡算出來，之後換成別人的資料也能用
function renderFilterOptions(foods) {
  renderSelect("#category", countOptions(foods.map((food) => food.category)));
  // 匯出的 CSV 沒有地區，這時就不顯示地區選單
  const regions = foods.map((food) => food.region).filter(Boolean);
  document.querySelector("#regionField").hidden = regions.length === 0;
  renderSelect("#region", countOptions(regions));
  renderSelect("#tag", countOptions(foods.flatMap((food) => food.tags)));
  filterForm.hidden = false;
}

// 讀取使用者目前設定的條件
function readConditions() {
  return {
    keyword: filterForm.querySelector("#keyword").value,
    category: filterForm.querySelector("#category").value,
    region: filterForm.querySelector("#region").value,
    tag: filterForm.querySelector("#tag").value,
  };
}

// 重新產生選單後，把條件放回去；選項已經不存在時改回「全部」
function restoreConditions(conditions) {
  ["category", "region", "tag"].forEach((name) => {
    const select = filterForm.querySelector(`#${name}`);
    select.value = conditions[name];
    if (select.selectedIndex === -1) select.value = "";
  });
}

function renderResultCount(count, total) {
  resultCount.textContent = count === total ? `共 ${total} 家` : `找到 ${count} 家，共 ${total} 家`;
  pickButton.disabled = count === 0;   // 沒有餐廳可選時，按鈕不能按
}

// 把選到的餐廳放進彈窗並打開；只剩一家時不需要「換一家」
function showPick(food, choiceCount) {
  document.querySelector("#pickResult").innerHTML = `
    <div class="plate plate-lg" aria-hidden="true">${PLATE_TEXT[food.category] || "食"}</div>
    <p class="pick-name">${escapeHtml(food.name)}</p>
    ${food.note ? `<p class="mb-1">${escapeHtml(food.note)}</p>` : ""}
    <p class="mb-0">${escapeHtml([food.category, food.region, ...food.tags].filter(Boolean).join("、"))}</p>`;
  document.querySelector("#pickMapLink").href = food.url;
  pickAgainButton.hidden = choiceCount < 2;
  bootstrap.Modal.getOrCreateInstance(pickModal).show();
}

// 打開修改視窗，並填入這家店目前的內容
function showEdit(food) {
  document.querySelector("#editTitle").textContent = food.name;
  document.querySelector("#editCategory").innerHTML = Object.keys(PLATE_TEXT).map((category) =>
    `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("");
  document.querySelector("#editCategory").value = food.category;
  document.querySelector("#editNote").value = food.note;
  bootstrap.Modal.getOrCreateInstance(editModal).show();
}

// 更新「已移除」的按鈕和清單；示範資料不能修改，所以不顯示
function renderRemoved(foods, isMine) {
  openRemovedButton.hidden = !isMine;
  openRemovedButton.textContent = `已移除（${foods.length}）`;

  if (foods.length === 0) {
    removedList.innerHTML = `<p class="mb-0">目前沒有移除任何地點。</p>`;
    return;
  }
  removedList.innerHTML = `
    <ul class="list-group">${foods.map((food) => `
      <li class="list-group-item d-flex justify-content-between align-items-center gap-3">
        <div>
          <div class="fw-medium">${escapeHtml(food.name)}</div>
          <small>${escapeHtml(food.reason)}</small>
        </div>
        <button type="button" class="btn btn-sm btn-outline-dark flex-shrink-0 restore-button"
                data-id="${Number(food.id)}" aria-label="加回${escapeHtml(food.name)}">加回</button>
      </li>`).join("")}
    </ul>`;
}

// 一家餐廳 → 一張卡片；自己的資料才有「修改」按鈕
function createCard(food, canEdit) {
  const name = escapeHtml(food.name);
  const details = escapeHtml([food.region, ...food.tags].filter(Boolean).join("、"));

  return `
    <div class="col">
      <article class="card food-card h-100">
        <div class="card-body">
          <h3>${name}</h3>
          <p>${details}</p>
          ${food.note ? `<p class="food-note">${escapeHtml(food.note)}</p>` : ""}
          <div class="card-actions">
          <a class="map-link" href="${escapeHtml(food.url)}" target="_blank" rel="noopener"
             aria-label="在 Google 地圖查看${name}">在 Google 地圖查看</a>
          ${canEdit ? `<button type="button" class="btn btn-sm btn-outline-dark edit-button" data-id="${Number(food.id)}" aria-label="修改${name}">修改</button>` : ""}
          </div>
        </div>
      </article>
    </div>`;
}

// 依料理類型分組，順序照 PLATE_TEXT；沒列到的類型排在最後
function groupByCategory(foods) {
  const groups = {};
  foods.forEach((food) => {
    groups[food.category] = groups[food.category] || [];
    groups[food.category].push(food);
  });

  const order = Object.keys(PLATE_TEXT);
  const others = Object.keys(groups).filter((category) => !order.includes(category));
  return [...order, ...others]
    .filter((category) => groups[category])
    .map((category) => ({ category, foods: groups[category] }));
}

function renderFoods(foods, canEdit) {
  const groups = groupByCategory(foods);

  foodList.innerHTML = groups.map((group) => `
    <section class="food-group">
      <div class="group-title">
        <div class="plate" aria-hidden="true">${PLATE_TEXT[group.category] || "食"}</div>
        <div>
          <h2>${escapeHtml(group.category)}</h2>
          <span>${group.foods.length} 家</span>
        </div>
      </div>
      <div class="row row-cols-1 row-cols-sm-2 row-cols-lg-3 row-cols-xl-4 g-3">
        ${group.foods.map((food) => createCard(food, canEdit)).join("")}
      </div>
    </section>`).join("");
}
