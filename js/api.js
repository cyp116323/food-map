// api.js：只負責「拿資料」，不處理畫面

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
