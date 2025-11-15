const STORAGE_KEY = "kanban_state_v2";
let state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
  boards: [
    { id: Date.now(), name: "Backlog", cards: [] },
    { id: Date.now() + 1, name: "A Fazer", cards: [] },
    { id: Date.now() + 2, name: "Em Progresso", cards: [] },
    { id: Date.now() + 3, name: "Concluído", cards: [] },
  ],
};

const boardArea = document.getElementById("boardArea");
const addTaskBtn = document.getElementById("addTaskBtn");
const floatingAddBtn = document.getElementById("floatingAddBtn");
const newBoardBtn = document.getElementById("newBoardBtn");
const resetBtn = document.getElementById("resetBtn");

const taskModal = document.getElementById("taskModal");
const taskTitle = document.getElementById("taskTitle");
const taskDesc = document.getElementById("taskDesc");
const taskBoard = document.getElementById("taskBoard");
const saveTaskBtn = document.getElementById("saveTaskBtn");
const cancelTaskBtn = document.getElementById("cancelTaskBtn");

const rolesBtn = document.getElementById("rolesBtn");
const rolesModal = document.getElementById("rolesModal");
const closeRolesBtn = document.getElementById("closeRolesBtn");

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function render() {
  boardArea.innerHTML = "";
  state.boards.forEach(board => {
    const col = document.createElement("section");
    col.className = "column";
    col.dataset.boardId = board.id;

    const header = document.createElement("div");
    header.className = "column-header";
    header.innerHTML = `
      <h3>${board.name}</h3>
      <div class="col-actions">
        <button class="rename">✎</button>
        <button class="delete">🗑</button>
      </div>`;
    header.querySelector(".rename").onclick = () => renameBoard(board.id);
    header.querySelector(".delete").onclick = () => deleteBoard(board.id);

    const list = document.createElement("div");
    list.className = "card-list";
    list.addEventListener("dragover", e => e.preventDefault());
    list.addEventListener("drop", e => onDrop(e, board.id));

    board.cards.forEach(card => {
      const el = document.createElement("div");
      el.className = "card";
      el.draggable = true;
      el.innerHTML = `
        <h4>${escapeHtml(card.title)}</h4>
        <p>${escapeHtml(card.desc || "")}</p>
        <div class="card-actions">
          <button class="edit">✎</button>
          <button class="delete-card">Excluir</button>
        </div>`;
      el.addEventListener("dragstart", e =>
        e.dataTransfer.setData("text/plain", JSON.stringify({ from: board.id, card: card.id }))
      );
      el.querySelector(".edit").onclick = () => openTaskModal(board.id, card);
      el.querySelector(".delete-card").onclick = () => deleteCard(board.id, card.id);
      list.appendChild(el);
    });

    col.appendChild(header);
    col.appendChild(list);
    boardArea.appendChild(col);
  });

  taskBoard.innerHTML = state.boards
    .map(b => `<option value="${b.id}">${b.name}</option>`)
    .join("");
}

function deleteCard(boardId, cardId) {
  const b = state.boards.find(x => x.id == boardId);
  if (!b) return;

  const card = b.cards.find(c => c.id == cardId);
  if (!card) return;

  const ok = confirm(`Tem certeza que deseja excluir a tarefa:\n"${card.title}"?`);
  if (!ok) return;

  const cardEl = document.querySelector(`[data-board-id="${boardId}"] .card-list .card:nth-child(${b.cards.indexOf(card) + 1})`);
  if (cardEl) {
    cardEl.style.transition = "opacity 0.25s, transform 0.25s";
    cardEl.style.opacity = "0";
    cardEl.style.transform = "scale(0.95)";
    setTimeout(() => {
      b.cards = b.cards.filter(c => c.id != cardId);
      saveState();
      render();
    }, 250);
  } else {
    b.cards = b.cards.filter(c => c.id != cardId);
    saveState();
    render();
  }
}

function renameBoard(id) {
  const b = state.boards.find(x => x.id == id);
  const newName = prompt("Novo nome da coluna:", b.name);
  if (newName && newName.trim()) {
    b.name = newName.trim();
    saveState();
    render();
  }
}

function deleteBoard(id) {
  const b = state.boards.find(x => x.id == id);
  if (!b) return;
  if (!confirm(`Excluir a coluna "${b.name}" e todas as suas tarefas?`)) return;
  state.boards = state.boards.filter(x => x.id != id);
  saveState();
  render();
}

function onDrop(e, toId) {
  e.preventDefault();
  try {
    const data = JSON.parse(e.dataTransfer.getData("text/plain"));
    moveCard(data.from, toId, data.card);
  } catch (err) {
    console.warn("drop parse error", err);
  }
}

function moveCard(fromId, toId, cardId) {
  if (fromId == toId) return;
  const from = state.boards.find(b => b.id == fromId);
  const to = state.boards.find(b => b.id == toId);
  if (!from || !to) return;
  const idx = from.cards.findIndex(c => c.id == cardId);
  if (idx < 0) return;
  const [card] = from.cards.splice(idx, 1);
  to.cards.push(card);
  saveState();
  render();
}

function openTaskModal(boardId = null, card = null) {
  taskModal.classList.remove("hidden");
  taskTitle.value = card ? card.title : "";
  taskDesc.value = card ? card.desc : "";
  taskBoard.value = boardId || state.boards[0].id;

  saveTaskBtn.onclick = () => {
    const title = taskTitle.value.trim();
    if (!title) return alert("Informe o título da tarefa.");
    const desc = taskDesc.value.trim();
    const target = state.boards.find(b => b.id == taskBoard.value);

    if (card) {
      card.title = title;
      card.desc = desc;
    } else {
      target.cards.push({ id: uid(), title, desc });
    }
    saveState();
    render();
    closeModal();
  };
}

function closeModal() {
  taskModal.classList.add("hidden");
}

cancelTaskBtn.onclick = closeModal;

rolesBtn.onclick = () => rolesModal.classList.remove("hidden");
closeRolesBtn.onclick = () => rolesModal.classList.add("hidden");

addTaskBtn.onclick = () => openTaskModal();
floatingAddBtn.onclick = () => openTaskModal();


const MAX_COLUNAS_EXTRA = 2;

newBoardBtn.onclick = () => {
  const colunasExtras = state.boards.length - 4;

  if (colunasExtras >= MAX_COLUNAS_EXTRA) {
    alert(`Você só pode adicionar no máximo ${MAX_COLUNAS_EXTRA} colunas extras.`);
    return;
  }

  const name = prompt("Nome da nova coluna:");
  if (name && name.trim()) {
    state.boards.push({ id: uid(), name: name.trim(), cards: [] });
    saveState();
    render();
  }
};


resetBtn.onclick = () => {
  if (confirm("Apagar todas as colunas e tarefas?")) {
    localStorage.removeItem(STORAGE_KEY);
    location.reload();
  }
};

function escapeHtml(txt) {
  const d = document.createElement("div");
  d.textContent = txt;
  return d.innerHTML;
}

render();
