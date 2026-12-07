export const state = {
  authStatus: 'loading', // 'loading' | 'unauthenticated' | 'pending_otp' | 'needs_profile' | 'authenticated'
  authMode: 'landing', // 'landing' | 'login' | 'register' | 'forgot'
  pendingOtpEmail: '',
  pendingOtpPassword: '',
  needsProfileHint: null,

  currentUser: null,
  activeTab: 'community', // 'community' | 'donations' | 'forums' | 'chat' | 'profile' | 'about'

  // Community
  posts: [],
  communityFilter: 'ALL', // 'ALL' | 'FRIENDS'
  communityAudience: 'PUBLIC', // 'PUBLIC' | 'FRIENDS'
  communitySortModes: {},
  communityExpandedComments: {},
  communityAllCommentsVisible: {},

  // Donations
  donations: [],
  donationRequests: [],
  donationCategoryFilter: 'Todo',
  donationSearchQuery: '',

  // Forums
  threads: [],
  selectedForumCategoryId: null,
  forumSearchQuery: '',
  highlightedThreadId: null,
  forumSortModes: {},
  forumExpandedReplies: {},
  forumAllRepliesVisible: {},
  forumExpandedBodies: {},

  // Chat
  conversations: [],
  chatFilter: 'ALL', // 'ALL' | 'FRIENDS' | 'DELIVERIES'
  activeRoomId: null,
  messagesByRoom: {},
  lastHiddenRoom: null,

  // Family & Social
  myFamily: null,
  householdMembers: [],
  sentInvitations: [],
  pendingInvitesForMe: [],
  friendFamilies: [],
  familySearchQuery: '',
  familySearchResults: [],
  selectedFamilyProfile: null,

  // Notifications
  notifications: [],

  // Profile UI state
  profileActivityTab: null, // null | 'RECIPES' | 'FAVORITE_THREADS' | 'DONATIONS'

  // Global status / modals
  isBusy: false,
  errorBanner: null,
  modal: null, // { type, data }
};

const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function emit() {
  for (const fn of listeners) fn(state);
}

export function patchState(partial) {
  Object.assign(state, partial);
  emit();
}

export function openModal(type, data = null) {
  state.modal = { type, data };
  emit();
}

export function closeModal() {
  state.modal = null;
  emit();
}

export function showToast(message, isError = false) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${isError ? 'error' : ''}`;
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3400);
}
