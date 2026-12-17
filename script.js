
// ==========================================
// MY STUDY TRACKER 2026-27 🌷
// Complete Study Tracker + Exam Period Planner
// ==========================================


// ==========================================
// 1. LOAD SAVED DATA
// ==========================================

function loadSavedJSON(key, fallback) {
    try {
        const saved = localStorage.getItem(key);
        return saved !== null ? JSON.parse(saved) : fallback;
    } catch (error) {
        console.error("Could not load:", key, error);
        return fallback;
    }
}

const savedBackup = loadSavedJSON(
    "completeStudyTrackerBackup",
    null
);

function isPlainObject(value) {
    return (
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value)
    );
}

let studyData =
    loadSavedJSON("studyData", null) ??
    savedBackup?.studyData ??
    {};

let backlogs =
    loadSavedJSON("backlogs", null) ??
    savedBackup?.backlogs ??
    [];

let exams =
    loadSavedJSON("exams", null) ??
    savedBackup?.exams ??
    [];

let examPeriods =
    loadSavedJSON("examPeriods", null) ??
    savedBackup?.examPeriods ??
    {
        midsem: { start: "", end: "" },
        endsem: { start: "", end: "" }
    };

if (!isPlainObject(studyData)) studyData = {};
if (!Array.isArray(backlogs)) backlogs = [];
if (!Array.isArray(exams)) exams = [];

if (!isPlainObject(examPeriods)) {
    examPeriods = {
        midsem: { start: "", end: "" },
        endsem: { start: "", end: "" }
    };
}

function cleanExamPeriod(period) {
    if (!isPlainObject(period)) {
        return { start: "", end: "" };
    }

    const start = isValidDateKey(period.start) ? period.start : "";
    const end = isValidDateKey(period.end) ? period.end : "";

    if (start && end && start > end) {
        return { start: "", end: "" };
    }

    return { start, end };
}

examPeriods = {
    midsem: cleanExamPeriod(examPeriods.midsem),
    endsem: cleanExamPeriod(examPeriods.endsem)
};

// Keep only valid study entries.

Object.keys(studyData).forEach(date => {

    if (
        !isValidDateKey(date) ||
        !Array.isArray(studyData[date])
    ) {
        delete studyData[date];
        return;
    }

    studyData[date] = studyData[date]
        .filter(task =>
            isPlainObject(task) &&
            typeof task.name === "string" &&
            Number.isFinite(Number(task.hours)) &&
            Number(task.hours) > 0
        )
        .map(task => ({
            category: String(task.category || "Other"),
            name: task.name,
            hours: Number(task.hours),
            done: task.done === true
        }));

});

// Clean old backlog and exam records.

backlogs = backlogs
    .filter(item =>
        isPlainObject(item) &&
        typeof item.name === "string" &&
        Number.isFinite(Number(item.hours)) &&
        Number(item.hours) > 0
    )
    .map(item => ({
        name: item.name,
        hours: Number(item.hours),
        deadline: isValidDateKey(item.deadline)
            ? item.deadline
            : "",
        done: item.done === true
    }));

exams = exams
    .filter(exam =>
        isPlainObject(exam) &&
        typeof exam.subject === "string" &&
        isValidDateKey(exam.date) &&
        ["Midsem", "Endsem"].includes(exam.type)
    )
    .map((exam, index) => ({
        id: exam.id ?? Date.now() + index,
        type: exam.type,
        subject: exam.subject,
        date: exam.date
    }));


const dateInput = document.getElementById("studyDate");
const targetInput = document.getElementById("dailyTarget");

let calendarDate = new Date();
let calendarView = "month";


// ==========================================
// 2. SAVE ALL DATA
// ==========================================

function saveData() {

    const completeBackup = {

        studyData,
        backlogs,
        exams,
        examPeriods,

        dailyTarget: targetInput.value,

        lastSaved: new Date().toISOString(),

        version: 3

    };

    try {

        localStorage.setItem(
            "studyData",
            JSON.stringify(studyData)
        );

        localStorage.setItem(
            "backlogs",
            JSON.stringify(backlogs)
        );

        localStorage.setItem(
            "exams",
            JSON.stringify(exams)
        );

        localStorage.setItem(
            "examPeriods",
            JSON.stringify(examPeriods)
        );

        localStorage.setItem(
            "dailyTarget",
            targetInput.value
        );

        localStorage.setItem(
            "completeStudyTrackerBackup",
            JSON.stringify(completeBackup)
        );

    } catch (error) {

        alert(
            "Unable to save your data. Please download a backup and check your browser storage."
        );

        console.error("Save error:", error);

    }

}


// ==========================================
// 3. DATE FUNCTIONS
// ==========================================

function getToday() {

    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());

    const values = {};

    parts.forEach(part => {
        values[part.type] = part.value;
    });

    return `${values.year}-${values.month}-${values.day}`;

}


function dateKey(date) {

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


function parseDate(key) {
    return new Date(key + "T12:00:00");
}


function formatDate(date) {

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

}


function isValidDateKey(date) {

    if (
        typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        return false;
    }

    const parsed = new Date(date + "T00:00:00Z");

    return (
        !Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === date
    );

}


function getTasks(date = dateInput.value) {
    return Array.isArray(studyData[date])
        ? studyData[date]
        : [];
}


function isFutureDate(date) {
    return date > getToday();
}


// ==========================================
// 4. SELECTED DATE
// ==========================================

function updateDate() {

    if (!dateInput.value) return;

    const date = parseDate(dateInput.value);

    document.getElementById("today").innerText =
        date.toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

}


dateInput.addEventListener("change", () => {

    if (!isValidDateKey(dateInput.value)) return;

    calendarDate = parseDate(dateInput.value);

    updateDate();
    refreshDashboard();

});


// ==========================================
// 5. ADD STUDY ENTRY
// ==========================================

function addStudy() {

    const category =
        document.getElementById("category").value;

    const topic =
        document.getElementById("topic").value.trim();

    const hoursInput =
        document.getElementById("studyHours");

    const hours = Number(hoursInput.value);

    const date = dateInput.value;

    if (!isValidDateKey(date)) {
        alert("Please select a valid date.");
        return;
    }

    if (isFutureDate(date)) {
        alert("You cannot add study records for a future date.");
        return;
    }

    if (!topic) {
        alert("Please enter the subject or topic.");
        return;
    }

    if (
        hoursInput.value === "" ||
        !Number.isFinite(hours) ||
        hours <= 0
    ) {
        alert("Please enter valid study hours.");
        return;
    }

    if (!studyData[date]) {
        studyData[date] = [];
    }

    studyData[date].push({

        category,
        name: topic,
        hours,
        done: false

    });

    document.getElementById("topic").value = "";
    hoursInput.value = "";

    saveData();
    refreshDashboard();

}


// ==========================================
// 6. DISPLAY DAILY STUDY ENTRIES
// ==========================================

function renderSubjects() {

    const list = document.getElementById("studyList");

    list.innerHTML = "";

    const tasks = getTasks();

    if (tasks.length === 0) {
        list.textContent = "No study entries for this date yet.";
        return;
    }

    tasks.forEach((task, index) => {

        const row = document.createElement("div");

        row.className = "study-row " +
            (task.done ? "done" : "pending");

        const details = document.createElement("span");

        details.textContent =
            `${task.category} | ${task.name} | ${task.hours} hrs`;

        const label = document.createElement("label");

        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.checked = task.done;

        checkbox.addEventListener("change", () => {

            const wasDone = task.done;

            task.done = checkbox.checked;

            saveData();

            if (!wasDone && task.done) {
                showFlowerCelebration();
            }

            refreshDashboard();

        });

        label.append(checkbox, " Completed");

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.onclick = () => {

            tasks.splice(index, 1);

            if (tasks.length === 0) {
                delete studyData[dateInput.value];
            }

            saveData();
            refreshDashboard();

        };

        row.append(details, label, deleteButton);

        list.appendChild(row);

    });

}


// ==========================================
// 7. SUNFLOWER CELEBRATION 🌻
// ==========================================

function showFlowerCelebration() {

    // Prevent multiple celebrations from overlapping.

    const existing = document.querySelector(
        ".flower-celebration"
    );

    if (existing) {
        existing.remove();
    }

    const celebration = document.createElement("div");

    celebration.className = "flower-celebration";

    const sunflower = document.createElement("div");

    sunflower.className = "sunflower";

    const flowerHead = document.createElement("div");

    flowerHead.className = "sunflower-head";

    for (let i = 0; i < 16; i++) {

        const petal = document.createElement("span");

        petal.className = "sunflower-petal";

        petal.style.setProperty(
            "--angle",
            `${i * 22.5}deg`
        );

        petal.style.animationDelay =
            `${i * 0.045}s`;

        flowerHead.appendChild(petal);

    }

    const centre = document.createElement("div");

    centre.className = "sunflower-centre";

    flowerHead.appendChild(centre);

    const stem = document.createElement("div");

    stem.className = "sunflower-stem";

    const leafLeft = document.createElement("div");

    leafLeft.className =
        "sunflower-leaf leaf-left";

    const leafRight = document.createElement("div");

    leafRight.className =
        "sunflower-leaf leaf-right";

    sunflower.append(
        flowerHead,
        stem,
        leafLeft,
        leafRight
    );

    const message = document.createElement("div");

    message.className = "flower-message";

    message.textContent =
        "Another little achievement. Keep growing.";

    celebration.append(sunflower, message);

    const flowerContainer =
        document.getElementById("flowerContainer") ||
        document.body;

    flowerContainer.appendChild(celebration);

    for (let i = 0; i < 45; i++) {

        const petal = document.createElement("span");

        petal.className = "falling-petal";

        petal.style.left =
            Math.random() * 100 + "vw";

        petal.style.animationDuration =
            (5 + Math.random() * 5) + "s";

        petal.style.animationDelay =
            Math.random() * 4 + "s";

        petal.style.setProperty(
            "--drift",
            (Math.random() * 160 - 80) + "px"
        );

        petal.style.width =
            (9 + Math.random() * 7) + "px";

        petal.style.height =
            (15 + Math.random() * 9) + "px";

        celebration.appendChild(petal);

    }

    setTimeout(() => {
        celebration.remove();
    }, 12000);

}


// ==========================================
// 8. DAILY SUMMARY AND TARGET
// ==========================================

function updateSummary() {

    const tasks = getTasks();

    const total = tasks.reduce(
        (sum, task) =>
            sum + Number(task.hours || 0),
        0
    );

    const completed = tasks.filter(
        task => task.done
    ).length;

    document.getElementById("totalHours").innerText =
        total.toFixed(2) + " hrs";

    document.getElementById("completedTasks").innerText =
        completed + "/" + tasks.length;

    const target = Number(targetInput.value) || 0;

    const behind = Math.max(0, target - total);

    const alertBox =
        document.getElementById("studyAlert");

    if (target > 0 && behind > 0) {

        alertBox.className = "alert-box behind";

        alertBox.innerText =
            `You are ${behind.toFixed(2)} hours behind your daily target!`;

    } else if (target === 0) {

        alertBox.className = "alert-box";

        alertBox.innerText =
            "Set a daily target whenever you are ready.";

    } else {

        alertBox.className = "alert-box";

        alertBox.innerText =
            "Congratulations! Your daily target is achieved!";

    }

    const pendingHours = backlogs
        .filter(item => !item.done)
        .reduce(
            (sum, item) =>
                sum + Number(item.hours || 0),
            0
        );

    document.getElementById("pendingBacklogs").innerText =
        pendingHours.toFixed(2) + " hrs";

}


targetInput.addEventListener("input", () => {

    const value = Number(targetInput.value);

    if (
        targetInput.value !== "" &&
        (!Number.isFinite(value) || value < 0)
    ) {
        return;
    }

    saveData();

    updateSummary();
    renderCalendar();

});


// ==========================================
// 9. ALL-TIME STATISTICS
// ==========================================

function updateAllTimeStats() {

    let totalHours = 0;
    let totalTasks = 0;
    let totalCompleted = 0;
    let studyDays = 0;

    Object.keys(studyData).forEach(date => {

        const tasks = studyData[date];

        if (!Array.isArray(tasks)) return;

        let dayHours = 0;

        tasks.forEach(task => {

            const hours = Number(task.hours) || 0;

            totalHours += hours;
            dayHours += hours;

            totalTasks++;

            if (task.done) {
                totalCompleted++;
            }

        });

        if (dayHours > 0) {
            studyDays++;
        }

    });

    document.getElementById("allTimeHours").innerText =
        totalHours.toFixed(2) + " hrs";

    document.getElementById("allTimeTasks").innerText =
        totalCompleted + "/" + totalTasks;

    document.getElementById("allTimeDays").innerText =
        studyDays;

}


// ==========================================
// 10. CALENDAR VIEW SELECTION
// ==========================================

function setCalendarView(view) {

    if (!["week", "month", "year"].includes(view)) return;

    calendarView = view;

    renderCalendar();

}


// ==========================================
// 11. CALENDAR YEAR SELECTOR
// ==========================================

function updateYearSelector() {

    const selector =
        document.getElementById("calendarYear");

    if (!selector) return;

    const currentYear = Number(getToday().substring(0, 4));

    const years = new Set();

    // Keep a useful range of years available.

    for (let year = currentYear - 5; year <= currentYear + 5; year++) {
        years.add(year);
    }

    years.add(calendarDate.getFullYear());

    Object.keys(studyData).forEach(date => {
        years.add(Number(date.substring(0, 4)));
    });

    exams.forEach(exam => {
        years.add(Number(exam.date.substring(0, 4)));
    });

    backlogs.forEach(item => {
        if (item.deadline) {
            years.add(Number(item.deadline.substring(0, 4)));
        }
    });

    ["midsem", "endsem"].forEach(type => {

        const period = examPeriods[type];

        if (period.start) {
            years.add(Number(period.start.substring(0, 4)));
        }

        if (period.end) {
            years.add(Number(period.end.substring(0, 4)));
        }

    });

    const sortedYears = [...years]
        .filter(Number.isFinite)
        .sort((a, b) => b - a);

    selector.innerHTML = "";

    sortedYears.forEach(year => {

        const option = document.createElement("option");

        option.value = year;
        option.textContent = year;

        selector.appendChild(option);

    });

    selector.value = calendarDate.getFullYear();

}


function selectCalendarYear() {

    const selector =
        document.getElementById("calendarYear");

    const selectedYear = Number(selector.value);

    if (!Number.isInteger(selectedYear)) return;

    // Preserve the month and day without leap-year rollover.

    const month = calendarDate.getMonth();
    const day = calendarDate.getDate();

    const lastDay = new Date(
        selectedYear,
        month + 1,
        0
    ).getDate();

    calendarDate = new Date(
        selectedYear,
        month,
        Math.min(day, lastDay),
        12
    );

    renderCalendar();

}


// ==========================================
// 12. CALENDAR NAVIGATION
// ==========================================

function changePeriod(amount) {

    if (calendarView === "week") {

        calendarDate.setDate(
            calendarDate.getDate() + amount * 7
        );

    } else if (calendarView === "month") {

        calendarDate.setDate(1);

        calendarDate.setMonth(
            calendarDate.getMonth() + amount
        );

    } else if (calendarView === "year") {

        calendarDate.setFullYear(
            calendarDate.getFullYear() + amount
        );

    }

    renderCalendar();

}


// ==========================================
// 13. DAILY STUDY STATISTICS
// ==========================================

function getDayStats(date) {

    const tasks = getTasks(dateKey(date));

    const hours = tasks.reduce(
        (sum, task) =>
            sum + Number(task.hours || 0),
        0
    );

    const completed = tasks.filter(
        task => task.done
    ).length;

    return {
        hours,
        completed,
        total: tasks.length
    };

}


// ==========================================
// 14. EXAM PERIOD HELPERS
// ==========================================

function isDateInExamPeriod(date, type) {

    const period = examPeriods[type];

    if (!period || !period.start || !period.end) {
        return false;
    }

    return date >= period.start && date <= period.end;

}


function getExamPeriodsForDate(date) {

    const periods = [];

    if (isDateInExamPeriod(date, "midsem")) {
        periods.push("Midsem");
    }

    if (isDateInExamPeriod(date, "endsem")) {
        periods.push("Endsem");
    }

    return periods;

}


// ==========================================
// 15. CREATE CALENDAR DAY
// ==========================================

function createDayCell(date) {

    const key = dateKey(date);

    const stats = getDayStats(date);

    const target = Number(targetInput.value) || 5;

    const today = getToday();

    const cell = document.createElement("button");

    cell.type = "button";
    cell.className = "calendar-day";

    if (key > today) {

        cell.classList.add("future");

    } else if (
        stats.hours >= target &&
        stats.hours > 0
    ) {

        cell.classList.add("achieved");

    } else if (stats.hours > 0) {

        cell.classList.add("studied");

    } else {

        cell.classList.add("no-study");

    }

    // Mark selected date.

    if (key === dateInput.value) {
        cell.classList.add("selected");
    }

    const number = document.createElement("strong");
    number.textContent = date.getDate();

    const hours = document.createElement("small");
    hours.className = "day-hours";
    hours.textContent = stats.hours.toFixed(1) + " hrs";

    const tasks = document.createElement("small");
    tasks.className = "day-tasks";
    tasks.textContent =
        stats.completed + "/" + stats.total + " tasks";

    cell.append(number, hours, tasks);


    // Show examination periods.

    const periods = getExamPeriodsForDate(key);

    if (periods.includes("Midsem")) {
        cell.classList.add("midsem-period");
    }

    if (periods.includes("Endsem")) {
        cell.classList.add("endsem-period");
    }

    periods.forEach(type => {

        const label = document.createElement("small");

        label.className = "exam-period-label";
        label.textContent = type + " Period";

        cell.appendChild(label);

    });


    // Show individual subject exams.

    const dayExams = exams.filter(
        exam => exam.date === key
    );

    if (dayExams.length > 0) {

        cell.classList.add("has-exam");

        dayExams.forEach(exam => {

            const examLabel = document.createElement("small");

            examLabel.className = "exam-label";

            examLabel.textContent =
                exam.subject + " – " + exam.type;

            cell.appendChild(examLabel);

        });

    }


    // Future dates can still be selected to view exam periods.
    // Study entries for future dates are blocked separately.

    cell.onclick = () => {

        dateInput.value = key;

        calendarDate = parseDate(key);

        updateDate();
        refreshDashboard();

        document.getElementById("studyList").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    };

    return cell;

}


// ==========================================
// 16. WEEKDAY HEADINGS
// ==========================================

function addWeekdays(grid) {

    const weekdays = [
        "Mon", "Tue", "Wed",
        "Thu", "Fri", "Sat", "Sun"
    ];

    weekdays.forEach(day => {

        const heading = document.createElement("div");

        heading.className = "weekday";
        heading.textContent = day;

        grid.appendChild(heading);

    });

}


// ==========================================
// 17. CREATE MONTH CALENDAR
// ==========================================

function createMonth(year, month, parent) {

    const monthBox = document.createElement("div");

    monthBox.className = "mini-month";

    const heading = document.createElement("h4");

    heading.textContent =
        new Date(year, month, 1).toLocaleDateString(
            "en-IN",
            { month: "long" }
        );

    monthBox.appendChild(heading);

    const grid = document.createElement("div");

    grid.className = "calendar-grid";

    addWeekdays(grid);

    const firstDay =
        new Date(year, month, 1).getDay();

    const mondayStart = (firstDay + 6) % 7;

    const daysInMonth =
        new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < mondayStart; i++) {

        const blank = document.createElement("div");

        grid.appendChild(blank);

    }

    for (let day = 1; day <= daysInMonth; day++) {

        const date = new Date(year, month, day);

        grid.appendChild(createDayCell(date));

    }

    monthBox.appendChild(grid);

    parent.appendChild(monthBox);

}


// ==========================================
// 18. PERIOD SUMMARY
// ==========================================

function updatePeriodSummary(startDate, endDate) {

    let totalHours = 0;
    let completedTasks = 0;
    let allTasks = 0;
    let studyDays = 0;

    const date = new Date(startDate);

    while (date <= endDate) {

        const stats = getDayStats(date);

        totalHours += stats.hours;
        completedTasks += stats.completed;
        allTasks += stats.total;

        if (stats.hours > 0) {
            studyDays++;
        }

        date.setDate(date.getDate() + 1);

    }

    document.getElementById("periodHours").innerText =
        totalHours.toFixed(1) + " hrs";

    document.getElementById("periodTasks").innerText =
        completedTasks + "/" + allTasks;

    document.getElementById("periodDays").innerText =
        studyDays;

}


// ==========================================
// 19. MAIN CALENDAR
// ==========================================

function renderCalendar() {

    const calendar =
        document.getElementById("calendar");

    const heading =
        document.getElementById("monthYear");

    calendar.innerHTML = "";

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    let startDate;
    let endDate;

    // WEEKLY VIEW

    if (calendarView === "week") {

        const first = new Date(calendarDate);

        const day = (first.getDay() + 6) % 7;

        first.setDate(first.getDate() - day);

        startDate = new Date(first);
        endDate = new Date(first);

        endDate.setDate(endDate.getDate() + 6);

        heading.textContent =
            formatDate(startDate) +
            " - " +
            formatDate(endDate);

        const grid = document.createElement("div");

        grid.className = "calendar-grid";

        addWeekdays(grid);

        for (let i = 0; i < 7; i++) {

            const date = new Date(startDate);

            date.setDate(startDate.getDate() + i);

            grid.appendChild(createDayCell(date));

        }

        calendar.appendChild(grid);

    }

    // MONTHLY VIEW

    else if (calendarView === "month") {

        startDate = new Date(year, month, 1);
        endDate = new Date(year, month + 1, 0);

        heading.textContent =
            calendarDate.toLocaleDateString("en-IN", {
                month: "long",
                year: "numeric"
            });

        createMonth(year, month, calendar);

    }

    // YEARLY VIEW

    else if (calendarView === "year") {

        startDate = new Date(year, 0, 1);
        endDate = new Date(year, 11, 31);

        heading.textContent = year;

        const yearGrid = document.createElement("div");

        yearGrid.className =
            "calendar-grid year-grid";

        for (let m = 0; m < 12; m++) {

            createMonth(year, m, yearGrid);

        }

        calendar.appendChild(yearGrid);

    }

    updatePeriodSummary(startDate, endDate);

    updateYearSelector();

}


// ==========================================
// 20. PAST STUDY HISTORY
// ==========================================

function renderHistory() {

    const history =
        document.getElementById("historyList");

    history.innerHTML = "";

    const dates = Object.keys(studyData)
        .filter(date =>
            Array.isArray(studyData[date]) &&
            studyData[date].length > 0
        )
        .sort((a, b) => b.localeCompare(a));

    if (dates.length === 0) {

        history.textContent =
            "No study history recorded yet.";

        return;
    }

    dates.forEach(date => {

        const tasks = studyData[date];

        const total = tasks.reduce(
            (sum, task) =>
                sum + Number(task.hours || 0),
            0
        );

        const completed = tasks.filter(
            task => task.done
        ).length;

        const row = document.createElement("div");

        row.className = "history-row";

        const info = document.createElement("span");

        info.textContent =
            formatDate(parseDate(date)) +
            " | " +
            total.toFixed(2) +
            " hrs | " +
            completed +
            "/" +
            tasks.length +
            " completed";

        const viewButton = document.createElement("button");

        viewButton.textContent = "View";

        viewButton.onclick = () => {

            dateInput.value = date;
            calendarDate = parseDate(date);

            updateDate();
            refreshDashboard();

            document.getElementById("studyList").scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        };

        row.append(info, viewButton);

        history.appendChild(row);

    });

}


// ==========================================
// 21. SEARCH STUDY HISTORY
// ==========================================

function searchHistory() {

    const searchInput =
        document.getElementById("historySearch");

    const searchTerm =
        searchInput.value.trim().toLowerCase();

    const history =
        document.getElementById("historyList");

    history.innerHTML = "";

    const dates = Object.keys(studyData)
        .sort((a, b) => b.localeCompare(a));

    let found = false;

    dates.forEach(date => {

        const tasks = Array.isArray(studyData[date])
            ? studyData[date]
            : [];

        const matchingTasks = tasks.filter(task => {

            const category =
                String(task.category || "").toLowerCase();

            const name =
                String(task.name || "").toLowerCase();

            return (
                category.includes(searchTerm) ||
                name.includes(searchTerm)
            );

        });

        if (matchingTasks.length === 0) return;

        found = true;

        const total = matchingTasks.reduce(
            (sum, task) =>
                sum + Number(task.hours || 0),
            0
        );

        const completed = matchingTasks.filter(
            task => task.done
        ).length;

        const row = document.createElement("div");

        row.className = "history-row";

        const info = document.createElement("span");

        info.textContent =
            formatDate(parseDate(date)) +
            " | " +
            matchingTasks.length +
            " matching entries | " +
            total.toFixed(2) +
            " hrs | " +
            completed +
            " completed";

        const viewButton = document.createElement("button");

        viewButton.textContent = "View Date";

        viewButton.onclick = () => {

            dateInput.value = date;
            calendarDate = parseDate(date);

            updateDate();
            refreshDashboard();

            document.getElementById("studyList").scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        };

        row.append(info, viewButton);

        history.appendChild(row);

    });

    if (!found) {

        history.textContent =
            "No matching study records found.";

    }

}


// ==========================================
// 22. ADD BACKLOG
// ==========================================

function addBacklog() {

    const name =
        document.getElementById("backlogInput");

    const hours =
        document.getElementById("backlogHours");

    const deadline =
        document.getElementById("backlogDeadline");

    if (!name.value.trim()) {

        alert("Enter a backlog topic.");
        return;

    }

    if (
        hours.value === "" ||
        !Number.isFinite(Number(hours.value)) ||
        Number(hours.value) <= 0
    ) {

        alert("Enter valid estimated hours.");
        return;

    }

    if (deadline.value && !isValidDateKey(deadline.value)) {

        alert("Please enter a valid deadline.");
        return;

    }

    backlogs.push({

        name: name.value.trim(),
        hours: Number(hours.value),
        deadline: deadline.value,
        done: false

    });

    name.value = "";
    hours.value = "";
    deadline.value = "";

    saveData();
    refreshDashboard();

}


// ==========================================
// 23. DISPLAY BACKLOGS
// ==========================================

function renderBacklogs() {

    const list =
        document.getElementById("backlogList");

    list.innerHTML = "";

    if (backlogs.length === 0) {

        list.textContent = "No pending backlogs. Well done!";
        return;

    }

    backlogs.forEach((item, index) => {

        const row = document.createElement("div");

        const overdue =
            item.deadline &&
            item.deadline < getToday() &&
            !item.done;

        row.className = "study-row " +
            (item.done ? "done" : "pending");

        const details = document.createElement("span");

        details.textContent =
            item.name +
            " | " +
            item.hours +
            " hrs | " +
            (item.deadline || "No deadline") +
            (overdue ? " | OVERDUE!" : "");

        const label = document.createElement("label");

        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.checked = item.done;

        checkbox.onchange = () => {

            const wasDone = item.done;

            item.done = checkbox.checked;

            saveData();

            if (!wasDone && item.done) {
                showFlowerCelebration();
            }

            refreshDashboard();

        };

        label.append(checkbox, " Completed");

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.onclick = () => {

            backlogs.splice(index, 1);

            saveData();
            refreshDashboard();

        };

        row.append(details, label, deleteButton);

        list.appendChild(row);

    });

}


// ==========================================
// 24. EXAM PERIOD PLANNER
// ==========================================

function saveExamPeriods() {

    const midsemStart =
        document.getElementById("midsemStartDate").value;

    const midsemEnd =
        document.getElementById("midsemEndDate").value;

    const endsemStart =
        document.getElementById("endsemStartDate").value;

    const endsemEnd =
        document.getElementById("endsemEndDate").value;


    // Validate Midsem dates.

    if (
        midsemStart &&
        !isValidDateKey(midsemStart)
    ) {
        alert("Please enter a valid Midsem start date.");
        return;
    }

    if (
        midsemEnd &&
        !isValidDateKey(midsemEnd)
    ) {
        alert("Please enter a valid Midsem end date.");
        return;
    }

    if (
        midsemStart &&
        midsemEnd &&
        midsemEnd < midsemStart
    ) {
        alert("Midsem end date cannot be before its start date.");
        return;
    }

    // Validate Endsem dates.

    if (
        endsemStart &&
        !isValidDateKey(endsemStart)
    ) {
        alert("Please enter a valid Endsem start date.");
        return;
    }

    if (
        endsemEnd &&
        !isValidDateKey(endsemEnd)
    ) {
        alert("Please enter a valid Endsem end date.");
        return;
    }

    if (
        endsemStart &&
        endsemEnd &&
        endsemEnd < endsemStart
    ) {
        alert("Endsem end date cannot be before its start date.");
        return;
    }

    // A period is saved only when both dates are supplied.

    if (
        (midsemStart && !midsemEnd) ||
        (!midsemStart && midsemEnd)
    ) {
        alert("Please enter both Midsem dates, or leave both empty.");
        return;
    }

    if (
        (endsemStart && !endsemEnd) ||
        (!endsemStart && endsemEnd)
    ) {
        alert("Please enter both Endsem dates, or leave both empty.");
        return;
    }

    examPeriods = {

        midsem: {
            start: midsemStart,
            end: midsemEnd
        },

        endsem: {
            start: endsemStart,
            end: endsemEnd
        }

    };

    saveData();

    renderCalendar();
    renderExams();

    const status =
        document.getElementById("examPeriodStatus");

    if (!midsemStart && !endsemStart) {

        status.textContent =
            "No examination periods have been entered.";

    } else {

        status.textContent =
            "Examination periods saved successfully.";

    }

}


// Load saved examination dates into the input fields.

function loadExamPeriods() {

    document.getElementById("midsemStartDate").value =
        examPeriods.midsem.start;

    document.getElementById("midsemEndDate").value =
        examPeriods.midsem.end;

    document.getElementById("endsemStartDate").value =
        examPeriods.endsem.start;

    document.getElementById("endsemEndDate").value =
        examPeriods.endsem.end;

}


// Clear examination periods.

function clearExamPeriods() {

    const confirmed = confirm(
        "Are you sure you want to clear both Midsem and Endsem examination periods?"
    );

    if (!confirmed) return;

    examPeriods = {

        midsem: { start: "", end: "" },

        endsem: { start: "", end: "" }

    };

    loadExamPeriods();

    saveData();

    renderCalendar();
    renderExams();

    document.getElementById("examPeriodStatus").textContent =
        "Examination periods cleared.";

}


// ==========================================
// 25. INDIVIDUAL EXAM PLANNER
// ==========================================

// Add individual subject exam.

function addExam() {

    const type =
        document.getElementById("examType").value;

    const subject =
        document.getElementById("examSubject").value.trim();

    const date =
        document.getElementById("examDate").value;

    if (!subject) {

        alert("Please enter the subject name.");
        return;

    }

    if (!date) {

        alert("Please select the exam date.");
        return;

    }

    if (!isValidDateKey(date)) {

        alert("Please select a valid exam date.");
        return;

    }

    exams.push({

        id: Date.now() + Math.random(),
        type,
        subject,
        date

    });

    exams.sort((a, b) => a.date.localeCompare(b.date));

    document.getElementById("examSubject").value = "";
    document.getElementById("examDate").value = "";

    saveData();

    renderExams();
    renderCalendar();

}


// ==========================================
// 26. EXAM COUNTDOWN HELPERS
// ==========================================

function getDaysRemaining(date) {

    const todayUTC = Date.parse(
        getToday() + "T00:00:00Z"
    );

    const examUTC = Date.parse(
        date + "T00:00:00Z"
    );

    return Math.round(
        (examUTC - todayUTC) / 86400000
    );

}


function getCountdownText(days) {

    if (days < 0) {
        return "Exam period completed";
    }

    if (days === 0) {
        return "Starts today!";
    }

    if (days === 1) {
        return "1 day left";
    }

    return days + " days left";

}


// Find the next individual exam, or use the period start date.

function getNextExamOrPeriod(type) {

    const upcoming = exams
        .filter(exam =>
            exam.type === type &&
            getDaysRemaining(exam.date) >= 0
        )
        .sort((a, b) =>
            a.date.localeCompare(b.date)
        );

    if (upcoming.length > 0) {

        return {
            date: upcoming[0].date,
            subject: upcoming[0].subject,
            description: "Subject exam"
        };

    }

    const period =
        examPeriods[type.toLowerCase()];

    if (
        period &&
        period.start &&
        getDaysRemaining(period.start) >= 0
    ) {

        return {
            date: period.start,
            subject: "",
            description: "Examination period"
        };

    }

    return null;

}


// Update countdown cards.

function updateExamCountdowns() {

    ["Midsem", "Endsem"].forEach(type => {

        const element = document.getElementById(
            type.toLowerCase() + "Countdown"
        );

        if (!element) return;

        const next = getNextExamOrPeriod(type);

        if (!next) {

            element.textContent = "No upcoming exam";
            return;

        }

        const days = getDaysRemaining(next.date);

        element.textContent =
            getCountdownText(days) +
            " · " +
            (next.subject
                ? next.subject + " · "
                : "") +
            next.description +
            " · " +
            formatDate(parseDate(next.date));

    });

}


// ==========================================
// 27. EDIT INDIVIDUAL EXAM
// ==========================================

function editExam(examId) {

    const exam = exams.find(
        item => item.id === examId
    );

    if (!exam) return;

    const newSubject = prompt(
        "Enter subject name:",
        exam.subject
    );

    if (newSubject === null) return;

    if (!newSubject.trim()) {

        alert("Subject name cannot be empty.");
        return;

    }

    const newType = prompt(
        "Enter exam type: Midsem or Endsem",
        exam.type
    );

    if (newType === null) return;

    const normalizedType =
        newType.trim().toLowerCase();

    if (
        normalizedType !== "midsem" &&
        normalizedType !== "endsem"
    ) {

        alert("Please enter Midsem or Endsem.");
        return;

    }

    const newDate = prompt(
        "Enter exam date (YYYY-MM-DD):",
        exam.date
    );

    if (newDate === null) return;

    if (!isValidDateKey(newDate)) {

        alert("Please enter a valid date in YYYY-MM-DD format.");
        return;

    }

    exam.subject = newSubject.trim();

    exam.type =
        normalizedType === "midsem" ? "Midsem" : "Endsem";

    exam.date = newDate;

    exams.sort((a, b) => a.date.localeCompare(b.date));

    saveData();

    renderExams();
    renderCalendar();

}


// ==========================================
// 28. DELETE INDIVIDUAL EXAM
// ==========================================

function deleteExam(examId) {

    const confirmed = confirm(
        "Are you sure you want to delete this exam?"
    );

    if (!confirmed) return;

    exams = exams.filter(
        exam => exam.id !== examId
    );

    saveData();

    renderExams();
    renderCalendar();

}


// ==========================================
// 29. DISPLAY EXAM SCHEDULE
// ==========================================

function renderExams() {

    const list =
        document.getElementById("examList");

    if (!list) return;

    list.innerHTML = "";

    if (exams.length === 0) {

        list.textContent = "No exams added yet.";

        updateExamCountdowns();
        return;

    }

    const sortedExams = [...exams].sort(
        (a, b) => a.date.localeCompare(b.date)
    );

    sortedExams.forEach(exam => {

        const row = document.createElement("div");

        row.className = "exam-row " +
            exam.type.toLowerCase();

        const details = document.createElement("div");

        details.className = "exam-details";

        const title = document.createElement("strong");

        title.textContent =
            exam.subject + " – " + exam.type;

        const date = document.createElement("small");

        const days = getDaysRemaining(exam.date);

        date.textContent =
            formatDate(parseDate(exam.date)) +
            " · " +
            getCountdownText(days);

        details.append(title, date);

        const actions = document.createElement("div");

        actions.className = "exam-actions";

        const editButton = document.createElement("button");

        editButton.textContent = "Edit";

        editButton.onclick = () => editExam(exam.id);

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.onclick = () => deleteExam(exam.id);

        actions.append(editButton, deleteButton);

        row.append(details, actions);

        list.appendChild(row);

    });

    updateExamCountdowns();

}


// ==========================================
// 30. DOWNLOAD BACKUP
// ==========================================

function exportStudyData() {

    const backup = {

        studyData,
        backlogs,
        exams,
        examPeriods,

        dailyTarget: targetInput.value,

        exportedAt: new Date().toISOString(),

        version: 3

    };

    const file = new Blob(
        [JSON.stringify(backup, null, 4)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(file);

    const link = document.createElement("a");

    link.href = url;

    link.download =
        "My_Study_Tracker_Backup_" +
        getToday() +
        ".json";

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);

    document.getElementById("backupStatus").textContent =
        "Your backup file has been downloaded successfully.";

}


// ==========================================
// 31. VALIDATE RESTORE BACKUP
// ==========================================

function validateBackup(backup) {

    if (!isPlainObject(backup)) {
        throw new Error("Invalid backup file.");
    }

    if (!isPlainObject(backup.studyData)) {
        throw new Error("Study data is missing or invalid.");
    }

    if (!Array.isArray(backup.backlogs)) {
        throw new Error("Backlog data is invalid.");
    }

    if (
        backup.exams !== undefined &&
        !Array.isArray(backup.exams)
    ) {
        throw new Error("Exam data is invalid.");
    }

    if (
        backup.examPeriods !== undefined &&
        !isPlainObject(backup.examPeriods)
    ) {
        throw new Error("Examination period data is invalid.");
    }

    // Validate every study date and task.

    Object.entries(backup.studyData).forEach(([date, tasks]) => {

        if (!isValidDateKey(date) || !Array.isArray(tasks)) {
            throw new Error("Invalid study date or task list.");
        }

        tasks.forEach(task => {

            if (
                !isPlainObject(task) ||
                typeof task.name !== "string" ||
                !Number.isFinite(Number(task.hours)) ||
                Number(task.hours) <= 0
            ) {
                throw new Error("Invalid study entry.");
            }

        });

    });

    // Validate backlogs.

    backup.backlogs.forEach(item => {

        if (
            !isPlainObject(item) ||
            typeof item.name !== "string" ||
            !Number.isFinite(Number(item.hours)) ||
            Number(item.hours) <= 0 ||
            (
                item.deadline &&
                !isValidDateKey(item.deadline)
            )
        ) {
            throw new Error("Invalid backlog entry.");
        }

    });

    // Validate exams.

    (backup.exams || []).forEach(exam => {

        if (
            !isPlainObject(exam) ||
            typeof exam.subject !== "string" ||
            !isValidDateKey(exam.date) ||
            !["Midsem", "Endsem"].includes(exam.type)
        ) {
            throw new Error("Invalid exam entry.");
        }

    });

    // Validate examination periods.

    const periods = backup.examPeriods || {
        midsem: { start: "", end: "" },
        endsem: { start: "", end: "" }
    };

    ["midsem", "endsem"].forEach(type => {

        const period = periods[type] || {
            start: "",
            end: ""
        };

        if (!isPlainObject(period)) {
            throw new Error("Invalid examination period.");
        }

        const start = period.start || "";
        const end = period.end || "";

        if (
            (start && !isValidDateKey(start)) ||
            (end && !isValidDateKey(end))
        ) {
            throw new Error("Invalid examination period date.");
        }

        if (
            (start && !end) ||
            (!start && end) ||
            (start && end && end < start)
        ) {
            throw new Error("Examination period dates are incomplete or incorrect.");
        }

    });

    if (
        backup.dailyTarget !== undefined &&
        (
            !Number.isFinite(Number(backup.dailyTarget)) ||
            Number(backup.dailyTarget) < 0
        )
    ) {
        throw new Error("Invalid daily target.");
    }

    return true;

}


// ==========================================
// 32. RESTORE BACKUP
// ==========================================

function importStudyData(event) {

    const file = event.target.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = function () {

        try {

            const backup = JSON.parse(reader.result);

            // Validate everything before changing current data.

            validateBackup(backup);

            const confirmed = confirm(
                "Restoring this backup will replace your current study records, backlogs, exams and examination periods. Have you downloaded a backup of your current data?"
            );

            if (!confirmed) return;

            studyData = backup.studyData;

            backlogs = backup.backlogs;

            exams = backup.exams || [];

            examPeriods = {

                midsem: cleanExamPeriod(
                    backup.examPeriods?.midsem
                ),

                endsem: cleanExamPeriod(
                    backup.examPeriods?.endsem
                )

            };

            if (backup.dailyTarget !== undefined) {
                targetInput.value = backup.dailyTarget;
            }

            loadExamPeriods();

            saveData();

            dateInput.value = getToday();

            calendarDate = parseDate(dateInput.value);

            updateDate();

            refreshDashboard();

            document.getElementById("backupStatus").textContent =
                "Your study records, backlogs, exams and examination periods have been restored successfully.";

            alert("Backup restored successfully!");

        } catch (error) {

            alert(
                "Unable to restore this file. Please select a valid Study Tracker backup."
            );

            console.error("Restore error:", error);

        } finally {

            event.target.value = "";

        }

    };

    reader.onerror = function () {

        alert("Unable to read the selected file.");

        event.target.value = "";

    };

    reader.readAsText(file);

}


// ==========================================
// 33. REFRESH EVERYTHING
// ==========================================
// ==========================================
// BACKUP AS TEXT
// ==========================================

function showBackupText() {

    const backup = {
        studyData,
        backlogs,
        exams,
        examPeriods,
        dailyTarget: targetInput.value,
        exportedAt: new Date().toISOString(),
        version: 3
    };

    const box = document.getElementById("backupText");

    box.value = JSON.stringify(backup);
    box.focus();
    box.select();

    document.getElementById("backupStatus").textContent =
        "Backup text is selected. Copy it and save it somewhere safe.";

}


function restoreFromText() {

    const text =
        document.getElementById("backupText").value.trim();

    if (!text) {
        alert("Paste your backup text into the box first.");
        return;
    }

    try {

        const backup = JSON.parse(text);

        validateBackup(backup);

        if (!confirm("This will replace your current data. Continue?")) {
            return;
        }

        studyData = backup.studyData;
        backlogs = backup.backlogs;
        exams = backup.exams || [];

        examPeriods = {
            midsem: cleanExamPeriod(backup.examPeriods?.midsem),
            endsem: cleanExamPeriod(backup.examPeriods?.endsem)
        };

        if (backup.dailyTarget !== undefined) {
            targetInput.value = backup.dailyTarget;
        }

        loadExamPeriods();
        saveData();

        dateInput.value = getToday();
        calendarDate = parseDate(dateInput.value);

        updateDate();
        refreshDashboard();

        document.getElementById("backupStatus").textContent =
            "Backup restored successfully.";

    } catch (error) {

        alert("Unable to restore. Please use a valid Study Tracker backup.");
        console.error(error);

    }

}

function refreshDashboard() {

    renderSubjects();

    updateSummary();

    updateAllTimeStats();

    renderBacklogs();

    renderHistory();

    renderExams();

    renderCalendar();

}


// ==========================================
// 34. LIVE ANALOG AND DIGITAL CLOCK
// ==========================================

function updateLiveClock() {

    const now = new Date();

    const parts = new Intl.DateTimeFormat("en-IN", {

        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23"

    }).formatToParts(now);

    const values = {};

    parts.forEach(part => {
        values[part.type] = Number(part.value);
    });

    const hours = values.hour;
    const minutes = values.minute;
    const seconds = values.second;

    const hourAngle =
        (hours % 12) * 30 + minutes * 0.5;

    const minuteAngle =
        minutes * 6 + seconds * 0.1;

    const secondAngle =
        seconds * 6;

    const hourHand =
        document.getElementById("hourHand");

    const minuteHand =
        document.getElementById("minuteHand");

    const secondHand =
        document.getElementById("secondHand");

    const liveClock =
        document.getElementById("liveClock");

    if (hourHand) {

        hourHand.style.transform =
            `translateX(-50%) rotate(${hourAngle}deg)`;

    }

    if (minuteHand) {

        minuteHand.style.transform =
            `translateX(-50%) rotate(${minuteAngle}deg)`;

    }

    if (secondHand) {

        secondHand.style.transform =
            `translateX(-50%) rotate(${secondAngle}deg)`;

    }

    if (liveClock) {

        liveClock.textContent =
            new Intl.DateTimeFormat("en-IN", {

                timeZone: "Asia/Kolkata",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: true

            }).format(now);

    }

}


// ==========================================
// 35. START TRACKER
// ==========================================

// Load saved daily target.

const savedTarget =
    localStorage.getItem("dailyTarget");

if (
    savedTarget !== null &&
    Number.isFinite(Number(savedTarget)) &&
    Number(savedTarget) >= 0
) {
    targetInput.value = savedTarget;
}

// Load saved examination periods into the date fields.

loadExamPeriods();

// Set today's date.

dateInput.value = getToday();

calendarDate = parseDate(dateInput.value);

// Initial display.

updateDate();

refreshDashboard();

// Update clock.

updateLiveClock();

setInterval(updateLiveClock, 1000);

// Update countdowns periodically.

setInterval(updateExamCountdowns, 60000);

