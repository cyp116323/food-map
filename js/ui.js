// ui.js：只負責「畫畫面」，不負責拿資料

const statusBox = document.querySelector("#status");
const foodList = document.querySelector("#foodList");
const categoryMenu = document.querySelector("#categoryMenu");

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

function clearStatus() {
  statusBox.innerHTML = "";
}

// 一家餐廳 → 一張卡片
function createCard(food) {
  const name = escapeHtml(food.name);
  const details = escapeHtml([food.region, ...food.tags].join("、"));

  return `
    <div class="col">
      <article class="card food-card h-100">
        <div class="card-body">
          <h3>${name}</h3>
          <p>${details}</p>
          <a class="map-link" href="${escapeHtml(food.url)}" target="_blank" rel="noopener"
             aria-label="在 Google 地圖查看${name}">在 Google 地圖查看</a>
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

function renderFoods(foods) {
  const groups = groupByCategory(foods);

  foodList.innerHTML = groups.map((group, index) => `
    <section class="food-group" id="group-${index}">
      <div class="group-title">
        <div class="plate" aria-hidden="true">${PLATE_TEXT[group.category] || "食"}</div>
        <div>
          <h2>${escapeHtml(group.category)}</h2>
          <span>${group.foods.length} 家</span>
        </div>
      </div>
      <div class="row row-cols-1 row-cols-sm-2 row-cols-lg-3 row-cols-xl-4 g-3">
        ${group.foods.map(createCard).join("")}
      </div>
    </section>`).join("");

  categoryMenu.innerHTML = groups.map((group, index) => `
    <li><a class="dropdown-item" href="#group-${index}">${escapeHtml(group.category)}（${group.foods.length}）</a></li>`).join("");
}
