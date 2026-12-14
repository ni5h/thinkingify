import { Listing } from '../models/book.model';
import { Exchange, ExchangeStatus } from '../models/exchange.model';

// 📜 THE RULES OF SWAPPING. This file decides what is allowed.
// The buttons on the screen and the code that changes the books both ask
// these rules, so nobody can break them just by finding a sneaky way around.

export type ExchangeAction =
  | 'accept' | 'decline' | 'withdraw' | 'confirm'
  | 'ask-cancel' | 'agree-cancel' | 'keep-going' | 'report';

export const STATUS_WORDS: Record<ExchangeStatus, string> = {
  pending: 'Waiting for an answer',
  handover_pending: 'Time to swap books',
  awaiting_confirmation: 'Waiting for both to confirm',
  completed: 'Swap complete!',
  declined: 'Not swapped',
  withdrawn: 'Taken back',
  cancelled: 'Cancelled',
  disputed: 'A teacher is helping',
};

// What can this student do with this swap right now?
export function allowedActions(exchange: Exchange, studentId: string): ExchangeAction[] {
  const isOwner = exchange.ownerId === studentId;
  const isRequester = exchange.requesterId === studentId;
  if (!isOwner && !isRequester) return [];

  if (exchange.status === 'pending') {
    return isOwner ? ['accept', 'decline'] : ['withdraw'];
  }

  if (exchange.status === 'handover_pending' || exchange.status === 'awaiting_confirmation') {
    if (exchange.cancelRequestedBy === studentId) return ['keep-going', 'report'];
    if (exchange.cancelRequestedBy) return ['agree-cancel', 'keep-going', 'report'];

    const actions: ExchangeAction[] = [];
    if (!exchange.confirmedBy.includes(studentId)) actions.push('confirm');
    // Once someone has their book, cancelling isn't safe. A teacher should help instead.
    if (exchange.confirmedBy.length === 0) actions.push('ask-cancel');
    actions.push('report');
    return actions;
  }

  return []; // finished swaps can't be changed
}

// Can this student ask for this swap? Answers with a problem, or null if it's fine.
export function requestProblem(
  requested: Listing | undefined,
  offered: Listing | undefined,
  requesterId: string,
  alreadyAsked: boolean,
): string | null {
  if (!requested || requested.status !== 'available') return 'That book is not up for a swap right now.';
  if (requested.ownerId === requesterId) return "You can't swap with yourself!";
  if (!offered || offered.ownerId !== requesterId) return 'You can only offer a book you own.';
  if (offered.status !== 'available') return 'That book of yours is not up for a swap right now.';
  if (alreadyAsked) return 'You have already asked for this book.';
  return null;
}
