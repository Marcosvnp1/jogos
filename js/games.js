// =============================================
// RENDERIZAÇÃO DE CARDS DE JOGOS
// =============================================
const Games = {
  emojiPorMateria: {
    'Matemática': '🔢', 'Portugues': '📖', 'Português': '📖',
    'Ciências': '🔬', 'Ciencias': '🔬', 'História': '🏛️', 'Historia': '🏛️',
    'Geografia': '🌍', 'Inglês': '🅰️', 'Ingles': '🅰️',
    'Programação': '💻', 'Programacao': '💻', 'Artes': '🎨'
  },

  dificuldadeClass(d) {
    if (!d) return '';
    const norm = d.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return norm;
  },

  criarCard(jogo) {
    const card = document.createElement('div');
    card.className = 'card';
    card.onclick = () => App.abrirModal(jogo.id);

    const capa = document.createElement('div');
    capa.className = 'card-capa';
    if (jogo.capa) {
      const img = document.createElement('img');
      img.src = jogo.capa;
      img.alt = jogo.nome;
      img.onerror = () => { capa.innerHTML = this.emojiPorMateria[jogo.materia] || '🎮'; };
      capa.appendChild(img);
    } else {
      capa.textContent = this.emojiPorMateria[jogo.materia] || '🎮';
    }
    card.appendChild(capa);

    const body = document.createElement('div');
    body.className = 'card-body';

    const media = DB.getMediaRating(jogo.id);
    const stars = media > 0 ? `⭐ ${media}` : '⭐ novo';

    body.innerHTML = `
      <div class="card-title">${this.escape(jogo.nome)}</div>
      <div class="card-meta">
        <span class="tag materia">${this.escape(jogo.materia)}</span>
        <span class="tag ${this.dificuldadeClass(jogo.dificuldade)}">${this.escape(jogo.dificuldade)}</span>
      </div>
      <div class="card-desc">${this.escape(jogo.descricao || '')}</div>
      <div class="card-footer">
        <span>${stars}</span>
        <span>👁️ ${jogo.acessos || 0} acessos</span>
      </div>
    `;
    card.appendChild(body);
    return card;
  },

  escape(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
  },

  render(containerId, jogos) {
    const cont = document.getElementById(containerId);
    cont.innerHTML = '';
    if (jogos.length === 0) {
      cont.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:#636e72;padding:40px">Nenhum jogo encontrado 😢</p>';
      return;
    }
    jogos.forEach(j => cont.appendChild(this.criarCard(j)));
  },

  renderStars(rating) {
    const full = Math.round(rating);
    return '★'.repeat(full) + '☆'.repeat(5 - full);
  }
};




// =============================================
// APP - Lógica principal da aplicação
// =============================================
const App = {
  currentGameId: null,
  currentRating: 0,

  init() {
    this.bindMenu();
    this.bindFormGame();
    this.bindFormFeedback();
    this.bindModal();
    this.bindStars();
    this.bindFilters();
    this.preencherFiltroMaterias();
    this.renderHome();
  },

  // ---------- NAVEGAÇÃO ----------
  bindMenu() {
    document.querySelectorAll('.menu-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.menu-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const view = btn.dataset.view;
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        document.getElementById('view-' + view).classList.add('active');

        if (view === 'home') this.renderHome();
        if (view === 'games') this.renderAll();
        if (view === 'feedbacks') this.renderAllFeedbacks();
      });
    });
  },

  // ---------- HOME ----------
  renderHome() {
    Games.render('most-accessed', DB.getMostAccessed(6));
    Games.render('top-rated', DB.getTopRated(6));
  },

  // ---------- TODOS OS JOGOS ----------
  renderAll() {
    this.aplicarFiltros();
  },

  bindFilters() {
    document.getElementById('search').addEventListener('input', () => this.aplicarFiltros());
    document.getElementById('filter-materia').addEventListener('change', () => this.aplicarFiltros());
    document.getElementById('filter-dificuldade').addEventListener('change', () => this.aplicarFiltros());
  },

  aplicarFiltros() {
    const search = document.getElementById('search').value.toLowerCase();
    const materia = document.getElementById('filter-materia').value;
    const dif = document.getElementById('filter-dificuldade').value;

    let jogos = DB.getGames();
    if (search) jogos = jogos.filter(g => g.nome.toLowerCase().includes(search) || g.descricao.toLowerCase().includes(search));
    if (materia) jogos = jogos.filter(g => g.materia === materia);
    if (dif) jogos = jogos.filter(g => g.dificuldade === dif);

    Games.render('all-games', jogos);
  },

  preencherFiltroMaterias() {
    const select = document.getElementById('filter-materia');
    const materias = [...new Set(DB.getGames().map(g => g.materia))];
    materias.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m; opt.textContent = m;
      select.appendChild(opt);
    });
  },

  // ---------- ADICIONAR JOGO ----------
  bindFormGame() {
    let capaBase64 = '';
    document.getElementById('capa').addEventListener('change', e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        capaBase64 = ev.target.result;
        const preview = document.getElementById('capa-preview');
        preview.innerHTML = `<img src="${capaBase64}" alt="Preview">`;
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('form-game').addEventListener('submit', e => {
      e.preventDefault();
      const jogo = {
        nome: document.getElementById('nome').value.trim(),
        materia: document.getElementById('materia').value,
        dificuldade: document.getElementById('dificuldade').value,
        url: document.getElementById('url').value.trim(),
        descricao: document.getElementById('descricao').value.trim(),
        capa: capaBase64
      };
      if (!jogo.nome || !jogo.materia || !jogo.url || !jogo.descricao) {
        this.toast('Preencha todos os campos obrigatórios!', 'error');
        return;
      }
      DB.addGame(jogo);
      this.toast('✅ Jogo adicionado com sucesso!', 'success');
      e.target.reset();
      document.getElementById('capa-preview').innerHTML = '';
      capaBase64 = '';
      this.renderHome();
    });
  },

  // ---------- MODAL ----------
  bindModal() {
    document.getElementById('modal-close').addEventListener('click', () => this.fecharModal());
    document.getElementById('modal').addEventListener('click', e => {
      if (e.target.id === 'modal-game') this.fecharModal();
    });
    document.getElementById('modal-play').addEventListener('click', () => {
      if (this.currentGameId) DB.incrementAccess(this.currentGameId);
    });
  },

  abrirModal(gameId) {
    const jogo = DB.getGame(gameId);
    if (!jogo) return;
    this.currentGameId = gameId;
    DB.incrementAccess(gameId);

    document.getElementById('modal-capa').src = jogo.capa || '';
    document.getElementById('modal-capa').style.display = jogo.capa ? 'block' : 'none';
    document.getElementById('modal-nome').textContent = jogo.nome;
    document.getElementById('modal-materia').textContent = jogo.materia;
    document.getElementById('modal-materia').className = 'tag materia';
    document.getElementById('modal-dificuldade').textContent = jogo.dificuldade;
    document.getElementById('modal-dificuldade').className = 'tag ' + Games.dificuldadeClass(jogo.dificuldade);
    document.getElementById('modal-descricao').textContent = jogo.descricao;
    document.getElementById('modal-acessos').textContent = jogo.acessos || 0;
    document.getElementById('modal-rating').textContent = DB.getMediaRating(gameId);
    document.getElementById('modal-play').href = jogo.url;

    this.renderModalFeedbacks(gameId);
    document.getElementById('modal-game').classList.add('active');
  },

  fecharModal() {
    document.getElementById('modal-game').classList.remove('active');
    this.currentGameId = null;
    this.currentRating = 0;
    document.getElementById('form-feedback').reset();
    document.querySelectorAll('#fb-stars span').forEach(s => s.classList.remove('active'));
  },

  // ---------- ESTRELAS ----------
  bindStars() {
    const stars = document.querySelectorAll('#fb-stars span');
    stars.forEach(s => {
      s.addEventListener('click', () => {
        this.currentRating = parseInt(s.dataset.v);
        stars.forEach((x, i) => x.classList.toggle('active', i < this.currentRating));
      });
      s.addEventListener('mouseenter', () => {
        const v = parseInt(s.dataset.v);
        stars.forEach((x, i) => x.style.color = i < v ? 'var(--warning)' : '#dfe6e9');
      });
    });
    document.getElementById('fb-stars').addEventListener('mouseleave', () => {
      stars.forEach((x, i) => x.style.color = i < this.currentRating ? 'var(--warning)' : '#dfe6e9');
    });
  },

  // ---------- FEEDBACKS ----------
  bindFormFeedback() {
    document.getElementById('form-feedback').addEventListener('submit', e => {
      e.preventDefault();
      if (!this.currentGameId) return;
      if (this.currentRating === 0) {
        this.toast('Selecione uma avaliação de 1 a 5 estrelas!', 'error');
        return;
      }
      const fb = {
        jogoId: this.currentGameId,
        nome: document.getElementById('fb-nome').value.trim(),
        rating: this.currentRating,
        texto: document.getElementById('fb-texto').value.trim()
      };
      DB.addFeedback(fb);
      this.toast('💬 Feedback enviado!', 'success');
      this.renderModalFeedbacks(this.currentGameId);
      document.getElementById('modal-rating').textContent = DB.getMediaRating(this.currentGameId);
      e.target.reset();
      this.currentRating = 0;
      document.querySelectorAll('#fb-stars span').forEach(s => s.classList.remove('active'));
    });
  },

  renderModalFeedbacks(gameId) {
    const fbs = DB.getFeedbacksByGame(gameId);
    const cont = document.getElementById('modal-feedbacks');
    cont.innerHTML = '';
    if (fbs.length === 0) {
      cont.innerHTML = '<p style="color:#636e72;text-align:center;padding:20px">Seja o primeiro a avaliar!</p>';
      return;
    }
    fbs.forEach(fb => cont.appendChild(this.criarFeedback(fb)));
  },

  renderAllFeedbacks() {
    const cont = document.getElementById('feedbacks-list');
    cont.innerHTML = '';
    const fbs = DB.getAllFeedbacks();
    if (fbs.length === 0) {
      cont.innerHTML = '<p style="text-align:center;color:#636e72;padding:40px">Nenhum feedback ainda. Abra um jogo e deixe o seu! 💬</p>';
      return;
    }
    fbs.forEach(fb => {
      const jogo = DB.getGame(fb.jogoId);
      const item = this.criarFeedback(fb);
      if (jogo) {
        const tag = document.createElement('span');
        tag.className = 'tag materia';
        tag.textContent = jogo.nome;
        tag.style.marginLeft = 'auto';
        item.querySelector('.fb-header').appendChild(tag);
      }
      cont.appendChild(item);
    });
  },

  criarFeedback(fb) {
    const item = document.createElement('div');
    item.className = 'feedback-item';
    const data = new Date(fb.data).toLocaleDateString('pt-BR');
    item.innerHTML = `
      <div class="fb-header">
        <span class="fb-nome">${Games.escape(fb.nome)}</span>
        <span class="fb-rating">${Games.renderStars(fb.rating)}</span>
      </div>

      <div class="fb-texto">${Games.escape(fb.texto)}</div>
      <div class="fb-data">${data}</div>
    `;
    return item;
  },

  // ---------- TOAST ----------
  toast(msg, tipo = '') {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'toast show ' + tipo;
    setTimeout(() => t.className = 'toast ' + tipo, 3000);
  }
};

// Inicia a aplicação
document.addEventListener('DOMContentLoaded', () => App.init());