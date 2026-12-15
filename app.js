const library = new Library();

const state = {
  query: "",
  genre: "",
  sortKey: "",
  sortDir: 1,
};

function formatStars(rating) {
  const filled = Math.max(0, Math.min(5, Math.round(rating)));
  return "★".repeat(filled) + "☆".repeat(5 - filled);
}

function showMessage(text = "") {
  const messageEl = document.getElementById("message");
  messageEl.textContent = text;
  messageEl.classList.toggle("hidden", !text);
}

function act(fn) {
  showMessage("");
  try {
    fn();
    refresh();
  } catch (err) {
    showMessage(err.message);
  }
}

function renderAuth() {
  const authEl = document.getElementById("auth");
  const loginSection = document.getElementById("login");

  if (library.currentUser) {
    const logoutBtn = document.createElement("button");
    logoutBtn.id = "logout-btn";
    logoutBtn.type = "button";
    logoutBtn.textContent = "Выйти";
    authEl.replaceChildren(`${library.currentUser.name} `, logoutBtn);
    loginSection.classList.add("hidden");
  } else {
    const loginBtn = document.createElement("button");
    loginBtn.id = "login-btn";
    loginBtn.type = "button";
    loginBtn.textContent = "Войти";
    authEl.replaceChildren("Гость ", loginBtn);
  }
}

function createRow(book) {
  const tr = document.createElement("tr");
  tr.className = "book";
  tr.dataset.id = String(book.id);
  tr.dataset.genre = book.genre;
  tr.dataset.available = String(book.available);

  const tdTitle = document.createElement("td");
  tdTitle.textContent = book.title;

  const tdAuthor = document.createElement("td");
  tdAuthor.textContent = book.author;

  const tdGenre = document.createElement("td");
  tdGenre.textContent = book.genre;

  const tdYear = document.createElement("td");
  tdYear.textContent = String(book.year);

  const tdRating = document.createElement("td");
  tdRating.textContent = formatStars(book.rating);
  tdRating.dataset.value = String(book.rating);
  if (book.rating >= 4.7) {
    tdRating.classList.add("top");
  }

  const tdAction = document.createElement("td");
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "take";
  btn.disabled = !book.available;
  btn.textContent = book.available ? "Взять" : "Выдана";
  btn.title = book.available ? "Взять книгу" : "Книга выдана";
  tdAction.append(btn);

  tr.append(tdTitle, tdAuthor, tdGenre, tdYear, tdRating, tdAction);
  return tr;
}

function renderCatalog(list) {
  const tbody = document.querySelector("#books tbody");
  tbody.replaceChildren(...list.map((book) => createRow(book)));
}

function renderMyBooks() {
  const myList = document.getElementById("my-list");
  if (!library.currentUser) {
    myList.replaceChildren();
    return;
  }

  const activeLoans = library.getActiveLoans(library.currentUser.id);
  const items = activeLoans.map((loan) => {
    const book = library.books.find((b) => b.id === loan.bookId);
    const li = document.createElement("li");
    li.dataset.loanId = String(loan.id);
    li.dataset.bookId = String(loan.bookId);

    const returnBtn = document.createElement("button");
    returnBtn.type = "button";
    returnBtn.className = "return-btn";
    returnBtn.textContent = "Вернуть";

    li.append(
      `${book ? book.title : "Неизвестная книга"} — взята ${loan.takenAt} `,
      returnBtn
    );
    return li;
  });
  myList.replaceChildren(...items);
}

function createRatingSelect(currentRating) {
  const select = document.createElement("select");
  select.className = "rate-select";

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Оценить";
  select.append(placeholder);

  for (let i = 1; i <= 5; i += 1) {
    const option = document.createElement("option");
    option.value = String(i);
    option.textContent = "★".repeat(i);
    if (currentRating === i) {
      option.selected = true;
    }
    select.append(option);
  }
  return select;
}

function renderHistory() {
  const historyList = document.getElementById("history-list");
  if (!library.currentUser) {
    historyList.replaceChildren();
    return;
  }

  const history = library.getHistory(library.currentUser.id);
  const items = history.map((loan) => {
    const book = library.books.find((b) => b.id === loan.bookId);
    const li = document.createElement("li");
    li.dataset.loanId = String(loan.id);

    const ratingText = loan.rating
      ? ` — ${"★".repeat(loan.rating)}${"☆".repeat(5 - loan.rating)}`
      : "";

    li.append(
      `${book ? book.title : "Неизвестная книга"} (${loan.takenAt} — ${loan.returnedAt})${ratingText} `,
      createRatingSelect(loan.rating)
    );
    return li;
  });
  historyList.replaceChildren(...items);
}

function refresh() {
  renderAuth();
  renderCatalog(library.find(state));
  renderMyBooks();
  renderHistory();
}

const searchForm = document.getElementById("search-form");
const queryInput = document.getElementById("q");
const genreSelect = document.getElementById("genre");
const thead = document.querySelector("#books thead");
const tbody = document.querySelector("#books tbody");
const authEl = document.getElementById("auth");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const addForm = document.getElementById("add-form");
const addError = document.getElementById("add-error");
const myList = document.getElementById("my-list");
const historyList = document.getElementById("history-list");

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
});

queryInput.addEventListener("input", (event) => {
  state.query = event.target.value;
  refresh();
});

genreSelect.addEventListener("change", (event) => {
  state.genre = event.target.value;
  refresh();
});

thead.addEventListener("click", (event) => {
  const th = event.target.closest("th[data-sort]");
  if (!th) return;

  const key = th.dataset.sort;
  if (state.sortKey === key) {
    state.sortDir *= -1;
  } else {
    state.sortKey = key;
    state.sortDir = 1;
  }
  refresh();
});

tbody.addEventListener("click", (event) => {
  const btn = event.target.closest("button.take");
  if (!btn) return;

  const tr = btn.closest("tr");
  if (!tr) return;

  act(() => {
    library.takeBook(tr.dataset.id);
  });
});

authEl.addEventListener("click", (event) => {
  if (event.target.closest("#login-btn")) {
    document.getElementById("login").classList.toggle("hidden");
    loginError.textContent = "";
    return;
  }

  if (event.target.closest("#logout-btn")) {
    act(() => {
      library.logout();
    });
  }
});

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  loginError.textContent = "";
  const data = Object.fromEntries(new FormData(loginForm));

  try {
    library.login(data.login, data.password);
    loginForm.reset();
    showMessage("");
    refresh();
  } catch (err) {
    loginError.textContent = err.message;
  }
});

addForm.addEventListener("submit", (event) => {
  event.preventDefault();
  addError.textContent = "";
  const data = Object.fromEntries(new FormData(addForm));
  data.available = addForm.elements.available.checked;

  try {
    library.addBook(data);
    addForm.reset();
    refresh();
  } catch (err) {
    addError.textContent = err.message;
  }
});

myList.addEventListener("click", (event) => {
  const btn = event.target.closest(".return-btn");
  if (!btn) return;

  const li = btn.closest("li");
  if (!li) return;

  act(() => {
    library.returnBook(li.dataset.loanId);
  });
});

historyList.addEventListener("change", (event) => {
  const select = event.target.closest(".rate-select");
  if (!select || !select.value) return;

  const li = select.closest("li");
  if (!li) return;

  act(() => {
    library.rateLoan(li.dataset.loanId, select.value);
  });
});

window.addEventListener("resize", () => {
  console.log("Ширина окна:", window.innerWidth);
});

let savedTitle = document.title;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    savedTitle = document.title;
    document.title = "Вернись";
  } else {
    document.title = savedTitle;
  }
});

async function init() {
  try {
    await library.load();
    refresh();
  } catch (err) {
    showMessage(`Не удалось загрузить данные: ${err.message}`);
  }
}

init();
