'use client';

import { useEffect, useRef } from 'react';
import { profile } from '@/lib/content';
import { useApiary } from '@/state/store';
import { ContactLinks } from './ContactLinks';
import styles from './ui.module.css';

export function ContactDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const open = useApiary((s) => s.contactOpen);
  const setOpen = useApiary((s) => s.setContactOpen);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`glass-panel ${styles.dialog}`}
      aria-labelledby="contact-title"
      onClose={() => setOpen(false)}
      onCancel={(e) => {
        // Let React state drive closing; the hive panel ignores Escape while a dialog is open.
        e.preventDefault();
        setOpen(false);
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <h2 id="contact-title">Get in touch</h2>
      <p className={styles.muted}>
        {profile.name} · {profile.role} · {profile.location}
      </p>
      <ContactLinks />
      <button type="button" className={styles.button} onClick={() => setOpen(false)}>
        Close
      </button>
    </dialog>
  );
}
