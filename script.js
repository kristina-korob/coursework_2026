class MoodDiary {
  constructor() {
    this.storageKey = "moodEntries"
    this.entries = this.loadFromStorage()
    this.currentCalendarDate = new Date()
    this.moodChartInstance = null
    this.pieChartInstance = null

    this.moodLabels = {
      1: "Очень плохое",
      2: "Плохое",
      3: "Нейтральное",
      4: "Хорошее",
      5: "Отличное",
    }

    this.moodColors = {
      1: "#f44336",
      2: "#ff9800",
      3: "#ffc107",
      4: "#8bc34a",
      5: "#4caf50",
    }

    this.setDefaultDate()
    this.initEventListeners()
    this.refreshUI()
  }

  loadFromStorage() {
    try {
      const raw = localStorage.getItem(this.storageKey)
      const parsed = raw ? JSON.parse(raw) : []
      return Array.isArray(parsed)
        ? parsed.map((item, idx) => ({
            id: item.id || Date.now() + idx,
            date: item.date,
            mood: Number(item.mood),
            note: item.note || "",
          }))
        : []
    } catch (e) {
      console.error("Ошибка загрузки данных из localStorage:", e)
      return []
    }
  }

  saveToStorage() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.entries))
    } catch (e) {
      console.error("Ошибка сохранения в localStorage:", e)
      alert("Не удалось сохранить данные (возможно, превышен лимит хранилища)")
    }
  }

  setDefaultDate() {
    const dateInput = document.getElementById("entryDate")
    if (dateInput && !dateInput.value) {
      dateInput.value = new Date().toISOString().split("T")[0]
    }
  }

  initEventListeners() {
    document
      .getElementById("moodForm")
      ?.addEventListener("submit", (e) => this.handleFormSubmit(e))

    document
      .getElementById("cancelEditBtn")
      ?.addEventListener("click", () => this.resetForm())

    document
      .getElementById("filterBtn")
      ?.addEventListener("click", () => this.applyFiltersAndSort())

    document
      .getElementById("sortSelect")
      ?.addEventListener("change", () => this.applyFiltersAndSort())

    document
      .getElementById("moodFilter")
      ?.addEventListener("change", () => this.applyFiltersAndSort())

    document
      .getElementById("showAllBtn")
      ?.addEventListener("click", () => this.showAllEntries())

    document
      .getElementById("clearData")
      ?.addEventListener("click", () => this.clearData())

    document.getElementById("prevMonthBtn")?.addEventListener("click", () => {
      this.currentCalendarDate.setMonth(this.currentCalendarDate.getMonth() - 1)
      this.renderCalendar()
    })

    document.getElementById("nextMonthBtn")?.addEventListener("click", () => {
      this.currentCalendarDate.setMonth(this.currentCalendarDate.getMonth() + 1)
      this.renderCalendar()
    })

    document.getElementById("historyList")?.addEventListener("click", (e) => {
      const target = e.target
      if (!(target instanceof HTMLElement)) return
      const id = Number(target.dataset.id)
      if (!id) return

      if (target.classList.contains("edit-btn")) {
        this.startEditEntry(id)
      } else if (target.classList.contains("delete-btn")) {
        this.deleteEntry(id)
      }
    })
  }

  handleFormSubmit(e) {
    e.preventDefault()

    const editIdInput = document.getElementById("editId")
    const dateInput = document.getElementById("entryDate")
    const moodInput = document.getElementById("mood")
    const noteInput = document.getElementById("note")

    const date = dateInput.value
    const mood = Number(moodInput.value)
    const note = noteInput.value.trim()

    if (!date) {
      alert("Пожалуйста, укажите дату")
      return
    }

    if (mood < 1 || mood > 5 || isNaN(mood)) {
      alert("Настроение должно быть от 1 до 5")
      return
    }

    if (note.length > 200) {
      alert("Заметка не должна превышать 200 символов")
      return
    }

    const editId = editIdInput.value ? Number(editIdInput.value) : null

    if (editId) {
      const index = this.entries.findIndex((item) => item.id === editId)
      if (index !== -1) {
        this.entries[index] = { id: editId, date, mood, note }
      }
    } else {
      const newEntry = {
        id: Date.now(),
        date,
        mood,
        note,
      }
      this.entries.push(newEntry)
    }

    this.saveToStorage()
    this.resetForm()
    this.refreshUI()
  }

  startEditEntry(id) {
    const entry = this.entries.find((item) => item.id === id)
    if (!entry) return

    document.getElementById("editId").value = entry.id
    document.getElementById("entryDate").value = entry.date
    document.getElementById("mood").value = entry.mood
    document.getElementById("note").value = entry.note

    document.getElementById("formTitle").textContent = "Редактировать запись"
    document.getElementById("submitBtn").textContent = "Сохранить изменения"
    document.getElementById("cancelEditBtn").classList.remove("hidden")

    document.querySelector(".input-section")?.scrollIntoView({ behavior: "smooth" })
  }

  deleteEntry(id) {
    if (!confirm("Удалить эту запись?")) return
    this.entries = this.entries.filter((item) => item.id !== id)
    this.saveToStorage()
    this.refreshUI()
  }

  resetForm() {
    document.getElementById("editId").value = ""
    document.getElementById("mood").value = ""
    document.getElementById("note").value = ""
    document.getElementById("entryDate").value = new Date().toISOString().split("T")[0]

    document.getElementById("formTitle").textContent = "Добавить запись"
    document.getElementById("submitBtn").textContent = "Добавить"
    document.getElementById("cancelEditBtn").classList.add("hidden")
  }

  refreshUI() {
    this.applyFiltersAndSort()
    this.renderCalendar()
    this.updateStats()
  }

  applyFiltersAndSort() {
    const startDateStr = document.getElementById("startDate")?.value
    const endDateStr = document.getElementById("endDate")?.value
    const moodFilter = document.getElementById("moodFilter")?.value || "all"
    const sortBy = document.getElementById("sortSelect")?.value || "date-desc"

    if (startDateStr && endDateStr && startDateStr > endDateStr) {
      alert("Начальная дата не может быть позже конечной")
      return
    }

    const result = this.entries.filter((entry) => {
      const afterStart = !startDateStr || entry.date >= startDateStr
      const beforeEnd = !endDateStr || entry.date <= endDateStr
      const matchMood = moodFilter === "all" || entry.mood === Number(moodFilter)
      return afterStart && beforeEnd && matchMood
    })

    result.sort((a, b) => {
      switch (sortBy) {
        case "date-asc":
          return a.date.localeCompare(b.date) || a.id - b.id
        case "mood-desc":
          return b.mood - a.mood || b.date.localeCompare(a.date)
        case "mood-asc":
          return a.mood - b.mood || b.date.localeCompare(a.date)
        case "date-desc":
        default:
          return b.date.localeCompare(a.date) || b.id - a.id
      }
    })

    this.renderHistory(result)
    this.updateCharts(result)
  }

  showAllEntries() {
    const startDateInput = document.getElementById("startDate")
    const endDateInput = document.getElementById("endDate")
    const moodFilterInput = document.getElementById("moodFilter")
    const sortSelect = document.getElementById("sortSelect")

    if (startDateInput) startDateInput.value = ""
    if (endDateInput) endDateInput.value = ""
    if (moodFilterInput) moodFilterInput.value = "all"
    if (sortSelect) sortSelect.value = "date-desc"

    this.applyFiltersAndSort()
  }
  renderHistory(entriesToRender) {
    const historyList = document.getElementById("historyList")
    if (!historyList) return

    historyList.innerHTML = ""

    if (entriesToRender.length === 0) {
      const emptyLi = document.createElement("li")
      emptyLi.className = "empty-msg"
      emptyLi.textContent = "Записей пока нет или ничего не найдено по фильтру."
      historyList.appendChild(emptyLi)
      return
    }

    entriesToRender.forEach((entry) => {
      const li = document.createElement("li")
      li.className = "history-item"

      const contentDiv = document.createElement("div")
      contentDiv.className = `history-content mood-${entry.mood}`

      const titleStrong = document.createElement("strong")
      titleStrong.textContent = `${entry.date} — Настроение: ${entry.mood} (${this.moodLabels[entry.mood]})`
      contentDiv.appendChild(titleStrong)

      if (entry.note) {
        const noteP = document.createElement("p")
        noteP.textContent = entry.note
        contentDiv.appendChild(noteP)
      }

      const actionsDiv = document.createElement("div")
      actionsDiv.className = "history-actions"

      const editBtn = document.createElement("button")
      editBtn.type = "button"
      editBtn.className = "btn-secondary btn-small edit-btn"
      editBtn.dataset.id = String(entry.id)
      editBtn.textContent = "Редактировать"

      const deleteBtn = document.createElement("button")
      deleteBtn.type = "button"
      deleteBtn.className = "btn-danger btn-small delete-btn"
      deleteBtn.dataset.id = String(entry.id)
      deleteBtn.textContent = "Удалить"

      actionsDiv.appendChild(editBtn)
      actionsDiv.appendChild(deleteBtn)

      li.appendChild(contentDiv)
      li.appendChild(actionsDiv)
      historyList.appendChild(li)
    })
  }

  renderCalendar() {
    const grid = document.getElementById("calendarGrid")
    const titleEl = document.getElementById("calendarMonthYear")
    const detailsEl = document.getElementById("calendarDayDetails")
    if (!grid || !titleEl) return

    const year = this.currentCalendarDate.getFullYear()
    const month = this.currentCalendarDate.getMonth()

    const monthNames = [
      "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
      "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
    ]
    titleEl.textContent = `${monthNames[month]} ${year}`
    grid.innerHTML = ""
    if (detailsEl) detailsEl.classList.add("hidden")

    const firstDay = new Date(year, month, 1).getDay()
    const startOffset = firstDay === 0 ? 6 : firstDay - 1
    const daysInMonth = new Date(year, month + 1, 0).getDate()

    for (let i = 0; i < startOffset; i++) {
      const emptyCell = document.createElement("div")
      emptyCell.className = "calendar-day empty"
      grid.appendChild(emptyCell)
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
      const dayEntries = this.entries.filter((e) => e.date === dateStr)

      const cell = document.createElement("div")
      cell.className = "calendar-day"
      cell.textContent = String(day)

      if (dayEntries.length > 0) {
        const avgMood = Math.round(
          dayEntries.reduce((sum, item) => sum + item.mood, 0) / dayEntries.length
        )
        cell.classList.add("has-entry", `bg-mood-${avgMood}`)
        cell.title = `Нажмите, чтобы посмотреть записи за ${dateStr}`

        cell.addEventListener("click", () => {
          if (!detailsEl) return
          detailsEl.innerHTML = `<strong>Записи за ${dateStr}:</strong>`
          dayEntries.forEach((item) => {
            const p = document.createElement("p")
            p.style.margin = "4px 0"
            p.textContent = `• Оценка: ${item.mood} (${this.moodLabels[item.mood]})${item.note ? ` — «${item.note}»` : ""}`
            detailsEl.appendChild(p)
          })
          detailsEl.classList.remove("hidden")
        })
      }

      grid.appendChild(cell)
    }
  }

  updateStats() {
    const statsElement = document.getElementById("stats")
    if (!statsElement) return

    if (this.entries.length === 0) {
      statsElement.innerHTML = `<p class="empty-msg">Нет данных для статистики</p>`
      return
    }

    const total = this.entries.length
    const moods = this.entries.map((entry) => entry.mood)
    const sum = moods.reduce((a, b) => a + b, 0)
    const average = (sum / total).toFixed(2)
    const minMood = Math.min(...moods)
    const maxMood = Math.max(...moods)

    const chronological = [...this.entries].sort(
      (a, b) => a.date.localeCompare(b.date) || a.id - b.id
    )
    let changesCount = 0
    for (let i = 1; i < chronological.length; i++) {
      if (chronological[i].mood !== chronological[i - 1].mood) {
        changesCount++
      }
    }
    const changeRate =
      total > 1 ? `${Math.round((changesCount / (total - 1)) * 100)}%` : "0%"

    statsElement.innerHTML = `
      <div class="stat-card">
        <div>Всего записей</div>
        <div class="stat-value">${total}</div>
      </div>
      <div class="stat-card">
        <div>Среднее настроение</div>
        <div class="stat-value">${average}</div>
      </div>
      <div class="stat-card">
        <div>Мин. / Макс.</div>
        <div class="stat-value">${minMood} / ${maxMood}</div>
      </div>
      <div class="stat-card">
        <div>Частота изменений</div>
        <div class="stat-value">${changeRate}</div>
      </div>
    `
  }

  updateCharts(dataToDisplay) {
    const barCanvas = document.getElementById("moodChart")
    const pieCanvas = document.getElementById("moodPieChart")
    const noDataMsg = document.getElementById("noChartDataMsg")
    const wrapper = document.querySelector(".charts-wrapper")

    if (!barCanvas || !pieCanvas) return

    if (this.moodChartInstance) {
      this.moodChartInstance.destroy()
      this.moodChartInstance = null
    }
    if (this.pieChartInstance) {
      this.pieChartInstance.destroy()
      this.pieChartInstance = null
    }

    if (!dataToDisplay || dataToDisplay.length === 0) {
      wrapper?.classList.add("hidden")
      noDataMsg?.classList.remove("hidden")
      return
    }

    wrapper?.classList.remove("hidden")
    noDataMsg?.classList.add("hidden")

    const sortedForChart = [...dataToDisplay].sort(
      (a, b) => a.date.localeCompare(b.date) || a.id - b.id
    )

    const labels = sortedForChart.map((e) => e.date)
    const moodValues = sortedForChart.map((e) => e.mood)
    const bgColors = sortedForChart.map((e) => this.moodColors[e.mood])

    this.moodChartInstance = new Chart(barCanvas.getContext("2d"), {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Настроение по датам",
            data: moodValues,
            backgroundColor: bgColors,
            borderColor: bgColors,
            borderWidth: 1,
          },
        ],
      },
      options: {
        responsive: true,
        scales: {
          y: {
            min: 0,
            max: 5,
            ticks: { stepSize: 1 },
          },
        },
      },
    })

    const moodLevels = [1, 2, 3, 4, 5]
    const counts = moodLevels.map(
      (level) => dataToDisplay.filter((e) => e.mood === level).length
    )

    this.pieChartInstance = new Chart(pieCanvas.getContext("2d"), {
      type: "doughnut",
      data: {
        labels: [
          "1 — Очень плохое",
          "2 — Плохое",
          "3 — Нейтральное",
          "4 — Хорошее",
          "5 — Отличное",
        ],
        datasets: [
          {
            data: counts,
            backgroundColor: moodLevels.map((level) => this.moodColors[level]),
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: "bottom",
          },
        },
      },
    })
  }

  clearData() {
    if (confirm("Вы уверены, что хотите очистить все данные?")) {
      this.entries = []
      this.saveToStorage()
      this.resetForm()
      this.refreshUI()
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  new MoodDiary()
})