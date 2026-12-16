const API_URL = "/api/notes";

let notes = [];

let notesContainer = document.getElementById("notesContainer");
let addNoteBtn = document.getElementById("addNoteBtn");
let searchInput = document.getElementById("searchInput");

let noteForm = document.getElementById("noteForm");
let noteTitle = document.getElementById("noteTitle");
let noteContent = document.getElementById("noteContent");

let editingNoteId = null;
let deletingNoteId = null;

// Bootstrap instances
let noteModal = new bootstrap.Modal(document.getElementById("noteModal"));
let deleteModal = new bootstrap.Modal(document.getElementById("deleteModal"));
let successToast = new bootstrap.Toast(document.getElementById("successToast"));

// Show toast message
function showToast(message) {
  document.getElementById("toastMessage").textContent = message;
  successToast.show();
}

// API helper
async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json();

  if (response.status === 401) {
    window.location.href = "index.html";
    throw new Error("Session expired. Please login again.");
  }

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}

// Load notes from MongoDB
async function loadNotes() {
  try {
    notes = await apiRequest(API_URL);
    displayNotes(notes);
  } catch (error) {
    console.error(error);
    if (error.message !== "Session expired. Please login again.") {
      showToast(error.message);
    }
  }
}

// Display notes
function displayNotes(data) {
  notesContainer.innerHTML = "";

  if (data.length === 0) {
    notesContainer.textContent = "No notes found. Create your first note!";
    return;
  }

  data.forEach((note) => {
    let noteCard = document.createElement("div");
    noteCard.className = "note-card";

    let title = document.createElement("h3");
    title.textContent = note.title;

    let content = document.createElement("p");
    content.textContent = note.content;

    let actions = document.createElement("div");
    actions.className = "note-actions";

    let editBtn = document.createElement("button");
    editBtn.className = "edit-btn";
    editBtn.textContent = "Edit";
    editBtn.dataset.id = note._id;

    let deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "Delete";
    deleteBtn.dataset.id = note._id;

    actions.append(editBtn, deleteBtn);
    noteCard.append(title, content, actions);

    notesContainer.appendChild(noteCard);
  });
}

// Open modal for creating a note
addNoteBtn.addEventListener("click", function () {
  editingNoteId = null;

  noteForm.reset();

  document.getElementById("modalTitle").textContent = "Create New Note";
  document.getElementById("saveNoteBtn").textContent = "Save Note";

  noteModal.show();
});

// Create or update note
noteForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  let title = noteTitle.value.trim();
  let content = noteContent.value.trim();

  if (!title || !content) return;

  const isEditing = editingNoteId !== null;

  try {
    if (isEditing) {
      await apiRequest(`${API_URL}/${editingNoteId}`, {
        method: "PUT",
        body: JSON.stringify({ title, content }),
      });

      showToast("Note updated successfully!");
    } else {
      await apiRequest(API_URL, {
        method: "POST",
        body: JSON.stringify({ title, content }),
      });

      showToast("Note created successfully!");
    }

    noteModal.hide();
    noteForm.reset();
    editingNoteId = null;

    await loadNotes();
  } catch (error) {
    console.error(error);
    showToast(error.message);
  }
});

// Edit and Delete
notesContainer.addEventListener("click", function (event) {
  let id = event.target.dataset.id;

  // Edit
  if (event.target.classList.contains("edit-btn")) {
    let note = notes.find((note) => note._id === id);

    if (!note) return;

    editingNoteId = id;

    noteTitle.value = note.title;
    noteContent.value = note.content;

    document.getElementById("modalTitle").textContent = "Edit Note";
    document.getElementById("saveNoteBtn").textContent = "Update Note";

    noteModal.show();
  }

  // Delete
  if (event.target.classList.contains("delete-btn")) {
    deletingNoteId = id;
    deleteModal.show();
  }
});

// Confirm deletion
document
  .getElementById("confirmDeleteBtn")
  .addEventListener("click", async function () {
    if (!deletingNoteId) return;

    try {
      await apiRequest(`${API_URL}/${deletingNoteId}`, {
        method: "DELETE",
      });

      deleteModal.hide();
      deletingNoteId = null;

      showToast("Note deleted successfully!");

      await loadNotes();
    } catch (error) {
      console.error(error);
      showToast(error.message);
    }
  });

// Search notes
searchInput.addEventListener("input", function () {
  let searchValue = searchInput.value.toLowerCase();

  let filteredNotes = notes.filter(
    (note) =>
      note.title.toLowerCase().includes(searchValue) ||
      note.content.toLowerCase().includes(searchValue),
  );

  displayNotes(filteredNotes);
});

// Logout
document
  .getElementById("logoutBtn")
  .addEventListener("click", async function () {
    try {
      await apiRequest("/api/auth/logout", {
        method: "POST",
      });
    } catch (error) {
      console.error(error);
    }

    window.location.href = "index.html";
  });

// Load user profile
async function loadProfile() {
  try {
    const data = await apiRequest("/api/auth/me");

    document.getElementById("profileName").textContent = data.user.name;

    document.getElementById("profileEmail").textContent = data.user.email;
  } catch (error) {
    console.error("Profile loading error:", error);
  }
}

const notesSection = document.getElementById("notesSection");
const profileSection = document.getElementById("profileSection");

const myNotesLink = document.getElementById("myNotesLink");
const profileLink = document.getElementById("profileLink");

myNotesLink.addEventListener("click", (e) => {
  e.preventDefault();

  notesSection.style.display = "block";
  profileSection.style.display = "none";

  myNotesLink.classList.add("active");
  profileLink.classList.remove("active");
});

profileLink.addEventListener("click", (e) => {
  e.preventDefault();

  notesSection.style.display = "none";
  profileSection.style.display = "block";

  profileLink.classList.add("active");
  myNotesLink.classList.remove("active");

  loadProfile();
});
// Initial load
loadNotes();
