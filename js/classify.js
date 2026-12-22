// classify.js：依店名關鍵字猜料理類型，並判斷是不是餐廳

const UNKNOWN_CATEGORY = "待分類";

// 只要出現這些字，就一定不是餐廳
const NOT_FOOD_WORDS = [
  "理髮", "髮廊", "髮型", "美髮", "barber", "hair salon", "美甲", "牙醫", "診所", "醫院", "藥局", "獸醫",
  "銀行", "郵局", "學校", "國小", "國中", "大學", "停車場", "加油站", "健身", "gym", "7-11", "7-eleven", "全家便利", "萊爾富",
];

// 可能不是餐廳，但先看有沒有料理關鍵字，例如「西盛公園甜甜圈」還是餐廳
const MAYBE_NOT_FOOD_WORDS = [
  "公園", "大樓", "社區", "車站", "捷運", "機場", "博物館", "美術館", "圖書館", "步道", "飯店", "旅館", "民宿", "酒店",
  "hotel", "hostel", "suite", "resort", "street market", "百貨", "超市", "商店", "已放置圖釘", "dropped pin",
];

// 由上往下比對，先符合的先算，所以越明確的字放越前面
const CATEGORY_RULES = [
  ["東南亞料理", ["越南", "越式", "泰式", "泰國", "泰好", "泰樂", "印尼", "星馬", "南洋", "馬來", "肉骨茶", "河粉", "nasi", "roti canai", "bakso", "thai", "tiệm", "phở"]],
  ["燒臘／鴨鵝肉", ["燒臘", "烤鴨", "鴨頭", "鴨肉", "鵝肉", "barbecue"]],
  ["牛排／鐵板燒", ["鐵板燒", "牛排（", "牛排館", "炙燒牛排", "steak"]],
  ["咖啡／下午茶", ["咖啡", "coffee", "café", "cafe", "茶館", "茶飲"]],
  ["西式料理", ["pizza", "披薩", "pasta", "義式", "義大利", "漢堡", "burger", "bistro", "美式", "歐義", "taco", "塔可", "taqueria", "餐酒館"]],
  ["早餐／豆漿／燒餅", ["早餐", "早午餐", "豆漿", "燒餅", "蛋餅", "煎餅", "吐司", "三明治複合"]],
  ["甜點／烘焙／冰品", ["蛋糕", "甜點", "甜品", "甜甜圈", "donut", "雙胞胎", "豆花", "車輪餅", "紅豆餅", "烘焙", "麵包", "餐包", "三明治", "麻糬", "粉條", "冰菓室", "冰店", "冰淇淋", "剉冰", "糕餅", "老婆餅", "蜜餞", "蒟蒻", "pâtisserie", "patisserie", "bakery", "dessert"]],
  ["日韓料理", ["日本料理", "日式", "壽司", "鮨", "居酒屋", "丼", "酒場", "串燒", "蛋包飯", "韓國", "韓式", "朝鮮", "季節料理", "sushi", "ramen", "korean"]],
  ["火鍋／羊肉／湯品", ["火鍋", "羊肉榮", "羊肉爐", "羊肉（", "當歸羊", "鍋物", "麻辣鍋", "排骨湯", "藥燉", "煨湯", "牛雜", "hotpot", "hot pot"]],
  ["小吃", ["臭豆腐", "鹽酥雞", "鹹酥雞", "炸雞", "蚵仔煎", "蚵仔之家", "潤餅", "胡椒餅", "蔥油餅", "烙餅", "餡餅", "醬香餅", "蘿蔔絲餅", "肉圓", "肉丸", "魚羹", "枝羹", "官財板", "香腸", "玉米", "酥餅", "蔬菜餅"]],
  ["麵食／餃子／包子", ["麵", "麺", "餃", "包子", "饅頭", "湯包", "酸辣粉", "螺螄粉", "米粉", "餛飩", "noodle", "dumpling"]],
  ["飯食／便當", ["便當", "滷肉飯", "魯肉", "油飯", "炒飯", "雞腿飯", "腿庫飯", "肉飯", "鹹粥", "魚粥", "豬腳", "廣東粥"]],
  ["海鮮", ["海鮮", "生魚片", "烤魚", "seafood"]],
  ["火鍋／羊肉／湯品", ["羊肉", "牛家莊"]],
  ["小吃", ["小吃", "點心", "麻辣"]],
  ["中式餐館", ["小館", "飯館", "菜館", "餐廳", "廚房", "小廚", "熱炒", "合菜", "食堂", "restaurant"]],
];

// 回傳 { category, removed, reason }
function classifyPlace(name) {
  const text = name.toLowerCase();
  const findWord = (words) => words.find((word) => text.includes(word));

  const notFood = findWord(NOT_FOOD_WORDS);
  if (notFood) return { category: UNKNOWN_CATEGORY, removed: true, reason: `店名有「${notFood}」` };

  const rule = CATEGORY_RULES.find(([, words]) => findWord(words));
  if (rule) return { category: rule[0], removed: false, reason: "" };

  const maybeNotFood = findWord(MAYBE_NOT_FOOD_WORDS);
  if (maybeNotFood) return { category: UNKNOWN_CATEGORY, removed: true, reason: `店名有「${maybeNotFood}」` };

  return { category: UNKNOWN_CATEGORY, removed: false, reason: "" };
}

// Google 內建的清單名稱，換成比較短的標籤；空陣列代表不加標籤
const BUILT_IN_LISTS = {
  "預設清單": [], "Default list": [],
  "想去的地點": ["想去"], "願望清單": ["想去"], "Want to go": ["想去"],
  "最愛的地點": ["最愛"], "喜愛的地點": ["最愛"], "Favorite places": ["最愛"], "Favourite places": ["最愛"],
};

// 清單名稱 → 標籤，例如「土城晚餐」→「土城」「晚餐」
function listNameToTags(listName) {
  const name = listName.replace(/\s*\(\d+\)$/, "").trim();   // 去掉重複檔名的 (1)
  if (BUILT_IN_LISTS[name]) return BUILT_IN_LISTS[name];

  const match = name.match(/^(.+)(早餐|早午餐|午餐|下午茶|晚餐|宵夜|美食)$/);
  if (!match) return [name];
  return match[2] === "美食" ? [match[1]] : [match[1], match[2]];
}
