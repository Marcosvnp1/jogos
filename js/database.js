// =============================================
// DATABASE - LocalStorage (banco de dados local)
// =============================================
const DB = {
  KEY_GAMES: 'edugames_games',
  KEY_FEEDBACKS: 'edugames_feedbacks',

  // ---------- JOGOS ----------
  getGames() {
    return JSON.parse(localStorage.getItem(this.KEY_GAMES) || '[]');
  },
  saveGames(games) {
    localStorage.setItem(this.KEY_GAMES, JSON.stringify(games));
  },
  addGame(game) {
    const games = this.getGames();
    game.id = Date.now();
    game.acessos = 0;
    game.dataCriacao = new Date().toISOString();
    games.push(game);
    this.saveGames(games);
    return game;
  },
  deleteGame(id) {
    const games = this.getGames().filter(g => g.id !== id);
    this.saveGames(games);
    // Remove feedbacks do jogo
    const fbs = this.getFeedbacks().filter(f => f.jogoId !== id);
    localStorage.setItem(this.KEY_FEEDBACKS, JSON.stringify(fbs));
  },
  getGame(id) {
    return this.getGames().find(g => g.id === id);
  },
  incrementAccess(id) {
    const games = this.getGames();
    const g = games.find(x => x.id === id);
    if (g) { g.acessos = (g.acessos || 0) + 1; this.saveGames(games); }
  },
  getMostAccessed(limit = 6) {
    return [...this.getGames()]
      .sort((a, b) => (b.acessos || 0) - (a.acessos || 0))
      .slice(0, limit);
  },
  getTopRated(limit = 6) {
    const games = this.getGames();
    return games
      .map(g => ({ ...g, media: this.getMediaRating(g.id) }))
      .sort((a, b) => b.media - a.media)
      .slice(0, limit);
  },

  // ---------- FEEDBACKS ----------
  getFeedbacks() {
    return JSON.parse(localStorage.getItem(this.KEY_FEEDBACKS) || '[]');
  },
  addFeedback(fb) {
    const fbs = this.getFeedbacks();
    fb.id = Date.now();
    fb.data = new Date().toISOString();
    fbs.push(fb);
    localStorage.setItem(this.KEY_FEEDBACKS, JSON.stringify(fbs));
    return fb;
  },
  getFeedbacksByGame(jogoId) {
    return this.getFeedbacks()
      .filter(f => f.jogoId === jogoId)
      .sort((a, b) => new Date(b.data) - new Date(a.data));
  },
  getMediaRating(jogoId) {
    const fbs = this.getFeedbacksByGame(jogoId);
    if (fbs.length === 0) return 0;
    const sum = fbs.reduce((acc, f) => acc + f.rating, 0);
    return Math.round((sum / fbs.length) * 10) / 10;
  },
  getAllFeedbacks() {
    return this.getFeedbacks()
      .sort((a, b) => new Date(b.data) - new Date(a.data));
  }
};

// Popula dados de exemplo na primeira execução
(function seed() {
  if (DB.getGames().length > 0) return;

  const emojiMap = {
    'Matemática': '🔢', 'Português': '📖', 'Ciências': '🔬',
    'História': '🏛️', 'Geografia': '🌍', 'Inglês': '🅰️',
    'Programação': '💻', 'Artes': '🎨'
  };

  const exemplos = [
    { nome: 'Khan Academy Kids', materia: 'Matemática', dificuldade: 'Fácil',
      url: 'https://www.khanacademy.org/kids', descricao: 'Jogos e atividades de matemática para crianças.' },
    { nome: 'Prodigy Math', materia: 'Matemática', dificuldade: 'Médio',
      url: 'https://www.prodigygame.com', descricao: 'Aventura matemática em mundo fantástico.' },
    { nome: 'CodeCombat', materia: 'Programação', dificuldade: 'Médio',
      url: 'https://codecombat.com', descricao: 'Aprenda programação jogando RPG.' },
    { nome: 'Scratch', materia: 'Programação', dificuldade: 'Fácil',
      url: 'https://scratch.mit.edu', descricao: 'Crie animações e jogos com blocos.' },
    { nome: 'Duolingo', materia: 'Inglês', dificuldade: 'Fácil',
      url: 'https://www.duolingo.com', descricao: 'Aprenda idiomas de forma divertida.' },
    { nome: 'NASA Kids Club', materia: 'Ciências', dificuldade: 'Fácil',
      url: 'https://www.nasa.gov/kidsclub', descricao: 'Explore o universo com a NASA.' },
    { nome: 'GeoGuessr', materia: 'Geografia', dificuldade: 'Médio',
      url: 'https://www.geoguessr.com', descricao: 'Descubra lugares pelo mundo.' },
    { nome: 'Brasil Escola - História', materia: 'História', dificuldade: 'Médio',
      url: 'https://brasilescola.uol.com.br/historia', descricao: 'Jogos e quizzes de história do Brasil.' },
    { nome: 'Wordwall', materia: 'Português', dificuldade: 'Fácil',
      url: 'https://wordwall.net', descricao: 'Crie e jogue atividades pedagógicas.' },
    { nome: 'Tinkercad', materia: 'Artes', dificuldade: 'Difícil',
      url: 'https://www.tinkercad.com', descricao: 'Modelagem 3D para projetos criativos.' },
    { nome: 'Mathway', materia: 'Matemática', dificuldade: 'Difícil',
      url: 'https://www.mathway.com', descricao: 'Resolva problemas matemáticos passo a passo.' },
    { nome: 'Quizur', materia: 'Ciências', dificuldade: 'Médio',
      url: 'https://www.quizur.com.br', descricao: 'Crie e responda quizzes de ciências.' }
  ];

  exemplos.forEach(e => {
    DB.addGame({
      ...e,
      capa: '', // pode adicionar URLs de imagem reais aqui
      emoji: emojiMap[e.materia] || '🎮'
    });
  });

  // Feedbacks de exemplo
  const fbsExemplo = [
    { jogoId: null, nome: 'Ana Silva', rating: 5, texto: 'Amei o Khan Academy! Meus filhos aprendem brincando.' },
    { jogoId: null, nome: 'Carlos Souza', rating: 4, texto: 'CodeCombat é ótimo pra começar a programar.' },
    { jogoId: null, nome: 'Mariana Lima', rating: 5, texto: 'Duolingo me ajudou muito a aprender inglês!' }
  ];
  // Associa feedbacks aos primeiros 3 jogos
  const games = DB.getGames();
  fbsExemplo.forEach((fb, i) => {
    if (games[i]) DB.addFeedback({ ...fb, jogoId: games[i].id });
  });

  // Simula alguns acessos
  games.forEach((g, i) => {
    for (let j = 0; j < (12 - i); j++) DB.incrementAccess(g.id);
  });
})();