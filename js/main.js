// main.js：入口，安排「先做什麼、再做什麼」

let allFoods = [];    // 全部地點，包含已移除的；篩選時不會改到它
let isMine = false;   // true 代表是使用者自己匯入的資料
let shownFoods = [];  // 目前畫面上的餐廳（篩選後的結果）
let lastPick = null;  // 上一次隨機選到的餐廳

async function loadPage() {
  // 匯入過自己的資料就直接使用，不必再讀示範資料
  const myFoods = loadMyFoods();
  if (myFoods) {
    useFoods(myFoods, true);
    return;
  }

  showLoading();
  try {
    const foods = await fetchFoods();   // 等資料回來才往下走
    useFoods(foods, false);
  } catch (error) {
    console.error("讀取餐廳資料失敗：", error);
    showError();
  }
}

// 換一批資料，並重新整理整個畫面
function useFoods(foods, mine) {
  allFoods = foods;
  isMine = mine;
  lastPick = null;
  filterForm.reset();
  renderSource(isMine);
  renderFilterOptions(activeFoods());
  updateList();
}

// 沒有被移除的餐廳
function activeFoods() {
  return allFoods.filter((food) => !food.removed);
}

// 讀取目前的條件 → 挑出餐廳 → 更新畫面
function updateList() {
  const foods = activeFoods();
  shownFoods = filterFoods(foods, readConditions());

  renderFoods(shownFoods);
  renderResultCount(shownFoods.length, foods.length);

  if (foods.length === 0) {
    showEmpty();
  } else if (shownFoods.length === 0) {
    showNoResult();
  } else {
    clearStatus();
  }
}

// 今天吃什麼：從目前的篩選結果選一家
function pickFood() {
  lastPick = pickRandom(shownFoods, lastPick);
  showPick(lastPick, shownFoods.length);
}

// 匯入使用者選的 CSV
async function importCsvFiles() {
  showImportError("");
  importButton.disabled = true;

  try {
    // 同時讀取所有檔案，全部讀完才往下走；檔名就是清單名稱
    const files = await Promise.all([...csvFiles.files].map(async (file) => ({
      listName: file.name.replace(/\.csv$/i, ""),
      text: await file.text(),
    })));

    // 已經有自己的資料就合併進去；目前是示範資料的話，從空的開始
    const { foods, report } = importFiles(files, isMine ? allFoods : []);
    if (foods.length === 0) {
      showImportError("這些檔案裡沒有 Google 地圖的地點。請選擇 Google 匯出的「已儲存」清單 CSV。");
      return;
    }

    const isSaved = saveMyFoods(foods);
    useFoods(foods, true);
    showImportReport(report, foods, isSaved);
    importForm.reset();
    bootstrap.Modal.getOrCreateInstance(importModal).hide();
  } catch (error) {
    console.error("匯入失敗：", error);
    showImportError("檔案讀取失敗，請重新選擇檔案再試一次。");
  } finally {
    importButton.disabled = false;   // 不管成功或失敗，按鈕都要恢復
  }
}

importForm.addEventListener("submit", (event) => {
  event.preventDefault();
  importCsvFiles();
});

resetButton.addEventListener("click", () => {
  if (!confirm("換回示範資料會刪除你匯入和修改過的內容，而且無法復原。確定嗎？")) return;
  clearMyFoods();
  notice.innerHTML = "";
  loadPage();
});

// 打字或換選項時，馬上更新
filterForm.addEventListener("input", updateList);

// 搜尋是即時的，按 Enter 不需要重新整理頁面
filterForm.addEventListener("submit", (event) => event.preventDefault());

// 「清除條件」：等表單真的清空後再更新
filterForm.addEventListener("reset", () => setTimeout(updateList));

pickButton.addEventListener("click", pickFood);
pickAgainButton.addEventListener("click", pickFood);

// 這兩顆按鈕是後來才出現的，所以把事件綁在外層
statusBox.addEventListener("click", (event) => {
  if (event.target.id === "retryButton") loadPage();
  if (event.target.id === "clearButton") filterForm.reset();
});

loadPage();
