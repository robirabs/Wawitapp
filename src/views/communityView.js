import {
  addComment,
  deleteComment,
  deletePost,
  loadFamilyPublicProfile,
  publishPost,
  refreshPosts,
  toggleCommentLike,
  togglePostLike,
} from '../api.js';
import { tr } from '../i18n.js';
import { openModal, patchState, showToast, state } from '../state.js';
import { renderAvatar, renderCommentSection, renderModerationMenuItems, renderThreeDotMenu } from '../ui.js';
import { escapeHtml, nl2brSafe, resolveVisibleCommunityPosts } from '../utils.js';

let postDraft = '';

function getVisiblePosts() {
  return resolveVisibleCommunityPosts({
    posts: state.posts,
    filter: state.communityFilter,
    currentUser: state.currentUser,
    friendFamilies: state.friendFamilies,
    blockedUserIds: state.blockedUserIds,
    blockedFamilyIds: state.blockedFamilyIds,
  });
}

export function renderCommunityView() {
  const user = state.currentUser;
  const posts = getVisiblePosts();
  const audienceLabel =
    state.communityAudience === 'FRIENDS'
      ? tr('Solo amistades', 'Friends only')
      : tr('Toda la comunidad', 'All community');
  const audienceIcon = state.communityAudience === 'FRIENDS' ? 'lock' : 'public';
  const regionLabel = String(user.manual_location || '').trim();
  const hasRegion = regionLabel && regionLabel.toLowerCase() !== 'hogar compartido';
  const firstName = escapeHtml(String(user.full_name || '').split(' ')[0] || 'Wawitapp');

  return `
    <div class="stack-md">
      <!-- Composer -->
      <div class="card stack-sm">
        <div class="row" style="align-items:flex-start;">
          ${renderAvatar(user.full_name, user.avatar_url)}
          <form id="community-composer-form" class="stack-sm" style="flex:1;">
            <textarea class="textarea" id="community-post-input" placeholder="${tr(`¿Qué consejo o experiencia quieres compartir hoy, ${firstName}?`, `What tip or experience do you want to share today, ${firstName}?`)}" style="min-height:76px;">${escapeHtml(postDraft)}</textarea>
            <div class="row-between" style="flex-wrap:wrap;">
              <div class="menu-wrap">
                <button type="button" class="btn btn-soft btn-sm" data-menu-toggle="composer-audience">
                  <span class="material-symbols-rounded" style="font-size:16px;">${audienceIcon}</span>
                  <span>${audienceLabel}</span>
                  <span class="material-symbols-rounded" style="font-size:16px;">keyboard_arrow_down</span>
                </button>
                <div class="dropdown-menu" data-menu-panel="composer-audience" style="left:0;right:auto;" hidden>
                  <button type="button" class="dropdown-item" data-set-audience="PUBLIC">
                    <span class="material-symbols-rounded" style="font-size:17px;">public</span>
                    <span>${tr('Toda la comunidad', 'All community')}</span>
                  </button>
                  <button type="button" class="dropdown-item" data-set-audience="FRIENDS">
                    <span class="material-symbols-rounded" style="font-size:17px;">lock</span>
                    <span>${tr('Solo amistades', 'Friends only')}</span>
                  </button>
                </div>
              </div>
              <button type="submit" class="btn btn-deep btn-sm">
                <span class="material-symbols-rounded" style="font-size:17px;">send</span>
                ${tr('Publicar', 'Post')}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Filter Bar -->
      <div class="row-between" style="flex-wrap:wrap;">
        <div class="chips-bar">
          <button type="button" class="chip ${state.communityFilter === 'ALL' ? 'active' : ''}" data-community-filter="ALL">${tr('Tu región', 'Your region')}</button>
          <button type="button" class="chip ${state.communityFilter === 'FRIENDS' ? 'active' : ''}" data-community-filter="FRIENDS">${tr('Solo amistades', 'Friends only')}</button>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="refresh-community-btn">
          <span class="material-symbols-rounded" style="font-size:16px;">refresh</span>
          ${tr('Actualizar', 'Refresh')}
        </button>
      </div>

      ${
        state.communityFilter === 'ALL' && hasRegion
          ? `<div class="info-banner" style="padding:9px 14px;font-size:0.82rem;">
               <span class="material-symbols-rounded" style="font-size:18px;color:var(--lavender-dark);">location_on</span>
               <span>${tr('Mostrando publicaciones de tu región:', 'Showing community posts near your area:')} <strong>${escapeHtml(regionLabel)}</strong></span>
             </div>`
          : ''
      }

      ${
        posts.length === 0
          ? `<div class="card" style="text-align:center;padding:34px 18px;">
               <div style="font-size:2rem;margin-bottom:6px;">💬</div>
               <div style="font-weight:700;">${
                 state.communityFilter === 'FRIENDS'
                   ? tr('Aún no hay publicaciones de amistades', 'No posts from friends yet')
                   : tr('Aún no hay publicaciones en tu región', 'No posts in your region yet')
               }</div>
               <div class="muted" style="margin-top:4px;">${tr('Publica el primer mensaje para compartir con tu ciudad y amistades.', 'Share the first post with families in your city and friends.')}</div>
             </div>`
          : posts
              .map((post) => {
                const canModify =
                  post.author_id === user.id || (user.family_id && post.family_id === user.family_id);
                const commentsOpen =
                  Boolean(state.communityExpandedComments[post.id]) || state.focusedCommunityPostId === post.id;
                const sortMode = state.communitySortModes[post.id] || 'MOST_RELEVANT';
                const showAll = Boolean(state.communityAllCommentsVisible[post.id]);
                const isFocused = state.focusedCommunityPostId === post.id;

                const postMenuItems = canModify
                  ? `<button type="button" class="dropdown-item" data-edit-post="${escapeHtml(post.id)}">
                       <span class="material-symbols-rounded" style="font-size:17px;color:var(--lavender-dark);">edit</span>
                       ${tr('Editar publicación', 'Edit post')}
                     </button>
                     <button type="button" class="dropdown-item danger" data-delete-post="${escapeHtml(post.id)}">
                       <span class="material-symbols-rounded" style="font-size:17px;">delete_outline</span>
                       ${tr('Eliminar', 'Delete')}
                     </button>`
                  : renderModerationMenuItems({
                      reportType: 'COMMUNITY_POST',
                      targetId: post.id,
                      reportedUserId: post.author_id || '',
                      reportedFamilyId: post.family_id || '',
                      preview: post.content || '',
                      displayName: post.displayAuthorName,
                    });

                return `
                  <article class="card stack-sm" data-post-id="${escapeHtml(post.id)}" style="${isFocused ? 'border:1.5px solid var(--lavender-dark);background:var(--soft-lavender-elevated);' : ''}">
                    <div class="row-between" style="align-items:flex-start;">
                      <div class="row" style="min-width:0;">
                        <button type="button" style="border:none;background:none;padding:0;" data-open-family-id="${escapeHtml(post.family_id || '')}">
                          ${renderAvatar(post.displayAuthorName, post.author_avatar_url)}
                        </button>
                        <div style="min-width:0;">
                          <div class="row" style="gap:6px;flex-wrap:wrap;">
                            <button type="button" class="text-link" style="color:var(--charcoal);font-size:0.95rem;" data-open-family-id="${escapeHtml(post.family_id || '')}">
                              ${escapeHtml(post.displayAuthorName)}
                            </button>
                            ${post.audience === 'FRIENDS' ? `<span class="pill pill-lavender"><span class="material-symbols-rounded" style="font-size:12px;">lock</span> ${tr('Amistades', 'Friends')}</span>` : ''}
                            ${post.edited_at ? `<span class="tiny">· ${tr('Editado', 'Edited')}</span>` : ''}
                          </div>
                          <div class="tiny">
                            ${post.resolvedLocation ? `📍 ${escapeHtml(post.resolvedLocation)} · ` : ''}${escapeHtml(post.relativeTime)}
                          </div>
                        </div>
                      </div>
                      ${renderThreeDotMenu(`post-${post.id}`, postMenuItems)}
                    </div>

                    <div style="font-size:0.95rem;line-height:1.55;">${nl2brSafe(post.content)}</div>

                    <div class="row" style="gap:20px;padding-top:4px;">
                      <button type="button" class="btn btn-sm" style="background:transparent;padding:4px 6px;color:${post.isLikedByMe ? 'var(--coral-heart)' : 'var(--gray)'};" data-like-post="${escapeHtml(post.id)}">
                        <span class="material-symbols-rounded ${post.isLikedByMe ? 'filled' : ''}" style="font-size:19px;">favorite</span>
                        <span>${post.likes_count || 0}</span>
                      </button>

                      <button type="button" class="btn btn-sm" style="background:transparent;padding:4px 6px;color:${commentsOpen ? 'var(--lavender-dark)' : 'var(--gray)'};" data-toggle-post-comments="${escapeHtml(post.id)}">
                        <span class="material-symbols-rounded" style="font-size:19px;">chat_bubble_outline</span>
                        <span>${post.comments_count || 0} ${tr('comentarios', 'comments')}</span>
                      </button>
                    </div>

                    ${
                      commentsOpen
                        ? renderCommentSection({
                            scopeKey: `post-${post.id}`,
                            comments: post.comments || [],
                            sortMode,
                            showAll,
                            currentUserId: user.id,
                            relevanceFn: (c) => (c.likes_count || 0) * 2 + (c.author_id === post.author_id ? 1 : 0),
                            likeAttr: `data-like-comment="${escapeHtml(post.id)}" data-comment-id`,
                            deleteAttr: `data-delete-comment="${escapeHtml(post.id)}" data-del-comment-id`,
                            reportType: 'COMMUNITY_COMMENT',
                            sortAttr: `data-sort-post="${escapeHtml(post.id)}" data-sort-mode`,
                            toggleAllAttr: `data-toggle-all-post="${escapeHtml(post.id)}" data-toggle-dir`,
                            submitAttr: `data-submit-comment="${escapeHtml(post.id)}"`,
                          })
                        : ''
                    }
                  </article>
                `;
              })
              .join('')
      }
    </div>
  `;
}

export function bindCommunityEvents(container) {
  if (state.focusedCommunityPostId) {
    const targetId = state.focusedCommunityPostId;
    const postEl = container.querySelector(`[data-post-id="${CSS.escape(targetId)}"]`);
    if (postEl) {
      setTimeout(() => {
        postEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    }
    state.focusedCommunityPostId = null;
    state.communityExpandedComments = { ...state.communityExpandedComments, [targetId]: true };
  }

  const input = container.querySelector('#community-post-input');
  input?.addEventListener('input', () => {
    postDraft = input.value;
  });

  container.querySelectorAll('[data-set-audience]').forEach((btn) => {
    btn.addEventListener('click', () => {
      patchState({ communityAudience: btn.getAttribute('data-set-audience') });
    });
  });

  container.querySelector('#community-composer-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const content = postDraft.trim();
    if (!content) return;
    try {
      await publishPost(content, state.communityAudience);
      postDraft = '';
      showToast(tr('Publicación compartida en Comunidad.', 'Post shared to Community.'));
    } catch (err) {
      showToast(err.message, true);
    }
  });

  container.querySelectorAll('[data-community-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      patchState({ communityFilter: btn.getAttribute('data-community-filter') });
    });
  });

  container.querySelector('#refresh-community-btn')?.addEventListener('click', async () => {
    try {
      await refreshPosts();
      showToast(tr('Muro actualizado.', 'Community wall updated.'));
    } catch (err) {
      showToast(err.message, true);
    }
  });

  container.querySelectorAll('[data-like-post]').forEach((btn) => {
    btn.addEventListener('click', () => togglePostLike(btn.getAttribute('data-like-post')));
  });

  container.querySelectorAll('[data-toggle-post-comments]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-toggle-post-comments');
      patchState({
        communityExpandedComments: {
          ...state.communityExpandedComments,
          [id]: !state.communityExpandedComments[id],
        },
      });
    });
  });

  container.querySelectorAll('[data-sort-post]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const postId = btn.getAttribute('data-sort-post');
      const mode = btn.getAttribute('data-sort-mode');
      patchState({
        communitySortModes: { ...state.communitySortModes, [postId]: mode },
        communityAllCommentsVisible: {
          ...state.communityAllCommentsVisible,
          [postId]: mode === 'ALL_COMMENTS',
        },
      });
    });
  });

  container.querySelectorAll('[data-toggle-all-post]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const postId = btn.getAttribute('data-toggle-all-post');
      const expand = btn.getAttribute('data-toggle-dir') === 'expand';
      patchState({
        communityAllCommentsVisible: { ...state.communityAllCommentsVisible, [postId]: expand },
      });
    });
  });

  container.querySelectorAll('[data-submit-comment]').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const postId = form.getAttribute('data-submit-comment');
      const txt = form.comment.value.trim();
      if (!txt) return;
      try {
        await addComment(postId, txt);
        form.comment.value = '';
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  container.querySelectorAll('[data-like-comment]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const postId = btn.getAttribute('data-like-comment');
      const commentId = btn.getAttribute('data-comment-id');
      toggleCommentLike(postId, commentId);
    });
  });

  container.querySelectorAll('[data-delete-comment]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const postId = btn.getAttribute('data-delete-comment');
      const commentId = btn.getAttribute('data-del-comment-id');
      try {
        await deleteComment(postId, commentId);
        showToast(tr('Comentario eliminado.', 'Comment deleted.'));
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  container.querySelectorAll('[data-edit-post]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const post = state.posts.find((p) => p.id === btn.getAttribute('data-edit-post'));
      if (post) openModal('edit_post', post);
    });
  });

  container.querySelectorAll('[data-delete-post]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const postId = btn.getAttribute('data-delete-post');
      if (!confirm(tr('¿Eliminar esta publicación y sus comentarios?', 'Delete this post and its comments?'))) return;
      try {
        await deletePost(postId);
        showToast(tr('Publicación eliminada.', 'Post deleted.'));
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  container.querySelectorAll('[data-open-family-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const fid = btn.getAttribute('data-open-family-id');
      if (!fid) return;
      try {
        await loadFamilyPublicProfile(fid);
        openModal('family_profile');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}
