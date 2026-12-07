'use client';

import React, { useEffect, useRef } from 'react';
import { useForm, ValidationError } from '@formspree/react';
import cn from 'classnames';

import style from 'src/styles/components/ContactForm.module.scss';

type ContactFormProps = {
  showPhoneEntry?: boolean;
  subject?: string;
  className?: string;
  id?: string;
};

type Fields = { email: string; phone: string; message: string };

/** The asterisk after a required field's label. Hidden from screen readers, which announce `required`. */
const RequiredMark = () => <span aria-hidden="true"> *</span>;

export default function ContactForm({ subject, className, id, showPhoneEntry = false }: ContactFormProps) {
  const [state, handleSubmit] = useForm<Fields>('mzbnlzvy');
  const status = useRef<HTMLParagraphElement>(null);

  // The send button disappears once the message is sent: move focus to the confirmation instead of losing it.
  useEffect(() => {
    if (state.succeeded) {
      status.current?.focus();
    }
  }, [state.succeeded]);

  /** Links a field to its error message, and marks it invalid while it has one. */
  const errorProps = (field: keyof Fields) => ({
    'aria-describedby': `${field}-error`,
    'aria-invalid': (state.errors?.getFieldErrors(field).length ?? 0) > 0 || undefined,
  });

  return (
    <form id={id} className={cn(style.contactform, className)} onSubmit={handleSubmit}>
      <p className={style.hint} aria-hidden="true">
        Felt merket med * må fylles ut.
      </p>

      <label htmlFor="email">
        E-postadresse
        <RequiredMark />
      </label>
      <input id="email" type="email" name="email" autoComplete="email" required={true} {...errorProps('email')} />
      <ValidationError
        id="email-error"
        role="alert"
        className={style.error}
        prefix="E-postadresse"
        field="email"
        errors={state.errors}
      />

      <input id="subject" type="hidden" name="subject" value={subject || ''} />

      {showPhoneEntry && (
        <>
          <label htmlFor="phone">
            Telefonnummer
            <RequiredMark />
          </label>
          <input id="phone" type="tel" name="phone" autoComplete="tel" required={true} {...errorProps('phone')} />
          <ValidationError
            id="phone-error"
            role="alert"
            className={style.error}
            prefix="Telefonnummer"
            field="phone"
            errors={state.errors}
          />
        </>
      )}

      <label htmlFor="message">Melding</label>
      <textarea id="message" name="message" {...errorProps('message')} />
      <ValidationError
        id="message-error"
        role="alert"
        className={style.error}
        prefix="Melding"
        field="message"
        errors={state.errors}
      />

      {/* Errors that aren't about one field, such as the message not getting through. */}
      <ValidationError className={style.error} role="alert" errors={state.errors} />

      {!state.succeeded && (
        <button type="submit" disabled={state.submitting}>
          Send
        </button>
      )}
      <p ref={status} role="status" tabIndex={-1} className={style.success}>
        {state.succeeded ? 'Meldingen er sendt' : null}
      </p>
    </form>
  );
}
