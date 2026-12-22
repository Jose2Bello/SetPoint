/* js/views/teams.view.js */
import { teamsDb } from '../db/teams.db.js';
import { playersDb } from '../db/players.db.js';
import { matchesDb } from '../db/matches.db.js';
import { leaguesDb } from '../db/leagues.db.js';
import { storage } from '../utils/storage.js';
import { SPORTS } from '../sports-terms.js';
import { toast } from '../components/toast.js';
import { confirmAction } from '../components/confirm-dialog.js';
import { icon } from '../components/icons.js';
import { pageHeader, emptyState } from '../utils/ui.js';

// Obtenemos las claves directamente del objeto SPORTS
const SPORT_KEYS = Object.keys(SPORTS || {});

const DEFAULT_SHIELD = 'assets/no-image.webp';
const UPLOAD_ICON = 'assets/upload-icon.png';

/**
 * Función auxiliar para obtener la disciplina/deporte de un equipo
 * dando soporte a 'sport' o 'discipline'
 */
function getTeamSport(team, fallbackSport = '') {
    return (team.sport || team.discipline || fallbackSport || 'futbol').toLowerCase();
}

export async function renderTeams(container) {
    const activeLeagueId = Number(storage.getActiveLeagueId());

    if (!activeLeagueId) {
        container.innerHTML = emptyState({
            icon: 'shield',
            title: 'No hay ninguna liga activa',
            message: 'Selecciona o crea una liga activa para gestionar sus equipos.',
            action: `<a href="#leagues" class="btn btn-primary">${icon('trophy', { size: 17 })}<span>Ir a Ligas</span></a>`
        });
        return;
    }

    const activeLeague = await leaguesDb.getById(activeLeagueId);
    const teams = await teamsDb.getByLeague(activeLeagueId);
    
    const teamsWithPlayerCount = await Promise.all(teams.map(async (team) => {
        const players = await playersDb.getByTeam(team.id);
        return { ...team, playerCount: players.length };
    }));

    // Determina el deporte por defecto basándose en la liga o la primera clave disponible
    const leagueSport = (activeLeague?.sport || activeLeague?.discipline || '').toLowerCase();
    const initialSportFilter = (leagueSport || SPORT_KEYS[0] || 'futbol').toLowerCase();

    renderListView(container, teamsWithPlayerCount, activeLeagueId, initialSportFilter, leagueSport);
}

function renderListView(container, teams, activeLeagueId, initialSportFilter, leagueSport = '') {
    let currentSportFilter = initialSportFilter;

    const render = () => {
        const getSport = (t) => getTeamSport(t, leagueSport);

        // Filtra los equipos comparando la disciplina/deporte de forma normalizada
        const filteredTeams = teams.filter(t => getSport(t) === currentSportFilter);

        container.innerHTML = `
            ${pageHeader({
                icon: 'shield',
                title: 'Gestión de Equipos',
                subtitle: 'Administra los clubes organizados por disciplina deportiva',
                actions: `<button id="btnNewTeam" class="btn btn-primary btn-sm">${icon('plus', { size: 16 })}<span>Nuevo Equipo</span></button>`
            })}

            <!-- NAVEGACIÓN POR PESTAÑAS (DEPORTES) -->
            <div class="sports-tabs-bar">
                ${SPORT_KEYS.map(key => {
                    const sportKeyNormalized = key.toLowerCase();
                    const sportData = SPORTS[key] || { name: key, icon: '🏆' };

                    // Cuenta los equipos asociados a esta disciplina
                    const count = teams.filter(t => getSport(t) === sportKeyNormalized).length;
                    const isActive = sportKeyNormalized === currentSportFilter;

                    return `
                        <button type="button" class="tab-btn ${isActive ? 'active' : ''}" data-sport="${sportKeyNormalized}" aria-pressed="${isActive}">
                            <span>${sportData.icon || '🏆'}</span>
                            <span>${sportData.name || key}</span>
                            <span class="tab-count">${count}</span>
                        </button>
                    `;
                }).join('')}
            </div>

            ${filteredTeams.length === 0 ? emptyState({
                icon: 'shield',
                title: `No hay equipos de ${SPORTS[currentSportFilter]?.name || 'este deporte'}`,
                message: 'Comienza registrando los equipos participantes en esta disciplina.',
                action: `<button id="btnNewTeamEmpty" class="btn btn-primary">${icon('plus', { size: 17 })}<span>Registrar primer equipo</span></button>`
            }) : `
                <div class="teams-grid">
                    ${filteredTeams.map(team => renderTeamCard(team)).join('')}
                </div>
            `}
        `;

        setupListEventListeners(container, activeLeagueId, currentSportFilter, (newSport) => {
            currentSportFilter = newSport;
            render();
        });
    };

    render();
}

function renderTeamCard(team) {
    const shieldUrl = (team.logo && team.logo.trim() !== '') ? team.logo : DEFAULT_SHIELD;
    const primaryColor = team.primaryColor || '#3b82f6';
    const secondaryColor = team.secondaryColor || '#1e293b';

    return `
        <div class="team-card" style="background: var(--color-bg-solid); border: 1px solid var(--color-border-strong); border-radius: 12px; overflow: hidden; display: flex; flex-direction: column; align-items: center; position: relative; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); width: 100%;">
            
            <div class="team-card-banner" style="height: 60px; width: 100%; display: block; background: linear-gradient(135deg, ${primaryColor} 50%, ${secondaryColor} 50%);"></div>

            <div class="team-shield-wrapper" style="margin-top: -35px; width: 70px; height: 70px; min-width: 70px; min-height: 70px; border-radius: 50%; background: var(--color-bg-solid-deep); border: 3px solid var(--color-bg-solid); overflow: hidden; display: flex; align-items: center; justify-content: center; z-index: 2;">
                <img src="${shieldUrl}" alt="${team.name}" onerror="this.src='${DEFAULT_SHIELD}'" style="width: 70px; height: 70px; max-width: 70px; max-height: 70px; object-fit: cover; display: block;">
            </div>

            <div class="team-card-body" style="padding: 0.75rem 1rem; width: 100%; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 0.25rem;">
                <h3 class="team-title" style="font-size: 1.1rem; font-weight: 700; color: var(--color-text-primary); margin: 0;">${team.name}</h3>
                <p class="team-location" style="font-size: 0.8rem; color: var(--color-text-muted); margin: 0;">${team.city ? `📍 ${team.city}` : 'Sede no especificada'}</p>
                <div class="team-badge" style="margin-top: 0.5rem; background: rgba(255, 255, 255, 0.05); border: 1px solid var(--color-border-strong); border-radius: 20px; padding: 0.25rem 0.75rem; font-size: 0.75rem; color: #cbd5e1;">
                    👥 ${team.playerCount || 0} Jugadores
                </div>
            </div>

            <div class="team-card-actions">
                <a href="#team/${team.id}" class="btn btn-sm btn-secondary" style="flex: 1; text-align: center;">Ver Detalle</a>
                <button type="button" class="btn btn-sm btn-icon btn-secondary btn-edit-team" data-id="${team.id}" title="Editar equipo" aria-label="Editar ${team.name}">${icon('edit', { size: 15 })}</button>
                <button type="button" class="btn btn-sm btn-icon btn-danger btn-delete-team" data-id="${team.id}" title="Eliminar equipo" aria-label="Eliminar ${team.name}">${icon('trash', { size: 15 })}</button>
            </div>
        </div>
    `;
}

function setupListEventListeners(container, activeLeagueId, currentSportFilter, onTabChange) {
    const goForm = () => renderFormView(container, activeLeagueId, null, currentSportFilter);
    container.querySelector('#btnNewTeam')?.addEventListener('click', goForm);
    container.querySelector('#btnNewTeamEmpty')?.addEventListener('click', goForm);

    container.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const selectedSport = e.currentTarget.dataset.sport;
            if (selectedSport) onTabChange(selectedSport);
        });
    });

    container.querySelectorAll('.btn-edit-team').forEach(btn => {
        btn.addEventListener('click', async () => {
            const id = Number(btn.dataset.id);
            if (!id) return;
            const team = await teamsDb.getById(id);
            if (team) renderFormView(container, activeLeagueId, team, currentSportFilter);
        });
    });

    container.querySelectorAll('.btn-delete-team').forEach(btn => {
        btn.addEventListener('click', async () => {
            const id = Number(btn.dataset.id);
            if (!id) return;
            const leagueMatches = await matchesDb.getByLeague(activeLeagueId);
            const hasMatches = leagueMatches.some(m => m.homeTeamId === id || m.awayTeamId === id);

            if (hasMatches) {
                toast.warning('No se puede eliminar este equipo porque ya tiene partidos registrados.');
                return;
            }

            const confirmed = await confirmAction('Eliminar Equipo', '¿Estás seguro de eliminar este equipo? Se eliminarán también sus jugadores asociados.', { confirmText: 'Sí, eliminar' });
            if (confirmed) {
                try {
                    const players = await playersDb.getByTeam(id);
                    for (const player of players) {
                        await playersDb.delete(player.id);
                    }
                    await teamsDb.delete(id);
                    toast.success('Equipo eliminado con éxito');
                    renderTeams(container);
                } catch (err) {
                    toast.error('Error al eliminar el equipo: ' + (err.message || err));
                }
            }
        });
    });
}

function renderFormView(container, leagueId, teamToEdit = null, defaultSport = 'futbol') {
    const isEdit = !!teamToEdit;
    let processedImageBase64 = teamToEdit?.logo || '';
    const selectedSport = getTeamSport(teamToEdit || { sport: defaultSport });

    container.innerHTML = `
      <div class="team-form-card" style="background: var(--color-bg-solid); border: 1px solid var(--color-border-strong); border-radius: 12px; padding: 1.5rem; max-width: 600px; margin: 0 auto 100px auto;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                <h2 class="text-xl font-bold">${isEdit ? 'Editar Equipo' : 'Nuevo Equipo'}</h2>
                <button id="btnBackToList" class="btn btn-secondary text-sm">&larr; Volver</button>
            </div>

            <form id="teamForm">
                <div style="display: flex; flex-direction: column; gap: 1.25rem;">
                    
                    <!-- Carga de Escudo -->
                    <div style="text-align: center;">
                        <label class="label text-sm mb-2" style="display: block;">Escudo del Equipo</label>
                        <div class="image-upload-circle" style="position: relative; width: 90px; height: 90px; border-radius: 50%; border: 2px dashed #475569; overflow: hidden; margin: 0 auto; background: var(--color-bg-solid-deep); display: flex; align-items: center; justify-content: center;">
                            <img id="shieldPreview" src="${processedImageBase64 || DEFAULT_SHIELD}" onerror="this.src='${DEFAULT_SHIELD}'" style="width: 90px; height: 90px; max-width: 90px; max-height: 90px; object-fit: cover; display: block;">
                            
                            <label for="shieldFileInput" style="position: absolute; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; cursor: pointer;">
                                <img src="${UPLOAD_ICON}" alt="Subir" style="width: 28px; height: 28px;">
                            </label>
                            <input type="file" id="shieldFileInput" accept="image/*" style="display: none;">
                        </div>
                        <span class="text-xs text-muted" style="margin-top: 0.5rem; display: block;">Haz clic en el ícono para seleccionar imagen</span>
                    </div>

                    <div class="form-group">
                        <label class="label text-sm">Nombre del Equipo</label>
                        <input type="text" name="name" class="input" value="${teamToEdit?.name || ''}" required placeholder="Ej. Real Madrid" maxlength="60" style="width: 100%; box-sizing: border-box;">
                    </div>

                    <div class="form-group">
                        <label class="label text-sm">Disciplina Deportiva</label>
                        <select name="sport" class="input" required style="width: 100%; box-sizing: border-box;">
                            ${SPORT_KEYS.map(key => {
                                const keyNormalized = key.toLowerCase();
                                return `
                                    <option value="${keyNormalized}" ${keyNormalized === selectedSport ? 'selected' : ''}>
                                        ${SPORTS[key]?.icon || '🏆'} ${SPORTS[key]?.name || key}
                                    </option>
                                `;
                            }).join('')}
                        </select>
                    </div>

                    <div class="form-group">
                        <label class="label text-sm">Ciudad / Sede (Opcional)</label>
                        <input type="text" name="city" class="input" value="${teamToEdit?.city || ''}" placeholder="Ej. Madrid" maxlength="60" style="width: 100%; box-sizing: border-box;">
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                        <div class="form-group">
                            <label class="label text-sm">Color Principal</label>
                            <input type="color" name="primaryColor" class="input" value="${teamToEdit?.primaryColor || '#3b82f6'}" style="height: 40px; padding: 2px; width: 100%; box-sizing: border-box;">
                        </div>

                        <div class="form-group">
                            <label class="label text-sm">Color Secundario</label>
                            <input type="color" name="secondaryColor" class="input" value="${teamToEdit?.secondaryColor || '#1e293b'}" style="height: 40px; padding: 2px; width: 100%; box-sizing: border-box;">
                        </div>
                    </div>

                    <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 1rem;">
                        <button type="button" id="btnCancelForm" class="btn btn-secondary">Cancelar</button>
                        <button type="submit" class="btn btn-primary">${isEdit ? 'Guardar Cambios' : 'Crear Equipo'}</button>
                    </div>
                </div>
            </form>
        </div>
    `;

    const fileInput = container.querySelector('#shieldFileInput');
    const previewImg = container.querySelector('#shieldPreview');

    fileInput?.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                canvas.width = 150;
                canvas.height = 150;
                ctx.drawImage(img, 0, 0, 150, 150);
                
                previewImg.src = canvas.toDataURL('image/webp', 0.85);
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    });

    const goBack = () => renderTeams(container);
    container.querySelector('#btnBackToList')?.addEventListener('click', goBack);
    container.querySelector('#btnCancelForm')?.addEventListener('click', goBack);

    container.querySelector('#teamForm').onsubmit = async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        
        const currentPreviewSrc = previewImg.src;
        const finalLogo = currentPreviewSrc.includes('no-image') ? '' : currentPreviewSrc;
        const selectedSportVal = formData.get('sport').toLowerCase();

        const teamData = {
            leagueId: Number(leagueId),
            name: formData.get('name').trim(),
            sport: selectedSportVal,
            discipline: selectedSportVal, // Guardamos ambas claves para compatibilidad
            city: formData.get('city').trim(),
            primaryColor: formData.get('primaryColor'),
            secondaryColor: formData.get('secondaryColor'),
            logo: finalLogo
        };

        const existingTeams = await teamsDb.getByLeague(leagueId);
        const duplicate = existingTeams.find(t => t.name.toLowerCase() === teamData.name.toLowerCase() && t.id !== teamToEdit?.id);
        
        if (duplicate) {
            toast.warning('Ya existe un equipo con ese nombre en esta liga.');
            return;
        }

        if (isEdit) {
            await teamsDb.update(teamToEdit.id, teamData);
            toast.success('Equipo actualizado con éxito');
        } else {
            await teamsDb.create(teamData);
            toast.success('Equipo creado con éxito');
        }

        renderTeams(container);
    };
}