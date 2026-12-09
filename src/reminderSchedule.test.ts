import {describe,it,expect} from 'vitest';
// The production sender is plain JavaScript for Vercel's Node runtime.
// @ts-expect-error JavaScript module without a separate declaration file
import {dailyMessage} from '../api/attendance-reminder.js';
describe('nightly push schedule',()=>{
  it('queues 9:30 PM IST even if the morning cron runs late',()=>{
    const first=dailyMessage('app','phone',new Date('2026-11-28T00:00:00Z'));
    const late=dailyMessage('app','phone',new Date('2026-11-28T00:59:59Z'));
    expect(first.send_after).toBe('2026-11-28T16:00:00.000Z');
    expect(late.idempotency_key).toBe(first.idempotency_key);
    expect(first.filters).toEqual([{field:'tag',key:'medtrack_reminder',relation:'=',value:'enabled'}]);
    expect(dailyMessage('app','phone',new Date('2026-11-29T00:00:00Z')).idempotency_key).not.toBe(first.idempotency_key);
  });
  it('does not send an old reminder after tonight’s deadline',()=>{
    expect(dailyMessage('app','phone',new Date('2026-11-28T16:01:00Z'))).toBeNull();
  });
});
