/**
 * Управляет каталогом книг, пользователями и выдачами.
 */
class Library {
  /**
   * @param {{books?: Array, users?: Array, loans?: Array}} [params]
   */
  constructor({ books = [], users = [], loans = [] } = {}) {
    this.books = books;
    this.users = users;
    this.loans = loans;
    this.currentUser = null;
  }

  /**
   * Загружает данные из localStorage, а при их отсутствии — из seed.json.
   */
  async load() {
    const saved = localStorage.getItem("library");
    if (saved) {
      try {
        const data = JSON.parse(saved);
        this.books = data.books ?? [];
        this.users = data.users ?? [];
        this.loans = data.loans ?? [];
        const userId = data.currentUserId;
        this.currentUser =
          userId == null
            ? null
            : this.users.find((user) => user.id === userId) ?? null;
        return;
      } catch (err) {
        localStorage.removeItem("library");
      }
    }

    const res = await fetch("seed.json");
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = await res.json();
    this.books = data.books ?? [];
    this.users = data.users ?? [];
    this.loans = data.loans ?? [];
    this.currentUser = null;
  }

  /**
   * Сохраняет данные и id текущего пользователя в localStorage.
   */
  save() {
    localStorage.setItem(
      "library",
      JSON.stringify({
        books: this.books,
        users: this.users,
        loans: this.loans,
        currentUserId: this.currentUser ? this.currentUser.id : null,
      })
    );
  }

  /**
   * Ищет, фильтрует и сортирует копию списка книг.
   * @param {{query?: string, genre?: string, sortKey?: string, sortDir?: number}} [options]
   * @returns {Array}
   */
  find({ query = "", genre = "", sortKey = "", sortDir = 1 } = {}) {
    const q = query.trim().toLowerCase();

    const filtered = this.books.filter((book) => {
      const matchesQuery =
        !q ||
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q);
      const matchesGenre = !genre || book.genre === genre;
      return matchesQuery && matchesGenre;
    });

    if (!sortKey) {
      return filtered;
    }

    const dir = sortDir === -1 ? -1 : 1;
    return [...filtered].sort((a, b) => {
      const valA = a[sortKey];
      const valB = b[sortKey];
      if (typeof valA === "number" && typeof valB === "number") {
        return (valA - valB) * dir;
      }
      return String(valA).localeCompare(String(valB), "ru") * dir;
    });
  }

  /**
   * Выдаёт книгу текущему пользователю.
   * @param {number|string} bookId
   * @returns {object}
   */
  takeBook(bookId) {
    if (!this.currentUser) {
      throw new Error("Войдите, чтобы взять книгу");
    }

    const id = Number(bookId);
    const book = this.books.find((item) => item.id === id);
    if (!book) {
      throw new Error("Книга не найдена");
    }

    if (!book.available) {
      throw new Error("Книга уже выдана");
    }

    const maxId = this.loans.length
      ? Math.max(...this.loans.map((loan) => loan.id))
      : 0;

    const newLoan = {
      id: maxId + 1,
      userId: this.currentUser.id,
      bookId: book.id,
      takenAt: new Date().toISOString().slice(0, 10),
      returnedAt: null,
      rating: null,
    };

    this.loans.push(newLoan);
    book.available = false;
    this.save();
    return newLoan;
  }

  /**
   * Возвращает активные (невозвращённые) выдачи пользователя.
   * @param {number|string} userId
   * @returns {Array}
   */
  getActiveLoans(userId) {
    const id = Number(userId);
    return this.loans.filter(
      (loan) => loan.userId === id && loan.returnedAt === null
    );
  }

  /**
   * Возвращает историю (возвращённые выдачи) пользователя.
   * @param {number|string} userId
   * @returns {Array}
   */
  getHistory(userId) {
    const id = Number(userId);
    return this.loans.filter(
      (loan) => loan.userId === id && loan.returnedAt !== null
    );
  }

  /**
   * Авторизует пользователя по логину и паролю.
   * @param {string} login
   * @param {string} password
   * @returns {object}
   */
  login(login, password) {
    const cleanLogin = String(login ?? "").trim();
    const user = this.users.find(
      (u) => u.login === cleanLogin && u.password === String(password ?? "")
    );
    if (!user) {
      throw new Error("Неверный логин или пароль");
    }
    this.currentUser = user;
    this.save();
    return user;
  }

  /**
   * Завершает сеанс текущего пользователя.
   */
  logout() {
    this.currentUser = null;
    this.save();
  }

  /**
   * Добавляет новую книгу в каталог после валидации полей.
   * @param {{title: string, author: string, year: number|string, genre: string, rating?: number|string, available?: boolean}} data
   * @returns {object}
   */
  addBook(data) {
    const title = String(data?.title ?? "").trim();
    if (title.length < 2) {
      throw new Error("Название должно содержать минимум 2 символа");
    }

    const author = String(data?.author ?? "").trim();
    if (!author) {
      throw new Error("Укажите автора");
    }

    const year = Number(data?.year);
    if (!Number.isInteger(year) || year < 1450 || year > 2026) {
      throw new Error("Год должен быть целым числом от 1450 до 2026");
    }

    const allowedGenres = ["Роман", "Повесть", "Фантастика"];
    const genre = String(data?.genre ?? "").trim();
    if (!allowedGenres.includes(genre)) {
      throw new Error("Выберите жанр из списка");
    }

    let rating = 0;
    if (data?.rating !== undefined && String(data.rating).trim() !== "") {
      rating = Number(data.rating);
      if (Number.isNaN(rating) || rating < 0 || rating > 5) {
        throw new Error("Рейтинг должен быть от 0 до 5");
      }
    }

    const available =
      data?.available === undefined ? true : Boolean(data.available);

    const maxId = this.books.length
      ? Math.max(...this.books.map((book) => book.id))
      : 0;

    const newBook = {
      id: maxId + 1,
      title,
      author,
      genre,
      year,
      rating,
      available,
    };

    this.books.push(newBook);
    this.save();
    return newBook;
  }

  /**
   * Возвращает книгу по идентификатору выдачи.
   * @param {number|string} loanId
   * @returns {object}
   */
  returnBook(loanId) {
    if (!this.currentUser) {
      throw new Error("Войдите, чтобы вернуть книгу");
    }

    const id = Number(loanId);
    const loan = this.loans.find((item) => item.id === id);
    if (!loan) {
      throw new Error("Выдача не найдена");
    }

    if (loan.userId !== this.currentUser.id) {
      throw new Error("Нельзя вернуть чужую книгу");
    }

    if (loan.returnedAt !== null) {
      throw new Error("Книга уже возвращена");
    }

    loan.returnedAt = new Date().toISOString().slice(0, 10);
    const book = this.books.find((item) => item.id === loan.bookId);
    if (book) {
      book.available = true;
    }
    this.save();
    return loan;
  }

  /**
   * Ставит оценку (от 1 до 5) возвращённой выдаче.
   * @param {number|string} loanId
   * @param {number|string} rating
   * @returns {object}
   */
  rateLoan(loanId, rating) {
    if (!this.currentUser) {
      throw new Error("Войдите, чтобы оценить книгу");
    }

    const id = Number(loanId);
    const loan = this.loans.find((item) => item.id === id);
    if (!loan) {
      throw new Error("Выдача не найдена");
    }

    if (loan.userId !== this.currentUser.id) {
      throw new Error("Нельзя оценить чужую выдачу");
    }

    if (loan.returnedAt === null) {
      throw new Error("Сначала верните книгу");
    }

    const value = Number(rating);
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      throw new Error("Оценка должна быть целым числом от 1 до 5");
    }

    loan.rating = value;
    this.save();
    return loan;
  }
}
