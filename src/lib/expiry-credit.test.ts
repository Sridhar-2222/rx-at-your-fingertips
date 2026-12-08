import { describe, it, expect } from 'bun:test';
import { blankCredit, checkSentProblem, checkReceivedProblem } from './expiry-credit';

describe('expiry-credit', () => {
  it('blankCredit returns empty form with today date', () => {
    const c = blankCredit();
    expect(c.sent.item).toBe('');
    expect(c.sent.batch).toBe('');
    expect(c.sent.qty).toBe('');
    expect(c.sent.mrp).toBe('');
    expect(c.received.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(c.received.amount).toBe('');
    expect(c.received.notes).toBe('');
  });

  describe('checkSentProblem', () => {
    it('returns null when all required fields are filled', () => {
      const sent = { item: 'Dolo', batch: 'AB123', qty: '10', mrp: '50', photo: '' };
      expect(checkSentProblem(sent)).toBeNull();
    });

    it('returns item when item is empty', () => {
      const sent = { item: '', batch: 'AB123', qty: '10', mrp: '50', photo: '' };
      expect(checkSentProblem(sent)).toBe('item');
    });

    it('returns item when item is only whitespace', () => {
      const sent = { item: '   ', batch: 'AB123', qty: '10', mrp: '50', photo: '' };
      expect(checkSentProblem(sent)).toBe('item');
    });

    it('returns batch when batch is empty', () => {
      const sent = { item: 'Dolo', batch: '', qty: '10', mrp: '50', photo: '' };
      expect(checkSentProblem(sent)).toBe('batch');
    });

    it('returns qty when qty is empty', () => {
      const sent = { item: 'Dolo', batch: 'AB123', qty: '', mrp: '50', photo: '' };
      expect(checkSentProblem(sent)).toBe('qty');
    });

    it('returns qty when qty is not a number', () => {
      const sent = { item: 'Dolo', batch: 'AB123', qty: 'abc', mrp: '50', photo: '' };
      expect(checkSentProblem(sent)).toBe('qty');
    });

    it('returns qty when qty is 0', () => {
      const sent = { item: 'Dolo', batch: 'AB123', qty: '0', mrp: '50', photo: '' };
      expect(checkSentProblem(sent)).toBe('qty');
    });

    it('returns qty when qty is negative', () => {
      const sent = { item: 'Dolo', batch: 'AB123', qty: '-5', mrp: '50', photo: '' };
      expect(checkSentProblem(sent)).toBe('qty');
    });

    it('accepts qty with decimal', () => {
      const sent = { item: 'Dolo', batch: 'AB123', qty: '10.5', mrp: '50', photo: '' };
      expect(checkSentProblem(sent)).toBeNull();
    });
  });

  describe('checkReceivedProblem', () => {
    it('returns null when all required fields are filled', () => {
      const recv = { amount: '1500', date: '2026-12-08', notes: '' };
      expect(checkReceivedProblem(recv)).toBeNull();
    });

    it('returns amount when amount is empty', () => {
      const recv = { amount: '', date: '2026-12-08', notes: '' };
      expect(checkReceivedProblem(recv)).toBe('amount');
    });

    it('returns amount when amount is not a number', () => {
      const recv = { amount: 'abc', date: '2026-12-08', notes: '' };
      expect(checkReceivedProblem(recv)).toBe('amount');
    });

    it('returns amount when amount is negative', () => {
      const recv = { amount: '-100', date: '2026-12-08', notes: '' };
      expect(checkReceivedProblem(recv)).toBe('amount');
    });

    it('accepts amount zero', () => {
      const recv = { amount: '0', date: '2026-12-08', notes: '' };
      expect(checkReceivedProblem(recv)).toBeNull();
    });

    it('returns date when date is empty', () => {
      const recv = { amount: '1500', date: '', notes: '' };
      expect(checkReceivedProblem(recv)).toBe('date');
    });

    it('returns date when date is invalid format', () => {
      const recv = { amount: '1500', date: '12-08-2026', notes: '' };
      expect(checkReceivedProblem(recv)).toBe('date');
    });

    it('accepts valid date YYYY-MM-DD', () => {
      const recv = { amount: '1500', date: '2026-12-08', notes: '' };
      expect(checkReceivedProblem(recv)).toBeNull();
    });

    it('allows notes to be empty', () => {
      const recv = { amount: '1500', date: '2026-12-08', notes: '' };
      expect(checkReceivedProblem(recv)).toBeNull();
    });
  });
});
