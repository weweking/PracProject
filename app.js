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
  $("#message").text(text).toggleClass("hidden", !text);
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
  const $auth = $("#auth");
  const $loginSection = $("#login");

  if (library.currentUser) {
    const $logoutBtn = $("<button>", {
      id: "logout-btn",
      type: "button",
      text: "Выйти",
    });
    $auth.empty().append(`${library.currentUser.name} `, $logoutBtn);
    $loginSection.addClass("hidden");
  } else {
    const $loginBtn = $("<button>", {
      id: "login-btn",
      type: "button",
      text: "Войти",
    });
    $auth.empty().append("Гость ", $loginBtn);
  }
}

function createRow(book) {
  const $tr = $("<tr>", {
    class: "book",
    "data-id": String(book.id),
    "data-genre": book.genre,
    "data-available": String(book.available),
  });

  const $tdRating = $("<td>", {
    text: formatStars(book.rating),
    "data-value": String(book.rating),
  }).toggleClass("top", book.rating >= 4.7);

  const $btn = $("<button>", {
    type: "button",
    class: "take",
    text: book.available ? "Взять" : "Выдана",
    title: book.available ? "Взять книгу" : "Книга выдана",
  }).prop("disabled", !book.available);

  const $tdAction = $("<td>").append($btn);

  $tr.append(
    $("<td>", { text: book.title }),
    $("<td>", { text: book.author }),
    $("<td>", { text: book.genre }),
    $("<td>", { text: String(book.year) }),
    $tdRating,
    $tdAction
  );
  return $tr;
}

function renderCatalog(list) {
  const $tbody = $("#books tbody").empty();
  list.forEach((book) => {
    $tbody.append(createRow(book));
  });
}

function renderMyBooks() {
  const $myList = $("#my-list").empty();
  if (!library.currentUser) {
    return;
  }

  const activeLoans = library.getActiveLoans(library.currentUser.id);
  activeLoans.forEach((loan) => {
    const book = library.books.find((b) => b.id === loan.bookId);
    const $returnBtn = $("<button>", {
      type: "button",
      class: "return-btn",
      text: "Вернуть",
    });
    const $li = $("<li>", {
      "data-loan-id": String(loan.id),
      "data-book-id": String(loan.bookId),
    }).append(
      `${book ? book.title : "Неизвестная книга"} — взята ${loan.takenAt} `,
      $returnBtn
    );
    $myList.append($li);
  });
}

function createRatingSelect(currentRating) {
  const $select = $("<select>", { class: "rate-select" });
  $select.append($("<option>", { value: "", text: "Оценить" }));

  for (let i = 1; i <= 5; i += 1) {
    $select.append(
      $("<option>", {
        value: String(i),
        text: "★".repeat(i),
      }).prop("selected", currentRating === i)
    );
  }
  return $select;
}

function renderHistory() {
  const $historyList = $("#history-list").empty();
  if (!library.currentUser) {
    return;
  }

  const history = library.getHistory(library.currentUser.id);
  history.forEach((loan) => {
    const book = library.books.find((b) => b.id === loan.bookId);
    const ratingText = loan.rating
      ? ` — ${"★".repeat(loan.rating)}${"☆".repeat(5 - loan.rating)}`
      : "";
    const $li = $("<li>", {
      "data-loan-id": String(loan.id),
    }).append(
      `${book ? book.title : "Неизвестная книга"} (${loan.takenAt} — ${loan.returnedAt})${ratingText} `,
      createRatingSelect(loan.rating)
    );
    $historyList.append($li);
  });
}

function refresh() {
  renderAuth();
  renderCatalog(library.find(state));
  renderMyBooks();
  renderHistory();
}

const $searchForm = $("#search-form");
const $queryInput = $("#q");
const $genreSelect = $("#genre");
const $thead = $("#books thead");
const $tbody = $("#books tbody");
const $authEl = $("#auth");
const $loginForm = $("#login-form");
const $loginError = $("#login-error");
const $addForm = $("#add-form");
const $addError = $("#add-error");
const $myList = $("#my-list");
const $historyList = $("#history-list");

$searchForm.on("submit", (event) => {
  event.preventDefault();
});

$queryInput.on("input", function () {
  state.query = $(this).val();
  refresh();
});

$genreSelect.on("change", function () {
  state.genre = $(this).val();
  refresh();
});

$thead.on("click", "th[data-sort]", function () {
  const key = $(this).data("sort");
  if (state.sortKey === key) {
    state.sortDir *= -1;
  } else {
    state.sortKey = key;
    state.sortDir = 1;
  }
  refresh();
});

$tbody.on("click", "button.take", function () {
  const bookId = $(this).closest("tr").data("id");
  act(() => {
    library.takeBook(bookId);
  });
});

$authEl.on("click", "#login-btn", () => {
  $("#login").toggleClass("hidden");
  $loginError.text("");
});

$authEl.on("click", "#logout-btn", () => {
  act(() => {
    library.logout();
  });
});

$loginForm.on("submit", function (event) {
  event.preventDefault();
  $loginError.text("");
  const data = Object.fromEntries(
    $(this)
      .serializeArray()
      .map(({ name, value }) => [name, value])
  );

  try {
    library.login(data.login, data.password);
    this.reset();
    showMessage("");
    refresh();
  } catch (err) {
    $loginError.text(err.message);
  }
});

$addForm.on("submit", function (event) {
  event.preventDefault();
  $addError.text("");
  const data = Object.fromEntries(
    $(this)
      .serializeArray()
      .map(({ name, value }) => [name, value])
  );
  data.available = $(this).find('[name="available"]').prop("checked");

  try {
    library.addBook(data);
    this.reset();
    refresh();
  } catch (err) {
    $addError.text(err.message);
  }
});

$myList.on("click", ".return-btn", function () {
  const loanId = $(this).closest("li").data("loanId");
  act(() => {
    library.returnBook(loanId);
  });
});

$historyList.on("change", ".rate-select", function () {
  const value = $(this).val();
  if (!value) return;

  const loanId = $(this).closest("li").data("loanId");
  act(() => {
    library.rateLoan(loanId, value);
  });
});

let savedTitle = document.title;
$(document).on("visibilitychange", () => {
  if (document.hidden) {
    savedTitle = document.title;
    document.title = "Вернись";
  } else {
    document.title = savedTitle;
  }
});

$(window).on("resize", () => {
  console.log("Ширина окна:", window.innerWidth);
});

async function init() {
  try {
    await library.load();
    refresh();
  } catch (err) {
    showMessage(`Не удалось загрузить данные: ${err.message}`);
  }
}

$(init);
