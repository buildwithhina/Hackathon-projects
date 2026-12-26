
"use client";

import { useActionState, useState } from "react";
import { joinWaitlist, registerTeam } from "@/app/register/actions";

type Props = {
  eventId: string;
  email: string;
  name: string;
  maxMembers: number;
  waitlist?: boolean;
};

export function TeamForm({
  eventId,
  email,
  name,
  maxMembers,
  waitlist = false,
}: Props) {
  const action = waitlist
    ? joinWaitlist.bind(null, eventId)
    : registerTeam.bind(null, eventId);

  const [message, formAction, pending] = useActionState(action, "");
  const [members, setMembers] = useState([0]);
  const [nextMember, setNextMember] = useState(1);

  function addMember() {
    if (members.length >= maxMembers) return;
    setMembers((current) => [...current, nextMember]);
    setNextMember((current) => current + 1);
  }

  function removeMember(id: number) {
    if (members.length <= 1) return;
    setMembers((current) => current.filter((member) => member !== id));
  }

  return (
    <form action={formAction} className="eh-panel eh-form">
      <h2>{waitlist ? "Join the waitlist" : "Complete your registration"}</h2>

      <p>
        {waitlist
          ? "This event is currently full. Join the queue and we'll notify you if seats become available."
          : "Enter your team name and attendee details below."}
      </p>

      <label htmlFor="team">Team name</label>
      <input
        id="team"
        name="team"
        type="text"
        maxLength={100}
        required
        placeholder="Enter your team name"
      />

      <h3>Attendee details</h3>

      {members.map((member, index) => (
        <section className="eh-member-fields" key={member}>
          <div className="eh-row">
            <strong>Attendee {index + 1}</strong>
            {members.length > 1 && (
              <button
                type="button"
                className="eh-button eh-button-secondary"
                onClick={() => removeMember(member)}
              >
                Remove
              </button>
            )}
          </div>

          <label htmlFor={`name-${member}`}>Full name</label>
          <input
            id={`name-${member}`}
            name="name"
            type="text"
            required
            minLength={2}
            maxLength={100}
            defaultValue={index === 0 ? name : ""}
            placeholder="Attendee name"
          />

          <label htmlFor={`email-${member}`}>Email address</label>
          <input
            id={`email-${member}`}
            name="email"
            type="email"
            required
            maxLength={254}
            defaultValue={index === 0 ? email : ""}
            placeholder="attendee@example.com"
          />
        </section>
      ))}

      {members.length < maxMembers && (
        <button
          type="button"
          className="eh-button eh-button-secondary"
          onClick={addMember}
        >
          + Add attendee
        </button>
      )}

      {message && (
        <p className="eh-notice" role="alert">
          {message}
        </p>
      )}

      <button className="eh-button" type="submit" disabled={pending}>
        {pending
          ? "Please wait..."
          : waitlist
            ? "Join waitlist"
            : "Confirm registration"}
      </button>

      <p className="eh-muted">
        {members.length} attendee{members.length === 1 ? "" : "s"} added
      </p>
    </form>
  );
}
