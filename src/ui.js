import { COMMENT_SORT_MODES } from './constants.js';
import { localizeSortMode, tr } from './i18n.js';
import { escapeHtml, getInitials, resolveOrderedComments, searchCities } from './utils.js';

export function renderAvatar(name, avatarUrl, sizeClass = '') {
  if (avatarUrl) {
    return `<div class="avatar ${sizeClass}"><img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(name)}" loading="lazy" /></div>`;
  }
  return `<div class="avatar ${sizeClass}">${escapeHtml(getInitials(name))}</div>`;
}

export function renderThreeDotMenu(menuId, itemsHtml) {
  return `
    <div class="menu-wrap" data-menu-root="${escapeHtml(menuId)}">
      <button type="button" class="icon-btn" data-menu-toggle="${escapeHtml(menuId)}" aria-label="${tr('Opciones', 'Options')}">
        <span class="material-symbols-rounded" style="font-size:19px;">more_vert</span>
      </button>
      <div class="dropdown-menu" data-menu-panel="${escapeHtml(menuId)}" hidden>
        ${itemsHtml}
      </div>
    </div>
  `;
}

export function renderModerationMenuItems({
  reportType,
  targetId,
  reportedUserId = '',
  reportedFamilyId = '',
  preview = '',
  displayName = '',
}) {
  const blockTargetAttr =
    reportedUserId || reportedFamilyId
      ? `<button type="button" class="dropdown-item danger"
           data-block-user-id="${escapeHtml(reportedUserId || '')}"
           data-block-family-id="${escapeHtml(reportedFamilyId || '')}"
           data-block-name="${escapeHtml(displayName || tr('Usuario', 'User'))}">
           <span class="material-symbols-rounded" style="font-size:17px;">block</span>
           ${tr('Bloquear usuario', 'Block user')}
         </button>`
      : '';

  return `
    <button type="button" class="dropdown-item"
      data-report-type="${escapeHtml(reportType)}"
      data-report-id="${escapeHtml(targetId)}"
      data-report-user-id="${escapeHtml(reportedUserId || '')}"
      data-report-family-id="${escapeHtml(reportedFamilyId || '')}"
      data-report-preview="${escapeHtml(String(preview || '').slice(0, 180))}">
      <span class="material-symbols-rounded" style="font-size:17px;color:var(--coral-alert);">flag</span>
      ${tr('Denunciar', 'Report')}
    </button>
    ${blockTargetAttr}
  `;
}

export function renderCommentSection({
  scopeKey,
  comments,
  sortMode,
  showAll,
  currentUserId,
  relevanceFn,
  likeAttr,
  deleteAttr,
  editAttr = null,
  reportType = null,
  sortAttr,
  toggleAllAttr,
  submitAttr,
  placeholder = tr('Escribe un comentario...', 'Write a comment...'),
  emptyText = tr('Sé la primera familia en comentar.', 'Be the first family to comment.'),
}) {
  const { visible, hiddenCount } = resolveOrderedComments(comments, sortMode, showAll, relevanceFn);
  const localizedModes = COMMENT_SORT_MODES.map((m) => localizeSortMode(m));
  const currentSortObj = localizedModes.find((m) => m.id === sortMode) || localizedModes[0];

  const commentsHtml = visible.length
    ? visible
        .map((c) => {
          const isMine = Boolean(currentUserId && c.author_id === currentUserId);
          const likesCount = c.likes_count ?? c.upvotes_count ?? 0;
          const liked = Boolean(c.isLikedByMe || c.isUpvotedByMe);
          const authorLabel = c.displayAuthorName || c.author_name || tr('Familia Wawitapp', 'Wawitapp Family');

          let menuItemsHtml = '';
          if (isMine) {
            if (editAttr) {
              menuItemsHtml += `<button type="button" class="dropdown-item" ${editAttr}="${escapeHtml(c.id)}">
                <span class="material-symbols-rounded" style="font-size:17px;color:var(--lavender-dark);">edit</span>
                ${tr('Editar', 'Edit')}
              </button>`;
            }
            menuItemsHtml += `<button type="button" class="dropdown-item danger" ${deleteAttr}="${escapeHtml(c.id)}">
              <span class="material-symbols-rounded" style="font-size:17px;">delete_outline</span>
              ${tr('Eliminar comentario', 'Delete comment')}
            </button>`;
          } else if (reportType) {
            menuItemsHtml = renderModerationMenuItems({
              reportType,
              targetId: c.id,
              reportedUserId: c.author_id || '',
              reportedFamilyId: c.family_id || '',
              preview: c.content || '',
              displayName: authorLabel,
            });
          }

          return `
            <div class="comment-bubble">
              <div class="row-between" style="gap:6px;margin-bottom:4px;">
                <div style="font-size:0.78rem;color:var(--gray);font-weight:600;">
                  <strong style="color:var(--charcoal);">${escapeHtml(authorLabel)}</strong> · ${escapeHtml(c.relativeTime || tr('Ahora', 'Now'))}${c.edited_at ? ` · <span>${tr('Editado', 'Edited')}</span>` : ''}
                </div>
                <div class="row" style="gap:4px;">
                  <button type="button" class="btn btn-sm" style="background:transparent;padding:2px 6px;color:var(--lavender-dark);" ${likeAttr}="${escapeHtml(c.id)}">
                    <span class="material-symbols-rounded ${liked ? 'filled' : ''}" style="font-size:14px;">thumb_up</span>
                    <span>${likesCount}</span>
                  </button>
                  ${menuItemsHtml ? renderThreeDotMenu(`comment-${scopeKey}-${c.id}`, menuItemsHtml) : ''}
                </div>
              </div>
              <div style="font-size:0.88rem;line-height:1.45;">${escapeHtml(c.content)}</div>
            </div>
          `;
        })
        .join('')
    : `<div class="tiny" style="text-align:center;padding:8px 0;">${escapeHtml(emptyText)}</div>`;

  return `
    <div class="comments-drawer">
      <div class="row-between" style="flex-wrap:wrap;">
        <div class="menu-wrap">
          <button type="button" class="text-link row" style="gap:4px;font-size:0.79rem;" data-menu-toggle="sort-${escapeHtml(scopeKey)}">
            <span>${escapeHtml(currentSortObj.label)}</span>
            <span class="material-symbols-rounded" style="font-size:16px;">keyboard_arrow_down</span>
          </button>
          <div class="dropdown-menu" data-menu-panel="sort-${escapeHtml(scopeKey)}" style="left:0;right:auto;min-width:240px;" hidden>
            ${localizedModes.map(
              (m) => `
              <button type="button" class="dropdown-item" style="flex-direction:column;align-items:flex-start;gap:2px;" ${sortAttr}="${m.id}">
                <div style="font-weight:700;color:${m.id === sortMode ? 'var(--lavender-dark)' : 'var(--charcoal)'};">${escapeHtml(m.label)}</div>
                <div class="tiny" style="font-weight:500;">${escapeHtml(m.description)}</div>
              </button>
            `
            ).join('')}
          </div>
        </div>
        <span class="tiny">${comments.length} ${comments.length === 1 ? tr('comentario', 'comment') : tr('comentarios', 'comments')}</span>
      </div>

      ${commentsHtml}

      ${
        hiddenCount > 0
          ? `<button type="button" class="text-link" style="text-align:left;font-size:0.8rem;" ${toggleAllAttr}="expand">${tr(`Ver los ${comments.length} comentarios (${hiddenCount} más)`, `View all ${comments.length} comments (${hiddenCount} more)`)}</button>`
          : sortMode !== 'ALL_COMMENTS' && showAll && comments.length > 2
            ? `<button type="button" class="text-link" style="text-align:left;font-size:0.8rem;" ${toggleAllAttr}="collapse">${tr('Mostrar resumen', 'Show summary')}</button>`
            : ''
      }

      <form class="row" style="gap:8px;margin-top:2px;" ${submitAttr}>
        <input class="input" type="text" name="comment" placeholder="${escapeHtml(placeholder)}" style="padding:9px 12px;font-size:0.86rem;" required />
        <button type="submit" class="btn btn-deep btn-sm" aria-label="${tr('Enviar', 'Send')}">
          <span class="material-symbols-rounded" style="font-size:17px;">send</span>
        </button>
      </form>
    </div>
  `;
}

export function bindCityAutocomplete(inputEl, dropdownEl, onSelect) {
  if (!inputEl || !dropdownEl) return;

  const renderSuggestions = () => {
    const matches = searchCities(inputEl.value, 14);
    if (!matches.length) {
      dropdownEl.innerHTML = `<div style="padding:11px 14px;font-size:0.84rem;color:var(--coral-alert);font-weight:600;">${tr(`No se encontraron ciudades con "${escapeHtml(inputEl.value)}".`, `No cities found matching "${escapeHtml(inputEl.value)}".`)}</div>`;
    } else {
      dropdownEl.innerHTML = matches
        .map(
          (city) => `
        <button type="button" class="city-suggestion-item" data-city-option="${escapeHtml(city)}">
          <span class="material-symbols-rounded" style="font-size:16px;color:var(--lavender-dark);">location_on</span>
          <span>${escapeHtml(city)}</span>
        </button>`
        )
        .join('');
    }
    dropdownEl.hidden = false;
  };

  inputEl.addEventListener('focus', renderSuggestions);
  inputEl.addEventListener('input', () => {
    onSelect(inputEl.value);
    renderSuggestions();
  });

  dropdownEl.addEventListener('mousedown', (e) => {
    const btn = e.target.closest('[data-city-option]');
    if (!btn) return;
    e.preventDefault();
    const city = btn.getAttribute('data-city-option');
    inputEl.value = city;
    onSelect(city);
    dropdownEl.hidden = true;
  });

  inputEl.addEventListener('blur', () => {
    setTimeout(() => {
      dropdownEl.hidden = true;
    }, 150);
  });
}
