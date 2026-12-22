/* js/components/navbar.js */
import { storage } from '../utils/storage.js';
import { leaguesDb } from '../db/leagues.db.js';
import { SPORTS } from '../sports-terms.js';
import { initDB } from '../db/connection.js';
import { icon } from './icons.js';
import { escapeHTML } from '../utils/dom.js';

const NAV_ITEMS = [
    { route: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { route: 'leagues', label: 'Ligas', icon: 'trophy' },
    { route: 'teams', label: 'Equipos', icon: 'teams' },
    { route: 'players', label: 'Jugadores', icon: 'user' },
    { route: 'matches', label: 'Partidos', icon: 'calendar' },
    { route: 'stats', label: 'Estadísticas', icon: 'stats' }
];

// Rutas hijas que deben resaltar un enlace del menú
const ROUTE_ALIASES = {
    team: 'teams',
    player: 'players',
    match: 'matches',
    'match-detail': 'matches',
    bracket: 'leagues'
};

class LeagueNavbar extends HTMLElement {
    constructor() {
        super();
        this.activeRoute = '';
        this._menuOpen = false;
    }

    connectedCallback() {
        this.render().catch(err => console.error('Error renderizando navbar:', err));

        this._boundHandleLeagueActivation = () => {
            this.render().catch(err => console.error('Error al actualizar navbar por liga activada:', err));
        };
        window.addEventListener('league-activated', this._boundHandleLeagueActivation);

        // Cerrar el menú móvil al cambiar de ruta
        this._boundHashChange = () => {
            if (this._menuOpen) {
                this._menuOpen = false;
                this._syncMobileMenu();
            }
        };
        window.addEventListener('hashchange', this._boundHashChange);

        // Cerrar con Escape
        this._boundKeydown = (e) => {
            if (e.key === 'Escape' && this._menuOpen) {
                this._menuOpen = false;
                this._syncMobileMenu();
                this.querySelector('.nav-toggle')?.focus();
            }
        };
        document.addEventListener('keydown', this._boundKeydown);
    }

    disconnectedCallback() {
        window.removeEventListener('league-activated', this._boundHandleLeagueActivation);
        window.removeEventListener('hashchange', this._boundHashChange);
        document.removeEventListener('keydown', this._boundKeydown);
    }

    setActiveLink(routeName) {
        const normalized = ROUTE_ALIASES[routeName] || routeName || '';
        this.activeRoute = normalized;
        this.querySelectorAll('.nav-links a, .nav-mobile a[data-route]').forEach(link => {
            const isActive = !!normalized && link.dataset.route === normalized;
            link.classList.toggle('is-active', isActive);
            if (isActive) {
                link.setAttribute('aria-current', 'page');
            } else {
                link.removeAttribute('aria-current');
            }
        });
    }

    _syncMobileMenu() {
        const panel = this.querySelector('.nav-mobile');
        const toggle = this.querySelector('.nav-toggle');
        if (!panel || !toggle) return;

        panel.classList.toggle('is-open', this._menuOpen);
        toggle.setAttribute('aria-expanded', String(this._menuOpen));
        toggle.setAttribute('aria-label', this._menuOpen ? 'Cerrar menú' : 'Abrir menú');
        toggle.innerHTML = icon(this._menuOpen ? 'close' : 'menu', { size: 20 });
    }

    async render() {
        try {
            await initDB();
        } catch (e) {
            console.warn('La base de datos aún no está disponible para Navbar');
        }

        const activeLeagueId = storage.getActiveLeagueId();
        let leagueName = '';
        let leagueSeason = '';
        let leagueIcon = 'trophy';
        let sportLabel = '';
        let sportConfig = null;

        if (activeLeagueId) {
            try {
                const league = await leaguesDb.getById(activeLeagueId);
                if (league) {
                    sportConfig = SPORTS[league.sport];
                    leagueName = league.name || '';
                    leagueSeason = league.season || '';
                    sportLabel = sportConfig?.name || league.sport || '';
                    // El icono del deporte se conserva como emoji (coherente con el resto de la app)
                    leagueIcon = null;
                }
            } catch (e) {
                console.error('Error al obtener datos de la liga activa en Navbar:', e);
            }
        }

        const brandLogo = (sportConfig && sportConfig.logo) ? sportConfig.logo : 'assets/Sin título.png';
        const brandAlt = sportConfig ? `SetPoint ${sportConfig.name}` : 'SetPoint';

        const leagueChip = leagueName
            ? `<a href="#leagues" class="nav-league-chip is-active" title="Cambiar de liga">
                   <span class="nav-league-chip-label">${leagueIcon ? icon(leagueIcon, { size: 15 }) : ''}${sportConfig?.icon ? `${sportConfig.icon} ` : ''}${escapeHTML(leagueName)}${leagueSeason ? ` · ${escapeHTML(leagueSeason)}` : ''}</span>
               </a>`
            : `<a href="#leagues" class="nav-league-chip" title="Selecciona o crea una liga">
                   ${icon('trophy', { size: 15 })}
                   <span class="nav-league-chip-label">Sin liga activa</span>
               </a>`;

        const mobileLeague = leagueName
            ? `${sportConfig?.icon ? `${sportConfig.icon} ` : ''}${escapeHTML(leagueName)}${leagueSeason ? ` · ${escapeHTML(leagueSeason)}` : ''}`
            : 'Sin liga activa';

        const desktopLinks = NAV_ITEMS.map(item => `
            <a href="#${item.route}" data-route="${item.route}" class="${this.activeRoute === item.route ? 'is-active' : ''}" ${this.activeRoute === item.route ? 'aria-current="page"' : ''}>
                ${icon(item.icon, { size: 17 })}
                <span>${item.label}</span>
            </a>`).join('');

        const mobileLinks = NAV_ITEMS.map(item => `
            <a href="#${item.route}" data-route="${item.route}" class="${this.activeRoute === item.route ? 'is-active' : ''}" ${this.activeRoute === item.route ? 'aria-current="page"' : ''}>
                ${icon(item.icon, { size: 18 })}
                <span>${item.label}</span>
            </a>`).join('');

        const wasOpen = this._menuOpen;

        this.innerHTML = `
<header class="site-header">
    <div class="header-inner">
        <div class="nav-brand">
            <a href="#landing" class="brand-link" title="Ir al inicio" aria-label="${brandAlt} — Ir al inicio">
                <span class="logo-grid-container">
                    <img src="${brandLogo}" alt="${brandAlt}" class="brand-logo-img" />
                </span>
            </a>
        </div>

        <nav class="nav-links" aria-label="Navegación principal">
            ${desktopLinks}
        </nav>

        <div class="nav-right">
            ${leagueChip}
            <button type="button" class="btn btn-icon nav-toggle" aria-label="Abrir menú" aria-expanded="false" aria-controls="nav-mobile-panel">
                ${icon('menu', { size: 20 })}
            </button>
        </div>
    </div>

    <nav id="nav-mobile-panel" class="nav-mobile" aria-label="Navegación móvil">
        ${mobileLinks}
        <div class="nav-mobile-league">Liga activa: ${mobileLeague}</div>
    </nav>
</header>
`;

        const toggle = this.querySelector('.nav-toggle');
        toggle?.addEventListener('click', () => {
            this._menuOpen = !this._menuOpen;
            this._syncMobileMenu();
        });

        // Cerrar el menú al pulsar un enlace del panel móvil
        this.querySelectorAll('.nav-mobile a').forEach(a => {
            a.addEventListener('click', () => {
                this._menuOpen = false;
                this._syncMobileMenu();
            });
        });

        this._menuOpen = wasOpen;
        this._syncMobileMenu();
    }
}

customElements.define('league-navbar', LeagueNavbar);
