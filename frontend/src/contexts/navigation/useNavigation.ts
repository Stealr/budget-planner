import { createContext, useContext } from 'react';

export const NavigationContext = createContext<{
    menuOpen: boolean;
    openMenu: () => void;
    closeMenu: () => void;
} | null>(null);

export function useNavigation() {
    const context = useContext(NavigationContext);

    if (!context) throw new Error('NavigationProvider is required');

    return context;
}
