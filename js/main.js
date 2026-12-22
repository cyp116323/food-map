// main.js：入口，安排「先做什麼、再做什麼」

let allFoods = [];   // 全部餐廳；篩選時只挑著顯示，不會改到它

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
  const foods = filterFoods(allFoods, readConditions());

  renderFoods(foods);
  renderResultCount(foods.length, allFoods.length);

  if (foods.length === 0) {
    showNoResult();
  } else {
    clearStatus();
  }
}

// 打字或換選項時，馬上更新
filterForm.addEventListener("input", updateList);

// 搜尋是即時的，按 Enter 不需要重新整理頁面
filterForm.addEventListener("submit", (event) => event.preventDefault());

// 「清除條件」：等表單真的清空後再更新
filterForm.addEventListener("reset", () => setTimeout(updateList));

// 這兩顆按鈕是後來才出現的，所以把事件綁在外層
statusBox.addEventListener("click", (event) => {
  if (event.target.id === "retryButton") loadPage();
  if (event.target.id === "clearButton") filterForm.reset();
});

loadPage();
