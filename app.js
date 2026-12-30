const app = document.querySelector("#app");

const words = [
  {
    word: "ثعلب",
    letters: ["ث", "ع", "ل", "ب"],
    icon: "🦊",
    meaning: "حيوان ذكي يعيش في الغابة.",
    example: "رأيت ثعلباً قرب الشجرة."
  },
  {
    word: "بومة",
    letters: ["ب", "و", "م", "ة"],
    icon: "🦉",
    meaning: "طائر يتميز بعينيه الكبيرتين.",
    example: "وقفت البومة فوق الغصن."
  },
  {
    word: "أرنب",
    letters: ["أ", "ر", "ن", "ب"],
    icon: "🐇",
    meaning: "حيوان صغير له أذنان طويلتان.",
    example: "قفز الأرنب بين الأعشاب."
  }
];

const state = {
  nickname: localStorage.getItem("jazira-nickname") || "",
  stars: Number(localStorage.getItem("jazira-stars") || 0),
  stage: "welcome",
  wordIndex: 0,
  learned: [],
  answer: []
};

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = value;
  return element.innerHTML;
}

function topbar(showStars = true) {
  return `
    <header class="topbar">
      <div class="brand">
        <span class="brand-mark">🌴</span>
        <span>جزيرة الكلمات</span>
      </div>
      ${showStars ? `<div class="stars" aria-label="النجوم">${state.stars} نجمة ⭐</div>` : ""}
    </header>
  `;
}

function progress(active) {
  return `
    <div class="progress" aria-label="تقدم المستوى">
      ${[1, 2, 3, 4].map((item) => `<span class="${item <= active ? "active" : ""}"></span>`).join("")}
    </div>
  `;
}

function renderWelcome() {
  app.innerHTML = `
    ${topbar(false)}
    <main class="card welcome">
      <section class="welcome-copy">
        <p class="eyebrow">المغامرة الأولى · غابة الأسرار</p>
        <h1>اكتشف أسرار الكلمات!</h1>
        <div class="speech">
          مرحباً يا بطل! أنا فصيح، ثعلب الجزيرة الذكي. اليوم سنخوض مغامرة جديدة،
          وسنكتشف معاً أسرار الكلمات الثلاث. هل أنت مستعد؟
        </div>
        <label class="field-label" for="nickname">اكتب لقبك المستعار</label>
        <div class="nickname-row">
          <input id="nickname" maxlength="18" autocomplete="nickname" placeholder="مثال: المغامر الصغير" value="${escapeHtml(state.nickname)}" />
          <button class="primary" id="start-button">لنبدأ المغامرة</button>
        </div>
      </section>
      <section class="welcome-art" aria-label="فصيح الثعلب الذكي">
        <div class="fox">🦊</div>
      </section>
    </main>
  `;

  document.querySelector("#start-button").addEventListener("click", startGame);
  document.querySelector("#nickname").addEventListener("keydown", (event) => {
    if (event.key === "Enter") startGame();
  });
}

function startGame() {
  const input = document.querySelector("#nickname");
  const nickname = input.value.trim();
  if (!nickname) {
    input.focus();
    input.setAttribute("aria-invalid", "true");
    input.placeholder = "اكتب لقباً مستعاراً أولاً";
    return;
  }

  state.nickname = nickname;
  localStorage.setItem("jazira-nickname", nickname);
  state.stage = "words";
  state.wordIndex = 0;
  state.answer = [];
  renderWord();
}

function shuffled(values) {
  const copy = [...values];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const random = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[random]] = [copy[random], copy[index]];
  }
  return copy;
}

function renderWord() {
  if (state.wordIndex >= words.length) {
    state.stage = "riddle";
    renderRiddle();
    return;
  }

  const item = words[state.wordIndex];
  const mixedLetters = shuffled(item.letters);
  state.answer = [];

  app.innerHTML = `
    ${topbar()}
    <main class="card activity">
      ${progress(1)}
      <div class="activity-head">
        <div>
          <p class="eyebrow">اكتشف الكلمات · الكلمة ${state.wordIndex + 1} من ${words.length}</p>
          <h2>رتّب الحروف لتكوين الكلمة</h2>
        </div>
        <span class="stage-icon" aria-hidden="true">${item.icon}</span>
      </div>
      <div class="word-grid">
        <div class="picture" aria-label="صورة الحيوان">${item.icon}</div>
        <div>
          <div class="slots" id="slots">
            ${item.letters.map(() => `<div class="slot" data-index=""></div>`).join("")}
          </div>
          <div class="letter-bank" id="letter-bank">
            ${mixedLetters.map((letter, index) => `
              <button class="tile" draggable="true" data-letter="${letter}" data-id="${index}">
                ${letter}
              </button>
            `).join("")}
          </div>
          <p class="meaning" id="meaning"></p>
          <p class="hint" id="hint"></p>
          <div class="actions">
            <button class="secondary" id="reset-letters">إعادة الحروف</button>
            <button class="secondary" id="read-word">سمّعني 🔊</button>
          </div>
        </div>
      </div>
    </main>
  `;

  bindLetterControls(item);
  document.querySelector("#reset-letters").addEventListener("click", () => renderWord());
  document.querySelector("#read-word").addEventListener("click", () => speak(item.word));
}

function bindLetterControls(item) {
  const bank = document.querySelector("#letter-bank");
  const slots = [...document.querySelectorAll(".slot")];
  let draggedId = null;

  bank.querySelectorAll(".tile").forEach((tile) => {
    tile.addEventListener("click", () => placeLetter(tile));
    tile.addEventListener("dragstart", (event) => {
      draggedId = tile.dataset.id;
      tile.classList.add("dragging");
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", tile.dataset.id);
    });
    tile.addEventListener("dragend", () => tile.classList.remove("dragging"));
  });

  slots.forEach((slot) => {
    slot.addEventListener("dragover", (event) => {
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
    });
    slot.addEventListener("drop", (event) => {
      event.preventDefault();
      const id = event.dataTransfer.getData("text/plain") || draggedId;
      const tile = bank.querySelector(`[data-id="${id}"]`);
      if (tile) placeLetter(tile);
    });
  });
}

function placeLetter(tile) {
  const item = words[state.wordIndex];
  const slots = [...document.querySelectorAll(".slot")];
  const currentIndex = state.answer.length;
  if (currentIndex >= slots.length) return;

  const letter = tile.dataset.letter;
  slots[currentIndex].textContent = letter;
  slots[currentIndex].classList.add("filled");
  slots[currentIndex].dataset.index = currentIndex;
  state.answer.push(letter);
  tile.remove();

  if (state.answer.length < slots.length) return;

  const answer = state.answer.join("");
  if (answer === item.word) {
    document.querySelector("#hint").textContent = "";
    document.querySelector("#meaning").innerHTML =
      `<strong>${item.word}</strong>: ${item.meaning}<br><em>مثال: ${item.example}</em>`;
    speak(`${item.word}. ${item.meaning}`);
    state.stars += 1;
    state.learned.push(item.word);
    localStorage.setItem("jazira-stars", state.stars);

    setTimeout(() => {
      state.wordIndex += 1;
      renderWord();
    }, 2200);
  } else {
    document.querySelector("#hint").textContent =
      `حاول مرة أخرى — الحرف الأول هو «${item.word[0]}»`;
    setTimeout(() => renderWord(), 1700);
  }
}

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ar-SA";
  utterance.rate = 0.85;
  window.speechSynthesis.speak(utterance);
}

function renderRiddle() {
  app.innerHTML = `
    ${topbar()}
    <main class="card activity">
      ${progress(2)}
      <section class="riddle">
        <p class="eyebrow">تحدي الفهم</p>
        <h2>من هو الحيوان الذي يستطيع الطيران؟</h2>
        <div class="riddle-options">
          <button class="choice" data-answer="ثعلب">الثعلب</button>
          <button class="choice" data-answer="بومة">البومة</button>
          <button class="choice" data-answer="أرنب">الأرنب</button>
        </div>
        <p class="hint" id="riddle-hint"></p>
      </section>
    </main>
  `;

  document.querySelectorAll(".choice").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.answer === "بومة") {
        button.classList.add("correct");
        state.stars += 1;
        localStorage.setItem("jazira-stars", state.stars);
        document.querySelector("#riddle-hint").textContent = "إجابة ممتازة! البومة طائر.";
        document.querySelectorAll(".choice").forEach((choice) => choice.disabled = true);
        setTimeout(renderStory, 1500);
      } else {
        button.classList.add("wrong");
        document.querySelector("#riddle-hint").textContent =
          "ليس بعد — تذكّر من الحيوانات الثلاثة الذي عنده جناحان.";
      }
    });
  });
}

const storyEndings = [
  "بحث الثعلب والأرنب والبومة عن خريطة تقود الأرنب إلى بيته.",
  "طارت البومة لتسأل الحيوانات عن بيت الأرنب.",
  "تعاون الأصدقاء واتبعوا آثار الأقدام حتى وصلوا إلى البيت الآمن."
];

function renderStory() {
  app.innerHTML = `
    ${topbar()}
    <main class="card activity">
      ${progress(3)}
      <section class="story">
        <p class="eyebrow">القصة التفاعلية · الصديق الضائع</p>
        <h2>كيف يساعد الأصدقاء الأرنب؟</h2>
        <p>
          في صباح جميل، كان الثعلب يتجول في الغابة، فسمع صوتاً خافتاً خلف شجرة كبيرة.
          اقترب بحذر، فوجد أرنباً صغيراً يبدو عليه الخوف.
          قال الثعلب: «ما بك أيها الصغير؟».
          أجاب الأرنب: «لقد ضللت طريقي، ولا أعرف كيف أعود إلى بيتي!».
          ظهرت البومة فوق الغصن وقالت: «لا تقلق، يمكننا مساعدته!»
        </p>
        <div class="story-options">
          ${storyEndings.map((ending, index) => `
            <button class="choice" data-ending="${index}">
              ${index + 1}. ${ending}
            </button>
          `).join("")}
        </div>
      </section>
    </main>
  `;

  document.querySelectorAll(".story-options .choice").forEach((button) => {
    button.addEventListener("click", () => {
      button.classList.add("correct");
      state.stars += 1;
      localStorage.setItem("jazira-stars", state.stars);
      document.querySelectorAll(".story-options .choice").forEach((choice) => choice.disabled = true);
      setTimeout(renderWriter, 1200);
    });
  });
}

function renderWriter() {
  app.innerHTML = `
    ${topbar()}
    <main class="card activity">
      ${progress(4)}
      <section class="writer">
        <p class="eyebrow">أنا مؤلف القصة</p>
        <h2>اكتب قصة قصيرة من خيالك، يا ${escapeHtml(state.nickname)}</h2>
        <div class="word-list" aria-label="الكلمات المطلوبة">
          ${words.map((item) => `<span class="word-chip">${item.word}</span>`).join("")}
        </div>
        <label class="field-label" for="story-title">عنوان القصة</label>
        <input id="story-title" maxlength="60" style="width:100%;margin-bottom:12px;border:2px solid #c3dacd;border-radius:14px;padding:13px 15px" placeholder="اكتب عنواناً لقصتك" />
        <textarea id="story-text" minlength="80" placeholder="ابدأ قصتك هنا..."></textarea>
        <p class="hint" id="writer-hint"></p>
        <div class="actions">
          <button class="primary" id="finish-story">أكملت قصتي</button>
        </div>
      </section>
    </main>
  `;

  document.querySelector("#finish-story").addEventListener("click", finishStory);
}

function finishStory() {
  const title = document.querySelector("#story-title").value.trim();
  const text = document.querySelector("#story-text").value.trim();
  const hint = document.querySelector("#writer-hint");
  const usedWords = words.filter((item) => text.includes(item.word)).length;
  const sentenceCount = text.split(/[.!?؟。]/).filter((sentence) => sentence.trim()).length;

  if (!title || !text) {
    hint.textContent = "أكتب عنواناً ونصاً قصيراً أولاً.";
    return;
  }
  if (usedWords < 3 || sentenceCount < 3) {
    hint.textContent =
      `تحتاج إلى استعمال الكلمات الثلاث وكتابة 3 جمل على الأقل. استعملت ${usedWords} كلمات وكتبت ${sentenceCount} جملة.`;
    return;
  }

  state.stars += 2;
  localStorage.setItem("jazira-stars", state.stars);
  localStorage.setItem("jazira-story", JSON.stringify({ title, text }));
  renderEnding();
}

function renderEnding() {
  app.innerHTML = `
    ${topbar()}
    <main class="card ending">
      <div>
        <p class="eyebrow">المغامرة مكتملة</p>
        <span class="key" aria-label="مفتاح ذهبي">🔑</span>
        <h2>أحسنت يا ${escapeHtml(state.nickname)}!</h2>
        <p class="speech">
          لقد نجحت في اكتشاف الكلمات الثلاث، وساعدت أصدقاء الغابة.
          أصبحت الآن أكثر ذكاءً ومهارة في عالم الكلمات.
        </p>
        <div class="actions">
          <button class="secondary" id="restart-level">إعادة اللعب</button>
          <button class="primary" id="next-level" disabled>المنطقة التالية</button>
        </div>
      </div>
    </main>
  `;

  document.querySelector("#restart-level").addEventListener("click", () => {
    state.wordIndex = 0;
    state.learned = [];
    state.answer = [];
    renderWord();
  });
}

renderWelcome();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
