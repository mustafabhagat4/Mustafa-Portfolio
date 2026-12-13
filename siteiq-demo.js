(() => {
  'use strict';

  const form = document.querySelector('[data-siteiq-form]');
  const input = form.querySelector('#siteiq-query');
  const prompts = document.querySelector('.siteiq-prompts');
  const output = document.querySelector('[data-siteiq-output]');
  const answer = output.querySelector('[data-siteiq-answer]');
  const source = output.querySelector('[data-siteiq-source]');
  const sample = document.querySelector('.siteiq-sample');
  const ignoredWords = new Set([
    'a', 'an', 'and', 'are', 'at', 'be', 'can', 'did', 'do', 'does', 'for', 'from',
    'how', 'i', 'in', 'is', 'it', 'must', 'of', 'on', 'or', 'please', 'should', 'take',
    'tell', 'the', 'their', 'them', 'this', 'to', 'was', 'we', 'what', 'when', 'where',
    'which', 'who', 'will', 'with', 'would'
  ]);

  function searchTerms(text) {
    const normalized = text.toLowerCase().replace(/\bhand(?:s|ing)?[\s-]+over\b/g, 'handover');
    const words = normalized.match(/[a-z]+/g) ?? [];
    return new Set(
      words.filter((word) => word.length > 1 && !ignoredWords.has(word))
        .map((word) => word.length > 4 ? word.replace(/s$/, '') : word)
    );
  }

  const passages = [...sample.querySelectorAll('[data-siteiq-passage]')].map((element) => {
    const title = element.querySelector('strong').textContent;
    const text = element.querySelector('p').textContent;
    return { element, title, text, terms: searchTerms(title + ' ' + text) };
  });
  let selectedPassage;

  function findPassage(question) {
    const terms = searchTerms(question);
    const matches = passages.map((passage) => ({
      passage,
      score: [...terms].filter((term) => passage.terms.has(term)).length
    })).sort((a, b) => b.score - a.score);
    const [best, next] = matches;
    return best.score > next.score ? best.passage : undefined;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    selectedPassage?.element.classList.remove('is-matched');
    selectedPassage = findPassage(input.value);
    answer.setAttribute('data-state', selectedPassage ? 'success' : 'notice');
    answer.textContent = selectedPassage?.text ?? 'No clear match in the sample plan. Try one of the suggested questions.';
    source.hidden = !selectedPassage;
    source.textContent = selectedPassage ? 'View source · ' + selectedPassage.title.split(' · ')[0] : '';
    output.hidden = false;
    selectedPassage?.element.classList.add('is-matched');
  });

  for (const button of prompts.querySelectorAll('[data-example-question]')) {
    button.addEventListener('click', () => {
      input.value = button.dataset.exampleQuestion;
      form.requestSubmit();
    });
  }

  source.addEventListener('click', () => {
    if (!selectedPassage) return;
    sample.open = true;
    selectedPassage.element.focus();
  });

  form.hidden = false;
  prompts.hidden = false;
})();
