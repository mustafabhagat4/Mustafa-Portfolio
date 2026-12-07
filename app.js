const menuToggle = document.querySelector('.menu-toggle');
const mobileNav = document.querySelector('#mobile-nav');
function closeMenu() { menuToggle.setAttribute('aria-expanded','false'); menuToggle.setAttribute('aria-label','Open menu'); mobileNav.hidden = true; }
menuToggle.addEventListener('click', () => {const open = menuToggle.getAttribute('aria-expanded') !== 'true'; menuToggle.setAttribute('aria-expanded',String(open));menuToggle.setAttribute('aria-label',open ? 'Close menu' : 'Open menu');mobileNav.hidden = !open;});
mobileNav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown',event => {if(event.key === 'Escape' && !mobileNav.hidden){closeMenu();menuToggle.focus();}});
window.matchMedia('(min-width:768px)').addEventListener('change',event => {if(event.matches) closeMenu();});
const navLinks = document.querySelectorAll('.desktop-nav a');
const sectionObserver = new IntersectionObserver(entries => {entries.forEach(entry => {if(!entry.isIntersecting) return;navLinks.forEach(link => {if(link.getAttribute('href') === `#${entry.target.id}`) link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});});},{rootMargin:'-15% 0px -65% 0px'});
['home','work','experience','skills','about','contact'].forEach(id => sectionObserver.observe(document.getElementById(id)));
let toastTimer;
const toast = document.querySelector('#toast');
function showToast(message) {toast.textContent = message;toast.classList.add('visible');clearTimeout(toastTimer);toastTimer = setTimeout(() => toast.classList.remove('visible'),2800);}
document.querySelector('#copy-email').addEventListener('click',async () => {try {if(!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');await navigator.clipboard.writeText('mustafabhagat4@gmail.com');showToast('Email address copied. Let’s talk!');} catch {const range = document.createRange();range.selectNodeContents(document.querySelector('.email-line>a'));const selection = window.getSelection();selection.removeAllRanges();selection.addRange(range);showToast('Email selected — press Ctrl+C or long-press to copy.');}});
document.querySelector('#year').textContent = new Date().getFullYear();


