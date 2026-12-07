import {
  addForumReply,
  createForumThread,
  deleteForumReply,
  deleteForumThread,
  refreshForums,
  toggleForumReplyUpvote,
  togglePinThread,
  toggleThreadUpvote,
} from '../api.js';
import { FORUM_CATEGORIES, resolveForumImage } from '../constants.js';
import { closeModal, openModal, patchState, showToast, state } from '../state.js';
import { renderCommentSection, renderThreeDotMenu } from '../ui.js';
import { escapeHtml, nl2brSafe, prioritizeUserForumThreads } from '../utils.js';

function renderThreadCard(thread, currentUser) {
  const canDelete = currentUser && thread.author_id && thread.author_id === currentUser.id;
  const imgUrl = resolveForumImage(thread.image_url);
  const bodyExpanded = Boolean(state.forumExpandedBodies[thread.id]);
  const longBody = (thread.body || '').length > 210 || (thread.body || '').split('\n').length > 4;
  const repliesExpanded = Boolean(state.forumExpandedReplies[thread.id]);
  const sortMode = state.forumSortModes[thread.id] || 'MOST_RELEVANT';
  const showAllReplies = Boolean(state.forumAllRepliesVisible[thread.id]);
  const isHighlighted = state.highlightedThreadId === thread.id;

  return `
    <article class="card stack-sm" style="${isHighlighted ? 'background:var(--soft-lavender);border:1.5px solid var(--lavender-dark);' : 'background:#FBFBFC;'}" id="thread-${escapeHtml(thread.id)}">
      <div class="row-between">
        <div class="tiny" style="font-weight:600;">
          <strong>${escapeHtml(thread.author_name)}</strong> · ${escapeHtml(thread.relativeTime)}
        </div>
        <div class="row" style="gap:4px;">
          <button type="button" class="icon-btn" title="${thread.isRecipeThread ? 'Fijar receta en perfil' : 'Guardar hilo en favoritos'}" data-pin-thread="${escapeHtml(thread.id)}" style="color:var(--lavender-dark);">
            <span class="material-symbols-rounded ${thread.isPinnedToProfile ? 'filled' : ''}" style="font-size:20px;">bookmark</span>
          </button>
          ${
            canDelete
              ? renderThreeDotMenu(
                  `thread-${thread.id}`,
                  `<button type="button" class="dropdown-item danger" data-delete-thread="${escapeHtml(thread.id)}">
                     <span class="material-symbols-rounded" style="font-size:17px;">delete_outline</span>
                     ${thread.isRecipeThread ? 'Eliminar receta' : 'Eliminar tema'}
                   </button>`
                )
              : ''
          }
        </div>
      </div>

      ${imgUrl ? `<img class="forum-thread-cover" src="${escapeHtml(imgUrl)}" alt="${escapeHtml(thread.title)}" loading="lazy" />` : ''}

      <h3 style="margin:2px 0 0;font-size:1.05rem;">${escapeHtml(thread.title)}</h3>

      <div style="font-size:0.93rem;line-height:1.55;" class="${!bodyExpanded && longBody ? 'line-clamp-4' : ''}">
        ${nl2brSafe(thread.body)}
      </div>

      ${
        longBody
          ? `<button type="button" class="text-link" style="align-self:flex-start;" data-toggle-body="${escapeHtml(thread.id)}">
               ${bodyExpanded ? 'Ver menos' : 'Ver más'}
             </button>`
          : ''
      }

      <div class="row-between" style="padding-top:4px;">
        <button type="button" class="btn btn-sm" style="background:transparent;padding:4px 8px;color:var(--lavender-dark);" data-upvote-thread="${escapeHtml(thread.id)}">
          <span class="material-symbols-rounded ${thread.isUpvotedByMe ? 'filled' : ''}" style="font-size:17px;">thumb_up</span>
          <span>Útil (${thread.upvotes_count || 0})</span>
        </button>

        <button type="button" class="text-link" style="color:${repliesExpanded ? 'var(--lavender-dark)' : 'var(--gray)'};" data-toggle-thread-replies="${escapeHtml(thread.id)}">
          ${repliesExpanded ? 'Ocultar respuestas' : `Responder (${thread.replies?.length || thread.replies_count || 0})`}
        </button>
      </div>

      ${
        repliesExpanded
          ? renderCommentSection({
              scopeKey: `thread-${thread.id}`,
              comments: thread.replies || [],
              sortMode,
              showAll: showAllReplies,
              currentUserId: currentUser.id,
              relevanceFn: (r) => r.upvotes_count || 0,
              likeAttr: `data-upvote-reply="${escapeHtml(thread.id)}" data-reply-id`,
              deleteAttr: `data-delete-reply="${escapeHtml(thread.id)}" data-del-reply-id`,
              sortAttr: `data-sort-thread="${escapeHtml(thread.id)}" data-sort-mode`,
              toggleAllAttr: `data-toggle-all-thread="${escapeHtml(thread.id)}" data-toggle-dir`,
              submitAttr: `data-submit-reply="${escapeHtml(thread.id)}"`,
              placeholder: 'Escribe tu consejo o respuesta...',
              emptyText: 'Aún no hay respuestas en este tema.',
            })
          : ''
      }
    </article>
  `;
}

export function renderForumsView() {
  const user = state.currentUser;
  const query = state.forumSearchQuery.trim().toLowerCase();
  const catId = state.selectedForumCategoryId;

  const filtered = state.threads.filter((t) => {
    const matchCat = !catId || t.category_id === catId;
    const matchQuery = !query || t.title.toLowerCase().includes(query) || t.body.toLowerCase().includes(query);
    return matchCat && matchQuery;
  });

  const { userThreads, teamThreads, combined } = prioritizeUserForumThreads(filtered);
  const selectedCat = FORUM_CATEGORIES.find((c) => c.id === catId);

  return `
    <div class="stack-md">
      <div class="row-between" style="flex-wrap:wrap;">
        <input class="input" type="search" id="forum-search-input" value="${escapeHtml(state.forumSearchQuery)}" placeholder="🔍 Buscar temas de salud, recetas o sueño..." style="max-width:440px;background:var(--white);" />
        <div class="row">
          <button type="button" class="btn btn-outline btn-sm" id="refresh-forums-btn">
            <span class="material-symbols-rounded" style="font-size:16px;">refresh</span>
          </button>
          <button type="button" class="btn btn-deep btn-sm" id="open-create-thread-btn">
            <span class="material-symbols-rounded" style="font-size:17px;">add</span>
            Nuevo tema
          </button>
        </div>
      </div>

      ${
        !selectedCat
          ? `
            <div class="stack-sm">
              <h2 style="margin:4px 0 0;font-size:1.2rem;">Categorías Destacadas</h2>
              <div class="grid-2">
                ${FORUM_CATEGORIES.map((cat) => {
                  const count = state.threads.filter((t) => t.category_id === cat.id).length;
                  return `
                    <div class="forum-category-card" data-select-forum-cat="${escapeHtml(cat.id)}">
                      <div class="row-between">
                        <span style="font-size:26px;">${cat.emoji}</span>
                        <span class="pill" style="background:var(--lavender);color:var(--white);">${count} temas</span>
                      </div>
                      <div>
                        <div style="font-weight:800;font-size:0.95rem;line-height:1.25;">${escapeHtml(cat.title)}</div>
                        <div class="muted" style="font-size:0.8rem;margin-top:4px;line-height:1.35;">${escapeHtml(cat.description)}</div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>

            <div class="stack-sm">
              <h2 style="margin:6px 0 0;font-size:1.2rem;">Hilos Recientes y Destacados</h2>
              ${
                userThreads.length === 0
                  ? `<div class="card" style="text-align:center;padding:24px;">
                       <div style="font-weight:700;">Aún no hay hilos creados por usuarios</div>
                       <div class="muted" style="margin-top:4px;">Pulsa "Nuevo tema" para abrir el primer debate de la comunidad.</div>
                     </div>`
                  : userThreads.map((t) => renderThreadCard(t, user)).join('')
              }
            </div>

            ${
              teamThreads.length
                ? `<div class="stack-sm">
                     <h3 style="margin:6px 0 0;color:var(--lavender-dark);">Guías del Equipo Wawitapp</h3>
                     ${teamThreads.map((t) => renderThreadCard(t, user)).join('')}
                   </div>`
                : ''
            }
          `
          : `
            <div class="card card-lavender row-between">
              <div class="row">
                <button type="button" class="btn btn-soft btn-sm" id="back-forum-cats-btn">
                  <span class="material-symbols-rounded" style="font-size:17px;">arrow_back</span>
                  Categorías
                </button>
                <span style="font-weight:800;">${selectedCat.emoji} ${escapeHtml(selectedCat.title)}</span>
              </div>
              <span class="pill pill-lavender">${combined.length} temas</span>
            </div>

            ${
              combined.length === 0
                ? `<div class="card" style="text-align:center;padding:28px;">No hay temas con esa búsqueda en esta categoría.</div>`
                : combined.map((t) => renderThreadCard(t, user)).join('')
            }
          `
      }
    </div>
  `;
}

export function renderCreateForumThreadModal() {
  const preselected = state.selectedForumCategoryId || FORUM_CATEGORIES[0].id;
  return `
    <div class="modal-backdrop">
      <div class="modal-card">
        <div class="row-between" style="margin-bottom:12px;">
          <h3 style="margin:0;">Crear nuevo hilo en Foros</h3>
          <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
        </div>
        <form id="create-forum-thread-form" class="stack-md">
          <div class="field-group">
            <label class="field-label">Categoría *</label>
            <select class="select" name="categoryId" required>
              ${FORUM_CATEGORIES.map(
                (c) => `<option value="${escapeHtml(c.id)}" ${c.id === preselected ? 'selected' : ''}>${c.emoji} ${escapeHtml(c.title)}</option>`
              ).join('')}
            </select>
          </div>
          <div class="field-group">
            <label class="field-label">Título del tema *</label>
            <input class="input" type="text" name="title" placeholder="Ej. Ideas prácticas para esta etapa" required />
          </div>
          <div class="field-group">
            <label class="field-label">Contenido / Paso a paso *</label>
            <textarea class="textarea" name="body" placeholder="Comparte tu pregunta, experiencia o receta..." required></textarea>
          </div>
          <div class="field-group">
            <label class="field-label">Agregar foto del tema (opcional)</label>
            <input class="input" type="file" id="forum-thread-file" accept="image/*" style="padding:8px;" />
          </div>
          <div class="row-between" style="justify-content:flex-end;">
            <button type="button" class="btn btn-soft" data-close-modal="true">Cancelar</button>
            <button type="submit" class="btn btn-deep" id="create-forum-submit">Publicar hilo</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function bindForumsEvents(container) {
  const search = container.querySelector('#forum-search-input');
  search?.addEventListener('input', () => {
    patchState({ forumSearchQuery: search.value });
  });

  container.querySelector('#refresh-forums-btn')?.addEventListener('click', async () => {
    try {
      await refreshForums();
      showToast('Foros actualizados.');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  container.querySelector('#open-create-thread-btn')?.addEventListener('click', () => {
    openModal('create_forum_thread');
  });

  container.querySelectorAll('[data-select-forum-cat]').forEach((card) => {
    card.addEventListener('click', () => {
      patchState({ selectedForumCategoryId: card.getAttribute('data-select-forum-cat'), highlightedThreadId: null });
    });
  });

  container.querySelector('#back-forum-cats-btn')?.addEventListener('click', () => {
    patchState({ selectedForumCategoryId: null, highlightedThreadId: null });
  });

  container.querySelectorAll('[data-toggle-body]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-toggle-body');
      patchState({
        forumExpandedBodies: { ...state.forumExpandedBodies, [id]: !state.forumExpandedBodies[id] },
      });
    });
  });

  container.querySelectorAll('[data-pin-thread]').forEach((btn) => {
    btn.addEventListener('click', () => togglePinThread(btn.getAttribute('data-pin-thread')));
  });

  container.querySelectorAll('[data-upvote-thread]').forEach((btn) => {
    btn.addEventListener('click', () => toggleThreadUpvote(btn.getAttribute('data-upvote-thread')));
  });

  container.querySelectorAll('[data-delete-thread]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-delete-thread');
      if (!confirm('¿Eliminar este tema permanentemente del foro?')) return;
      try {
        await deleteForumThread(id);
        showToast('Hilo eliminado del foro.');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  container.querySelectorAll('[data-toggle-thread-replies]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-toggle-thread-replies');
      patchState({
        forumExpandedReplies: { ...state.forumExpandedReplies, [id]: !state.forumExpandedReplies[id] },
      });
    });
  });

  container.querySelectorAll('[data-sort-thread]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-sort-thread');
      const mode = btn.getAttribute('data-sort-mode');
      patchState({
        forumSortModes: { ...state.forumSortModes, [id]: mode },
        forumAllRepliesVisible: { ...state.forumAllRepliesVisible, [id]: mode === 'ALL_COMMENTS' },
      });
    });
  });

  container.querySelectorAll('[data-toggle-all-thread]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-toggle-all-thread');
      const expand = btn.getAttribute('data-toggle-dir') === 'expand';
      patchState({ forumAllRepliesVisible: { ...state.forumAllRepliesVisible, [id]: expand } });
    });
  });

  container.querySelectorAll('[data-submit-reply]').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = form.getAttribute('data-submit-reply');
      const txt = form.comment.value.trim();
      if (!txt) return;
      try {
        await addForumReply(id, txt);
        form.comment.value = '';
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  container.querySelectorAll('[data-upvote-reply]').forEach((btn) => {
    btn.addEventListener('click', () => {
      toggleForumReplyUpvote(btn.getAttribute('data-upvote-reply'), btn.getAttribute('data-reply-id'));
    });
  });

  container.querySelectorAll('[data-delete-reply]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await deleteForumReply(btn.getAttribute('data-del-reply-id'));
        showToast('Respuesta eliminada.');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

export function bindForumModals(modalRoot) {
  modalRoot.querySelector('#create-forum-thread-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const btn = modalRoot.querySelector('#create-forum-submit');
    btn.disabled = true;
    btn.textContent = 'Publicando...';
    try {
      const fileInput = modalRoot.querySelector('#forum-thread-file');
      await createForumThread({
        categoryId: form.categoryId.value,
        title: form.title.value,
        body: form.body.value,
        imageFile: fileInput?.files?.[0] || null,
      });
      closeModal();
      showToast('Hilo publicado en el foro.');
    } catch (err) {
      showToast(err.message, true);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Publicar hilo';
    }
  });
}
