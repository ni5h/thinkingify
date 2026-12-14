// 🏅 Bookaroo's badges. Each one has a picture, a name, how to earn it, and a
// rule that checks if you have. Neo, invent your own badges here!

export interface Stats {
  listed: number;   // books you're offering or swapping right now
  received: number; // books you got in swaps and still have
  swaps: number;    // swaps you finished
  wishes: number;   // books on your wishlist
}

export interface Badge {
  emoji: string;
  name: string;
  how: string;
  earned: (s: Stats) => boolean;
}

export const BADGES: Badge[] = [
  { emoji: '📗', name: 'First Book', how: 'Offer your first book', earned: (s) => s.listed + s.received >= 1 },
  { emoji: '🔁', name: 'First Swap', how: 'Finish your first swap', earned: (s) => s.swaps >= 1 },
  { emoji: '🌟', name: 'Swap Star', how: 'Finish 3 swaps', earned: (s) => s.swaps >= 3 },
  { emoji: '📚', name: 'Book Sharer', how: 'Offer 5 books', earned: (s) => s.listed >= 5 },
  { emoji: '💙', name: 'Big Dreamer', how: 'Put 3 books on your wishlist', earned: (s) => s.wishes >= 3 },
];
