const STORAGE_KEY = 'habit-flow:v1';

const seedHabits = [
  {
    id: crypto.randomUUID(),
    name: 'Drink water',
    category: 'Health',
    goal: 'Stay hydrated so your energy stays steady throughout the day.',
    color: '#06b6d4',
    history: {},
    createdAt: Date.now(),
  },
  {
    id: crypto.randomUUID(),
    name: 'Read 10 pages',
    category: 'Growth',
    goal: 'Keep learning a little every day without feeling overwhelmed.',
    color: '#8b5cf6',
    history: {},
    createdAt: Date.now() - 1000,
  },
];

const focusQuotes = [
  'Tiny actions done daily become a life you can trust.',
  'Consistency is a design decision you repeat every morning.',
  'You do not need perfect motivation. You need a small starting point.',
  'The best habit tracker is the one you actually enjoy opening.',
  'Progress looks better when it is visible and simple.',
];

const winMessages = [
  'One habit done is proof you can keep your promise.',
  'Momentum is building. Keep the streak gentle and steady.',
  'Nice work. Small wins compound faster than you think.',
  'You are showing up. That is the whole game.',
  'A completed habit today makes tomorrow easier.',
];

const state = {
  habits: loadHabits(),
};

const habitList = document.getElementById('habitList');
const emptyState = document.getElementById('emptyState');
const todaySummary = document.getElementById('todaySummary');
const todayHint = document.getElementById('todayHint');
const bestStreak = document.getElementById('bestStreak');
const activeHabits = document.getElementById('activeHabits');
const dateLabel = document.getElementById('dateLabel');
const focusQuote = document.getElementById('focusQuote');
const winMessage = document.getElementById('winMessage');
const modalBackdrop = document.getElementById('modalBackdrop');
const habitForm = document.getElementById('habitForm');
const openModalButton = document.getElementById('openModalButton');
const closeModalButton = document.getElementById('closeModalButton');
const cancelButton = document.getElementById('cancelButton');
const habitTemplate = document.getElementById('habitTemplate');

openModalButton.addEventListener('click', openModal);
closeModalButton.addEventListener('click', closeModal);
cancelButton.addEventListener('click', closeModal);
modalBackdrop.addEventListener('click', (event) => {
  if (event.target === modalBackdrop) {
    closeModal();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !modalBackdrop.classList.contains('hidden')) {
    closeModal();
  }
});

habitForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const formData = new FormData(habitForm);
  const habit = {
    id: crypto.randomUUID(),
    name: formData.get('name').toString().trim(),
    category: formData.get('category').toString().trim(),
    goal: formData.get('goal').toString().trim(),
    color: formData.get('color').toString(),
    history: {},
    createdAt: Date.now(),
  };

  state.habits = [habit, ...state.habits];
  saveHabits();
  habitForm.reset();
  closeModal();
  render();
});

function loadHabits() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return seedHabits;
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return seedHabits;
    }
    return parsed;
  } catch {
    return seedHabits;
  }
}

function saveHabits() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.habits));
}

function todayKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function startOfDayOffset(daysAgo) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - daysAgo);
  return todayKey(date);
}

function getTodayStats() {
  const key = todayKey();
  const total = state.habits.length;
  const complete = state.habits.filter((habit) => habit.history?.[key]).length;
  return { total, complete };
}

function getHabitStreak(habit) {
  const hasToday = Boolean(habit.history?.[todayKey()]);
  const hasYesterday = Boolean(habit.history?.[startOfDayOffset(1)]);

  if (!hasToday && !hasYesterday) {
    return 0;
  }

  let streak = 0;
  let dayOffset = hasToday ? 0 : 1;

  while (true) {
    const key = startOfDayOffset(dayOffset);
    if (!habit.history?.[key]) {
      break;
    }
    streak += 1;
    dayOffset += 1;
  }

  return streak;
}

function getBestStreak() {
  return state.habits.reduce((best, habit) => Math.max(best, getHabitStreak(habit)), 0);
}

function toggleHabit(habitId) {
  const key = todayKey();
  state.habits = state.habits.map((habit) => {
    if (habit.id !== habitId) {
      return habit;
    }

    const history = { ...(habit.history || {}) };
    if (history[key]) {
      delete history[key];
    } else {
      history[key] = true;
    }

    return { ...habit, history };
  });

  saveHabits();
  render();
}

function deleteHabit(habitId) {
  state.habits = state.habits.filter((habit) => habit.id !== habitId);
  saveHabits();
  render();
}

function renderHabit(habit) {
  const fragment = habitTemplate.content.cloneNode(true);
  const card = fragment.querySelector('.habit-card');
  const badge = fragment.querySelector('.habit-card__badge');
  const name = fragment.querySelector('.habit-name');
  const category = fragment.querySelector('.habit-category');
  const goal = fragment.querySelector('.habit-goal');
  const streak = fragment.querySelector('.habit-streak');
  const toggleButton = fragment.querySelector('.toggle-button');
  const deleteButton = fragment.querySelector('.habit-delete');
  const completedToday = Boolean(habit.history?.[todayKey()]);

  badge.style.background = `linear-gradient(135deg, ${habit.color}, rgba(255,255,255,0.18))`;
  badge.style.boxShadow = `0 16px 30px ${habit.color}40`;
  name.textContent = habit.name;
  category.textContent = habit.category;
  goal.textContent = habit.goal;
  streak.textContent = `${getHabitStreak(habit)} day${getHabitStreak(habit) === 1 ? '' : 's'}`;
  toggleButton.textContent = completedToday ? 'Completed today' : 'Mark complete';
  toggleButton.classList.toggle('is-complete', completedToday);

  toggleButton.addEventListener('click', () => toggleHabit(habit.id));
  deleteButton.addEventListener('click', () => deleteHabit(habit.id));

  card.style.borderColor = `${habit.color}40`;
  card.style.boxShadow = `inset 0 1px 0 rgba(255,255,255,0.03), 0 20px 50px ${habit.color}15`;

  return fragment;
}

function render() {
  const stats = getTodayStats();
  const completionText = `${stats.complete} of ${stats.total} complete`;

  habitList.replaceChildren();
  emptyState.classList.toggle('hidden', state.habits.length !== 0);

  if (state.habits.length > 0) {
    state.habits.forEach((habit) => habitList.appendChild(renderHabit(habit)));
  }

  todaySummary.textContent = completionText;
  activeHabits.textContent = String(state.habits.length);
  bestStreak.textContent = `${getBestStreak()} day${getBestStreak() === 1 ? '' : 's'}`;
  dateLabel.textContent = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  if (stats.total === 0) {
    todayHint.textContent = 'Start with one small habit.';
    winMessage.textContent = 'Complete your first habit to unlock momentum.';
  } else if (stats.complete === stats.total) {
    todayHint.textContent = 'All done today. You earned a calm finish.';
    winMessage.textContent = 'Everything is complete. Protect the streak tomorrow.';
  } else if (stats.complete > 0) {
    todayHint.textContent = 'You are already moving. Keep going one habit at a time.';
    winMessage.textContent = winMessages[stats.complete % winMessages.length];
  } else {
    todayHint.textContent = 'Take the first step and create momentum.';
    winMessage.textContent = 'One habit done is proof you can keep your promise.';
  }

  focusQuote.textContent = focusQuotes[(state.habits.length + stats.complete) % focusQuotes.length];
}

function openModal() {
  modalBackdrop.classList.remove('hidden');
  modalBackdrop.setAttribute('aria-hidden', 'false');
  window.setTimeout(() => habitForm.elements.name.focus(), 0);
}

function closeModal() {
  modalBackdrop.classList.add('hidden');
  modalBackdrop.setAttribute('aria-hidden', 'true');
  habitForm.reset();
}

render();
