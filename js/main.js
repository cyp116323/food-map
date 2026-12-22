// main.js：入口，安排「先做什麼、再做什麼」

async function loadPage() {
  showLoading();

  try {
    const foods = await fetchFoods();   // 等資料回來才往下走

    if (foods.length === 0) {
      showEmpty();
      return;
    }
    renderFoods(foods);
    clearStatus();
  } catch (error) {
    console.error("讀取餐廳資料失敗：", error);
    showError();
  }
}

// 「重新載入」按鈕是後來才出現的，所以把事件綁在外層
statusBox.addEventListener("click", (event) => {
  if (event.target.id === "retryButton") loadPage();
});

loadPage();
