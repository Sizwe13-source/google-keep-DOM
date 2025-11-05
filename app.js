
(function () {
 
  var STORAGE_KEY = "keep_notes_v1";

  function loadNotes() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveNotes(notes) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  }



  var notes = loadNotes();
  var activeColor = "#ffffff";
  var editingId = null;

  // ---- DOM Refs ----
  var collapsedForm = document.getElementById("collapsedForm");
  var expandedForm = document.getElementById("expandedForm");
  var addNoteForm = document.getElementById("addNoteForm");
  var addTitle = document.getElementById("addTitle");
  var addText = document.getElementById("addText");
  var addCloseBtn = document.getElementById("addCloseBtn");
  var addIcons = document.getElementById("addIcons");

  var notesContainer = document.getElementById("notes");

  var modal = document.getElementById("modal");
  var editNoteForm = document.getElementById("editNoteForm");
  var editTitle = document.getElementById("editTitle");
  var editText = document.getElementById("editText");
  var editCloseBtn = document.getElementById("editCloseBtn");
  var editIcons = document.getElementById("editIcons");

  var searchInput = document.getElementById("searchInput");
  var refreshBtn = document.getElementById("refreshBtn");
  var toggleViewBtn = document.getElementById("toggleViewBtn");


  function uid() {
   
    return String(new Date().getTime()) + "_" + String(Math.floor(Math.random() * 1e6));
  }

  function createColorPicker(parentEl, onPick) {
    var colors = [
      "#ffffff",
      "#f28b82",
      "#fbbc04",
      "#fff475",
      "#ccff90",
      "#a7ffeb",
      "#cbf0f8",
      "#aecbfa",
      "#d7aefb"
    ];

    var picker = document.createElement("div");
    picker.className = "color-picker";

    for (var i = 0; i < colors.length; i++) {
      (function (c) {
        var option = document.createElement("div");
        option.className = "color-option";
        option.style.backgroundColor = c;
        option.title = "Set background";
        option.addEventListener("click", function (e) {
          onPick(c);
          renderActiveColor(parentEl, c);
          e.stopPropagation();
        });
        picker.appendChild(option);
      })(colors[i]);
    }

    parentEl.appendChild(picker);
    renderActiveColor(parentEl, activeColor);
  }

  function renderActiveColor(parentEl, color) {
    var options = parentEl.querySelectorAll(".color-option");
    for (var i = 0; i < options.length; i++) {
      options[i].classList.remove("active-ring");
      if (options[i].style.backgroundColor === toRgb(color)) {
        options[i].classList.add("active-ring");
      }
    }
  }

  
  function toRgb(hex) {
  
    if (hex.indexOf("rgb") === 0) return hex;
    var c = hex.replace("#", "");
    var r = parseInt(c.substring(0, 2), 16);
    var g = parseInt(c.substring(2, 4), 16);
    var b = parseInt(c.substring(4, 6), 16);
    return "rgb(" + r + ", " + g + ", " + b + ")";
  }

  
  function renderNotes() {
    var query = searchInput.value.toLowerCase();
    var html = "";

    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.trashed) continue; 
      if (query && !matchesQuery(n, query)) continue;

      html +=
        '<div class="note" data-id="' + n.id + '" style="background-color:' +
        (n.color || "#ffffff") + '">' +
        '<span class="material-symbols-outlined check-circle">check_circle</span>' +
        '<div class="title">' + escapeHtml(n.title || "") + "</div>" +
        '<div class="text">' + escapeHtml(n.text || "") + "</div>" +
        '<div class="note-footer">' +
        '<span class="material-symbols-outlined hover small-icon" data-action="palette">palette</span>' +
        '<span class="material-symbols-outlined hover small-icon" data-action="archive">archive</span>' +
        '<span class="material-symbols-outlined hover small-icon" data-action="delete">delete</span>' +
        '<span class="material-symbols-outlined hover small-icon" data-action="edit">edit</span>' +
        "</div>" +
        "</div>";
    }

    notesContainer.innerHTML = html;

    // attach listeners
    attachNoteEvents();
  }

  function matchesQuery(note, query) {
    var t = (note.title || "").toLowerCase();
    var b = (note.text || "").toLowerCase();
    return t.indexOf(query) > -1 || b.indexOf(query) > -1;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function attachNoteEvents() {
    var noteEls = notesContainer.querySelectorAll(".note");
    for (var i = 0; i < noteEls.length; i++) {
      (function (el) {
        var id = el.getAttribute("data-id");

       
        el.addEventListener("click", function (e) {
      
          var action = e.target && e.target.getAttribute("data-action");
          if (action) return;
          openEditModal(id);
        });

     
        var footerBtns = el.querySelectorAll("[data-action]");
        for (var j = 0; j < footerBtns.length; j++) {
          (function (btn) {
            btn.addEventListener("click", function (e) {
              e.stopPropagation();
              var action = btn.getAttribute("data-action");
              if (action === "delete") softDelete(id);
              else if (action === "edit") openEditModal(id);
              else if (action === "archive") toggleArchive(id);
              else if (action === "palette") openQuickPalette(el, id);
            });
          })(footerBtns[j]);
        }
      })(noteEls[i]);
    }
  }

  
  function openQuickPalette(noteEl, id) {
   
    var existing = noteEl.querySelector(".color-picker");
    if (existing) {
      existing.parentNode.removeChild(existing);
      return;
    }
    var footer = noteEl.querySelector(".note-footer");
    var wrap = document.createElement("div");
    wrap.className = "color-picker";
    footer.insertBefore(wrap, footer.firstChild);

    createColorPicker(wrap, function (c) {
      setNoteColor(id, c);
    });
  }

  // ---- CRUD ----
  function addNote(data, closeAfter) {
    var title = (data.title || "").trim();
    var text = (data.text || "").trim();
    var color = data.color || "#ffffff";
    if (!title && !text) return;

    var note = {
      id: uid(),
      title: title,
      text: text,
      color: color,
      archived: false,
      trashed: false,
      createdAt: new Date().toISOString()
    };
    notes.unshift(note);
    saveNotes(notes);
    renderNotes();

    if (closeAfter) closeAddForm();
  }

  function updateNote(id, fields) {
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id === id) {
        for (var k in fields) {
          if (fields.hasOwnProperty(k)) notes[i][k] = fields[k];
        }
        break;
      }
    }
    saveNotes(notes);
    renderNotes();
  }

  function setNoteColor(id, color) {
    updateNote(id, { color: color });
  }

  function softDelete(id) {
    updateNote(id, { trashed: true });
  }

  function toggleArchive(id) {
    var n = findNote(id);
    if (!n) return;
    updateNote(id, { archived: !n.archived });
  }

  function findNote(id) {
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id === id) return notes[i];
    }
    return null;
  }

  // ---- Forms & Modal ----
  function openAddForm() {
    collapsedForm.style.display = "none";
    expandedForm.style.display = "block";
    addTitle.focus();
  }

  function closeAddForm(saveIfFilled) {
    if (saveIfFilled) {
      addNote(
        { title: addTitle.value, text: addText.value, color: activeColor },
        false
      );
    }
    addTitle.value = "";
    addText.value = "";
    activeColor = "#ffffff";
    expandedForm.style.display = "none";
    collapsedForm.style.display = "block";
  }

  function openEditModal(id) {
    var n = findNote(id);
    if (!n) return;
    editingId = id;
    editTitle.value = n.title || "";
    editText.value = n.text || "";
    activeColor = n.color || "#ffffff";
    modal.classList.add("open-modal");
    modal.setAttribute("aria-hidden", "false");
    editTitle.focus();
  }

  function closeEditModal(save) {
    if (save && editingId) {
      updateNote(editingId, {
        title: editTitle.value,
        text: editText.value,
        color: activeColor
      });
    }
    editingId = null;
    modal.classList.remove("open-modal");
    modal.setAttribute("aria-hidden", "true");
  }

  
  function applySearch() {
    renderNotes();
  }

  function refresh() {
  
    notes = loadNotes();
    renderNotes();
  }

  (function initViewToggle() {
    var list = false;
    toggleViewBtn.addEventListener("click", function () {
      list = !list;
      document.querySelector(".notes").style.gridTemplateColumns = list
        ? "1fr"
        : "repeat(auto-fill, minmax(240px, 1fr))";
    });
  })();

  // ---- Event Listeners ----
  collapsedForm.addEventListener("click", function () {
    openAddForm();
  });


  addCloseBtn.addEventListener("click", function () {
   
    var hasContent = (addTitle.value && addTitle.value.trim()) || (addText.value && addText.value.trim());
    closeAddForm(!!hasContent);
  });

 
  addNoteForm.addEventListener("submit", function (e) {
    e.preventDefault();
    addNote(
      { title: addTitle.value, text: addText.value, color: activeColor },
      true
    );
    closeAddForm(false);
  });

  createColorPicker(addIcons, function (c) {
    activeColor = c;
  });
  createColorPicker(editIcons, function (c) {
    activeColor = c;
  });

  // modal interactions
  editCloseBtn.addEventListener("click", function () {
    var hasChanges =
      editingId &&
      (editTitle.value !== (findNote(editingId).title || "") ||
        editText.value !== (findNote(editingId).text || "") ||
        activeColor !== (findNote(editingId).color || "#ffffff"));
    closeEditModal(!!hasChanges);
  });

  editNoteForm.addEventListener("submit", function (e) {
    e.preventDefault();
    closeEditModal(true);
  });

  modal.addEventListener("click", function (e) {
    if (e.target === modal) {
      
      closeEditModal(true);
    }
  });


  document.addEventListener("click", function (e) {
    if (
      expandedForm.style.display === "block" &&
      !expandedForm.contains(e.target) &&
      !collapsedForm.contains(e.target)
    ) {
      var hasContent =
        (addTitle.value && addTitle.value.trim()) ||
        (addText.value && addText.value.trim());
      closeAddForm(!!hasContent);
    }
  });


  searchInput.addEventListener("input", applySearch);
  refreshBtn.addEventListener("click", refresh);

  renderNotes();
})();

