// Educational phase model: no Yjs, file writes, sockets, or application imports.
'use strict';
function initial() { return { accepted: '', pending: null, receipt: null, deleted: false }; }
function transition(state, event) {
  if (event.type === 'delete') return { ...state, deleted: true, pending: null };
  if (state.deleted) throw new Error('deleted identity');
  if (event.type === 'propose') {
    if (state.pending) throw new Error('attempt already pending');
    return { ...state, pending: { id: event.id, text: event.text, persisted: false } };
  }
  const attempt = state.pending;
  if (!attempt || attempt.id !== event.id) throw new Error('unknown attempt');
  if (event.type === 'reject') {
    if (attempt.persisted) throw new Error('cannot reject accepted work');
    return { ...state, pending: null };
  }
  if (event.type === 'persist') {
    return { ...state, accepted: attempt.text, pending: { ...attempt, persisted: true } };
  }
  if (event.type === 'ack') {
    if (!attempt.persisted) throw new Error('cannot acknowledge before persistence');
    return { ...state, receipt: attempt.id, pending: null };
  }
  if (event.type === 'disconnect') return state;
  throw new Error('unknown event');
}
module.exports = { initial, transition };
