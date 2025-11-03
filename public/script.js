// API Base URL
const API_URL = '/api/tasks';

// DOM Elements
const taskForm = document.getElementById('taskForm');
const taskTitle = document.getElementById('taskTitle');
const taskDescription = document.getElementById('taskDescription');
const taskList = document.getElementById('taskList');
const emptyState = document.getElementById('emptyState');
const submitBtn = document.getElementById('submitBtn');
const submitBtnText = document.getElementById('submitBtnText');
const cancelBtn = document.getElementById('cancelBtn');
const filterBtns = document.querySelectorAll('.filter-btn');

// State
let tasks = [];
let editingTaskId = null;
let currentFilter = 'all';

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  loadTasks();
  setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
  taskForm.addEventListener('submit', handleFormSubmit);
  cancelBtn.addEventListener('click', cancelEdit);

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      currentFilter = btn.dataset.filter;
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderTasks();
    });
  });
}

// Load all tasks from API
async function loadTasks() {
  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error('Failed to fetch tasks');

    tasks = await response.json();
    renderTasks();
  } catch (error) {
    console.error('Error loading tasks:', error);
    taskList.innerHTML = '<p class="loading">❌ Error loading tasks. Please refresh the page.</p>';
  }
}

// Render tasks based on current filter
function renderTasks() {
  const filteredTasks = tasks.filter(task => {
    if (currentFilter === 'active') return !task.completed;
    if (currentFilter === 'completed') return task.completed;
    return true;
  });

  if (filteredTasks.length === 0) {
    taskList.style.display = 'none';
    emptyState.style.display = 'block';
    return;
  }

  taskList.style.display = 'flex';
  emptyState.style.display = 'none';

  taskList.innerHTML = filteredTasks.map(task => `
    <div class="task-item ${task.completed ? 'completed' : ''}" data-id="${task._id}">
      <input
        type="checkbox"
        class="task-checkbox"
        ${task.completed ? 'checked' : ''}
        onchange="toggleTask('${task._id}')"
      >
      <div class="task-content">
        <div class="task-title">${escapeHtml(task.title)}</div>
        ${task.description ? `<div class="task-description">${escapeHtml(task.description)}</div>` : ''}
        <div class="task-date">${formatDate(task.createdAt)}</div>
      </div>
      <div class="task-actions">
        <button class="btn-small btn-edit" onclick="editTask('${task._id}')">Edit</button>
        <button class="btn-small btn-delete" onclick="deleteTask('${task._id}')">Delete</button>
      </div>
    </div>
  `).join('');
}

// Handle form submission (create or update)
async function handleFormSubmit(e) {
  e.preventDefault();

  const title = taskTitle.value.trim();
  const description = taskDescription.value.trim();

  if (!title) {
    alert('Please enter a task title');
    return;
  }

  const taskData = { title, description };

  try {
    if (editingTaskId) {
      // Update existing task
      await updateTask(editingTaskId, taskData);
    } else {
      // Create new task
      await createTask(taskData);
    }

    taskForm.reset();
    cancelEdit();
    await loadTasks();
  } catch (error) {
    console.error('Error submitting task:', error);
    alert('Failed to save task. Please try again.');
  }
}

// Create a new task
async function createTask(taskData) {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(taskData)
  });

  if (!response.ok) throw new Error('Failed to create task');
  return await response.json();
}

// Update an existing task
async function updateTask(id, taskData) {
  const response = await fetch(`${API_URL}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(taskData)
  });

  if (!response.ok) throw new Error('Failed to update task');
  return await response.json();
}

// Edit task (populate form with task data)
function editTask(id) {
  const task = tasks.find(t => t._id === id);
  if (!task) return;

  editingTaskId = id;
  taskTitle.value = task.title;
  taskDescription.value = task.description || '';
  submitBtnText.textContent = 'Update Task';
  cancelBtn.style.display = 'inline-block';
  taskTitle.focus();
}

// Cancel edit mode
function cancelEdit() {
  editingTaskId = null;
  taskForm.reset();
  submitBtnText.textContent = 'Add Task';
  cancelBtn.style.display = 'none';
}

// Toggle task completion
async function toggleTask(id) {
  try {
    const response = await fetch(`${API_URL}/${id}/toggle`, {
      method: 'PATCH'
    });

    if (!response.ok) throw new Error('Failed to toggle task');
    await loadTasks();
  } catch (error) {
    console.error('Error toggling task:', error);
    alert('Failed to update task. Please try again.');
  }
}

// Delete a task
async function deleteTask(id) {
  if (!confirm('Are you sure you want to delete this task?')) return;

  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: 'DELETE'
    });

    if (!response.ok) throw new Error('Failed to delete task');
    await loadTasks();
  } catch (error) {
    console.error('Error deleting task:', error);
    alert('Failed to delete task. Please try again.');
  }
}

// Utility: Format date
function formatDate(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diff = now - date;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

// Utility: Escape HTML to prevent XSS
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}