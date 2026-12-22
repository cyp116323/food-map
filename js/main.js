// main.js：入口，安排「先做什麼、再做什麼」

let allFoods = [];   // 全部餐廳；篩選時只挑著顯示，不會改到它
let shownFoods = [];  // 目前畫面上的餐廳（篩選後的結果）
let lastPick = null;  // 上一次隨機選到的餐廳

async function loadPage() {
  showLoading();

  try {
    allFoods = await fetchFoods();   // 等資料回來才往下走

    if (allFoods.length === 0) {
      showEmpty();
      return;
    }
    renderFilterOptions(allFoods);
    updateList();
  } catch (error) {
    console.error("讀取餐廳資料失敗：", error);
    showError();
  }
}

// 讀取目前的條件 → 挑出餐廳 → 更新畫面
function updateList() {
  shownFoods = filterFoods(allFoods, readConditions());

  renderFoods(shownFoods);
  renderResultCount(shownFoods.length, allFoods.length);

  if (shownFoods.length === 0) {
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
