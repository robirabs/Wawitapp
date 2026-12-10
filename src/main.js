import { initAuth, loadRoomMessages, searchFamiliesDirectory } from './api.js';
import { tr } from './i18n.js';
import { closeModal, openModal, patchState, showToast, state, subscribe } from './state.js';
import { renderAvatar } from './ui.js';
import { escapeHtml } from './utils.js';
import { bindChatEvents, renderChatView } from './views/chatView.js';
import { bindCommunityEvents, renderCommunityView } from './views/communityView.js';
import {
  bindDonationModals,
  bindDonationsEvents,
  renderDonationDetailModal,
  renderDonationsView,
  renderPublishDonationModal,
} from './views/donationsView.js';
import {
  bindForumModals,
  bindForumsEvents,
  renderCreateForumThreadModal,
  renderEditForumReplyModal,
  renderEditForumThreadModal,
  renderForumsView,
} from './views/forumsView.js';
import { bindUnauthenticatedEvents, renderUnauthenticatedExperience } from './views/landingAndAuth.js';
import {
  bindEditProfileModal,
  bindProfileEvents,
  renderAboutView,
  renderEditProfileModal,
  renderProfileView,
} from './views/profileView.js';
import {
  bindModerationTriggers,
  bindSocialModals,
  renderBlockConfirmModal,
  renderBlockedUsersModal,
  renderEditPostModal,
  renderFamilyProfileModal,
  renderFriendsModal,
  renderHouseholdModal,
  renderLanguagePickerModal,
  renderNotificationsModal,
  renderReportContentModal,
} from './views/socialModals.js';

function getTabs() {
  return [
    {
      id: 'donations',
      label: tr('Donaciones', 'Donations'),
      icon: 'volunteer_activism',
      topTitle: tr('Donaciones Solidarias', 'Solidarity Donations'),
    },
    {
      id: 'community',
      label: tr('Comunidad', 'Community'),
      icon: 'groups',
      topTitle: tr('Comunidad Wawitapp', 'Wawitapp Community'),
    },
    {
      id: 'forums',
      label: tr('Foros', 'Forums'),
      icon: 'forum',
      topTitle: tr('Foros de Apoyo', 'Support Forums'),
    },
    {
      id: 'chat',
      label: tr('Mensajes', 'Messages'),
      icon: 'chat_bubble',
      topTitle: tr('Mensajes', 'Messages'),
    },
    {
      id: 'profile',
      label: tr('Perfil', 'Profile'),
      icon: 'person',
      topTitle: tr('Mi Perfil', 'My Profile'),
    },
  ];
}

function renderModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!state.modal) {
    modalRoot.innerHTML = '';
    return;
  }

  let html = '';
  switch (state.modal.type) {
    case 'publish_donation':
      html = renderPublishDonationModal();
      break;
    case 'donation_detail':
      html = renderDonationDetailModal(state.modal.data);
      break;
    case 'create_forum_thread':
      html = renderCreateForumThreadModal();
      break;
    case 'edit_forum_thread':
      html = renderEditForumThreadModal(state.modal.data);
      break;
    case 'edit_forum_reply':
      html = renderEditForumReplyModal(state.modal.data);
      break;
    case 'edit_post':
      html = renderEditPostModal(state.modal.data);
      break;
    case 'friends_sheet':
      html = renderFriendsModal();
      break;
    case 'family_profile':
      html = renderFamilyProfileModal();
      break;
    case 'household_sheet':
      html = renderHouseholdModal();
      break;
    case 'notifications_sheet':
      html = renderNotificationsModal();
      break;
    case 'edit_profile':
      html = renderEditProfileModal();
      break;
    case 'report_content':
      html = renderReportContentModal(state.modal.data);
      break;
    case 'block_confirm':
      html = renderBlockConfirmModal(state.modal.data);
      break;
    case 'blocked_users':
      html = renderBlockedUsersModal();
      break;
    case 'language_picker':
      html = renderLanguagePickerModal();
      break;
    default:
      html = '';
  }

  modalRoot.innerHTML = html;

  modalRoot.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeModal);
  });
  modalRoot.querySelector('.modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-backdrop')) closeModal();
  });

  bindDonationModals(modalRoot);
  bindForumModals(modalRoot);
  bindSocialModals(modalRoot);
  bindEditProfileModal(modalRoot);
  bindModerationTriggers(modalRoot);
}

function renderAuthenticatedApp(appRoot) {
  const user = state.currentUser;
  const tabs = getTabs();
  const unreadNotifs = state.notifications.filter((n) => !n.is_read).length;
  const pendingFriends = state.friendFamilies.filter((f) => f.status === 'PENDING' && f.is_incoming).length;
  const currentTabMeta =
    state.activeTab === 'about'
      ? { topTitle: tr('Sobre Wawitapp', 'About Wawitapp'), id: 'profile' }
      : tabs.find((t) => t.id === state.activeTab) || tabs[1];

  let mainContentHtml = '';
  if (state.activeTab === 'community') mainContentHtml = renderCommunityView();
  else if (state.activeTab === 'donations') mainContentHtml = renderDonationsView();
  else if (state.activeTab === 'forums') mainContentHtml = renderForumsView();
  else if (state.activeTab === 'chat') mainContentHtml = renderChatView();
  else if (state.activeTab === 'profile') mainContentHtml = renderProfileView();
  else if (state.activeTab === 'about') mainContentHtml = renderAboutView();

  appRoot.innerHTML = `
    <div class="app-shell">
      <!-- Desktop Sidebar -->
      <aside class="sidebar">
        <a href="#top" class="brand-lockup">
          <img src="./assets/wawitapp_isotype.png" alt="Wawitapp" />
          <div>
            <div class="brand-title">Wawitapp</div>
            <div class="brand-sub">${tr('Crianza 0–3 años', '0–3 Years Parenting')}</div>
          </div>
        </a>

        ${tabs.map(
          (tab) => `
          <button type="button" class="nav-item ${currentTabMeta.id === tab.id ? 'active' : ''}" data-nav-tab="${tab.id}">
            <span class="material-symbols-rounded ${currentTabMeta.id === tab.id ? 'filled' : ''}">${tab.icon}</span>
            <span>${tab.label}</span>
          </button>
        `
        ).join('')}

        <div class="divider" style="margin:10px 0;"></div>

        <button type="button" class="nav-item" id="sidebar-friends-btn">
          <span class="material-symbols-rounded">diversity_3</span>
          <span>${tr('Amistades', 'Friends')}</span>
          ${pendingFriends > 0 ? `<span class="nav-badge">${pendingFriends}</span>` : ''}
        </button>

        <button type="button" class="nav-item" id="sidebar-notifs-btn">
          <span class="material-symbols-rounded">notifications</span>
          <span>${tr('Notificaciones', 'Notifications')}</span>
          ${unreadNotifs > 0 ? `<span class="nav-badge">${unreadNotifs}</span>` : ''}
        </button>

        <div class="sidebar-footer">
          <div class="sidebar-user-chip">
            ${renderAvatar(user.full_name, user.avatar_url)}
            <div style="min-width:0;">
              <div style="font-weight:700;font-size:0.86rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(user.full_name)}</div>
              <div class="tiny" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(user.manual_location)}</div>
            </div>
          </div>
        </div>
      </aside>

      <!-- Main Column -->
      <div class="main-area">
        <header class="topbar">
          <div class="topbar-title-group">
            <img src="./assets/wawitapp_isotype.png" alt="" style="width:28px;height:28px;border-radius:8px;background:white;padding:2px;" />
            <h1 class="topbar-title">${escapeHtml(currentTabMeta.topTitle)}</h1>
          </div>
          <div class="topbar-actions">
            <button type="button" class="topbar-icon-btn" id="topbar-friends-btn" aria-label="${tr('Amistades', 'Friends')}">
              <span class="material-symbols-rounded" style="font-size:20px;">group</span>
              ${pendingFriends > 0 ? `<span class="badge-dot">${pendingFriends}</span>` : ''}
            </button>
            <button type="button" class="topbar-icon-btn" id="topbar-notifs-btn" aria-label="${tr('Notificaciones', 'Notifications')}">
              <span class="material-symbols-rounded" style="font-size:20px;">notifications</span>
              ${unreadNotifs > 0 ? `<span class="badge-dot">${unreadNotifs}</span>` : ''}
            </button>
          </div>
        </header>

        <main class="content-container">
          ${mainContentHtml}
        </main>
      </div>
    </div>

    <!-- Mobile Bottom Bar (same exact order as Android, Comunidad selected by default) -->
    <nav class="mobile-bottom-nav" aria-label="${tr('Navegación principal', 'Main navigation')}">
      ${tabs.map(
        (tab) => `
        <button type="button" class="mobile-nav-btn ${currentTabMeta.id === tab.id ? 'active' : ''}" data-nav-tab="${tab.id}">
          <span class="material-symbols-rounded ${currentTabMeta.id === tab.id ? 'filled' : ''}" style="font-size:22px;">${tab.icon}</span>
          <span>${tab.label}</span>
        </button>
      `
      ).join('')}
    </nav>
  `;

  appRoot.querySelectorAll('[data-nav-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-nav-tab');
      patchState({ activeTab: tab });
      if (tab === 'chat' && state.activeRoomId) {
        loadRoomMessages(state.activeRoomId);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  const openFriends = async () => {
    openModal('friends_sheet');
    try {
      await searchFamiliesDirectory(state.familySearchQuery || '');
    } catch {
      // silent
    }
  };

  appRoot.querySelector('#sidebar-friends-btn')?.addEventListener('click', openFriends);
  appRoot.querySelector('#topbar-friends-btn')?.addEventListener('click', openFriends);

  const openNotifs = () => openModal('notifications_sheet');
  appRoot.querySelector('#sidebar-notifs-btn')?.addEventListener('click', openNotifs);
  appRoot.querySelector('#topbar-notifs-btn')?.addEventListener('click', openNotifs);

  if (state.activeTab === 'community') bindCommunityEvents(appRoot);
  else if (state.activeTab === 'donations') bindDonationsEvents(appRoot);
  else if (state.activeTab === 'forums') bindForumsEvents(appRoot);
  else if (state.activeTab === 'chat') bindChatEvents(appRoot);
  else if (state.activeTab === 'profile' || state.activeTab === 'about') bindProfileEvents(appRoot);
  bindModerationTriggers(appRoot);
}

function captureFocusSnapshot() {
  const el = document.activeElement;
  if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA')) return null;
  if (!el.id) return null;
  return {
    id: el.id,
    start: el.selectionStart,
    end: el.selectionEnd,
  };
}

function restoreFocusSnapshot(snap) {
  if (!snap) return;
  const el = document.getElementById(snap.id);
  if (!el) return;
  el.focus({ preventScroll: true });
  if (typeof snap.start === 'number' && typeof el.setSelectionRange === 'function') {
    try {
      el.setSelectionRange(snap.start, snap.end);
    } catch {
      // input types like date/email may disallow setSelectionRange
    }
  }
}

function renderPublicExperience(appRoot, focusSnap) {
  appRoot.innerHTML = renderUnauthenticatedExperience();
  bindUnauthenticatedEvents(appRoot);
  renderModal();
  restoreFocusSnapshot(focusSnap);
}

function render() {
  const focusSnap = captureFocusSnapshot();
  const appRoot = document.getElementById('app');

  if (!appRoot) {
    return;
  }

  if (state.authStatus === 'authenticated') {
    renderAuthenticatedApp(appRoot);
    renderModal();
    restoreFocusSnapshot(focusSnap);
    return;
  }

  // Mientras se verifica la sesión o no hay sesión activa, mostramos siempre
  // la portada pública completa sin ocultarla detrás de un login obligatorio.
  renderPublicExperience(appRoot, focusSnap);
}

// Global dropdown menu toggle & click-outside close
document.addEventListener('click', (e) => {
  const toggleBtn = e.target.closest('[data-menu-toggle]');
  if (toggleBtn) {
    e.stopPropagation();
    const id = toggleBtn.getAttribute('data-menu-toggle');
    document.querySelectorAll('[data-menu-panel]').forEach((panel) => {
      if (panel.getAttribute('data-menu-panel') === id) {
        panel.hidden = !panel.hidden;
      } else {
        panel.hidden = true;
      }
    });
    return;
  }
  document.querySelectorAll('[data-menu-panel]').forEach((panel) => {
    panel.hidden = true;
  });
});

subscribe(render);
render();
initAuth().catch((err) => {
  showToast(err.message || tr('No se pudo conectar con Wawitapp.', 'Could not connect to Wawitapp.'), true);
});
