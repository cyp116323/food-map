// filter.js：只負責「挑資料」，不碰畫面

// 統一寫法再比對：忽略大小寫和前後空白，「臺」和「台」視為相同
function normalizeText(text) {
  return text.trim().toLowerCase().replaceAll("臺", "台");
}

// 四個條件都符合才留下；條件是空字串，代表不限制
function filterFoods(foods, conditions) {
  const keyword = normalizeText(conditions.keyword);

  return foods.filter((food) =>
    normalizeText(food.name).includes(keyword) &&
    (conditions.category === "" || food.category === conditions.category) &&
    (conditions.region === "" || food.region === conditions.region) &&
    (conditions.tag === "" || food.tags.includes(conditions.tag))
  );
}

// 隨機選一家；有兩家以上時，不會連續選到同一家
function pickRandom(foods, lastFood) {
  const choices = foods.length > 1 ? foods.filter((food) => food !== lastFood) : foods;
  return choices[Math.floor(Math.random() * choices.length)];
}

// 算出每個選項有幾家，由多到少排列，例如 [["雙北", 184], ["宜蘭", 10]]
function countOptions(values) {
  const counts = {};
  values.forEach((value) => {
    counts[value] = (counts[value] || 0) + 1;
  });
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}
