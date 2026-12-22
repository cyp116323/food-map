// api.js：只負責「拿資料」和「存資料」，不處理畫面

// 相對路徑，前面不能只寫 /data，否則放到 GitHub Pages 會找不到
const FOODS_URL = "./data/foods.json";

async function fetchFoods() {
  const response = await axios.get(FOODS_URL, { timeout: 10000 });

  // JSON 格式寫錯時，axios 會給一段文字而不是陣列，所以先檢查
  if (!Array.isArray(response.data)) {
    throw new Error("foods.json 的格式不正確");
  }
  return response.data;
}

// 使用者匯入的資料存在瀏覽器的 localStorage，只有這台裝置看得到
const STORAGE_KEY = "foodMap.myFoods";

// 讀出之前存的資料；沒存過或內容壞掉就回傳 null
function loadMyFoods() {
  try {
    const foods = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(foods) ? foods : null;
  } catch (error) {
    console.error("讀取保存的資料失敗：", error);
    return null;
  }
}

// localStorage 只能存文字，所以先用 JSON.stringify 轉換；存成功回傳 true
function saveMyFoods(foods) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(foods));
    return true;
  } catch (error) {
    console.error("保存失敗：", error);
    return false;
  }
}

function clearMyFoods() {
  localStorage.removeItem(STORAGE_KEY);
}
