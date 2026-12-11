import { useState, type ReactNode } from 'react';

import { NavigationContext } from './useNavigation';

export default function NavigationProvider({ children }: { children: ReactNode }) {
    const [menuOpen, setMenuOpen] = useState(false);

    function openMenu() {
        setMenuOpen(true);
    }

    function closeMenu() {
        setMenuOpen(false);
    }

    return (
        <NavigationContext value={{ menuOpen, openMenu, closeMenu }}>{children}</NavigationContext>
    );
}
