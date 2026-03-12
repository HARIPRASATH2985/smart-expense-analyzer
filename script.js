/* ============================================================
   script.js — Smart Student Expense Tracker
   Modular, beginner-friendly vanilla JavaScript.
   Data is persisted in localStorage (expenses + budget).
   ============================================================ */

// ──────────────────────────
//  Constants & DOM References
// ──────────────────────────

/** localStorage keys */
const STORAGE_KEY  = 'studentExpenseTracker_expenses';
const BUDGET_KEY   = 'studentExpenseTracker_budget';

/** Category → emoji icon mapping (student-relevant) */
const CATEGORY_ICONS = {
  Food:          '🍔',
  Transport:     '🚌',
  Shopping:      '🛒',
  Bills:         '📄',
  Entertainment: '🎮',
  Stationery:    '📚',
  Others:        '📦',
};

/** Category → Tailwind gradient classes for card badges */
const CATEGORY_COLORS = {
  Food:          'from-amber-500   to-orange-600',
  Transport:     'from-sky-500     to-cyan-600',
  Shopping:      'from-emerald-500 to-teal-600',
  Bills:         'from-blue-500    to-indigo-600',
  Entertainment: 'from-fuchsia-500 to-pink-600',
  Stationery:    'from-yellow-500  to-amber-600',
  Others:        'from-gray-500    to-slate-600',
};

// DOM elements (cached once)
const expenseForm       = document.getElementById('expense-form');
const nameInput         = document.getElementById('expense-name');
const categoryInput     = document.getElementById('expense-category');
const amountInput       = document.getElementById('expense-amount');
const dateInput         = document.getElementById('expense-date');
const budgetInput       = document.getElementById('budget-input');
const setBudgetBtn      = document.getElementById('set-budget-btn');
const expenseList       = document.getElementById('expense-list');
const emptyState        = document.getElementById('empty-state');
const totalExpensesEl   = document.getElementById('total-expenses');
const remainingBalEl    = document.getElementById('remaining-balance');
const highestCategoryEl = document.getElementById('highest-category');
const categoryBreakdown = document.getElementById('category-breakdown');
const expenseCountEl    = document.getElementById('expense-count');

// ──────────────────────────
//  Data Helpers (localStorage)
// ──────────────────────────

/**
 * Load expenses array from localStorage.
 * Returns [] if nothing is stored or data is corrupted.
 */
function loadExpenses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Save expenses array to localStorage.
 * @param {Array} expenses
 */
function saveExpenses(expenses) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

/**
 * Load the monthly budget from localStorage.
 * Returns 0 if not set.
 */
function loadBudget() {
  const val = localStorage.getItem(BUDGET_KEY);
  return val ? parseFloat(val) : 0;
}

/**
 * Save the monthly budget to localStorage.
 * @param {number} amount
 */
function saveBudget(amount) {
  localStorage.setItem(BUDGET_KEY, amount.toString());
}

// ──────────────────────────
//  Unique ID Generator
// ──────────────────────────

/**
 * Generate a simple unique id using timestamp + random suffix.
 */
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ──────────────────────────
//  Budget
// ──────────────────────────

/**
 * Handle "Set Budget" button click.
 * Persists the value and recalculates the balance.
 */
function handleSetBudget() {
  const val = parseFloat(budgetInput.value);
  if (isNaN(val) || val < 0) {
    budgetInput.focus();
    return;
  }
  saveBudget(val);
  updateSummary(); // recalc balance immediately
}

// ──────────────────────────
//  Core CRUD Functions
// ──────────────────────────

/**
 * Handle form submission — create an expense, persist, re-render.
 * @param {SubmitEvent} e
 */
function addExpense(e) {
  e.preventDefault();

  const expense = {
    id:       generateId(),
    name:     nameInput.value.trim(),
    category: categoryInput.value,
    amount:   parseFloat(amountInput.value),
    date:     dateInput.value,
  };

  const expenses = loadExpenses();
  expenses.unshift(expense); // newest first
  saveExpenses(expenses);

  // Reset and refocus for rapid entry
  expenseForm.reset();
  setDefaultDate();
  nameInput.focus();

  // Update the UI dynamically (no page reload)
  renderExpenses();
  updateSummary();
}

/**
 * Delete an expense by its id.
 * @param {string} id
 */
function deleteExpense(id) {
  let expenses = loadExpenses();
  expenses = expenses.filter((exp) => exp.id !== id);
  saveExpenses(expenses);

  // Real-time UI update
  renderExpenses();
  updateSummary();
}

// ──────────────────────────
//  Rendering
// ──────────────────────────

/**
 * Render expense cards into #expense-list.
 * Toggles the empty-state placeholder automatically.
 */
function renderExpenses() {
  const expenses = loadExpenses();

  // Update count badge
  expenseCountEl.textContent = expenses.length > 0
    ? `${expenses.length} expense${expenses.length > 1 ? 's' : ''}`
    : '';

  // If empty, show placeholder
  if (expenses.length === 0) {
    emptyState.classList.remove('hidden');
    expenseList.innerHTML = '';
    return;
  }

  emptyState.classList.add('hidden');

  // Build HTML for each card
  expenseList.innerHTML = expenses
    .map((exp, index) => {
      const icon  = CATEGORY_ICONS[exp.category] || '📦';
      const color = CATEGORY_COLORS[exp.category] || CATEGORY_COLORS.Others;
      const formattedDate = new Date(exp.date).toLocaleDateString('en-IN', {
        day:   'numeric',
        month: 'short',
        year:  'numeric',
      });

      return `
        <div class="glass-card expense-card p-5 flex flex-col gap-3"
             style="animation-delay:${index * 0.05}s"
             data-id="${exp.id}">
          <!-- Top: icon + name + delete -->
          <div class="flex items-start justify-between">
            <div class="flex items-center gap-3">
              <span class="flex-shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br ${color}
                           flex items-center justify-center text-lg shadow-md">${icon}</span>
              <div>
                <p class="font-semibold text-white text-sm leading-tight">${escapeHTML(exp.name)}</p>
                <p class="text-xs text-gray-400 mt-0.5">${exp.category}</p>
              </div>
            </div>
            <button class="btn-delete" onclick="deleteExpense('${exp.id}')" aria-label="Delete expense">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24"
                   stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round"
                      d="m19 7-.867 12.142A2 2 0 0 1 16.138 21H7.862a2 2 0 0 1-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
          <!-- Bottom: amount + date -->
          <div class="flex items-center justify-between text-sm">
            <span class="text-white font-bold text-base">₹${exp.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            <span class="text-gray-500 text-xs">${formattedDate}</span>
          </div>
        </div>`;
    })
    .join('');
}

// ──────────────────────────
//  Summary & Breakdown
// ──────────────────────────

/**
 * Recalculate totals, remaining balance, and category breakdown.
 * Updates the DOM without page reload (real-time).
 */
function updateSummary() {
  const expenses = loadExpenses();
  const budget   = loadBudget();

  // --- Total spending ---
  const total = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  totalExpensesEl.textContent = `₹${total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

  // --- Remaining balance ---
  if (budget > 0) {
    const balance = budget - total;
    remainingBalEl.textContent = `₹${Math.abs(balance).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

    // Color-code: green if positive, red if overspent
    remainingBalEl.className = 'text-2xl font-bold mt-0.5 ' +
      (balance > 0 ? 'balance-positive' : balance < 0 ? 'balance-negative' : 'balance-neutral');

    if (balance < 0) {
      remainingBalEl.textContent = '−₹' + Math.abs(balance).toLocaleString('en-IN', { minimumFractionDigits: 2 });
    }
  } else {
    remainingBalEl.textContent = '₹0.00';
    remainingBalEl.className = 'text-2xl font-bold mt-0.5 balance-neutral';
  }

  // Populate budget input with stored value
  if (budget > 0 && !budgetInput.value) {
    budgetInput.value = budget;
  }

  // --- Per-category totals ---
  const categoryTotals = {};
  expenses.forEach((exp) => {
    categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + exp.amount;
  });

  // --- Highest category ---
  const categories = Object.entries(categoryTotals);
  if (categories.length > 0) {
    const [highCat] = categories.reduce((a, b) => (b[1] > a[1] ? b : a));
    const icon = CATEGORY_ICONS[highCat] || '📦';
    highestCategoryEl.textContent = `${icon} ${highCat}`;
  } else {
    highestCategoryEl.textContent = '—';
  }

  // --- Category breakdown bars ---
  if (categories.length === 0) {
    categoryBreakdown.innerHTML = '<p class="text-gray-500 text-sm italic">No data yet.</p>';
    return;
  }

  const maxCatVal = Math.max(...categories.map(([, v]) => v));

  categoryBreakdown.innerHTML = categories
    .sort((a, b) => b[1] - a[1])
    .map(([cat, val]) => {
      const icon    = CATEGORY_ICONS[cat] || '📦';
      const percent = ((val / maxCatVal) * 100).toFixed(0);
      return `
        <div class="flex items-center gap-3">
          <span class="w-6 text-center text-base">${icon}</span>
          <span class="w-24 text-sm text-gray-300 font-medium truncate">${cat}</span>
          <div class="flex-1 category-bar-track">
            <div class="category-bar-fill" style="width:${percent}%"></div>
          </div>
          <span class="w-24 text-right text-sm font-semibold text-gray-200">
            ₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </span>
        </div>`;
    })
    .join('');
}

// ──────────────────────────
//  Utility Helpers
// ──────────────────────────

/**
 * Escape HTML to prevent XSS from user-provided strings.
 * @param {string} str
 * @returns {string}
 */
function escapeHTML(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

/**
 * Default the date input to today's date.
 */
function setDefaultDate() {
  const today = new Date();
  const yyyy  = today.getFullYear();
  const mm    = String(today.getMonth() + 1).padStart(2, '0');
  const dd    = String(today.getDate()).padStart(2, '0');
  dateInput.value = `${yyyy}-${mm}-${dd}`;
}

// ──────────────────────────
//  Event Listeners & Init
// ──────────────────────────

// Form submit → add expense
expenseForm.addEventListener('submit', addExpense);

// Budget button → save & recalculate
setBudgetBtn.addEventListener('click', handleSetBudget);

// Also allow Enter key inside budget input
budgetInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    handleSetBudget();
  }
});

// Initial render on page load
document.addEventListener('DOMContentLoaded', () => {
  setDefaultDate();
  renderExpenses();
  updateSummary();
});
