// import.js：把 Google 匯出的 CSV 變成餐廳資料，不碰畫面

// 把 CSV 文字拆成一列一列的欄位；用引號包住的內容，裡面的逗號不算分隔
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i++; }   // 兩個引號代表一個引號
      else if (char === '"') inQuotes = false;
      else cell += char;
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

// 只接受 Google 地圖的網址，擋掉一般網頁和可疑連結
function isMapUrl(text) {
  try {
    const url = new URL(text);
    if (url.protocol !== "https:") return false;
    // 只允許 google.com、google.com.tw 這類結尾，擋掉 google.com.假網站.com
    const match = url.hostname.match(/^(www\.|maps\.)?google\.(com|[a-z]{2})(\.[a-z]{2})?$/);
    if (!match) return false;
    return match[1] === "maps." || url.pathname.startsWith("/maps");
  } catch {
    return false;
  }
}

// 每個地點的編號，用來判斷是不是同一家；網址裡沒有編號時，就用整個網址
function getPlaceKey(url) {
  const match = url.match(/0x[0-9a-f]+:0x[0-9a-f]+/i);
  return match ? match[0].toLowerCase() : url;
}

// 讀一個 CSV 的內容，回傳裡面的地點；不是 Google 匯出的格式就回傳 null
function readPlaces(text) {
  const rows = parseCsv(text);
  const headerIndex = rows.findIndex((row) => row.includes("網址") || row.includes("URL"));
  if (headerIndex === -1) return null;

  const header = rows[headerIndex];
  const findColumn = (...names) => header.findIndex((title) => names.includes(title.trim()));
  const nameColumn = findColumn("標題", "Title");
  const noteColumn = findColumn("筆記", "附註", "Note");
  const urlColumn = findColumn("網址", "URL");
  if (nameColumn === -1) return null;

  return rows.slice(headerIndex + 1)
    .map((row) => ({
      name: (row[nameColumn] || "").trim(),
      note: (row[noteColumn] || "").trim(),
      url: (row[urlColumn] || "").trim(),
    }))
    .filter((place) => place.name !== "" || place.url !== "");
}

// 合併多個檔案。oldFoods 是之前匯入過的店，會保留使用者改過的內容
// files 的格式：[{ listName: "土城晚餐", text: "CSV 內容" }, ...]
function importFiles(files, oldFoods) {
  const foods = oldFoods.map((food) => ({ ...food, tags: [...food.tags] }));
  const foodByKey = new Map(foods.map((food) => [getPlaceKey(food.url), food]));
  const report = { total: 0, repeated: 0, notMap: 0, added: 0, badFiles: [] };
  let nextId = Math.max(0, ...foods.map((food) => food.id)) + 1;

  files.forEach(({ listName, text }) => {
    const places = readPlaces(text);
    if (places === null) {
      report.badFiles.push(listName);
      return;
    }

    places.forEach((place) => {
      report.total++;
      if (!isMapUrl(place.url) || place.name === "") {
        report.notMap++;
        return;
      }

      const key = getPlaceKey(place.url);
      let food = foodByKey.get(key);
      if (food) {
        report.repeated++;
      } else {
        food = { id: nextId++, name: place.name, region: "", tags: [], note: place.note, url: place.url, ...classifyPlace(place.name) };
        foods.push(food);
        foodByKey.set(key, food);
        report.added++;
      }

      // 同一家店出現在不同清單時，把標籤都留下來
      food.tags = [...new Set([...food.tags, ...listNameToTags(listName)])];
    });
  });

  return { foods, report };
}
