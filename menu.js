(() => {
  const searchInput = document.getElementById('gameSearch');
  const resultsMessage = document.getElementById('gameSearchResults');
  const groups = Array.from(document.querySelectorAll('.menu-group'));
  const games = groups.flatMap((group) => Array.from(group.querySelectorAll('.game-card')).map((card) => ({
    card,
    searchableText: card.textContent.toLowerCase()
  })));

  searchInput.addEventListener('input', () => {
    const query = searchInput.value.trim().toLowerCase();
    let matchCount = 0;

    games.forEach(({ card, searchableText }) => {
      const matches = !query || searchableText.includes(query);
      card.hidden = !matches;
      if (matches) matchCount += 1;
    });

    groups.forEach((group) => {
      group.hidden = !group.querySelector('.game-card:not([hidden])');
    });

    const noMatches = query && matchCount === 0;
    resultsMessage.hidden = !noMatches;
    resultsMessage.textContent = noMatches ? `No games found for "${searchInput.value.trim()}".` : '';
  });
})();
