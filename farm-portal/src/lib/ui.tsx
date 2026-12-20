import React from 'react';
import { useI18n } from '../i18n';

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-black/10 bg-white ${className}`}>{children}</div>;
}
export function Button({ children, variant = 'primary', className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' | 'amber' }) {
  const styles = { primary: 'bg-leaf-500 text-white active:bg-leaf-600', ghost: 'border border-black/15 text-[#3a4a3e] active:bg-black/5', danger: 'bg-alarm-600 text-white active:bg-alarm-700', amber: 'bg-yolk-500 text-white active:bg-yolk-700' }[variant];
  return <button className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition disabled:opacity-50 ${styles} ${className}`} {...props}>{children}</button>;
}
export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#5f6f63]">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-[#7d8a80]">{hint}</span>}
    </label>
  );
}
export const input = 'w-full rounded-xl border border-black/15 bg-white px-3.5 py-3 text-[15px] outline-none focus:border-leaf-500 focus:ring-2 focus:ring-leaf-100';
export function Toast({ text }: { text: string | null }) {
  if (!text) return null;
  return <div className="fixed inset-x-0 bottom-24 z-30 mx-auto w-fit max-w-[90%] rounded-full bg-[#17251a] px-4 py-2 text-center text-sm font-medium text-white shadow-lg">{text}</div>;
}
export function Screen({ title, children, back }: { title: string; children: React.ReactNode; back?: () => void }) {
  const { t } = useI18n();
  return (
    <div className="px-4 pt-[calc(env(safe-area-inset-top)+1rem)]">
      {back && <button onClick={back} className="mb-1 min-h-0 py-1 text-sm font-semibold text-leaf-600">← {t('common.back')}</button>}
      <h1 className="mb-4 text-2xl font-extrabold tracking-tight">{title}</h1>
      {children}
    </div>
  );
}
export function Err({ text }: { text: string | null }) {
  return text ? <p className="mb-3 rounded-xl border border-alarm-100 bg-alarm-50 px-3 py-2 text-sm text-alarm-700">{text}</p> : null;
}
export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} aria-pressed={on} className={`min-h-0 rounded-full border px-3 py-2 text-left text-sm font-medium ${on ? 'border-leaf-500 bg-leaf-500 text-white' : 'border-black/15 bg-white text-[#3a4a3e]'}`}>{children}</button>;
}
export const naira = (kobo: number) => `₦${Math.round(kobo / 100).toLocaleString('en-NG')}`;
export const telHref = (p: string) => `tel:${p.replace(/\s/g, '').replace(/^0/, '+234')}`;
export const waHref = (p: string) => `https://wa.me/${p.replace(/\D/g, '').replace(/^0/, '234')}`;
