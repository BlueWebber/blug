const navToggle = document.getElementById("nav-toggle") as HTMLButtonElement;
const navLinks = document.getElementById("nav-links") as HTMLDivElement;
navToggle.onclick = () => {
    navLinks.classList.toggle("nav-visible");
}

const currTopLevel = window.location.href.split('/').slice(0, 4).join('/');

navLinks.childNodes.forEach((elem: ChildNode) => {
    if ((elem as HTMLAnchorElement).href === currTopLevel) {
        (elem as HTMLAnchorElement).setAttribute('aria-current', 'page')
    }
});