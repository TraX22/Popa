// The menu demo in the hero. It imitates what Popa does on the desktop:
// the menu opens where the pointer is. A web page cannot see the Windows
// key, so the demo listens for a click (or tap) and for the Z key alone.
(() => {
    const stage = document.querySelector('[data-stage]');
    if (!stage) return;

    const menu = stage.querySelector('[data-menu]');
    const status = stage.querySelector('[data-status]');
    const opener = stage.querySelector('[data-open]');
    let pointer = null; // last pointer position inside the stage, if any

    const itemsOf = (list) => [...list.children]
        .map((li) => li.querySelector(':scope > [role="menuitem"]'))
        .filter(Boolean);

    const closeSubmenus = (except) => {
        for (const li of menu.querySelectorAll('.has-sub')) {
            if (li === except) continue;
            li.querySelector('.sub').hidden = true;
            li.querySelector('[role="menuitem"]').setAttribute('aria-expanded', 'false');
        }
    };

    const openSubmenu = (li) => {
        closeSubmenus(li);
        const sub = li.querySelector('.sub');
        sub.classList.remove('flip', 'over');
        sub.hidden = false;
        li.querySelector('[role="menuitem"]').setAttribute('aria-expanded', 'true');

        // Windows opens a submenu to the left when there is no room on the
        // right. On a phone neither side fits, so it overlaps the parent.
        const bounds = stage.getBoundingClientRect();
        if (sub.getBoundingClientRect().right > bounds.right - 8) {
            sub.classList.add('flip');
            if (sub.getBoundingClientRect().left < bounds.left + 8) {
                sub.classList.replace('flip', 'over');
            }
        }
        return sub;
    };

    const closeMenu = () => {
        closeSubmenus();
        menu.hidden = true;
    };

    // Shows the menu. With a point, its top-left corner goes there (kept
    // inside the stage); without one it returns to its place in the layout.
    const openMenu = (point) => {
        closeSubmenus();
        menu.hidden = false;
        if (point) {
            menu.classList.add('placed');
            const maxLeft = stage.clientWidth - menu.offsetWidth - 8;
            const maxTop = stage.clientHeight - menu.offsetHeight - 8;
            menu.style.left = `${Math.max(8, Math.min(point.x, maxLeft))}px`;
            menu.style.top = `${Math.max(8, Math.min(point.y, maxTop))}px`;
        } else {
            menu.classList.remove('placed');
            menu.style.left = '';
            menu.style.top = '';
        }
        menu.classList.remove('pop');
        void menu.offsetWidth; // restarts the opening animation
        menu.classList.add('pop');
        status.textContent = '';
    };

    const toStage = (event) => {
        const bounds = stage.getBoundingClientRect();
        return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    };

    stage.addEventListener('pointermove', (event) => {
        pointer = toStage(event);
    });

    stage.addEventListener('click', (event) => {
        if (event.target.closest('a, button, .menu')) return;
        openMenu(toStage(event));
    });

    opener.addEventListener('click', () => {
        openMenu(null);
        itemsOf(menu)[0].focus();
    });

    menu.addEventListener('click', (event) => {
        const item = event.target.closest('[role="menuitem"]');
        if (!item) return;
        const li = item.parentElement;
        if (li.classList.contains('has-sub')) {
            if (li.querySelector('.sub').hidden) openSubmenu(li);
            else closeSubmenus();
            return;
        }
        closeMenu();
        status.textContent = stage.dataset.would.replace('{name}', item.textContent.trim());
    });

    // With a mouse, submenus follow the pointer like the real menu does.
    if (window.matchMedia('(hover: hover)').matches) {
        for (const li of menu.children) {
            li.addEventListener('pointerenter', () => {
                if (li.classList.contains('has-sub')) openSubmenu(li);
                else closeSubmenus();
            });
        }
    }

    menu.addEventListener('keydown', (event) => {
        const item = event.target.closest('[role="menuitem"]');
        if (!item) return;
        const list = item.closest('[role="menu"]');
        const items = itemsOf(list);
        const index = items.indexOf(item);
        const parentLi = list.classList.contains('sub') ? list.parentElement : null;
        const li = item.parentElement;

        const move = (to) => items[(to + items.length) % items.length].focus();
        const leaveSubmenu = () => {
            closeSubmenus();
            parentLi.querySelector('[role="menuitem"]').focus();
        };

        switch (event.key) {
            case 'ArrowDown': move(index + 1); break;
            case 'ArrowUp': move(index - 1); break;
            case 'Home': move(0); break;
            case 'End': move(items.length - 1); break;
            case 'ArrowRight':
                if (!li.classList.contains('has-sub')) return;
                itemsOf(openSubmenu(li))[0].focus();
                break;
            case 'ArrowLeft':
                if (!parentLi) return;
                leaveSubmenu();
                break;
            case 'Escape':
                if (parentLi) leaveSubmenu();
                else {
                    closeMenu();
                    opener.focus();
                }
                break;
            default: return;
        }
        event.preventDefault();
    });

    document.addEventListener('keydown', (event) => {
        if (event.key.toLowerCase() !== 'z') return;
        if (event.ctrlKey || event.altKey || event.metaKey) return;
        if (event.target instanceof Element
            && event.target.closest('input, textarea, select, [contenteditable]')) return;
        const bounds = stage.getBoundingClientRect();
        if (bounds.bottom < 0 || bounds.top > window.innerHeight) return;
        openMenu(pointer);
        itemsOf(menu)[0].focus();
    });
})();
