import { useEffect, useRef, useState } from 'react';
import { inviteUrl } from '../net/session';
export function RoomInvite({ code }: { code: string }) {
  const url = inviteUrl(code);
  const [status, setStatus] = useState<'idle'|'copied'|'manual'>('idle');
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (status === 'manual') { inputRef.current?.focus(); inputRef.current?.select(); } }, [status]);
  async function copy() {
    try { await navigator.clipboard.writeText(url); setStatus('copied'); }
    catch { setStatus('manual'); }
  }
  return <section className="invite-panel" aria-label="Приглашение друга">
    <div><span className="field-label">Код комнаты</span><strong className="room-code" data-testid="room-code">{code}</strong></div>
    <button className="btn secondary" onClick={copy} data-testid="invite-link">{status === 'copied' ? 'Ссылка скопирована' : 'Скопировать ссылку'}</button>
    {status === 'manual' && <label className="manual-share">Скопируй ссылку и отправь другу<input ref={inputRef} readOnly value={url} onFocus={e => e.currentTarget.select()}/></label>}
    {['localhost','127.0.0.1','[::1]'].includes(location.hostname) && <small className="lan-tip">Для двух устройств открой игру по адресу компьютера в одной сети Wi-Fi, а не через localhost.</small>}
    <span className="sr-only" aria-live="polite">{status === 'copied' ? 'Приглашение скопировано' : ''}</span>
  </section>;
}
