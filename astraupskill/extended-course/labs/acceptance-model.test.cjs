'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { initial, transition: step } = require('./acceptance-model.cjs');
const propose = s => step(s, {type:'propose', id:'A', text:'cedar'});
test('rejected candidate does not change accepted state', () => {
 const base=initial(); const candidate=propose(base);
 const end=step(candidate,{type:'reject',id:'A'});
 assert.equal(end.accepted,''); assert.equal(end.receipt,null); assert.equal(end.pending,null);
 assert.equal(base.pending,null);
});
test('acknowledgment cannot precede persistence', () => {
 assert.throws(()=>step(propose(initial()),{type:'ack',id:'A'}),/before persistence/);
});
test('lost acknowledgment leaves accepted state and unresolved attempt', () => {
 const persisted=step(propose(initial()),{type:'persist',id:'A'});
 const disconnected=step(persisted,{type:'disconnect',id:'A'});
 assert.equal(disconnected.accepted,'cedar'); assert.equal(disconnected.receipt,null);
 assert.equal(disconnected.pending.persisted,true);
 assert.throws(()=>step(disconnected,{type:'reject',id:'A'}),/accepted work/);
});
test('acknowledgment settles exactly the named attempt', () => {
 const persisted=step(propose(initial()),{type:'persist',id:'A'});
 assert.throws(()=>step(persisted,{type:'ack',id:'B'}),/unknown attempt/);
 const end=step(persisted,{type:'ack',id:'A'});
 assert.equal(end.receipt,'A'); assert.equal(end.pending,null); assert.equal(end.accepted,'cedar');
});
test('tombstone prevents a new attempt under the same identity', () => {
 const deleted=step(propose(initial()),{type:'delete'});
 assert.throws(()=>propose(deleted),/deleted identity/);
});
