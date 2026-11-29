// The guide cards are ordinary saved HTML anchors so the hub works without JavaScript.
// Add future cards in index.html; search and counts adapt automatically.
const search = document.querySelector('#guide-search');
const cards = [...document.querySelectorAll('.guide-card')];
const groups = [...document.querySelectorAll('.guide-group')];
const results = document.querySelector('#results');
const empty = document.querySelector('#empty');
document.querySelector('.search').hidden = false;
results.hidden = false;
function filterGuides(){
 const words = search.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
 let count = 0;
 for(const card of cards){const haystack = (card.textContent+' '+card.dataset.search).toLocaleLowerCase(); card.hidden = !words.every(word=>haystack.includes(word)); if(!card.hidden) count++;}
 for(const group of groups) group.hidden = ![...group.querySelectorAll('.guide-card')].some(card=>!card.hidden);
 results.textContent = words.length ? count+' of '+cards.length+' guides match your search' : cards.length+' guides · Browse by topic below';
 empty.hidden = count !== 0;
}
search.addEventListener('input',filterGuides);
filterGuides();