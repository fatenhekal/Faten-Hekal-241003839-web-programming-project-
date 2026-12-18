
let tasks = JSON.parse(localStorage.getItem('tasks')) || []; // get data stored in tasks  //parse to store task in array of oblect  || [] if no data return empty array
let currentFilter = 'all'; 
let dragId = null;

function save() {
  localStorage.setItem('tasks', JSON.stringify(tasks));
}

// Add Task
document.querySelector('#taskForm').addEventListener('submit', e => {
  e.preventDefault();

  let input = document.querySelector('#taskInput');
  if (!input.value.trim()) return;

  tasks.push({
    id: Date.now(),
    text: input.value.trim(),
    done: false,
    priority: document.querySelector('#prioritySelect').value,
    date: document.querySelector('#dateInput').value
  });

  input.value = '';
  document.querySelector('#dateInput').value = '';
  input.focus();

  save();
  render();
});

// Check Overdue Tasks
function isOverdue(task) {
  return !task.done && task.date &&
    new Date(task.date) < new Date().setHours(0, 0, 0, 0);
}

// Sort Tasks
function sortList(list) {
  let type = document.querySelector('#sortSelect').value;

  if (type === 'priority') {
    let order = { high: 3, medium: 2, low: 1 };
    list.sort((a, b) => order[b.priority] - order[a.priority]);
  }

  if (type === 'name')
    list.sort((a, b) => a.text.localeCompare(b.text));

  if (type === 'date')
    list.sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));

  return list;
}

// Display Tasks
function render() {
  let list = tasks.filter(t =>
    currentFilter === 'all' ||
    (currentFilter === 'done') === t.done
  );

  let search = document.querySelector('#searchInput').value.toLowerCase();
  list = sortList(list.filter(t => t.text.toLowerCase().includes(search)));

  let taskList = document.querySelector('#taskList');
  taskList.innerHTML = '';

  if (!list.length) {
    taskList.innerHTML = '<li class="empty">No tasks to show 🎉</li>';
  }

  list.forEach(task => {
    let li = document.createElement('li');
    li.dataset.id = task.id;
    li.draggable = true;
    li.className = 'priority-' + task.priority;

    if (isOverdue(task)) li.classList.add('overdue');

    li.innerHTML = `
      <input type="checkbox" class="check" aria-label="Mark task as done" ${task.done ? 'checked' : ''}>
      <div class="info">
        <span class="text"></span>
        <small class="date"></small>
      </div>
      <button class="delete" aria-label="Delete task">✕</button>
    `;

    li.querySelector('.text').textContent = task.text;
    if (task.done) li.querySelector('.text').classList.add('done');

    li.querySelector('.date').textContent =
      task.date ? 'Due: ' + new Date(task.date).toLocaleDateString() : '';

    taskList.appendChild(li);
  });

  updateStats();
}

// Update Statistics
function updateStats() {
  let done = tasks.filter(t => t.done).length;
  let left = tasks.length - done;
  let percent = tasks.length ? Math.round(done / tasks.length * 100) : 0;

  document.querySelector('#counter').textContent =
    `${left} ${left === 1 ? 'task' : 'tasks'} left`;

  document.querySelector('#bar').style.width = percent + '%';
  document.querySelector('#progressLabel').textContent = percent + '% completed';

  document.querySelector('#clearBtn').disabled = done === 0;
}

// Complete Task
document.querySelector('#taskList').addEventListener('change', e => {
  if (!e.target.classList.contains('check')) return;

  let task = tasks.find(t => t.id === Number(e.target.closest('li').dataset.id));
  task.done = !task.done;

  save();
  render();
});

// Delete Task
document.querySelector('#taskList').addEventListener('click', e => {
  if (!e.target.classList.contains('delete')) return;

  let id = Number(e.target.closest('li').dataset.id);
  tasks = tasks.filter(t => t.id !== id);

  save();
  render();
});

// Edit Task
document.querySelector('#taskList').addEventListener('dblclick', e => {
  if (!e.target.classList.contains('text')) return;

  let task = tasks.find(t => t.id === Number(e.target.closest('li').dataset.id));
  let input = document.createElement('input');

  input.value = task.text;
  input.className = 'edit-input';
  input.setAttribute('aria-label', 'Edit task');

  e.target.replaceWith(input);
  input.focus();

  input.addEventListener('keydown', ev => {
    if (ev.key === 'Enter') input.blur();
  });

  input.addEventListener('blur', () => {
    if (input.value.trim()) task.text = input.value.trim();

    save();
    render();
  });
});

// Filter Tasks
document.querySelectorAll('.filter').forEach(btn => {
  btn.addEventListener('click', () => {
    currentFilter = btn.dataset.filter;

    document.querySelectorAll('.filter').forEach(b =>
      b.classList.remove('active')
    );

    btn.classList.add('active');
    render();
  });
});

// Clear Completed Tasks
document.querySelector('#clearBtn').addEventListener('click', () => {
  if (confirm('Delete all completed tasks?')) {
    tasks = tasks.filter(t => !t.done);
    save();
    render();
  }
});

// Search and Sort
document.querySelector('#searchInput').addEventListener('input', render);
document.querySelector('#sortSelect').addEventListener('change', render);

// Drag and Drop
document.querySelector('#taskList').addEventListener('dragstart', e => {
  let li = e.target.closest('li');
  if (!li || !li.dataset.id) return;

  dragId = Number(li.dataset.id);
  li.classList.add('dragging');
});

document.querySelector('#taskList').addEventListener('dragend', e => {
  if (e.target.closest('li')) e.target.closest('li').classList.remove('dragging');
});

document.querySelector('#taskList').addEventListener('dragover', e => {
  e.preventDefault();
});

document.querySelector('#taskList').addEventListener('drop', e => {
  e.preventDefault();

  let li = e.target.closest('li');
  if (!li || !li.dataset.id) return;

  let from = tasks.findIndex(t => t.id === dragId);
  let to = tasks.findIndex(t => t.id === Number(li.dataset.id));

  if (from < 0 || to < 0 || from === to) return;

  tasks.splice(to, 0, tasks.splice(from, 1)[0]);

  save();
  render();
});

// Clock and Greeting
function updateClock() {
  let now = new Date();

  document.querySelector('#clock').textContent = now.toLocaleTimeString();

  document.querySelector('#greeting').textContent =
    now.getHours() < 12 ? 'Good morning ☀️' :
    now.getHours() < 18 ? 'Good afternoon 🌤️' :
    'Good evening 🌙';
}

setInterval(updateClock, 1000);
updateClock();

// Random Quote
async function loadQuote() {
  try {
    let res = await fetch('quotes.json');
    let data = await res.json();

    document.querySelector('#quote').textContent =
      '"' + data[Math.floor(Math.random() * data.length)] + '"';
  } catch {
    document.querySelector('#quote').textContent = 'Could not load the quote.';
  }
}

loadQuote();

// Dark Mode
let themeBtn = document.querySelector('#themeBtn');

if (localStorage.getItem('theme') === 'dark') {
  document.body.classList.add('dark');
  themeBtn.textContent = '☀️';
}

themeBtn.addEventListener('click', () => {
  document.body.classList.toggle('dark');

  let dark = document.body.classList.contains('dark');

  localStorage.setItem('theme', dark ? 'dark' : 'light');
  themeBtn.textContent = dark ? '☀️' : '🌙';
});

render();
