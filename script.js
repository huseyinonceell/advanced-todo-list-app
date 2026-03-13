const taskForm = document.getElementById('taskForm');
const titleInput = document.getElementById('title');
const descriptionInput = document.getElementById('description');
const dueDateInput = document.getElementById('dueDate');
const priorityInput = document.getElementById('priority');
const submitBtn = document.getElementById('submitBtn');

const taskList = document.getElementById('taskList');
const searchInput = document.getElementById('searchInput');
const filterStatus = document.getElementById('filterStatus');
const sortBy = document.getElementById('sortBy');

const totalCount = document.getElementById('totalCount');
const pendingCount = document.getElementById('pendingCount');
const doneCount = document.getElementById('doneCount');

const actionDock = document.getElementById('actionDock');
const completeBtn = document.getElementById('completeBtn');
const editBtn = document.getElementById('editBtn');
const deleteBtn = document.getElementById('deleteBtn');
const cancelSelectionBtn = document.getElementById('cancelSelectionBtn');

let tasks = JSON.parse(localStorage.getItem('advancedTasks') || '[]');
let selectedTaskId = null;
let editingTaskId = null;

function saveTasks() {
  localStorage.setItem('advancedTasks', JSON.stringify(tasks));
}

function formatDate(dateString) {
  if (!dateString) return 'Tarih belirtilmedi';
  const date = new Date(dateString + 'T00:00:00');
  return date.toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
}

function getPriorityLabel(priority) {
  return priority === 'high' ? 'Yüksek' : priority === 'medium' ? 'Orta' : 'Düşük';
}

function getRemainingText(dateString) {
  if (!dateString) return 'Son tarih yok';

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const due = new Date(dateString + 'T00:00:00');
  const diff = Math.round((due - today) / (1000 * 60 * 60 * 24));

  if (diff < 0) return `${Math.abs(diff)} gün gecikti`;
  if (diff === 0) return 'Bugün son gün';
  if (diff === 1) return 'Yarın son gün';
  return `${diff} gün kaldı`;
}

function updateStats() {
  totalCount.textContent = tasks.length;
  pendingCount.textContent = tasks.filter(task => !task.completed).length;
  doneCount.textContent = tasks.filter(task => task.completed).length;
}

function resetForm() {
  taskForm.reset();
  priorityInput.value = 'medium';
  editingTaskId = null;
  submitBtn.textContent = 'Görev Ekle';
}

function clearSelection() {
  selectedTaskId = null;
  actionDock.classList.remove('active');
  renderTasks();
}

function renderTasks() {
  const query = searchInput.value.trim().toLowerCase();
  const status = filterStatus.value;
  const sortMode = sortBy.value;

  let filtered = [...tasks].filter(task => {
    const matchesText = [task.title, task.description].join(' ').toLowerCase().includes(query);
    const matchesStatus = status === 'all' || (status === 'done' ? task.completed : !task.completed);
    return matchesText && matchesStatus;
  });

  filtered.sort((a, b) => {
    if (sortMode === 'oldest') return a.createdAt - b.createdAt;

    if (sortMode === 'dueSoon') {
      if (!a.dueDate && !b.dueDate) return b.createdAt - a.createdAt;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    }

    if (sortMode === 'priority') {
      const map = { high: 3, medium: 2, low: 1 };
      return map[b.priority] - map[a.priority] || b.createdAt - a.createdAt;
    }

    return b.createdAt - a.createdAt;
  });

  if (!filtered.length) {
    taskList.innerHTML = `
      <section class="empty">
        <h3 style="margin-top:0; color: var(--text);">Henüz gösterilecek görev yok</h3>
        <p style="margin:10px 0 0;">Yeni bir görev ekleyebilir veya arama/filtre seçeneklerini değiştirebilirsin.</p>
      </section>
    `;
    updateStats();
    return;
  }

  taskList.innerHTML = filtered.map(task => `
    <article class="task ${task.completed ? 'done' : ''} ${selectedTaskId === task.id ? 'selected' : ''}">
      <div class="task-main">
        <div class="radio-wrap">
          <input
            class="task-radio"
            type="radio"
            name="selectedTask"
            ${selectedTaskId === task.id ? 'checked' : ''}
            onchange="selectTask('${task.id}')"
            aria-label="Görevi seç"
          />
        </div>

        <div>
          <header class="task-title-row">
            <h3 class="task-title">${escapeHtml(task.title)}</h3>
            <span class="badge priority-${task.priority}">${getPriorityLabel(task.priority)}</span>
          </header>

          <p class="task-desc">${task.description ? escapeHtml(task.description) : 'Açıklama eklenmedi.'}</p>

          <footer class="meta">
            <span class="meta-chip">📅 ${formatDate(task.dueDate)}</span>
            <span class="meta-chip">⏳ ${getRemainingText(task.dueDate)}</span>
            <span class="meta-chip">🕒 ${new Date(task.createdAt).toLocaleDateString('tr-TR')}</span>
          </footer>
        </div>

        <div class="status ${task.completed ? 'complete' : 'pending'}" title="${task.completed ? 'Tamamlandı' : 'Bekliyor'}"></div>
      </div>
    </article>
  `).join('');

  updateStats();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

window.selectTask = function(id) {
  selectedTaskId = id;
  actionDock.classList.add('active');
  renderTasks();
};

taskForm.addEventListener('submit', function(e) {
  e.preventDefault();

  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();
  const dueDate = dueDateInput.value;
  const priority = priorityInput.value;

  if (!title) {
    titleInput.focus();
    return;
  }

  if (editingTaskId) {
    tasks = tasks.map(task =>
      task.id === editingTaskId
        ? { ...task, title, description, dueDate, priority }
        : task
    );
  } else {
    tasks.unshift({
      id: crypto.randomUUID(),
      title,
      description,
      dueDate,
      priority,
      completed: false,
      createdAt: Date.now()
    });
  }

  saveTasks();
  resetForm();
  renderTasks();
});

completeBtn.addEventListener('click', function() {
  if (!selectedTaskId) return;

  tasks = tasks.map(task =>
    task.id === selectedTaskId
      ? { ...task, completed: !task.completed }
      : task
  );

  saveTasks();
  renderTasks();
});

deleteBtn.addEventListener('click', function() {
  if (!selectedTaskId) return;

  tasks = tasks.filter(task => task.id !== selectedTaskId);
  saveTasks();
  clearSelection();
  resetForm();
});

editBtn.addEventListener('click', function() {
  if (!selectedTaskId) return;

  const task = tasks.find(item => item.id === selectedTaskId);
  if (!task) return;

  editingTaskId = task.id;
  titleInput.value = task.title;
  descriptionInput.value = task.description;
  dueDateInput.value = task.dueDate;
  priorityInput.value = task.priority;
  submitBtn.textContent = 'Görevi Güncelle';

  window.scrollTo({ top: 0, behavior: 'smooth' });
  titleInput.focus();
});

cancelSelectionBtn.addEventListener('click', clearSelection);
searchInput.addEventListener('input', renderTasks);
filterStatus.addEventListener('change', renderTasks);
sortBy.addEventListener('change', renderTasks);

renderTasks();