/* js/utils/ui.js
 * Helpers de UI compartidos para mantener consistentes las cabeceras de página
 * y los estados vacíos entre todas las vistas.
 */
import { icon } from '../components/icons.js';

/**
 * Cabecera estándar de vista / página.
 * @param {object} opts
 * @param {string} opts.title        Título (h1)
 * @param {string} [opts.subtitle]   Texto secundario (admite HTML)
 * @param {string} [opts.icon]       Nombre de icono (icons.js)
 * @param {string} [opts.actions]    HTML de botones/acciones a la derecha
 * @param {string} [opts.badge]      HTML de badge(s) a la derecha
 */
export function pageHeader({ title, subtitle = '', icon: iconName = '', actions = '', badge = '' }) {
    const iconHtml = iconName
        ? `<span class="page-header-icon">${icon(iconName, { size: 22 })}</span>`
        : '';
    const side = (badge || actions)
        ? `<div class="page-header-side">
               ${badge ? `<div class="page-header-badges">${badge}</div>` : ''}
               ${actions ? `<div class="page-header-actions">${actions}</div>` : ''}
           </div>`
        : '';

    return `
        <header class="page-header">
            <div class="page-header-main">
                <h1 class="page-header-title">${iconHtml}${title}</h1>
                ${subtitle ? `<p class="page-header-subtitle">${subtitle}</p>` : ''}
            </div>
            ${side}
        </header>
    `;
}

/**
 * Estado vacío estándar.
 * @param {object} opts
 * @param {string} [opts.icon]       Nombre de icono (icons.js)
 * @param {string} opts.title
 * @param {string} [opts.message]    Admite HTML
 * @param {string} [opts.action]     HTML de botón/enlace principal
 * @param {string} [opts.tone]       'accent' (por defecto) | 'muted'
 */
export function emptyState({ icon: iconName = 'inbox', title, message = '', action = '', tone = 'accent' }) {
    return `
        <div class="empty-state empty-state--${tone}">
            <div class="empty-state-icon">${icon(iconName, { size: 26 })}</div>
            <h2 class="empty-state-title">${title}</h2>
            ${message ? `<p class="empty-state-text">${message}</p>` : ''}
            ${action ? `<div class="empty-state-actions">${action}</div>` : ''}
        </div>
    `;
}

/** Botón/enlace con icono SVG alineado. */
export function iconLabel(iconName, label, size = 18) {
    return `${icon(iconName, { size })}<span>${label}</span>`;
}
