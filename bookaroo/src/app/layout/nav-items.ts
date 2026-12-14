// 🧭 This is the list of everything in Bookaroo's menu.
// Want to change a word or an emoji in the menu? Change it here!

export interface NavItem {
  label: string; // the words you see in the menu
  emoji: string; // the little picture next to the words
  path: string;  // the web address that the menu item goes to
}

export interface NavSection {
  heading: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    heading: 'Discover',
    items: [
      { label: 'Home', emoji: '🏠', path: '/' },
      { label: 'Discover Books', emoji: '🔍', path: '/discover' },
      { label: "Reader's Corner", emoji: '⭐', path: '/readers-corner' },
      { label: 'Story Studio', emoji: '✏️', path: '/story-studio' },
    ],
  },
  {
    heading: 'My Books',
    items: [
      { label: 'Add a Book', emoji: '➕', path: '/add-book' },
      { label: 'My Exchanges', emoji: '🔁', path: '/exchanges' },
      { label: 'My Bookshelf', emoji: '📚', path: '/bookshelf' },
      { label: 'My Wishlist', emoji: '💙', path: '/wishlist' },
    ],
  },
  {
    heading: 'My Space',
    items: [
      { label: 'My Stories & Drafts', emoji: '📝', path: '/stories' },
      { label: 'My Collaborations', emoji: '🤝', path: '/collaborations' },
      { label: 'My Profile', emoji: '🙂', path: '/profile' },
    ],
  },
];
