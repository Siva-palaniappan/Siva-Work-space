<template>
  <div class="page-wrap">
    <div class="phone">
      <div class="header">
        <div class="header-top">
          <div>
            <p class="eyebrow">{{ periodLabel }}</p>
            <h1>Expenses</h1>
          </div>
          <div class="icon-badge"><i class="mdi mdi-feather" /></div>
        </div>
        <div class="header-total">
          <p>Total spent</p>
          <p>{{ formatCurrency(entriesTotal) }}</p>
        </div>
        <div class="header-stats">
          <div class="stat-card">
            <span class="stat-label"><i class="mdi mdi-arrow-down-circle-outline" />Income</span>
            <span class="stat-value">{{ formatCurrency(incomeTotal) }}</span>
          </div>
          <div class="stat-card">
            <span class="stat-label"><i class="mdi mdi-piggy-bank-outline" />Savings</span>
            <span :class="['stat-value', { negative: savings < 0 }]">{{ formatCurrency(savings) }}</span>
          </div>
        </div>
      </div>

      <div class="main-tabs">
        <button :class="['main-tab', { active: mainTab === 'expenses' }]" @click="switchMainTab('expenses')">
          <i class="mdi mdi-receipt-text-outline" />Expenses
        </button>
        <button :class="['main-tab', { active: mainTab === 'income' }]" @click="switchMainTab('income')">
          <i class="mdi mdi-cash-plus" />Income
        </button>
        <button :class="['main-tab', { active: mainTab === 'categories' }]" @click="switchMainTab('categories')">
          <i class="mdi mdi-shape-outline" />Categories
        </button>
      </div>

      <v-alert v-if="errorMessage" type="error" density="compact" class="mx-4 mt-3" variant="tonal">
        {{ errorMessage }}
      </v-alert>

      <!-- Month filter (shared by Expenses + Income) -->
      <div v-if="mainTab !== 'categories'" class="date-filters month-row">
        <label class="date-field month-field">
          <i class="mdi mdi-calendar-month-outline" />
          <select v-model="selectedMonth" aria-label="Select month" @change="onMonthSelect">
            <option v-for="m in monthOptions" :key="m.value" :value="m.value">{{ m.label }}</option>
          </select>
        </label>
        <button class="clear-btn" aria-label="Reset to this month" :disabled="isDefaultMonthRange" @click="clearDateFilter">
          <i class="mdi mdi-close" />
        </button>

        <template v-if="mainTab === 'expenses'">
          <v-menu location="bottom end">
            <template #activator="{ props: menuProps }">
              <button v-bind="menuProps" class="icon-btn" aria-label="Filter expenses">
                <i class="mdi mdi-filter-variant" />
              </button>
            </template>
            <v-list density="compact" class="filter-menu">
              <v-list-subheader>View expenses</v-list-subheader>
              <v-list-item
                prepend-icon="mdi-shape-outline"
                title="By expense category"
                :active="expenseGroupBy === 'category'"
                color="success"
                @click="setGroupBy('category')"
              />
              <v-list-item
                prepend-icon="mdi-calendar-month"
                title="By date"
                :active="expenseGroupBy === 'date'"
                color="success"
                @click="setGroupBy('date')"
              />
            </v-list>
          </v-menu>
          <button class="icon-btn icon-btn-solid" aria-label="Add expense" @click="openAddDialog()">
            <i class="mdi mdi-plus" />
          </button>
        </template>
        <button v-else class="icon-btn icon-btn-solid" aria-label="Add income" @click="openAddIncomeDialog">
          <i class="mdi mdi-plus" />
        </button>
      </div>

      <!-- ================= Expenses tab ================= -->
      <template v-if="mainTab === 'expenses'">
        <div class="date-filters">
          <label class="date-field">
            <i class="mdi mdi-calendar-blank" />
            <input v-model="dateFrom" type="date" aria-label="From date">
          </label>
          <label class="date-field">
            <i class="mdi mdi-calendar-blank" />
            <input v-model="dateTo" type="date" aria-label="To date">
          </label>
          <button class="apply-btn" :disabled="!dateFrom || !dateTo" @click="applyDateFilter">
            Apply
          </button>
        </div>

        <div class="view-edit-row">
          <span class="group-label">
            <i :class="'mdi ' + (expenseGroupBy === 'date' ? 'mdi-calendar-month' : 'mdi-shape-outline')" />
            {{ expenseGroupBy === 'date' ? 'By date' : 'By category' }}
          </span>
          <div v-if="expenseGroupBy === 'date'" class="segmented">
            <button :class="{ active: dateViewMode === 'view' }" @click="dateViewMode = 'view'">
              <i class="mdi mdi-eye-outline" />View
            </button>
            <button :class="{ active: dateViewMode === 'edit' }" @click="dateViewMode = 'edit'">
              <i class="mdi mdi-pencil-outline" />Edit
            </button>
          </div>
        </div>

        <div class="list">
          <!-- By date -->
          <template v-if="expenseGroupBy === 'date'">
            <template v-if="entriesByDate.length">
              <template v-for="group in entriesByDate" :key="group.date">
                <div class="date-divider">
                  <span>{{ formatDate(group.date) }}</span>
                  <div class="rule" />
                  <span>{{ formatCurrency(group.total) }}</span>
                </div>
                <div
                  v-for="item in group.entries"
                  :key="item.expenseid"
                  class="expense-row"
                  :class="{ 'edit-mode': dateViewMode === 'edit' }"
                >
                  <div
                    class="cat-icon"
                    :style="{ background: categoryStyle(item.category).bg, color: categoryStyle(item.category).color }"
                  >
                    <i :class="'mdi ' + categoryStyle(item.category).icon" />
                  </div>
                  <div class="expense-info">
                    <p class="name">{{ item.category }}</p>
                    <p v-if="item.description" class="note">{{ item.description }}</p>
                  </div>
                  <div class="expense-amount">{{ formatCurrency(item.amount) }}</div>
                  <div v-if="dateViewMode === 'edit'" class="row-actions">
                    <v-btn
                      icon="mdi-pencil"
                      variant="text"
                      size="small"
                      class="edit-icon"
                      :disabled="deletingExpenseId === item.expenseid"
                      aria-label="Edit expense"
                      @click="openEditDialog(item)"
                    />
                    <v-btn
                      icon="mdi-trash-can-outline"
                      variant="text"
                      size="small"
                      class="delete-icon"
                      :loading="deletingExpenseId === item.expenseid"
                      :disabled="deletingExpenseId === item.expenseid"
                      aria-label="Delete expense"
                      @click="onDeleteExpense(item)"
                    />
                  </div>
                </div>
              </template>

              <div class="total-bar">
                <span>{{ isDefaultMonthRange ? 'Total, this month' : 'Total, selected range' }}</span>
                <span>{{ formatCurrency(entriesTotal) }}</span>
              </div>
            </template>
            <p v-else class="empty-note">No expenses recorded yet. Tap + to add one.</p>
          </template>

          <!-- By category -->
          <template v-else>
            <template v-if="selectedTotalCatId">
              <div class="cat-detail-header">
                <button class="back-btn" @click="selectedTotalCatId = null">
                  <i class="mdi mdi-arrow-left" />Back
                </button>
                <span class="cat-detail-title">{{ selectedTotalCategory?.category }}</span>
              </div>

              <template v-if="categoryEntries.length">
                <div v-for="item in categoryEntries" :key="item.expenseid" class="expense-row">
                  <div
                    class="cat-icon"
                    :style="{ background: categoryStyle(item.category).bg, color: categoryStyle(item.category).color }"
                  >
                    <i :class="'mdi ' + categoryStyle(item.category).icon" />
                  </div>
                  <div class="expense-info">
                    <p class="name">{{ formatDate(item.dateofexpense) }}</p>
                    <p v-if="item.description" class="note">{{ item.description }}</p>
                  </div>
                  <div class="expense-amount">{{ formatCurrency(item.amount) }}</div>
                </div>

                <div class="total-bar">
                  <span>{{ isDefaultMonthRange ? 'Total, this month' : 'Total, selected range' }}</span>
                  <span>{{ formatCurrency(categoryEntriesTotal) }}</span>
                </div>
              </template>
              <p v-else class="empty-note">No expenses recorded for this category.</p>
            </template>

            <template v-else>
              <div v-if="totals.length">
                <div
                  v-for="item in sortedTotals"
                  :key="item.catid"
                  class="expense-row expense-row-clickable"
                  @click="selectedTotalCatId = item.catid"
                >
                  <div
                    class="cat-icon"
                    :style="{ background: categoryStyle(item.category).bg, color: categoryStyle(item.category).color }"
                  >
                    <i :class="'mdi ' + categoryStyle(item.category).icon" />
                  </div>
                  <div class="expense-info">
                    <p class="name">{{ item.category }}</p>
                    <div v-if="item.budget && isMonthAlignedRange" class="budget-bar-wrap">
                      <div class="budget-bar">
                        <div
                          class="budget-bar-fill"
                          :style="{ width: budgetPercent(item) + '%', background: budgetBarColor(item) }"
                        />
                      </div>
                      <span class="budget-caption">
                        {{ formatCurrency(item.monthSpent) }} / {{ formatCurrency(item.budget) }} this month
                      </span>
                    </div>
                  </div>
                  <div class="expense-amount">{{ formatCurrency(item.amount) }}</div>
                </div>
              </div>
              <p v-else class="empty-note">No categories yet.</p>

              <div v-if="totals.length" class="total-bar">
                <span>Total</span>
                <span>{{ formatCurrency(categoriesTotal) }}</span>
              </div>
            </template>
          </template>
        </div>
      </template>

      <!-- ================= Income tab ================= -->
      <template v-else-if="mainTab === 'income'">
        <div class="list">
          <p v-if="incomeLoading && !incomeEntries.length" class="empty-note">Loading income…</p>
          <template v-else-if="incomeEntries.length">
            <div
              v-for="item in incomeEntries"
              :key="item.incomeid"
              class="expense-row expense-row-clickable"
              @click="openEditIncomeDialog(item)"
            >
              <div class="cat-icon income-icon">
                <i :class="'mdi ' + incomeIcon(item.source)" />
              </div>
              <div class="expense-info">
                <p class="name">{{ item.source }}</p>
                <p class="note">{{ formatDate(item.dateofincome) }}<template v-if="item.description"> · {{ item.description }}</template></p>
              </div>
              <div class="expense-amount income-amount">+{{ formatCurrency(item.amount) }}</div>
            </div>

            <div class="total-bar">
              <span>{{ isDefaultMonthRange ? 'Income, this month' : 'Income, selected range' }}</span>
              <span>{{ formatCurrency(incomeTotal) }}</span>
            </div>
          </template>
          <p v-else class="empty-note">No income recorded for this period. Tap + to add one.</p>
        </div>
      </template>

      <!-- ================= Categories tab ================= -->
      <template v-else>
        <div class="cat-form">
          <input v-model="newCategory" type="text" class="cat-input" placeholder="Name" @keyup.enter="onAddCategory">
          <input v-model="newBudget" type="number" class="cat-input" placeholder="Monthly budget" @keyup.enter="onAddCategory">
          <v-btn class="cat-add-btn" :loading="addingCategory" :disabled="addingCategory" @click="onAddCategory">
            Add
          </v-btn>
        </div>

        <div class="cat-list">
          <div v-for="cat in categories" :key="cat.catid" class="cat-row">
            <div
              class="cat-icon"
              :style="{ background: categoryStyle(cat.category).bg, color: categoryStyle(cat.category).color }"
            >
              <i :class="'mdi ' + categoryStyle(cat.category).icon" />
            </div>
            <div class="cat-row-main">
              <p class="cat-row-name">{{ cat.category }}</p>
              <p class="cat-row-sub">Created on {{ formatDate(cat.createdon) }}</p>
              <p class="cat-row-sub">
                Budget: {{ cat.budget != null ? `${formatCurrency(cat.budget)}/month` : 'Not set' }}
              </p>
            </div>
            <div class="cat-row-actions">
              <v-btn icon="mdi-pencil-outline" variant="text" size="small" @click="openEditCategoryDialog(cat)" />
              <v-btn icon="mdi-trash-can-outline" variant="text" size="small" color="error" @click="onDeleteCategory(cat)" />
            </div>
          </div>
          <p v-if="!categories.length" class="empty-note">No categories yet. Add one above.</p>
        </div>
      </template>
    </div>

    <!-- Add / Edit expense popup -->
    <v-dialog v-model="dialogOpen" max-width="380">
      <div class="modal-card">
        <div class="modal-header">
          <span
            class="modal-cat-icon"
            :style="{ background: modalCategoryStyle.bg, color: modalCategoryStyle.color }"
          >
            <i :class="'mdi ' + modalCategoryStyle.icon" />
          </span>
          <div class="modal-header-text">
            <p class="modal-title">{{ editingEntry ? 'Edit Expense' : 'Add Expense' }}</p>
            <select v-model="selectedCatId" class="modal-select modal-select-inline" aria-label="Category">
              <option v-for="cat in categories" :key="cat.catid" :value="cat.catid">{{ cat.category }}</option>
            </select>
          </div>
        </div>

        <label class="modal-label">Amount</label>
        <div class="amount-field">
          <span class="currency-sign">₹</span>
          <input
            v-model="amount"
            type="number"
            class="amount-input"
            autofocus
            @keyup.enter="onSubmitExpense"
          >
        </div>

        <label class="modal-label">Date</label>
        <input v-model="expenseDate" type="date" class="modal-input">

        <label class="modal-label">Description (optional)</label>
        <textarea v-model="description" class="modal-textarea" rows="2" placeholder="Add a note..." />

        <div class="modal-actions">
          <v-btn
            class="modal-btn solid"
            :loading="submittingExpense"
            :disabled="submittingExpense"
            @click="onSubmitExpense"
          >
            Save Expense
          </v-btn>
          <v-btn class="modal-btn ghost" variant="text" :disabled="submittingExpense" @click="dialogOpen = false">
            Cancel
          </v-btn>
        </div>
      </div>
    </v-dialog>

    <!-- Add / Edit income popup -->
    <v-dialog v-model="incomeDialogOpen" max-width="380">
      <div class="modal-card">
        <div class="modal-header">
          <span class="modal-cat-icon income-icon">
            <i :class="'mdi ' + incomeIcon(incomeSource)" />
          </span>
          <div class="modal-header-text">
            <p class="modal-title">{{ editingIncome ? 'Edit Income' : 'Add Income' }}</p>
            <p class="modal-category">{{ incomeSource || 'Choose a source' }}</p>
          </div>
        </div>

        <v-alert v-if="incomeFormError" type="error" density="compact" variant="tonal" class="mb-2">
          {{ incomeFormError }}
        </v-alert>

        <label class="modal-label">Source</label>
        <input v-model="incomeSource" list="income-sources" class="modal-input" placeholder="e.g. Salary">
        <datalist id="income-sources">
          <option v-for="s in INCOME_SOURCES" :key="s" :value="s" />
        </datalist>

        <label class="modal-label">Amount</label>
        <div class="amount-field">
          <span class="currency-sign">₹</span>
          <input v-model="incomeAmount" type="number" class="amount-input" @keyup.enter="onSubmitIncome">
        </div>

        <label class="modal-label">Date</label>
        <input v-model="incomeDate" type="date" class="modal-input">

        <label class="modal-label">Description (optional)</label>
        <textarea v-model="incomeDescription" class="modal-textarea" rows="2" placeholder="Add a note..." />

        <div class="modal-actions">
          <v-btn
            class="modal-btn solid"
            :loading="submittingIncome"
            :disabled="submittingIncome || deletingIncome"
            @click="onSubmitIncome"
          >
            Save Income
          </v-btn>
          <v-btn
            v-if="editingIncome"
            class="modal-btn danger"
            variant="text"
            :loading="deletingIncome"
            :disabled="submittingIncome || deletingIncome"
            @click="onDeleteIncome"
          >
            Delete
          </v-btn>
          <v-btn
            class="modal-btn ghost"
            variant="text"
            :disabled="submittingIncome || deletingIncome"
            @click="incomeDialogOpen = false"
          >
            Cancel
          </v-btn>
        </div>
      </div>
    </v-dialog>

    <!-- Edit category popup -->
    <v-dialog v-model="editCategoryDialogOpen" max-width="360">
      <v-card class="pa-4 rounded-xl">
        <v-card-title>Edit Category</v-card-title>
        <v-card-text>
          <v-alert type="warning" density="compact" variant="tonal" class="mb-4">
            If you edit or delete a category, all data associated with that category will also be updated or deleted.
            Please be careful before performing this operation.
          </v-alert>

          <v-text-field
            v-model="editCategoryName"
            label="Category Name"
            variant="outlined"
            class="mb-2"
            clearable
          />
          <v-text-field
            v-model="editCategoryBudget"
            label="Monthly Budget"
            type="number"
            variant="outlined"
            hint="Leave blank to remove the budget"
            persistent-hint
            clearable
            @keyup.enter="onSaveCategoryEdit"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" :disabled="savingCategoryEdit" @click="editCategoryDialogOpen = false">Cancel</v-btn>
          <v-btn color="primary" :loading="savingCategoryEdit" :disabled="savingCategoryEdit" @click="onSaveCategoryEdit">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Delete category popup -->
    <v-dialog v-model="deleteCategoryDialogOpen" max-width="360">
      <v-card class="pa-4 rounded-xl">
        <v-card-title>Delete Category</v-card-title>
        <v-card-text>
          <v-alert type="warning" density="compact" variant="tonal" class="mb-4">
            If you edit or delete a category, all data associated with that category will also be updated or deleted.
            Please be careful before performing this operation.
          </v-alert>
          <p>
            Delete <b>{{ deleteCategoryTarget?.category }}</b> and every expense recorded under it? This cannot be undone.
          </p>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" :disabled="deletingCategory" @click="deleteCategoryDialogOpen = false">Cancel</v-btn>
          <v-btn color="error" :loading="deletingCategory" :disabled="deletingCategory" @click="onConfirmDeleteCategory">Delete</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <BottomNav active="none" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { formatDate } from '~/composables/useFormatDate'
import { categoryStyle } from '~/composables/useCategoryStyle'

definePageMeta({ layout: 'auth' })

interface Category {
  catid: string
  category: string
  createdon: string
  userid: string
  budget: number | null
}

interface ExpenseEntry {
  expenseid: string
  catid: string
  category: string
  amount: number
  description: string
  dateofexpense: string
}

interface ExpenseTotal {
  catid: string
  category: string
  amount: number
  budget: number | null
  monthSpent: number
}

interface DateGroup {
  date: string
  entries: ExpenseEntry[]
  total: number
}

interface IncomeEntry {
  incomeid: string
  source: string
  amount: number
  description: string
  dateofincome: string
}

type MainTab = 'expenses' | 'income' | 'categories'
type GroupBy = 'date' | 'category'

const router = useRouter()
const route = useRoute()
const queryTab = typeof route.query.tab === 'string' ? route.query.tab : ''
// Map current and legacy ?tab= values (category, total, byDate, add) onto the new layout.
const mainTab = ref<MainTab>(
  queryTab === 'category' || queryTab === 'categories' ? 'categories' : queryTab === 'income' ? 'income' : 'expenses'
)
const expenseGroupBy = ref<GroupBy>(queryTab === 'total' ? 'category' : 'date')
const categories = ref<Category[]>([])
const entries = ref<ExpenseEntry[]>([])
const totals = ref<ExpenseTotal[]>([])
const errorMessage = ref('')

const selectedTotalCatId = ref<string | null>(null)

const dialogOpen = ref(false)
const editingEntry = ref<ExpenseEntry | null>(null)
const selectedCatId = ref('')
const amount = ref('')
const expenseDate = ref('')
const description = ref('')
const submittingExpense = ref(false)
const deletingExpenseId = ref<string | null>(null)

const pad = (n: number) => String(n).padStart(2, '0')
const formatYMD = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const monthValue = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
const currentMonthRange = () => {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0)
  return { start: formatYMD(start), end: formatYMD(end) }
}
const monthRangeFor = (value: string) => {
  const [y, m] = value.split('-').map(Number)
  const start = new Date(y, m - 1, 1)
  const end = new Date(y, m, 0)
  return { start: formatYMD(start), end: formatYMD(end) }
}

const monthOptions = computed(() => {
  const now = new Date()
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    return {
      value: monthValue(d),
      label: i === 0 ? 'This month' : d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
    }
  })
})

const { start: defaultFrom, end: defaultTo } = currentMonthRange()
const dateFrom = ref(defaultFrom)
const dateTo = ref(defaultTo)
const appliedFrom = ref(defaultFrom)
const appliedTo = ref(defaultTo)
const selectedMonth = ref(monthValue(new Date()))
const dateViewMode = ref<'view' | 'edit'>('view')

const newCategory = ref('')
const newBudget = ref('')
const addingCategory = ref(false)

const editCategoryDialogOpen = ref(false)
const editCategoryTarget = ref<Category | null>(null)
const editCategoryName = ref('')
const editCategoryBudget = ref('')
const savingCategoryEdit = ref(false)

const deleteCategoryDialogOpen = ref(false)
const deleteCategoryTarget = ref<Category | null>(null)
const deletingCategory = ref(false)

let userid = ''

const entriesTotal = computed(() => entries.value.reduce((sum, e) => sum + e.amount, 0))
const categoriesTotal = computed(() => totals.value.reduce((sum, t) => sum + t.amount, 0))

const sortedTotals = computed(() =>
  [...totals.value].sort((a, b) => (b.budget ? 1 : 0) - (a.budget ? 1 : 0))
)

const selectedTotalCategory = computed(() =>
  totals.value.find(t => t.catid === selectedTotalCatId.value) || null
)
const categoryEntries = computed(() =>
  entries.value.filter(e => e.catid === selectedTotalCatId.value)
)
const categoryEntriesTotal = computed(() => categoryEntries.value.reduce((sum, e) => sum + e.amount, 0))
const isDefaultMonthRange = computed(() => {
  const { start, end } = currentMonthRange()
  return appliedFrom.value === start && appliedTo.value === end
})

const isMonthAlignedRange = computed(() => {
  if (!appliedFrom.value || !appliedTo.value) return false
  const [y, m, d] = appliedFrom.value.split('-').map(Number)
  if (d !== 1) return false
  const { start, end } = monthRangeFor(`${y}-${pad(m)}`)
  return appliedFrom.value === start && appliedTo.value === end
})

const entriesByDate = computed<DateGroup[]>(() => {
  const groups = new Map<string, ExpenseEntry[]>()
  for (const entry of entries.value) {
    if (!groups.has(entry.dateofexpense)) groups.set(entry.dateofexpense, [])
    groups.get(entry.dateofexpense)!.push(entry)
  }
  return Array.from(groups.entries()).map(([date, list]) => ({
    date,
    entries: list,
    total: list.reduce((sum, e) => sum + e.amount, 0),
  }))
})

const periodLabel = computed(() => {
  if (isDefaultMonthRange.value) return 'This month'
  if (isMonthAlignedRange.value) {
    const [y, m] = appliedFrom.value.split('-').map(Number)
    return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  }
  return 'Selected range'
})

const INCOME_SOURCES = ['Salary', 'Freelance', 'Business', 'Interest', 'Rental', 'Investment', 'Gift', 'Other']
const INCOME_ICONS: Record<string, string> = {
  salary: 'mdi-briefcase-outline',
  freelance: 'mdi-laptop',
  business: 'mdi-storefront-outline',
  interest: 'mdi-bank-outline',
  rental: 'mdi-home-city-outline',
  investment: 'mdi-chart-line',
  gift: 'mdi-gift-outline',
}
const incomeIcon = (source: string) => INCOME_ICONS[source.trim().toLowerCase()] || 'mdi-cash'

const incomeEntries = ref<IncomeEntry[]>([])
const incomeLoading = ref(false)
const incomeTotal = computed(() => incomeEntries.value.reduce((sum, e) => sum + e.amount, 0))
const savings = computed(() => incomeTotal.value - entriesTotal.value)

const incomeDialogOpen = ref(false)
const editingIncome = ref<IncomeEntry | null>(null)
const incomeSource = ref('')
const incomeAmount = ref('')
const incomeDate = ref('')
const incomeDescription = ref('')
const incomeFormError = ref('')
const submittingIncome = ref(false)
const deletingIncome = ref(false)

const todayStr = () => formatYMD(new Date())

const formatCurrency = (value: number) => `₹${value.toFixed(2)}`

const activeCategory = computed<Category | null>(() =>
  categories.value.find(c => c.catid === selectedCatId.value) || null
)

const modalCategoryStyle = computed(() => categoryStyle(activeCategory.value?.category || ''))

const budgetPercent = (item: ExpenseTotal) => {
  if (!item.budget) return 0
  return Math.min(100, (item.monthSpent / item.budget) * 100)
}

const budgetBarColor = (item: ExpenseTotal) => {
  if (!item.budget) return 'var(--green-400)'
  const ratio = item.monthSpent / item.budget
  if (ratio >= 1) return '#b23a3a'
  if (ratio >= 0.8) return 'var(--amber-200)'
  return 'var(--green-400)'
}

const loadCategories = async () => {
  categories.value = await $fetch('/categories', { query: { userid } })
}

const onAddCategory = async () => {
  errorMessage.value = ''
  const category = newCategory.value.trim()
  if (!category) return

  addingCategory.value = true
  try {
    await $fetch('/categories', {
      method: 'POST',
      body: { userid, category, budget: newBudget.value || null },
    })
    newCategory.value = ''
    newBudget.value = ''
    await loadCategories()
  } catch (err: any) {
    errorMessage.value = err?.data?.statusMessage || 'Failed to add category'
  } finally {
    addingCategory.value = false
  }
}

const openEditCategoryDialog = (cat: Category) => {
  editCategoryTarget.value = cat
  editCategoryName.value = cat.category
  editCategoryBudget.value = cat.budget != null ? String(cat.budget) : ''
  errorMessage.value = ''
  editCategoryDialogOpen.value = true
}

const onSaveCategoryEdit = async () => {
  if (!editCategoryTarget.value) return

  errorMessage.value = ''
  savingCategoryEdit.value = true
  try {
    await $fetch('/categories', {
      method: 'PUT',
      body: {
        userid,
        catid: editCategoryTarget.value.catid,
        category: editCategoryName.value.trim(),
        budget: editCategoryBudget.value || null,
      },
    })
    editCategoryDialogOpen.value = false
    await Promise.all([loadCategories(), loadExpenses()])
  } catch (err: any) {
    errorMessage.value = err?.data?.statusMessage || 'Failed to update category'
  } finally {
    savingCategoryEdit.value = false
  }
}

const onDeleteCategory = (cat: Category) => {
  deleteCategoryTarget.value = cat
  errorMessage.value = ''
  deleteCategoryDialogOpen.value = true
}

const onConfirmDeleteCategory = async () => {
  if (!deleteCategoryTarget.value) return

  errorMessage.value = ''
  deletingCategory.value = true
  try {
    await $fetch('/categories', {
      method: 'DELETE',
      query: { userid, catid: deleteCategoryTarget.value.catid },
    })
    deleteCategoryDialogOpen.value = false
    await Promise.all([loadCategories(), loadExpenses()])
  } catch (err: any) {
    errorMessage.value = err?.data?.statusMessage || 'Failed to delete category'
  } finally {
    deletingCategory.value = false
  }
}

const loadExpenses = async () => {
  const query: Record<string, string> = { userid, from: appliedFrom.value, to: appliedTo.value }

  const data = await $fetch('/expenses', { query })
  entries.value = data.entries
  totals.value = data.totals
}

const loadIncome = async () => {
  incomeLoading.value = true
  try {
    const data = await $fetch<{ entries: IncomeEntry[] }>('/income', {
      query: { userid, from: appliedFrom.value, to: appliedTo.value },
    })
    incomeEntries.value = data.entries
  } catch (err: any) {
    incomeEntries.value = []
    errorMessage.value = err?.data?.statusMessage || 'Failed to load income'
  } finally {
    incomeLoading.value = false
  }
}

const openAddIncomeDialog = () => {
  editingIncome.value = null
  incomeSource.value = 'Salary'
  incomeAmount.value = ''
  incomeDate.value = todayStr()
  incomeDescription.value = ''
  incomeFormError.value = ''
  incomeDialogOpen.value = true
}

const openEditIncomeDialog = (entry: IncomeEntry) => {
  editingIncome.value = entry
  incomeSource.value = entry.source
  incomeAmount.value = String(entry.amount)
  incomeDate.value = entry.dateofincome
  incomeDescription.value = entry.description
  incomeFormError.value = ''
  incomeDialogOpen.value = true
}

const onSubmitIncome = async () => {
  incomeFormError.value = ''
  const source = incomeSource.value.trim()
  const value = Number(incomeAmount.value)

  if (!source) {
    incomeFormError.value = 'Please enter a source.'
    return
  }
  if (!Number.isFinite(value) || value <= 0) {
    incomeFormError.value = 'Enter a valid amount.'
    return
  }
  if (!incomeDate.value) {
    incomeFormError.value = 'Please choose a date.'
    return
  }

  const body = {
    userid,
    source,
    amount: value,
    dateofincome: incomeDate.value,
    description: incomeDescription.value,
  }

  submittingIncome.value = true
  try {
    if (editingIncome.value) {
      await $fetch('/income', { method: 'PUT', body: { ...body, incomeid: editingIncome.value.incomeid } })
    } else {
      await $fetch('/income', { method: 'POST', body })
    }
    incomeDialogOpen.value = false
    await loadIncome()
  } catch (err: any) {
    incomeFormError.value = err?.data?.statusMessage || 'Failed to save income'
  } finally {
    submittingIncome.value = false
  }
}

const onDeleteIncome = async () => {
  const entry = editingIncome.value
  if (!entry) return
  if (!confirm(`Delete this ${entry.source} income of ${formatCurrency(entry.amount)}?`)) return

  incomeFormError.value = ''
  deletingIncome.value = true
  try {
    await $fetch('/income', { method: 'DELETE', query: { userid, incomeid: entry.incomeid } })
    incomeDialogOpen.value = false
    await loadIncome()
  } catch (err: any) {
    incomeFormError.value = err?.data?.statusMessage || 'Failed to delete income'
  } finally {
    deletingIncome.value = false
  }
}

const applyDateFilter = () => {
  if (!userid) return
  if (dateFrom.value && dateTo.value && dateFrom.value > dateTo.value) {
    errorMessage.value = '"From" date must be before "To" date.'
    return
  }
  errorMessage.value = ''
  appliedFrom.value = dateFrom.value
  appliedTo.value = dateTo.value
  loadExpenses()
  loadIncome()
}

const onMonthSelect = () => {
  const { start, end } = monthRangeFor(selectedMonth.value)
  dateFrom.value = start
  dateTo.value = end
  applyDateFilter()
}

const clearDateFilter = () => {
  const { start, end } = currentMonthRange()
  dateFrom.value = start
  dateTo.value = end
  selectedMonth.value = monthValue(new Date())
  applyDateFilter()
}

const switchMainTab = (value: MainTab) => {
  mainTab.value = value
  selectedTotalCatId.value = null
  errorMessage.value = ''
}

const setGroupBy = (value: GroupBy) => {
  expenseGroupBy.value = value
  selectedTotalCatId.value = null
}

const openAddDialog = (cat?: Category) => {
  if (!categories.value.length) {
    errorMessage.value = 'Add a category first in the Categories tab.'
    return
  }
  const initial = cat || categories.value[0]
  editingEntry.value = null
  selectedCatId.value = initial.catid
  amount.value = ''
  expenseDate.value = todayStr()
  description.value = ''
  errorMessage.value = ''
  dialogOpen.value = true
}

const openEditDialog = (entry: ExpenseEntry) => {
  editingEntry.value = entry
  selectedCatId.value = entry.catid
  amount.value = String(entry.amount)
  expenseDate.value = entry.dateofexpense
  description.value = entry.description
  errorMessage.value = ''
  dialogOpen.value = true
}

const onSubmitExpense = async () => {
  errorMessage.value = ''
  const value = Number(amount.value)
  const catid = activeCategory.value?.catid

  if (!catid || !Number.isFinite(value) || value <= 0) {
    errorMessage.value = 'Enter a valid amount.'
    return
  }
  if (!expenseDate.value) {
    errorMessage.value = 'Please choose a date.'
    return
  }

  submittingExpense.value = true
  try {
    if (editingEntry.value) {
      await $fetch('/expenses', {
        method: 'PUT',
        body: {
          userid,
          expenseid: editingEntry.value.expenseid,
          catid,
          amount: value,
          dateofexpense: expenseDate.value,
          description: description.value,
        },
      })
    } else {
      await $fetch('/expenses', {
        method: 'POST',
        body: { userid, catid, amount: value, dateofexpense: expenseDate.value, description: description.value },
      })
    }
    dialogOpen.value = false
    await loadExpenses()
  } catch (err: any) {
    errorMessage.value = err?.data?.statusMessage || 'Failed to save expense'
  } finally {
    submittingExpense.value = false
  }
}

const onDeleteExpense = async (entry: ExpenseEntry) => {
  if (!confirm(`Delete this ${entry.category} expense of ${entry.amount}?`)) return

  errorMessage.value = ''
  deletingExpenseId.value = entry.expenseid
  try {
    await $fetch('/expenses', {
      method: 'DELETE',
      query: { userid, expenseid: entry.expenseid },
    })
    await loadExpenses()
  } catch (err: any) {
    errorMessage.value = err?.data?.statusMessage || 'Failed to delete expense'
  } finally {
    deletingExpenseId.value = null
  }
}

onMounted(async () => {
  userid = localStorage.getItem('spendnest_userid') || ''
  if (!userid) {
    router.push('/login')
    return
  }
  await Promise.all([loadCategories(), loadExpenses(), loadIncome()])
})
</script>

<style scoped>
.page-wrap {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px 12px 84px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}





.phone {
  width: 420px;
  max-width: 100%;
  background: #fff;
  border-radius: 20px;
  border: 1px solid var(--border);
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}



.cat-form {
  display: flex;
  gap: 8px;
  padding: 16px 20px 4px;
}

.cat-input {
  flex: 1;
  min-width: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 10px 12px;
  font-size: 13px;
  color: var(--text-primary);
  font-family: inherit;
  outline: none;
  background: var(--cream);
}

.cat-input:focus {
  border-color: var(--green-600);
}

.cat-add-btn {
  flex-shrink: 0;
  background: var(--green-600) !important;
  color: #fff !important;
  font-weight: 600;
  border-radius: var(--radius) !important;
}

.cat-list {
  padding: 12px 20px 20px;
}

.cat-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 0;
  border-top: 1px solid var(--border);
}

.cat-list .cat-row:first-child {
  border-top: none;
}

.cat-row-main {
  flex: 1;
  min-width: 0;
}

.cat-row-name {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--text-primary);
}

.cat-row-sub {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--text-muted);
}

.cat-row-actions {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.header {
  background: var(--green-600);
  padding: 20px 18px 16px;
}

.header-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.header-top .eyebrow {
  margin: 0;
  font-size: 12px;
  font-weight: 500;
  color: var(--green-100);
}

.header-top h1 {
  margin: 2px 0 0;
  font-size: 22px;
  font-weight: 600;
  color: #fff;
}

.icon-badge {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.15);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 19px;
}

.header-total {
  margin-top: 16px;
}

.header-total p:first-child {
  margin: 0;
  font-size: 13px;
  color: var(--green-100);
}

.header-total p:last-child {
  margin: 2px 0 0;
  font-size: 30px;
  font-weight: 600;
  color: #fff;
  font-variant-numeric: tabular-nums;
}

.header-stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 14px;
}

.stat-card {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.12);
}

.stat-label {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--green-100);
}

.stat-value {
  font-size: 17px;
  font-weight: 600;
  color: #fff;
  font-variant-numeric: tabular-nums;
}

.stat-value.negative {
  color: #ffb4a8;
}

.main-tabs {
  display: flex;
  border-bottom: 1px solid var(--border);
  padding: 0 8px;
}

.main-tab {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border: none;
  background: none;
  padding: 14px 0 12px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
  border-bottom: 2px solid transparent;
  cursor: pointer;
  transition: color 0.15s, border-color 0.15s;
}

.main-tab.active {
  color: var(--green-800);
  border-bottom-color: var(--green-600);
}

.icon-btn {
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: #fff;
  color: var(--text-secondary);
  font-size: 18px;
  cursor: pointer;
}

.icon-btn-solid {
  background: var(--green-600);
  border-color: var(--green-600);
  color: #fff;
}

.group-label {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-right: auto;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
}

.income-icon {
  background: var(--green-50);
  color: var(--green-800);
}

.expense-amount.income-amount {
  color: var(--green-800);
}





.date-filters {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 14px 14px 0;
}

.month-row {
  padding-top: 14px;
}

.month-field {
  flex: 1;
}

.month-field select {
  border: none;
  background: transparent;
  font-size: 12px;
  color: var(--text-primary);
  width: 100%;
  outline: none;
  font-family: inherit;
  cursor: pointer;
}

.apply-btn {
  flex-shrink: 0;
  border: none;
  border-radius: var(--radius);
  background: var(--green-600);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  padding: 8px 14px;
  cursor: pointer;
  white-space: nowrap;
}

.apply-btn:disabled {
  opacity: 0.4;
  cursor: default;
}

.date-field {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 7px 10px;
  font-size: 12px;
  color: var(--text-muted);
}

.date-field input {
  border: none;
  background: transparent;
  font-size: 12px;
  color: var(--text-primary);
  width: 100%;
  outline: none;
  font-family: inherit;
}

.clear-btn {
  background: none;
  border: none;
  color: var(--text-muted);
  font-size: 15px;
  cursor: pointer;
  display: flex;
}

.clear-btn:disabled {
  opacity: 0.4;
  cursor: default;
}

.view-edit-row {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 10px 14px 4px;
}

.segmented {
  display: flex;
  background: var(--cream);
  border-radius: var(--radius);
  padding: 3px;
  border: 1px solid var(--border);
}

.segmented button {
  border: none;
  background: transparent;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  padding: 6px 14px;
  color: var(--text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
  transition: background 0.15s, color 0.15s;
}

.segmented button.active {
  background: var(--green-50);
  color: var(--green-800);
}

.list {
  padding: 4px 14px 8px;
}

.empty-note {
  text-align: center;
  color: var(--text-muted);
  margin-top: 24px;
  font-size: 13px;
}

.date-divider {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 14px 0 8px;
}

.date-divider span:first-child {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-secondary);
  white-space: nowrap;
}

.date-divider .rule {
  flex: 1;
  height: 1px;
  background: var(--border);
}

.date-divider span:last-child {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.expense-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-top: 1px solid var(--border);
}

.expense-row-clickable {
  cursor: pointer;
}

.expense-row-clickable:hover {
  background: var(--green-50);
}

.cat-detail-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 0 10px;
}

.back-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  border: none;
  background: none;
  color: var(--green-800);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  padding: 4px 0;
}

.cat-detail-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-primary);
}

.date-divider + .expense-row {
  border-top: none;
}

.cat-icon {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 17px;
}

.expense-info {
  flex: 1;
  min-width: 0;
}

.expense-info .name {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.expense-info .note {
  margin: 1px 0 0;
  font-size: 12px;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.budget-bar-wrap {
  margin-top: 6px;
}

.budget-bar {
  height: 6px;
  border-radius: 4px;
  background: var(--border);
  overflow: hidden;
}

.budget-bar-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.2s ease;
}

.budget-caption {
  display: block;
  margin-top: 3px;
  font-size: 11px;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.expense-amount {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

.expense-row.edit-mode .expense-amount {
  display: none;
}

.row-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: 8px;
}

.row-actions button {
  border: none;
  background: none;
  cursor: pointer;
  font-size: 16px;
  display: flex;
  padding: 4px;
}

.row-actions .edit-icon {
  color: var(--green-600);
}

.row-actions .delete-icon {
  color: #b23a3a;
}

.total-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 18px;
  background: var(--green-50);
  margin: 12px 0;
  border-radius: 12px;
}

.total-bar span:first-child {
  font-size: 13px;
  font-weight: 500;
  color: var(--green-800);
}

.total-bar span:last-child {
  font-size: 17px;
  font-weight: 600;
  color: var(--green-800);
  font-variant-numeric: tabular-nums;
}





.modal-card {
  background: #fff;
  border-radius: 20px;
  padding: 24px;
  box-shadow: 0 20px 40px rgba(4, 52, 44, 0.18);
}

.modal-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
}

.modal-cat-icon {
  width: 46px;
  height: 46px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 21px;
  flex-shrink: 0;
}

.modal-header-text {
  min-width: 0;
}

.modal-title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  color: var(--text-primary);
}

.modal-category {
  margin: 2px 0 0;
  font-size: 13px;
  font-weight: 500;
  color: var(--green-800);
}

.modal-select-inline {
  margin-top: 2px;
  border: none;
  background: transparent;
  font-size: 13px;
  font-weight: 500;
  color: var(--green-800);
  padding: 0;
  cursor: pointer;
}

.modal-label {
  display: block;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: var(--text-muted);
  margin: 14px 0 6px;
}

.amount-field {
  display: flex;
  align-items: center;
  gap: 6px;
  border: 1.5px solid var(--green-100);
  border-radius: 12px;
  padding: 10px 14px;
  background: var(--green-50);
}

.currency-sign {
  font-size: 20px;
  font-weight: 700;
  color: var(--green-800);
}

.amount-input {
  flex: 1;
  border: none;
  background: transparent;
  outline: none;
  font-size: 22px;
  font-weight: 700;
  color: var(--green-800);
  font-family: inherit;
  min-width: 0;
}

.modal-input,
.modal-select,
.modal-textarea {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 9px 12px;
  font-size: 13px;
  color: var(--text-primary);
  font-family: inherit;
  outline: none;
  background: #fff;
  transition: border-color 0.15s;
}

.modal-input:focus,
.modal-select:focus,
.modal-textarea:focus,
.amount-field:focus-within {
  border-color: var(--green-600);
}

.modal-textarea {
  resize: vertical;
}

.modal-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 22px;
}

.modal-btn {
  border-radius: 12px;
  padding: 12px 16px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  width: 100%;
}

.modal-btn.danger {
  background: transparent;
  color: #b23a3a;
  border-color: #f0c9c9;
}

.modal-btn.ghost {
  background: transparent;
  color: var(--text-secondary);
  border-color: var(--border);
}

.modal-btn.solid {
  background: var(--green-600);
  color: #fff;
  box-shadow: 0 8px 16px rgba(15, 110, 86, 0.25);
}
</style>
