'use client';
import { useActionState } from 'react';
import { manage } from './manage';
export default function Access({ emails }: { emails: string[] }) {
  const [message, action, pending] = useActionState(manage, '');
  return (
    <article>
      <h2>Admin access</h2>
      <p>
        Assigned admins can view and download all responses, including names and
        consented WhatsApp numbers. Only the owner can change access.
      </p>
      <form action={action} className="assign">
        <input
          name="email"
          required
          type="email"
          placeholder="Google account email"
          aria-label="New admin email"
          maxLength={254}
        />
        <button disabled={pending}>Add admin</button>
      </form>
      <div role="status">{message}</div>
      {emails.map((email) => (
        <form
          key={email}
          className="assign"
          action={action}
          onSubmit={(e) => {
            if (!confirm('Remove access for ' + email + '?'))
              e.preventDefault();
          }}
        >
          <strong>{email}</strong>
          <input type="hidden" name="remove" value={email} />
          <button disabled={pending}>Remove</button>
        </form>
      ))}
    </article>
  );
}
